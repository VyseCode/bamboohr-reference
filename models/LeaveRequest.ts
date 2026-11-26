import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  LEAVE_STATUSES,
  LEAVE_TYPES,
  type LeaveStatus,
  type LeaveType,
} from "@/lib/constants";

export interface ILeaveRequest {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  days: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy: Types.ObjectId | null;
  reviewedAt: Date | null;
  reviewNote: string;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const leaveRequestSchema = new Schema<ILeaveRequest>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: LEAVE_TYPES, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: LEAVE_STATUSES, default: "pending" },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: "", trim: true, maxlength: 1000 },
    idempotencyKey: { type: String, default: undefined },
  },
  { timestamps: true },
);

leaveRequestSchema.index({ user: 1, status: 1 });
leaveRequestSchema.index({ status: 1, createdAt: -1 });
leaveRequestSchema.index({ startDate: 1, endDate: 1 });
leaveRequestSchema.index({ user: 1, startDate: -1 });
leaveRequestSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const LeaveRequest: Model<ILeaveRequest> =
  (models.LeaveRequest as Model<ILeaveRequest>) ||
  model<ILeaveRequest>("LeaveRequest", leaveRequestSchema);
