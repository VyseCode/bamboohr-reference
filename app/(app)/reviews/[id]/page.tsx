import Link from "next/link";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { PerformanceReview } from "@/models/PerformanceReview";
import { User } from "@/models/User";
import { hydrateReviews, type LeanReview } from "@/lib/reviews";
import { ReviewDetailView } from "@/components/ReviewDetailView";
import { ArrowRightIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await getActor();
  if (!actor) notFound();
  if (!Types.ObjectId.isValid(id)) notFound();
  await connectDB();
  const doc = await PerformanceReview.findById(id).lean() as unknown as LeanReview | null;
  if (!doc) notFound();
  const isEmployee = doc.employee.toString() === actor.id;
  const isReviewer = doc.reviewer.toString() === actor.id;
  const isReport = await User.exists({ _id: doc.employee, manager: actor.id });
  if (!isEmployee && !isReviewer && !isReport && actor.role !== "admin") notFound();
  const review = (await hydrateReviews([doc]))[0];

  return (
    <div>
      <Link href="/reviews" className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5d6b62] hover:text-[#1f6b4f]"><ArrowRightIcon className="h-3.5 w-3.5 rotate-180" /> Back to reviews</Link>
      <ReviewDetailView
        review={review}
        canSelf={isEmployee && review.status === "draft"}
        canManager={(isReviewer || actor.role === "admin") && review.status === "self_submitted"}
      />
    </div>
  );
}
