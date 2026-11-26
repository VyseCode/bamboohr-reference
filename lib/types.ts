import type {
  Department,
  DocumentCategory,
  EmployeeStatus,
  GoalStatus,
  LeaveStatus,
  LeaveType,
  ReviewStatus,
  Role,
  TaskStatus,
} from "@/lib/constants";

export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type EmployeeDTO = {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  jobTitle: string;
  department: Department;
  status: EmployeeStatus;
  role: Role;
  managerId: string | null;
  managerName: string;
  directReports: number;
  startDate: string;
  phone: string;
  location: string;
  avatarHue: number;
  tenureDays: number;
  salary?: number;
};

export type LeaveBalanceDTO = {
  id: string;
  userId: string;
  type: LeaveType;
  allocated: number;
  used: number;
  remaining: number;
};

export type LeaveRequestDTO = {
  id: string;
  userId: string;
  userName: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  reviewedByName: string;
  reviewedAt: string;
  reviewNote: string;
  createdAt: string;
};

export type GoalDTO = {
  id: string;
  title: string;
  target: string;
  status: GoalStatus;
};

export type ReviewDTO = {
  id: string;
  employeeId: string;
  employeeName: string;
  reviewerId: string;
  reviewerName: string;
  period: string;
  status: ReviewStatus;
  selfAssessment: { strengths: string; improvements: string; rating: number; submittedAt: string };
  managerAssessment: { achievements: string; development: string; rating: number; submittedAt: string };
  goals: GoalDTO[];
  overallRating: number;
  createdAt: string;
};

export type DocumentDTO = {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  mimeType: string;
  size: number;
  category: DocumentCategory;
  storageKey: string;
  description: string;
  createdAt: string;
};

export type TaskDTO = {
  id: string;
  employeeId: string;
  employeeName: string;
  title: string;
  description: string;
  category: string;
  status: TaskStatus;
  dueDate: string;
  completedAt: string;
  assignedByName: string;
};

export type HeadcountRow = {
  department: Department;
  active: number;
  onLeave: number;
  terminated: number;
  total: number;
};

export type LeaveUsageRow = {
  type: LeaveType;
  approvedRequests: number;
  daysUsed: number;
  pendingRequests: number;
  employees: number;
};

export type OverviewDTO = {
  totalEmployees: number;
  activeEmployees: number;
  departments: number;
  pendingRequests: number;
  openReviews: number;
  documents: number;
  onboardingCompletion: number;
  headcount: HeadcountRow[];
};
