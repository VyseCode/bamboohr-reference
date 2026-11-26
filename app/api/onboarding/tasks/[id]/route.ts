import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { OnboardingTask } from "@/models/OnboardingTask";
import { taskUpdateSchema } from "@/lib/schemas";
import { hydrateTasks, type LeanTask } from "@/lib/tasks";

type Ctx = RouteContext<"/api/onboarding/tasks/[id]">;

export async function PATCH(request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid task id", 400);
  try {
    const body = taskUpdateSchema.parse(await readJson(request));
    if (actor.role === "employee" && (body.title !== undefined || body.dueDate !== undefined)) {
      return fail("You can only change the status of your own tasks", 403);
    }
    await connectDB();
    const task = await OnboardingTask.findById(id).select("employee").lean() as { employee: Types.ObjectId } | null;
    if (!task) return fail("Task not found", 404);
    const isOwner = task.employee.toString() === actor.id;
    if (!isOwner && actor.role === "employee") return fail("You can only update your own tasks", 403);
    if (!isOwner && actor.role === "manager") {
      const allowed = await User.exists({ _id: task.employee, manager: actor.id });
      if (!allowed) return fail("You can only update tasks for your direct reports", 403);
    }
    const update: Record<string, unknown> = { ...body };
    if (body.status) update.completedAt = body.status === "done" ? new Date() : null;
    await OnboardingTask.updateOne({ _id: id }, { $set: update });
    const updated = await OnboardingTask.findById(id).lean();
    return ok({ task: (await hydrateTasks([updated as unknown as LeanTask]))[0] });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Only managers and administrators can remove tasks", 403);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid task id", 400);
  await connectDB();
  const task = await OnboardingTask.findById(id).select("employee").lean() as { employee: Types.ObjectId } | null;
  if (!task) return fail("Task not found", 404);
  if (actor.role === "manager") {
    const allowed = await User.exists({ _id: task.employee, manager: actor.id });
    if (!allowed) return fail("You can only remove tasks for your direct reports", 403);
  }
  await OnboardingTask.deleteOne({ _id: id });
  return ok({ ok: true });
}
