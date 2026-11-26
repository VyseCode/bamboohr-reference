import { Types } from "mongoose";
import { User } from "@/models/User";
import { iso } from "@/lib/queries";
import type { DocumentCategory } from "@/lib/constants";
import type { DocumentDTO } from "@/lib/types";

export type LeanDocument = {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  name: string;
  mimeType: string;
  size: number;
  category: DocumentCategory;
  storageKey: string;
  description: string;
  createdAt: Date;
};

export async function hydrateDocuments(docs: LeanDocument[]): Promise<DocumentDTO[]> {
  if (docs.length === 0) return [];
  const ids = [...new Set(docs.map((doc) => doc.owner.toString()))];
  const users = await User.find({ _id: { $in: ids } }).select("name").lean() as Array<{ _id: Types.ObjectId; name: string }>;
  const names = new Map(users.map((user) => [user._id.toString(), user.name]));
  return docs.map((doc) => ({
    id: doc._id.toString(),
    ownerId: doc.owner.toString(),
    ownerName: names.get(doc.owner.toString()) ?? "Former employee",
    name: doc.name,
    mimeType: doc.mimeType,
    size: doc.size,
    category: doc.category,
    storageKey: doc.storageKey,
    description: doc.description,
    createdAt: iso(doc.createdAt),
  }));
}
