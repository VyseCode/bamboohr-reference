import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Document } from "@/models/Document";
import { storage } from "@/lib/adapters/storage";

type Ctx = RouteContext<"/api/documents/[id]/access">;

export async function POST(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid document id", 400);
  await connectDB();
  const doc = await Document.findById(id).select("owner storageKey").lean() as { owner: Types.ObjectId; storageKey: string } | null;
  if (!doc) return fail("Document not found", 404);
  if (doc.owner.toString() !== actor.id && actor.role !== "admin") {
    if (actor.role !== "manager") return fail("You cannot access this document", 403);
    const allowed = await User.exists({ _id: doc.owner, manager: actor.id });
    if (!allowed) return fail("You cannot access this document", 403);
  }
  const access = await storage.signAccess(doc.storageKey, doc.owner.toString(), 900);
  return ok({ access });
}
