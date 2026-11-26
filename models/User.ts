import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  ROLES,
  type Department,
  type EmployeeStatus,
  type Role,
} from "@/lib/constants";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: Role;
  status: EmployeeStatus;
  employeeId: string;
  jobTitle: string;
  department: Department;
  manager: Types.ObjectId | null;
  startDate: Date;
  salary: number;
  phone: string;
  location: string;
  avatarHue: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "employee" },
    status: { type: String, enum: EMPLOYEE_STATUSES, default: "active" },
    employeeId: { type: String, required: true, unique: true, trim: true },
    jobTitle: { type: String, required: true, trim: true, maxlength: 100 },
    department: { type: String, enum: DEPARTMENTS, required: true },
    manager: { type: Schema.Types.ObjectId, ref: "User", default: null },
    startDate: { type: Date, required: true },
    salary: { type: Number, default: 0, min: 0, select: false },
    phone: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    avatarHue: { type: Number, default: 150, min: 0, max: 360 },
  },
  { timestamps: true },
);

userSchema.index({ department: 1, status: 1 });
userSchema.index({ manager: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ startDate: -1 });
userSchema.index({ name: "text", jobTitle: "text", department: "text" });

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", userSchema);
