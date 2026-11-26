import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { teamMemberIds } from "@/lib/queries";
import { User } from "@/models/User";
import { LeaveBalance } from "@/models/LeaveBalance";
import { LeaveRequest } from "@/models/LeaveRequest";
import { leaveRequestSchema } from "@/lib/schemas";
import { LEAVE_STATUSES, LEAVE_TYPES } from "@/lib/constants";
import { businessDays, hasOverlap, hydrateRequests, type LeanRequest } from "@/lib/leave";
import { mailer } from "@/lib/adapters/mailer";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") ?? (actor.role === "employee" ? "mine" : actor.role === "manager" ? "team" : "all");
  if (!["mine", "team", "all"].includes(scope)) return fail("Invalid scope", 400);
  if (scope === "all" && actor.role !== "admin") return fail("Only administrators can view all requests", 403);
  if (scope === "team" && actor.role === "employee") return fail("You cannot view team requests", 403);

  const status = url.searchParams.get("status");
  const type = url.searchParams.get("type");
  if (status && !LEAVE_STATUSES.includes(status as (typeof LEAVE_STATUSES)[number])) return fail("Invalid status", 400);
  if (type && !LEAVE_TYPES.includes(type as (typeof LEAVE_TYPES)[number])) return fail("Invalid leave type", 400);
  const { page, limit, skip } = paginationFrom(url.searchParams);

  const filter: Record<string, unknown> = {};
  if (scope === "mine") filter.user = actor.id;
  else if (scope === "team") filter.user = { $in: await teamMemberIds(actor.id) };
  if (status) filter.status = status;
  if (type) filter.type = type;

  try {
    await connectDB();
    const [docs, total] = await Promise.all([
      LeaveRequest.find(filter).select("-idempotencyKey").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      LeaveRequest.countDocuments(filter),
    ]);
    return ok(paginated(await hydrateRequests(docs as unknown as LeanRequest[]), total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  try {
    const body = leaveRequestSchema.parse(await readJson(request));
    await connectDB();
    if (body.idempotencyKey) {
      const existing = await LeaveRequest.findOne({ idempotencyKey: body.idempotencyKey }).lean();
      if (existing) return ok({ request: (await hydrateRequests([existing as unknown as LeanRequest]))[0] });
    }
    const employee = await User.findById(actor.id).select("startDate manager email name").lean() as { startDate: Date; manager: Types.ObjectId | null; email: string; name: string } | null;
    if (!employee) return fail("Employee record not found", 404);
    const start = new Date(body.startDate);
    const end = new Date(body.endDate);
    if (start < new Date(employee.startDate)) {
      return fail("Leave cannot begin before your employment start date", 400);
    }
    const days = businessDays(start, end);
    if (days < 1) return fail("The selected range contains no working days", 400);
    if (await hasOverlap(actor.id, start, end)) {
      return fail("This leave overlaps an existing pending or approved request", 409);
    }
    if (!await LeaveBalance.exists({ user: actor.id, type: body.type })) {
      return fail("No balance exists for that leave type", 404);
    }
    const created = await LeaveRequest.create({
      user: new Types.ObjectId(actor.id),
      type: body.type,
      startDate: start,
      endDate: end,
      days,
      reason: body.reason,
      status: "pending",
      ...(body.idempotencyKey ? { idempotencyKey: body.idempotencyKey } : {}),
    });
    void mailer.send({
      to: employee.email,
      subject: "Leave request submitted",
      body: `${employee.name} requested ${days} working day(s) of ${body.type} leave.`,
    });
    return ok({ request: (await hydrateRequests([created as unknown as LeanRequest]))[0] }, 201);
  } catch (error) {
    return handleError(error);
  }
}
