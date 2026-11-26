import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
} from "@/lib/constants";

export interface IDocument {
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
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    mimeType: { type: String, required: true, trim: true },
    size: { type: Number, required: true, min: 0, default: 0 },
    category: { type: String, enum: DOCUMENT_CATEGORIES, required: true },
    storageKey: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

documentSchema.index({ owner: 1, createdAt: -1 });
documentSchema.index({ category: 1 });
documentSchema.index({ uploadedBy: 1 });

export const Document: Model<IDocument> =
  (models.Document as Model<IDocument>) ||
  model<IDocument>("Document", documentSchema);
