import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  TASK_STATUSES,
  type TaskStatus,
} from "@/lib/constants";

export interface IOnboardingTask {
  _id: Types.ObjectId;
  employee: Types.ObjectId;
  title: string;
  description: string;
  category: string;
  status: TaskStatus;
  dueDate: Date;
  completedAt: Date | null;
  assignedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const onboardingTaskSchema = new Schema<IOnboardingTask>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    category: { type: String, default: "General", trim: true, maxlength: 60 },
    status: { type: String, enum: TASK_STATUSES, default: "todo" },
    dueDate: { type: Date, required: true },
    completedAt: { type: Date, default: null },
    assignedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

onboardingTaskSchema.index({ employee: 1, status: 1 });
onboardingTaskSchema.index({ employee: 1, dueDate: 1 });
onboardingTaskSchema.index({ employee: 1, title: 1 }, { unique: true });

export const OnboardingTask: Model<IOnboardingTask> =
  (models.OnboardingTask as Model<IOnboardingTask>) ||
  model<IOnboardingTask>("OnboardingTask", onboardingTaskSchema);
