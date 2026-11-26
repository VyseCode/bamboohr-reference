import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Document } from "@/models/Document";
import { hydrateDocuments, type LeanDocument } from "@/lib/documents";
import { storage } from "@/lib/adapters/storage";

type Ctx = RouteContext<"/api/documents/[id]">;

export async function GET(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid document id", 400);
  await connectDB();
  const doc = await Document.findById(id).lean() as unknown as LeanDocument | null;
  if (!doc) return fail("Document not found", 404);
  if (doc.owner.toString() !== actor.id && actor.role !== "admin") {
    if (actor.role !== "manager") return fail("You cannot view this document", 403);
    const allowed = await User.exists({ _id: doc.owner, manager: actor.id });
    if (!allowed) return fail("You cannot view this document", 403);
  }
  return ok({ document: (await hydrateDocuments([doc]))[0] });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid document id", 400);
  try {
    await connectDB();
    const doc = await Document.findById(id).lean() as unknown as LeanDocument | null;
    if (!doc) return fail("Document not found", 404);
    if (doc.owner.toString() !== actor.id && actor.role !== "admin") return fail("You can only remove your own documents", 403);
    await storage.remove(doc.storageKey);
    await Document.deleteOne({ _id: id });
    return ok({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
