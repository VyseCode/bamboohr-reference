import { getActor } from "@/lib/auth";
import { fail, handleError, ok, paginated, paginationFrom } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { findEmployees } from "@/lib/queries";

type Ctx = RouteContext<"/api/employees/[id]/reports">;

export async function GET(request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Reports are available to managers and administrators", 403);
  const { id } = await ctx.params;
  if (actor.role === "manager" && id !== actor.id) return fail("You can only view your own team", 403);
  const { page, limit, skip } = paginationFrom(new URL(request.url).searchParams);
  try {
    await connectDB();
    const result = await findEmployees({ manager: id, status: { $ne: "terminated" } }, { skip, limit });
    return ok(paginated(result.items, result.total, page, limit));
  } catch (error) {
    return handleError(error);
  }
}
