import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { teamMemberIds } from "@/lib/queries";

import { User } from "@/models/User";
import { Document } from "@/models/Document";
import { documentCreateSchema } from "@/lib/schemas";
import { DOCUMENT_CATEGORIES } from "@/lib/constants";
import { hydrateDocuments, type LeanDocument } from "@/lib/documents";
import { storage } from "@/lib/adapters/storage";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const url = new URL(request.url);
  const category = url.searchParams.get("category");
  if (category && !DOCUMENT_CATEGORIES.includes(category as (typeof DOCUMENT_CATEGORIES)[number])) return fail("Invalid category", 400);
  const q = url.searchParams.get("q")?.trim().slice(0, 120);
  const { page, limit, skip } = paginationFrom(url.searchParams);
  const filter: Record<string, unknown> = {};
  if (actor.role === "employee") filter.owner = actor.id;
  else if (actor.role === "manager") filter.owner = { $in: await teamMemberIds(actor.id) };
  if (category) filter.category = category;
  if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  try {
    await connectDB();
    const [docs, total] = await Promise.all([
      Document.find(filter).select("owner uploadedBy name mimeType size category storageKey description createdAt").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Document.countDocuments(filter),
    ]);
    return ok(paginated(await hydrateDocuments(docs as unknown as LeanDocument[]), total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  try {
    const body = documentCreateSchema.parse(await readJson(request));
    await connectDB();
    if (body.ownerId !== actor.id && actor.role !== "admin") {
      if (actor.role !== "manager") return fail("You can only upload for yourself", 403);
      const owner = await User.findById(body.ownerId).select("manager").lean() as { manager: Types.ObjectId | null } | null;
      if (!owner || owner.manager?.toString() !== actor.id) return fail("You can only upload for your direct reports", 403);
    }
    if (!await User.exists({ _id: body.ownerId })) return fail("Employee not found", 404);
    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "document";
    const storageKey = `private/${body.ownerId}/${slug}-${randomUUID()}`;
    await storage.put({ key: storageKey, name: body.name, mimeType: body.mimeType, size: body.size });
    const created = await Document.create({
      owner: new Types.ObjectId(body.ownerId),
      uploadedBy: new Types.ObjectId(actor.id),
      name: body.name,
      mimeType: body.mimeType,
      size: body.size,
      category: body.category,
      description: body.description,
      storageKey,
    });
    return ok({ document: (await hydrateDocuments([created as unknown as LeanDocument]))[0] }, 201);
  } catch (error) {
    return handleError(error);
  }
}
