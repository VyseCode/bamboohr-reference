import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { teamMemberIds } from "@/lib/queries";

import { User } from "@/models/User";
import { PerformanceReview } from "@/models/PerformanceReview";
import { reviewCreateSchema } from "@/lib/schemas";
import { REVIEW_STATUSES } from "@/lib/constants";
import { hydrateReviews, type LeanReview } from "@/lib/reviews";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") ?? (actor.role === "employee" ? "mine" : actor.role === "manager" ? "team" : "all");
  if (!["mine", "team", "all"].includes(scope)) return fail("Invalid scope", 400);
  if (scope === "all" && actor.role !== "admin") return fail("Only administrators can view all reviews", 403);
  if (scope === "team" && actor.role === "employee") return fail("You cannot view team reviews", 403);
  const status = url.searchParams.get("status");
  if (status && !REVIEW_STATUSES.includes(status as (typeof REVIEW_STATUSES)[number])) return fail("Invalid status", 400);
  const period = url.searchParams.get("period")?.slice(0, 20);
  const { page, limit, skip } = paginationFrom(url.searchParams);

  const filter: Record<string, unknown> = {};
  if (scope === "mine") filter.employee = actor.id;
  else if (scope === "team") {
    const reports = await teamMemberIds(actor.id);
    filter.employee = { $in: [...reports, new Types.ObjectId(actor.id)] };
  }
  if (status) filter.status = status;
  if (period) filter.period = period;

  try {
    await connectDB();
    const [docs, total] = await Promise.all([
      PerformanceReview.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      PerformanceReview.countDocuments(filter),
    ]);
    return ok(paginated(await hydrateReviews(docs as unknown as LeanReview[]), total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Only managers and administrators can create reviews", 403);
  try {
    const body = reviewCreateSchema.parse(await readJson(request));
    await connectDB();
    const employee = await User.findById(body.employeeId).select("manager").lean() as { manager: Types.ObjectId | null } | null;
    if (!employee) return fail("Employee not found", 404);
    if (actor.role !== "admin" && employee.manager?.toString() !== actor.id) {
      return fail("You can only create reviews for your direct reports", 403);
    }
    const created = await PerformanceReview.create({
      employee: new Types.ObjectId(body.employeeId),
      reviewer: new Types.ObjectId(actor.id),
      period: body.period,
      status: "draft",
      goals: body.goals.slice(0, 10).map((goal) => ({ title: goal.title, target: goal.target, status: "on_track" })),
    });
    return ok({ review: (await hydrateReviews([created as unknown as LeanReview]))[0] }, 201);
  } catch (error) {
    return handleError(error);
  }
}
