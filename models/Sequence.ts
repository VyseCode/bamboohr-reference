import { Schema, model, models, type Model } from "mongoose";

export interface ISequence {
  _id: string;
  value: number;
}

const sequenceSchema = new Schema<ISequence>({ _id: String, value: Number });

export const Sequence: Model<ISequence> =
  (models.Sequence as Model<ISequence>) ||
  model<ISequence>("Sequence", sequenceSchema);

export async function nextEmployeeNumber(): Promise<number> {
  const doc = await Sequence.findOneAndUpdate(
    { _id: "employee" },
    { $inc: { value: 1 } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
  ).lean();
  return (doc?.value ?? 1) as number;
}
