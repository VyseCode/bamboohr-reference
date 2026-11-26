import { z } from "zod";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { findEmployees } from "@/lib/queries";
import { DEPARTMENTS, EMPLOYEE_STATUSES } from "@/lib/constants";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const filters = z.object({
  q: z.string().trim().max(120).optional(),
  department: z.enum(DEPARTMENTS).optional(),
  status: z.enum(EMPLOYEE_STATUSES).optional(),
  sort: z.enum(["name", "recent", "tenure"]).default("name"),
});

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const limitCheck = rateLimit(clientKey(request, "directory"), 200, 60_000);
  if (!limitCheck.allowed) return fail("Too many searches. Slow down a moment.", 429);
  const url = new URL(request.url);
  const parsed = filters.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    department: url.searchParams.get("department") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    sort: url.searchParams.get("sort") ?? "name",
  });
  if (!parsed.success) return fail("Invalid filters", 400);
  const { page, limit, skip } = paginationFrom(url.searchParams);
  const filter: Record<string, unknown> = {};
  if (parsed.data.q) filter.$text = { $search: parsed.data.q };
  if (parsed.data.department) filter.department = parsed.data.department;
  if (parsed.data.status) filter.status = parsed.data.status;
  else filter.status = { $ne: "terminated" };
  const sort: Record<string, 1 | -1> = parsed.data.sort === "recent" ? { createdAt: -1 as const }
    : parsed.data.sort === "tenure" ? { startDate: 1 as const }
    : { name: 1 as const };
  try {
    await connectDB();
    const result = await findEmployees(filter, { skip, limit, sort, includeSalary: false });
    return ok(paginated(result.items, result.total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}
