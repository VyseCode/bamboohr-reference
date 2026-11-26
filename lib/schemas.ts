import { z } from "zod";
import {
  DEPARTMENTS, DOCUMENT_CATEGORIES, EMPLOYEE_STATUSES, LEAVE_STATUSES,
  LEAVE_TYPES, ROLES, TASK_STATUSES,
} from "@/lib/constants";

export const employeeCreateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  jobTitle: z.string().trim().min(2).max(100),
  department: z.enum(DEPARTMENTS),
  role: z.enum(ROLES).default("employee"),
  status: z.enum(EMPLOYEE_STATUSES).default("active"),
  managerId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid manager").nullable().optional(),
  startDate: z.coerce.date(),
  salary: z.number().min(0).max(10_000_000).default(0),
  phone: z.string().trim().max(40).default(""),
  location: z.string().trim().max(80).default(""),
});

export const employeeUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  jobTitle: z.string().trim().min(2).max(100).optional(),
  department: z.enum(DEPARTMENTS).optional(),
  role: z.enum(ROLES).optional(),
  status: z.enum(EMPLOYEE_STATUSES).optional(),
  managerId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  startDate: z.coerce.date().optional(),
  salary: z.number().min(0).max(10_000_000).optional(),
  phone: z.string().trim().max(40).optional(),
  location: z.string().trim().max(80).optional(),
});

export const selfUpdateSchema = z.object({
  phone: z.string().trim().max(40),
  location: z.string().trim().max(80),
});

export const leaveRequestSchema = z.object({
  type: z.enum(LEAVE_TYPES),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().trim().min(5, "Give a short reason").max(1000),
  idempotencyKey: z.string().trim().max(120).optional(),
}).refine((v) => v.endDate >= v.startDate, { message: "End date must be on or after start date", path: ["endDate"] });

export const reviewDecisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(1000).default(""),
});

export const balanceAdjustSchema = z.object({
  type: z.enum(LEAVE_TYPES),
  delta: z.number().int().min(-100).max(100),
  reason: z.string().trim().min(5).max(300),
});

export const reviewCreateSchema = z.object({
  employeeId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid employee"),
  period: z.string().trim().min(4).max(20),
  goals: z.array(z.object({
    title: z.string().trim().min(3).max(140),
    target: z.string().trim().max(300).default(""),
  })).max(10).default([]),
});

export const selfReviewSchema = z.object({
  strengths: z.string().trim().min(10, "Add a little detail").max(3000),
  improvements: z.string().trim().min(10, "Add a little detail").max(3000),
  rating: z.number().int().min(1).max(5),
  goals: z.array(z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    title: z.string().trim().min(3).max(140),
    target: z.string().trim().max(300).default(""),
    status: z.enum(["on_track", "at_risk", "achieved"]).default("on_track"),
  })).max(10).default([]),
});

export const managerReviewSchema = z.object({
  achievements: z.string().trim().min(10, "Add a little detail").max(3000),
  development: z.string().trim().min(10, "Add a little detail").max(3000),
  rating: z.number().int().min(1).max(5),
});

export const documentCreateSchema = z.object({
  ownerId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid owner"),
  name: z.string().trim().min(2).max(160),
  mimeType: z.string().trim().min(3).max(100),
  size: z.number().int().min(0).max(100_000_000),
  category: z.enum(DOCUMENT_CATEGORIES),
  description: z.string().trim().max(500).default(""),
});

export const taskCreateSchema = z.object({
  employeeId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid employee"),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().max(60).default("General"),
  dueDate: z.coerce.date(),
});

export const taskUpdateSchema = z.object({
  status: z.enum(TASK_STATUSES).optional(),
  title: z.string().trim().min(3).max(140).optional(),
  dueDate: z.coerce.date().optional(),
});

export const leaveStatusSchema = z.enum(LEAVE_STATUSES);
