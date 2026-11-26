import { Types } from "mongoose";
import { User } from "@/models/User";
import type {
  Department, EmployeeStatus, Role,
} from "@/lib/constants";
import type { EmployeeDTO } from "@/lib/types";

export type LeanUser = {
  _id: Types.ObjectId;
  employeeId: string;
  name: string;
  email: string;
  jobTitle: string;
  department: Department;
  status: EmployeeStatus;
  role: Role;
  manager: Types.ObjectId | null;
  startDate: Date;
  phone: string;
  location: string;
  avatarHue: number;
  salary?: number;
};

const USER_FIELDS = "employeeId name email jobTitle department status role manager startDate phone location avatarHue";

export function iso(value: Date | null | undefined): string {
  return value ? new Date(value).toISOString() : "";
}

export async function teamMemberIds(managerId: string, cap = 1000): Promise<Types.ObjectId[]> {
  const docs = await User.find({ manager: managerId })
    .select("_id")
    .limit(cap)
    .lean() as Array<{ _id: Types.ObjectId }>;
  return docs.map((doc) => doc._id);
}

export function tenureDays(startDate: Date): number {
  return Math.max(0, Math.floor((Date.now() - new Date(startDate).getTime()) / 86_400_000));
}

export async function hydrateEmployees(
  docs: LeanUser[],
  includeSalary: boolean,
): Promise<EmployeeDTO[]> {
  if (docs.length === 0) return [];
  const ids = docs.map((doc) => doc._id);
  const managerIds = [...new Set(docs.map((doc) => doc.manager?.toString()).filter(Boolean))] as string[];

  const [managers, reportCounts] = await Promise.all([
    managerIds.length
      ? User.find({ _id: { $in: managerIds } }).select("name").lean()
      : Promise.resolve([]),
    User.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { manager: { $in: ids } } },
      { $group: { _id: "$manager", count: { $sum: 1 } } },
    ]),
  ]);

  const managerNames = new Map(managers.map((m) => [(m as { _id: Types.ObjectId })._id.toString(), (m as { name: string }).name]));
  const counts = new Map(reportCounts.map((row) => [row._id.toString(), row.count]));

  return docs.map((doc) => ({
    id: doc._id.toString(),
    employeeId: doc.employeeId,
    name: doc.name,
    email: doc.email,
    jobTitle: doc.jobTitle,
    department: doc.department,
    status: doc.status,
    role: doc.role,
    managerId: doc.manager ? doc.manager.toString() : null,
    managerName: doc.manager ? (managerNames.get(doc.manager.toString()) ?? "Unknown") : "—",
    directReports: counts.get(doc._id.toString()) ?? 0,
    startDate: iso(doc.startDate),
    phone: doc.phone ?? "",
    location: doc.location ?? "",
    avatarHue: doc.avatarHue ?? 150,
    tenureDays: tenureDays(doc.startDate),
    ...(includeSalary ? { salary: doc.salary ?? 0 } : {}),
  }));
}

export async function findEmployees(
  filter: Record<string, unknown>,
  options: { skip: number; limit: number; sort?: Record<string, 1 | -1>; includeSalary?: boolean },
): Promise<{ items: EmployeeDTO[]; total: number }> {
  const select = options.includeSalary ? `${USER_FIELDS} salary` : USER_FIELDS;
  const [docs, total] = await Promise.all([
    User.find(filter).select(select).sort(options.sort ?? { name: 1 }).skip(options.skip).limit(options.limit).lean() as Promise<LeanUser[]>,
    User.countDocuments(filter),
  ]);
  return { items: await hydrateEmployees(docs, Boolean(options.includeSalary)), total };
}

export async function findEmployee(id: string, includeSalary: boolean): Promise<EmployeeDTO | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const select = includeSalary ? `${USER_FIELDS} salary` : USER_FIELDS;
  const doc = await User.findById(id).select(select).lean() as LeanUser | null;
  if (!doc) return null;
  return (await hydrateEmployees([doc], includeSalary))[0] ?? null;
}

export type OrgNode = {
  id: string;
  name: string;
  jobTitle: string;
  department: Department;
  status: EmployeeStatus;
  avatarHue: number;
  directReports: number;
  unlinked: boolean;
  children: OrgNode[];
};

export async function getOrgChart(): Promise<{ roots: OrgNode[]; total: number; unlinked: number }> {
  const docs = await User.find({ status: { $ne: "terminated" } })
    .select("name jobTitle department status manager avatarHue")
    .sort({ name: 1 })
    .lean() as unknown as Array<{
    _id: Types.ObjectId;
    name: string;
    jobTitle: string;
    department: Department;
    status: EmployeeStatus;
    avatarHue: number;
    manager: Types.ObjectId | null;
  }>;

  const byId = new Map(docs.map((doc) => [doc._id.toString(), doc]));
  const reportCounts = new Map<string, number>();
  for (const doc of docs) {
    if (doc.manager) {
      const key = doc.manager.toString();
      reportCounts.set(key, (reportCounts.get(key) ?? 0) + 1);
    }
  }

  function rootOf(start: string): string {
    let current = start;
    const seen = new Set<string>();
    while (true) {
      if (seen.has(current)) return current;
      seen.add(current);
      const node = byId.get(current);
      if (!node?.manager) return current;
      const parent = node.manager.toString();
      if (!byId.has(parent)) return current;
      current = parent;
    }
  }

  const nodes = new Map<string, OrgNode>();
  for (const doc of docs) {
    nodes.set(doc._id.toString(), {
      id: doc._id.toString(),
      name: doc.name,
      jobTitle: doc.jobTitle,
      department: doc.department,
      status: doc.status,
      avatarHue: doc.avatarHue ?? 150,
      directReports: reportCounts.get(doc._id.toString()) ?? 0,
      unlinked: Boolean(doc.manager) && rootOf(doc._id.toString()) === doc._id.toString(),
      children: [],
    });
  }

  const roots: OrgNode[] = [];
  for (const doc of docs) {
    const id = doc._id.toString();
    const node = nodes.get(id)!;
    if (rootOf(id) === id) {
      roots.push(node);
      continue;
    }
    const parentId = doc.manager!.toString();
    const parent = nodes.get(parentId);
    if (parent && parentId !== id) parent.children.push(node);
    else roots.push(node);
  }

  const sortTree = (list: OrgNode[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name));
    for (const item of list) sortTree(item.children);
  };
  sortTree(roots);

  return {
    roots,
    total: docs.length,
    unlinked: [...nodes.values()].filter((node) => node.unlinked).length,
  };
}
