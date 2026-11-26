import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { LeaveBalance } from "@/models/LeaveBalance";
import { LeaveRequest } from "@/models/LeaveRequest";
import { PerformanceReview } from "@/models/PerformanceReview";
import { Document } from "@/models/Document";
import { OnboardingTask } from "@/models/OnboardingTask";
import { employeeUpdateSchema } from "@/lib/schemas";
import { findEmployee } from "@/lib/queries";

type Ctx = RouteContext<"/api/employees/[id]">;

async function wouldCycle(employeeId: string, managerId: string): Promise<boolean> {
  let current: string | null = managerId;
  const seen = new Set<string>();
  let steps = 0;
  while (current && steps++ < 100) {
    if (current === employeeId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    const doc = (await User.findById(current).select("manager").lean()) as { manager: Types.ObjectId | null } | null;
    current = doc?.manager ? doc.manager.toString() : null;
  }
  return false;
}

export async function GET(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  await connectDB();
  const employee = await findEmployee(id, actor.role === "admin");
  if (!employee || (employee.status === "terminated" && actor.role !== "admin")) return fail("Employee not found", 404);
  return ok({ employee });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role !== "admin") return fail("Only administrators can edit employee records", 403);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid employee id", 400);
  try {
    const body = employeeUpdateSchema.parse(await readJson(request));
    await connectDB();
    if (!await User.exists({ _id: id })) return fail("Employee not found", 404);
    if (body.managerId === id) return fail("An employee cannot manage themselves", 400);
    if (body.managerId) {
      if (!await User.exists({ _id: body.managerId })) return fail("Manager not found", 404);
      if (await wouldCycle(id, body.managerId)) return fail("That manager link would create a reporting cycle", 409);
    }
    const update: Record<string, unknown> = { ...body };
    if (body.managerId !== undefined) update.manager = body.managerId ? new Types.ObjectId(body.managerId) : null;
    delete update.managerId;
    await User.updateOne({ _id: id }, { $set: update });
    const employee = await findEmployee(id, true);
    return ok({ employee });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role !== "admin") return fail("Only administrators can remove employees", 403);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid employee id", 400);
  if (id === actor.id) return fail("You cannot remove your own account", 400);
  await connectDB();
  if (!await User.exists({ _id: id })) return fail("Employee not found", 404);

  await Promise.all([
    LeaveBalance.deleteMany({ user: id }),
    LeaveRequest.deleteMany({ user: id }),
    PerformanceReview.deleteMany({ $or: [{ employee: id }, { reviewer: id }] }),
    Document.deleteMany({ owner: id }),
    OnboardingTask.deleteMany({ employee: id }),
    User.updateMany({ manager: id }, { $set: { manager: null } }),
  ]);
  await User.deleteOne({ _id: id });
  return ok({ ok: true });
}
