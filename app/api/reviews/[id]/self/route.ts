import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { PerformanceReview } from "@/models/PerformanceReview";
import { selfReviewSchema } from "@/lib/schemas";
import { hydrateReviews, type LeanReview } from "@/lib/reviews";

type Ctx = RouteContext<"/api/reviews/[id]/self">;

export async function PATCH(request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid review id", 400);
  try {
    const body = selfReviewSchema.parse(await readJson(request));
    await connectDB();
    const review = await PerformanceReview.findById(id).select("employee status").lean() as { employee: Types.ObjectId; status: string } | null;
    if (!review) return fail("Review not found", 404);
    if (review.employee.toString() !== actor.id) return fail("Only the employee can submit a self assessment", 403);
    if (review.status !== "draft") return fail("The self assessment has already been submitted", 409);
    const updated = await PerformanceReview.findOneAndUpdate(
      { _id: id, status: "draft" },
      {
        $set: {
          status: "self_submitted",
          "selfAssessment.strengths": body.strengths,
          "selfAssessment.improvements": body.improvements,
          "selfAssessment.rating": body.rating,
          "selfAssessment.submittedAt": new Date(),
          goals: body.goals.slice(0, 10).map((goal) => ({
            ...(goal.id && Types.ObjectId.isValid(goal.id) ? { _id: new Types.ObjectId(goal.id) } : {}),
            title: goal.title,
            target: goal.target,
            status: goal.status,
          })),
        },
      },
      { returnDocument: "after" },
    ).lean();
    if (!updated) return fail("Review is no longer editable", 409);
    return ok({ review: (await hydrateReviews([updated as unknown as LeanReview]))[0] });
  } catch (error) {
    return handleError(error);
  }
}
