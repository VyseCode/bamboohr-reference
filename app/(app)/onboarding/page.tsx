import { Suspense } from "react";
import { Skeleton } from "@/components/Skeleton";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { teamMemberIds } from "@/lib/queries";

import { User } from "@/models/User";
import { OnboardingTask } from "@/models/OnboardingTask";
import { hydrateTasks, type LeanTask } from "@/lib/tasks";
import { OnboardingView } from "@/components/OnboardingView";

export const dynamic = "force-dynamic";

export default function OnboardingPage() {
  return <Suspense fallback={<Skeleton />}><OnboardingContent /></Suspense>;
}

async function OnboardingContent() {
  const actor = await getActor();
  if (!actor) return null;
  await connectDB();
  const filter = actor.role === "employee" ? { employee: actor.id }
    : actor.role === "manager" ? { employee: { $in: await teamMemberIds(actor.id) } }
    : {};
  const docs = await OnboardingTask.find(filter).sort({ dueDate: 1 }).limit(100).lean();
  const employeeFilter = actor.role === "admin" ? { status: { $ne: "terminated" } }
    : actor.role === "manager" ? { manager: actor.id }
    : { _id: actor.id };
  const employees = await User.find(employeeFilter as Record<string, unknown>).select("name").sort({ name: 1 }).limit(100).lean() as Array<{ _id: unknown; name: string }>;
  return (
    <OnboardingView
      tasks={await hydrateTasks(docs as unknown as LeanTask[])}
      employees={employees.map((employee) => ({ id: String(employee._id), name: employee.name }))}
      role={actor.role}
      actorId={actor.id}
    />
  );
}
