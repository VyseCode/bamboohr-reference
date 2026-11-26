import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { teamMemberIds } from "@/lib/queries";

import { User } from "@/models/User";
import { OnboardingTask } from "@/models/OnboardingTask";
import { taskCreateSchema } from "@/lib/schemas";
import { TASK_STATUSES } from "@/lib/constants";
import { hydrateTasks, type LeanTask } from "@/lib/tasks";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  if (status && !TASK_STATUSES.includes(status as (typeof TASK_STATUSES)[number])) return fail("Invalid status", 400);
  const employeeId = url.searchParams.get("employeeId");
  const requested = url.searchParams.get("scope") ?? (actor.role === "employee" ? "mine" : actor.role === "manager" ? "team" : "all");
  if (!["mine", "team", "all"].includes(requested)) return fail("Invalid scope", 400);
  if (requested === "all" && actor.role !== "admin") return fail("Only administrators can view all tasks", 403);
  if (requested === "team" && actor.role === "employee") return fail("You cannot view team tasks", 403);
  const { page, limit, skip } = paginationFrom(url.searchParams);

  const filter: Record<string, unknown> = {};
  if (requested === "mine") filter.employee = actor.id;
  else if (requested === "team") filter.employee = { $in: await teamMemberIds(actor.id) };
  if (employeeId && Types.ObjectId.isValid(employeeId)) {
    if (actor.role === "employee" && employeeId !== actor.id) return fail("You can only view your own tasks", 403);
    filter.employee = employeeId;
  }
  if (status) filter.status = status;
  try {
    await connectDB();
    const [docs, total] = await Promise.all([
      OnboardingTask.find(filter).sort({ dueDate: 1 }).skip(skip).limit(limit).lean(),
      OnboardingTask.countDocuments(filter),
    ]);
    return ok(paginated(await hydrateTasks(docs as unknown as LeanTask[]), total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Only managers and administrators can assign onboarding tasks", 403);
  try {
    const body = taskCreateSchema.parse(await readJson(request));
    await connectDB();
    const employee = await User.findById(body.employeeId).select("manager").lean() as { manager: Types.ObjectId | null } | null;
    if (!employee) return fail("Employee not found", 404);
    if (actor.role !== "admin" && employee.manager?.toString() !== actor.id) {
      return fail("You can only assign tasks to your direct reports", 403);
    }
    const created = await OnboardingTask.create({
      employee: new Types.ObjectId(body.employeeId),
      assignedBy: new Types.ObjectId(actor.id),
      title: body.title,
      description: body.description,
      category: body.category,
      dueDate: body.dueDate,
      status: "todo",
    });
    return ok({ task: (await hydrateTasks([created as unknown as LeanTask]))[0] }, 201);
  } catch (error) {
    return handleError(error);
  }
}
