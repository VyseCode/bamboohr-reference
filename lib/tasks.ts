import { Types } from "mongoose";
import { User } from "@/models/User";
import { iso } from "@/lib/queries";
import type { TaskStatus } from "@/lib/constants";
import type { TaskDTO } from "@/lib/types";

export type LeanTask = {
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
};

export async function hydrateTasks(docs: LeanTask[]): Promise<TaskDTO[]> {
  if (docs.length === 0) return [];
  const ids = [...new Set([
    ...docs.map((doc) => doc.employee.toString()),
    ...docs.map((doc) => doc.assignedBy.toString()),
  ])];
  const users = await User.find({ _id: { $in: ids } }).select("name").lean() as Array<{ _id: Types.ObjectId; name: string }>;
  const names = new Map(users.map((user) => [user._id.toString(), user.name]));
  return docs.map((doc) => ({
    id: doc._id.toString(),
    employeeId: doc.employee.toString(),
    employeeName: names.get(doc.employee.toString()) ?? "Former employee",
    title: doc.title,
    description: doc.description ?? "",
    category: doc.category ?? "General",
    status: doc.status,
    dueDate: iso(doc.dueDate),
    completedAt: iso(doc.completedAt),
    assignedByName: names.get(doc.assignedBy.toString()) ?? "—",
  }));
}
