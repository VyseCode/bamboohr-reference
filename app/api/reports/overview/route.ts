import { getActor } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { getOverview } from "@/lib/reports";

export async function GET() {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Reports are available to managers and administrators", 403);
  try {
    return ok(await getOverview());
  } catch (error) {
    return handleError(error);
  }
}
