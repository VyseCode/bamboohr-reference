import { Types } from "mongoose";
import { LeaveBalance } from "@/models/LeaveBalance";
import { LeaveRequest } from "@/models/LeaveRequest";
import { User } from "@/models/User";
import type { LeaveType } from "@/lib/constants";
import { iso } from "@/lib/queries";
import type { LeaveBalanceDTO, LeaveRequestDTO } from "@/lib/types";

export function businessDays(start: Date, end: Date): number {
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  let days = 0;
  while (cursor <= last) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) days++;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export type LeanRequest = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  days: number;
  reason: string;
  status: string;
  reviewedBy: Types.ObjectId | null;
  reviewedAt: Date | null;
  reviewNote: string;
  createdAt: Date;
};

export async function hasOverlap(
  userId: string,
  start: Date,
  end: Date,
  excludeId?: string,
): Promise<boolean> {
  const filter: Record<string, unknown> = {
    user: userId,
    status: { $in: ["pending", "approved"] },
    startDate: { $lte: end },
    endDate: { $gte: start },
  };
  if (excludeId && Types.ObjectId.isValid(excludeId)) {
    filter._id = { $ne: new Types.ObjectId(excludeId) };
  }
  return Boolean(await LeaveRequest.exists(filter));
}

export async function hydrateRequests(docs: LeanRequest[]): Promise<LeaveRequestDTO[]> {
  if (docs.length === 0) return [];
  const userIds = [...new Set([
    ...docs.map((doc) => doc.user.toString()),
    ...docs.map((doc) => doc.reviewedBy?.toString()).filter(Boolean),
  ])] as string[];
  const users = await User.find({ _id: { $in: userIds } }).select("name").lean() as Array<{ _id: Types.ObjectId; name: string }>;
  const names = new Map(users.map((user) => [user._id.toString(), user.name]));
  return docs.map((doc) => ({
    id: doc._id.toString(),
    userId: doc.user.toString(),
    userName: names.get(doc.user.toString()) ?? "Former employee",
    type: doc.type,
    startDate: iso(doc.startDate),
    endDate: iso(doc.endDate),
    days: doc.days,
    reason: doc.reason,
    status: doc.status as LeaveRequestDTO["status"],
    reviewedByName: doc.reviewedBy ? (names.get(doc.reviewedBy.toString()) ?? "—") : "—",
    reviewedAt: iso(doc.reviewedAt),
    reviewNote: doc.reviewNote ?? "",
    createdAt: iso(doc.createdAt),
  }));
}

export async function balancesFor(userId: string): Promise<LeaveBalanceDTO[]> {
  const docs = await LeaveBalance.find({ user: userId })
    .select("user type allocated used remaining")
    .sort({ type: 1 })
    .lean() as unknown as Array<{
    _id: Types.ObjectId;
    user: Types.ObjectId;
    type: LeaveType;
    allocated: number;
    used: number;
    remaining: number;
  }>;
  return docs.map((doc) => ({
    id: doc._id.toString(),
    userId: doc.user.toString(),
    type: doc.type,
    allocated: doc.allocated,
    used: doc.used,
    remaining: doc.remaining,
  }));
}
