import { getActor } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getOrgChart } from "@/lib/queries";

export async function GET() {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("The org chart is available to managers and administrators", 403);
  try {
    await connectDB();
    return ok(await getOrgChart());
  } catch (error) {
    return handleError(error);
  }
}
