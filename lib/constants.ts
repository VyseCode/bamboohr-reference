export const ROLES = ["admin", "manager", "employee"] as const;
export type Role = (typeof ROLES)[number];

export const EMPLOYEE_STATUSES = ["active", "on_leave", "terminated"] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export const DEPARTMENTS = [
  "Engineering",
  "Design",
  "Product",
  "Sales",
  "Marketing",
  "People Ops",
  "Finance",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const LEAVE_TYPES = ["vacation", "sick", "personal"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const REVIEW_STATUSES = ["draft", "self_submitted", "completed"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const DOCUMENT_CATEGORIES = [
  "contract",
  "policy",
  "performance",
  "identification",
  "other",
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const GOAL_STATUSES = ["on_track", "at_risk", "achieved"] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const LEAVE_ALLOCATION: Record<LeaveType, number> = {
  vacation: 20,
  sick: 10,
  personal: 5,
};

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 10;
