import { Suspense } from "react";
import { Skeleton } from "@/components/Skeleton";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { LeaveRequest } from "@/models/LeaveRequest";
import { balancesFor, hydrateRequests, type LeanRequest } from "@/lib/leave";
import { TimeOffView } from "@/components/TimeOffView";

export const dynamic = "force-dynamic";

export default function TimeOffPage() {
  return <Suspense fallback={<Skeleton />}><TimeOffContent /></Suspense>;
}

async function TimeOffContent() {
  const actor = await getActor();
  if (!actor) return null;
  const scope = actor.role === "employee" ? "mine" : actor.role === "manager" ? "team" : "all";
  await connectDB();
  const [balances, reportIds] = await Promise.all([
    balancesFor(actor.id),
    scope === "team" ? User.distinct("_id", { manager: actor.id }) : Promise.resolve([]),
  ]);
  const filter = scope === "mine" ? { user: actor.id } : scope === "team" ? { user: { $in: reportIds } } : {};
  const docs = await LeaveRequest.find(filter).select("-idempotencyKey").sort({ createdAt: -1 }).limit(100).lean();
  return (
    <TimeOffView
      balances={balances}
      requests={await hydrateRequests(docs as unknown as LeanRequest[])}
      actorId={actor.id}
      role={actor.role}
      scope={scope}
    />
  );
}
