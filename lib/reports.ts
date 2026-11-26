import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { LeaveRequest } from "@/models/LeaveRequest";
import { PerformanceReview } from "@/models/PerformanceReview";
import { Document } from "@/models/Document";
import { OnboardingTask } from "@/models/OnboardingTask";
import { DEPARTMENTS, LEAVE_TYPES, type Department, type EmployeeStatus, type LeaveType } from "@/lib/constants";
import type { HeadcountRow, LeaveUsageRow, OverviewDTO } from "@/lib/types";

export async function getHeadcount(): Promise<HeadcountRow[]> {
  await connectDB();
  const rows = await User.aggregate<{ _id: { department: Department; status: EmployeeStatus }; count: number }>([
    { $group: { _id: { department: "$department", status: "$status" }, count: { $sum: 1 } } },
  ]);
  const map = new Map<string, { active: number; onLeave: number; terminated: number }>();
  for (const row of rows) {
    const entry = map.get(row._id.department) ?? { active: 0, onLeave: 0, terminated: 0 };
    if (row._id.status === "active") entry.active += row.count;
    else if (row._id.status === "on_leave") entry.onLeave += row.count;
    else entry.terminated += row.count;
    map.set(row._id.department, entry);
  }
  return DEPARTMENTS.map((department) => {
    const entry = map.get(department) ?? { active: 0, onLeave: 0, terminated: 0 };
    return {
      department,
      active: entry.active,
      onLeave: entry.onLeave,
      terminated: entry.terminated,
      total: entry.active + entry.onLeave + entry.terminated,
    };
  });
}

export async function getLeaveUsage(): Promise<LeaveUsageRow[]> {
  await connectDB();
  const rows = await LeaveRequest.aggregate<{
    _id: LeaveType;
    approvedRequests: number;
    daysUsed: number;
    pendingRequests: number;
    employees: number;
  }>([
    {
      $group: {
        _id: "$type",
        approvedRequests: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
        daysUsed: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, "$days", 0] } },
        pendingRequests: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
        employees: { $addToSet: "$user" },
      },
    },
    { $project: { approvedRequests: 1, daysUsed: 1, pendingRequests: 1, employees: { $size: "$employees" } } },
  ]);
  const byType = new Map(rows.map((row) => [row._id, row]));
  return LEAVE_TYPES.map((type) => {
    const row = byType.get(type);
    return {
      type,
      approvedRequests: row?.approvedRequests ?? 0,
      daysUsed: row?.daysUsed ?? 0,
      pendingRequests: row?.pendingRequests ?? 0,
      employees: row?.employees ?? 0,
    };
  });
}

export async function getOverview(): Promise<OverviewDTO> {
  await connectDB();
  const [active, total, pending, openReviews, documents, taskTotals, taskDone, headcount] = await Promise.all([
    User.countDocuments({ status: "active" }),
    User.countDocuments({}),
    LeaveRequest.countDocuments({ status: "pending" }),
    PerformanceReview.countDocuments({ status: { $ne: "completed" } }),
    Document.countDocuments({}),
    OnboardingTask.countDocuments({}),
    OnboardingTask.countDocuments({ status: "done" }),
    getHeadcount(),
  ]);
  return {
    totalEmployees: total,
    activeEmployees: active,
    departments: DEPARTMENTS.length,
    pendingRequests: pending,
    openReviews,
    documents,
    onboardingCompletion: taskTotals ? Math.round((taskDone / taskTotals) * 100) : 0,
    headcount,
  };
}
