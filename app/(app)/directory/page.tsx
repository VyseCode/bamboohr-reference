import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { findEmployees } from "@/lib/queries";
import { paginated } from "@/lib/api";
import { DirectoryView } from "@/components/DirectoryView";
import { DEPARTMENTS, EMPLOYEE_STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<Params> }) {
  const actor = await getActor();
  const raw = await searchParams;
  const q = one(raw.q).slice(0, 120);
  const department = one(raw.department);
  const status = one(raw.status);
  const sort = one(raw.sort) || "name";
  const page = Math.max(1, Number(one(raw.page)) || 1);
  const limit = 10;

  const filter: Record<string, unknown> = {};
  if (q) filter.$text = { $search: q };
  if (DEPARTMENTS.includes(department as (typeof DEPARTMENTS)[number])) filter.department = department;
  if (EMPLOYEE_STATUSES.includes(status as (typeof EMPLOYEE_STATUSES)[number])) filter.status = status;
  else if (actor?.role !== "admin") filter.status = { $ne: "terminated" };
  const sortSpec: Record<string, 1 | -1> = sort === "recent" ? { createdAt: -1 as const } : sort === "tenure" ? { startDate: 1 as const } : { name: 1 as const };

  await connectDB();
  const result = await findEmployees(filter, { skip: (page - 1) * limit, limit, sort: sortSpec });
  return (
    <DirectoryView
      initial={paginated(result.items, result.total, page, limit)}
      query={{ q, department, status, sort, page }}
      isAdmin={actor?.role === "admin"}
    />
  );
}
