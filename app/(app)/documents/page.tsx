import { Suspense } from "react";
import { Skeleton } from "@/components/Skeleton";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { teamMemberIds } from "@/lib/queries";

import { User } from "@/models/User";
import { Document } from "@/models/Document";
import { DOCUMENT_CATEGORIES } from "@/lib/constants";
import { hydrateDocuments, type LeanDocument } from "@/lib/documents";
import { DocumentsView } from "@/components/DocumentsView";

export const dynamic = "force-dynamic";

export default function DocumentsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  return <Suspense fallback={<Skeleton />}><DocumentsContent searchParams={searchParams} /></Suspense>;
}

async function DocumentsContent({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const actor = await getActor();
  if (!actor) return null;
  const raw = await searchParams;
  const category = DOCUMENT_CATEGORIES.includes(raw.category as (typeof DOCUMENT_CATEGORIES)[number]) ? raw.category! : "";
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (actor.role === "employee") filter.owner = actor.id;
  else if (actor.role === "manager") filter.owner = { $in: await teamMemberIds(actor.id) };
  if (category) filter.category = category;
  const docs = await Document.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  const employeeFilter = actor.role === "admin" ? { status: { $ne: "terminated" } }
    : actor.role === "manager" ? { manager: actor.id }
    : { _id: actor.id };
  const employees = await User.find(employeeFilter as Record<string, unknown>).select("name").sort({ name: 1 }).limit(100).lean() as Array<{ _id: unknown; name: string }>;
  return (
    <DocumentsView
      documents={await hydrateDocuments(docs as unknown as LeanDocument[])}
      employees={employees.map((employee) => ({ id: String(employee._id), name: employee.name }))}
      category={category}
      role={actor.role}
      actorId={actor.id}
    />
  );
}
