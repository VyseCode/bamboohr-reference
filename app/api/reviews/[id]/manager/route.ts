import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { PerformanceReview } from "@/models/PerformanceReview";
import { User } from "@/models/User";
import { managerReviewSchema } from "@/lib/schemas";
import { hydrateReviews, type LeanReview } from "@/lib/reviews";
import { mailer } from "@/lib/adapters/mailer";

type Ctx = RouteContext<"/api/reviews/[id]/manager">;

export async function PATCH(request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Only managers and administrators can complete reviews", 403);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid review id", 400);
  try {
    const body = managerReviewSchema.parse(await readJson(request));
    await connectDB();
    const review = await PerformanceReview.findById(id).lean() as unknown as LeanReview | null;
    if (!review) return fail("Review not found", 404);
    if (review.reviewer.toString() !== actor.id && actor.role !== "admin") {
      return fail("Only the assigned reviewer can complete this review", 403);
    }
    if (review.status !== "self_submitted") return fail("The employee must submit their assessment first", 409);
    const selfRating = review.selfAssessment?.rating ?? body.rating;
    const overallRating = Math.round((selfRating + body.rating) / 2);
    const updated = await PerformanceReview.findOneAndUpdate(
      { _id: id, status: "self_submitted" },
      {
        $set: {
          status: "completed",
          "managerAssessment.achievements": body.achievements,
          "managerAssessment.development": body.development,
          "managerAssessment.rating": body.rating,
          "managerAssessment.submittedAt": new Date(),
          overallRating,
        },
      },
      { returnDocument: "after" },
    ).lean();
    if (!updated) return fail("Review status changed while saving", 409);
    const employee = await User.findById(review.employee).select("email name").lean() as { email: string; name: string } | null;
    if (employee) {
      void mailer.send({
        to: employee.email,
        subject: `Performance review completed · ${review.period}`,
        body: `Hello ${employee.name}, your ${review.period} review has been completed.`,
      });
    }
    return ok({ review: (await hydrateReviews([updated as unknown as LeanReview]))[0] });
  } catch (error) {
    return handleError(error);
  }
}
