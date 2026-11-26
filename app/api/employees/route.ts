import { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { LeaveBalance } from "@/models/LeaveBalance";
import { OnboardingTask } from "@/models/OnboardingTask";
import { nextEmployeeNumber } from "@/models/Sequence";
import { DEPARTMENTS, EMPLOYEE_STATUSES, LEAVE_ALLOCATION, LEAVE_TYPES } from "@/lib/constants";
import { employeeCreateSchema } from "@/lib/schemas";
import { findEmployees, findEmployee } from "@/lib/queries";
import { mailer } from "@/lib/adapters/mailer";

const filters = z.object({
  q: z.string().trim().max(120).optional(),
  department: z.enum(DEPARTMENTS).optional(),
  status: z.enum(EMPLOYEE_STATUSES).optional(),
  manager: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  sort: z.enum(["name", "recent", "tenure"]).default("name"),
});

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  try {
    const url = new URL(request.url);
    const parsed = filters.safeParse({
      q: url.searchParams.get("q") ?? undefined,
      department: url.searchParams.get("department") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      manager: url.searchParams.get("manager") ?? undefined,
      sort: url.searchParams.get("sort") ?? "name",
    });
    if (!parsed.success) return fail("Invalid filters", 400);
    const { page, limit, skip } = paginationFrom(url.searchParams);
    const filter: Record<string, unknown> = {};
    if (parsed.data.q) filter.$text = { $search: parsed.data.q };
    if (parsed.data.department) filter.department = parsed.data.department;
    if (parsed.data.status) filter.status = parsed.data.status;
    else if (actor.role !== "admin") filter.status = { $ne: "terminated" };
    if (parsed.data.manager) filter.manager = parsed.data.manager;
    const sort: Record<string, 1 | -1> = parsed.data.sort === "recent" ? { createdAt: -1 as const }
      : parsed.data.sort === "tenure" ? { startDate: 1 as const }
      : { name: 1 as const };

    await connectDB();
    const result = await findEmployees(filter, {
      skip, limit, sort, includeSalary: actor.role === "admin",
    });
    return ok(paginated(result.items, result.total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role !== "admin") return fail("Only administrators can add employees", 403);
  try {
    const body = employeeCreateSchema.parse(await readJson(request));
    await connectDB();
    if (await User.exists({ email: body.email })) {
      return fail("An employee with that email already exists", 409);
    }
    if (body.managerId && !(await User.exists({ _id: body.managerId }))) {
      return fail("Manager not found", 404);
    }
    const number = await nextEmployeeNumber();
    const created = await User.create({
      ...body,
      manager: body.managerId ? new Types.ObjectId(body.managerId) : null,
      employeeId: `EMP-${number}`,
      password: await bcrypt.hash("password123", 12),
      avatarHue: (number * 37) % 360,
    });
    await LeaveBalance.insertMany(
      LEAVE_TYPES.map((type) => ({
        user: created._id, type, allocated: LEAVE_ALLOCATION[type],
        used: 0, remaining: LEAVE_ALLOCATION[type],
      })),
    );
    await OnboardingTask.insertMany(
      ["Complete I-9 verification", "Set up payroll direct deposit", "Complete security awareness training"].map((title) => ({
        employee: created._id,
        title,
        category: title.includes("security") ? "Compliance" : "Payroll",
        description: "Required step in the new-hire onboarding checklist.",
        status: "todo",
        dueDate: new Date(body.startDate.getTime() + 14 * 86_400_000),
        assignedBy: new Types.ObjectId(actor.id),
      })),
    );
    void mailer.send({
      to: created.email,
      subject: "Your Northstar account is ready",
      body: `Hello ${created.name}, credentials have been created for ${created.employeeId}.`,
    });
    const employee = await findEmployee(created._id.toString(), true);
    return ok({ employee }, 201);
  } catch (error) {
    return handleError(error);
  }
}
