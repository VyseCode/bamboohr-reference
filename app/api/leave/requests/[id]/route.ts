import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { LeaveRequest } from "@/models/LeaveRequest";
import { User } from "@/models/User";
import { hydrateRequests, type LeanRequest } from "@/lib/leave";

type Ctx = RouteContext<"/api/leave/requests/[id]">;

export async function GET(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid request id", 400);
  await connectDB();
  const doc = await LeaveRequest.findById(id).select("-idempotencyKey").lean();
  if (!doc) return fail("Leave request not found", 404);
  const isOwner = doc.user.toString() === actor.id;
  try {
    await connectDB();
    const owner = await User.findById(doc.user).select("manager").lean() as { manager: Types.ObjectId | null } | null;
    const isReviewer = actor.role === "admin" || owner?.manager?.toString() === actor.id;
    if (!isOwner && !isReviewer) return fail("You cannot view this request", 403);
  } catch (error) {
    return handleError(error);
  }
  return ok({ request: (await hydrateRequests([doc as unknown as LeanRequest]))[0] });
}
