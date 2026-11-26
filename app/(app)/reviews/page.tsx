import { Suspense } from "react";
import { Skeleton } from "@/components/Skeleton";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { PerformanceReview } from "@/models/PerformanceReview";
import { hydrateReviews, type LeanReview } from "@/lib/reviews";
import { ReviewsView } from "@/components/ReviewsView";

export const dynamic = "force-dynamic";

export default function ReviewsPage() {
  return <Suspense fallback={<Skeleton />}><ReviewsContent /></Suspense>;
}

async function ReviewsContent() {
  const actor = await getActor();
  if (!actor) return null;
  await connectDB();
  const filter = actor.role === "employee" ? { employee: actor.id }
    : actor.role === "manager" ? { $or: [{ employee: actor.id }, { reviewer: actor.id }] }
    : {};
  const docs = await PerformanceReview.find(filter as Record<string, unknown>).sort({ createdAt: -1 }).limit(100).lean();
  const employeeFilter: Record<string, unknown> = actor.role === "admin" ? { status: { $ne: "terminated" } }
    : actor.role === "manager" ? { manager: actor.id }
    : {};
  const employees = await User.find(employeeFilter).select("name").sort({ name: 1 }).limit(100).lean() as Array<{ _id: unknown; name: string }>;
  return (
    <ReviewsView
      reviews={await hydrateReviews(docs as unknown as LeanReview[])}
      employees={employees.map((employee) => ({ id: String(employee._id), name: employee.name }))}
      role={actor.role}
      actorId={actor.id}
    />
  );
}
