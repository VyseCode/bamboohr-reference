import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { PerformanceReview } from "@/models/PerformanceReview";
import { User } from "@/models/User";
import { hydrateReviews, type LeanReview } from "@/lib/reviews";

type Ctx = RouteContext<"/api/reviews/[id]">;

async function visible(id: string, actorId: string, role: string): Promise<{ doc: LeanReview | null; forbidden: boolean }> {
  if (!Types.ObjectId.isValid(id)) return { doc: null, forbidden: false };
  const doc = await PerformanceReview.findById(id).lean() as unknown as LeanReview | null;
  if (!doc) return { doc: null, forbidden: false };
  if (role === "admin" || doc.employee.toString() === actorId || doc.reviewer.toString() === actorId) {
    return { doc, forbidden: false };
  }
  if (role === "manager") {
    const report = await User.exists({ _id: doc.employee, manager: actorId });
    if (report) return { doc, forbidden: false };
  }
  return { doc: null, forbidden: true };
}

export async function GET(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  await connectDB();
  const { doc, forbidden } = await visible(id, actor.id, actor.role);
  if (forbidden) return fail("You cannot view this review", 403);
  if (!doc) return fail("Review not found", 404);
  return ok({ review: (await hydrateReviews([doc]))[0] });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role !== "admin") return fail("Only administrators can delete reviews", 403);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid review id", 400);
  await connectDB();
  const result = await PerformanceReview.deleteOne({ _id: id });
  if (result.deletedCount === 0) return fail("Review not found", 404);
  return ok({ ok: true });
}
