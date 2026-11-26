import { Schema, model, models, type Model, type Types } from "mongoose";
import { LEAVE_TYPES, type LeaveType } from "@/lib/constants";

export interface ILeaveBalance {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: LeaveType;
  allocated: number;
  used: number;
  remaining: number;
  createdAt: Date;
  updatedAt: Date;
}

const leaveBalanceSchema = new Schema<ILeaveBalance>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: LEAVE_TYPES, required: true },
    allocated: { type: Number, required: true, min: 0, default: 0 },
    used: { type: Number, required: true, min: 0, default: 0 },
    remaining: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true },
);

leaveBalanceSchema.index({ user: 1, type: 1 }, { unique: true });
leaveBalanceSchema.index({ user: 1 });

export const LeaveBalance: Model<ILeaveBalance> =
  (models.LeaveBalance as Model<ILeaveBalance>) ||
  model<ILeaveBalance>("LeaveBalance", leaveBalanceSchema);
