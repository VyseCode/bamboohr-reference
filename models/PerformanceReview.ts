import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  GOAL_STATUSES,
  REVIEW_STATUSES,
  type GoalStatus,
  type ReviewStatus,
} from "@/lib/constants";

export interface IGoal {
  _id: Types.ObjectId;
  title: string;
  target: string;
  status: GoalStatus;
}

export interface IPerformanceReview {
  _id: Types.ObjectId;
  employee: Types.ObjectId;
  reviewer: Types.ObjectId;
  period: string;
  status: ReviewStatus;
  selfAssessment: {
    strengths: string;
    improvements: string;
    rating: number;
    submittedAt: Date | null;
  };
  managerAssessment: {
    achievements: string;
    development: string;
    rating: number;
    submittedAt: Date | null;
  };
  goals: IGoal[];
  overallRating: number;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    target: { type: String, default: "", trim: true, maxlength: 300 },
    status: { type: String, enum: GOAL_STATUSES, default: "on_track" },
  },
  { _id: true },
);

const performanceReviewSchema = new Schema<IPerformanceReview>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reviewer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    period: { type: String, required: true, trim: true },
    status: { type: String, enum: REVIEW_STATUSES, default: "draft" },
    selfAssessment: {
      strengths: { type: String, default: "", trim: true, maxlength: 3000 },
      improvements: { type: String, default: "", trim: true, maxlength: 3000 },
      rating: { type: Number, default: 0, min: 0, max: 5 },
      submittedAt: { type: Date, default: null },
    },
    managerAssessment: {
      achievements: { type: String, default: "", trim: true, maxlength: 3000 },
      development: { type: String, default: "", trim: true, maxlength: 3000 },
      rating: { type: Number, default: 0, min: 0, max: 5 },
      submittedAt: { type: Date, default: null },
    },
    goals: { type: [goalSchema], default: [] },
    overallRating: { type: Number, default: 0, min: 0, max: 5 },
  },
  { timestamps: true },
);

performanceReviewSchema.index({ employee: 1, period: 1 }, { unique: true });
performanceReviewSchema.index({ employee: 1, status: 1 });
performanceReviewSchema.index({ reviewer: 1, status: 1 });
performanceReviewSchema.index({ period: 1 });
performanceReviewSchema.index({ createdAt: -1 });

export const PerformanceReview: Model<IPerformanceReview> =
  (models.PerformanceReview as Model<IPerformanceReview>) ||
  model<IPerformanceReview>("PerformanceReview", performanceReviewSchema);
