import Link from "next/link";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { LeaveRequest } from "@/models/LeaveRequest";
import { User } from "@/models/User";
import { hydrateRequests, type LeanRequest } from "@/lib/leave";
import { RequestActions } from "@/components/RequestActions";
import { ArrowRightIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function LeaveRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await getActor();
  if (!actor) notFound();
  if (!Types.ObjectId.isValid(id)) notFound();
  await connectDB();
  const doc = await LeaveRequest.findById(id).select("-idempotencyKey").lean();
  if (!doc) notFound();
  const isOwner = doc.user.toString() === actor.id;
  const owner = await User.findById(doc.user).select("manager").lean() as { manager: Types.ObjectId | null } | null;
  const isReviewer = actor.role === "admin" || owner?.manager?.toString() === actor.id;
  if (!isOwner && !isReviewer) notFound();
  const request = (await hydrateRequests([doc as unknown as LeanRequest]))[0];

  const canReview = isReviewer && !isOwner && request.status === "pending";
  const canCancel = isOwner && ["pending", "approved"].includes(request.status);

  const details = [
    ["Employee", request.userName], ["Leave type", request.type],
    ["Start date", new Date(request.startDate).toLocaleDateString()],
    ["End date", new Date(request.endDate).toLocaleDateString()],
    ["Working days", String(request.days)], ["Status", request.status],
    ["Reviewed by", request.reviewedByName], ["Submitted", new Date(request.createdAt).toLocaleString()],
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/time-off" className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5d6b62] hover:text-[#1f6b4f]"><ArrowRightIcon className="h-3.5 w-3.5 rotate-180" /> Back to time off</Link>
      <div className="mb-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Leave request</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">{request.userName} · {request.type}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
          <h2 className="text-[14px] font-semibold text-[#152a20]">Details</h2>
          <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#94a098]">{label}</dt>
                <dd className="mt-1 text-[13px] font-medium capitalize text-[#1c2620]">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 border-t border-[#edf0ec] pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#94a098]">Reason</p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#33443a]">{request.reason}</p>
          </div>
          {request.reviewNote && (
            <div className="mt-5 rounded-xl bg-[#f6f8f5] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#94a098]">Review note</p>
              <p className="mt-1 text-[13px] text-[#33443a]">{request.reviewNote}</p>
            </div>
          )}
        </section>
        <RequestActions id={request.id} canReview={canReview} canCancel={canCancel} />
      </div>
    </div>
  );
}
