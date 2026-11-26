import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { LeaveBalance } from "@/models/LeaveBalance";
import { LeaveRequest } from "@/models/LeaveRequest";
import { hydrateRequests, type LeanRequest } from "@/lib/leave";

type Ctx = RouteContext<"/api/leave/requests/[id]/cancel">;

export async function POST(_request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid request id", 400);
  try {
    await connectDB();
    const doc = await LeaveRequest.findById(id).lean();
    if (!doc) return fail("Leave request not found", 404);
    const isOwner = doc.user.toString() === actor.id;
    if (!isOwner && actor.role !== "admin") return fail("You can only cancel your own requests", 403);
    if (!["pending", "approved"].includes(doc.status)) return fail("This request can no longer be cancelled", 409);

    if (doc.status === "approved") {
      const restored = await LeaveBalance.findOneAndUpdate(
        { user: doc.user, type: doc.type },
        { $inc: { used: -doc.days, remaining: doc.days } },
        { returnDocument: "after" },
      ).lean();
      if (!restored) return fail("Balance record missing; cancellation blocked", 409);
      const updated = await LeaveRequest.updateOne({ _id: id, status: "approved" }, { $set: { status: "cancelled" } });
      if (updated.matchedCount === 0) {
        await LeaveBalance.updateOne({ user: doc.user, type: doc.type }, { $inc: { used: doc.days, remaining: -doc.days } });
        return fail("Request status changed while cancelling. Try again.", 409);
      }
    } else {
      const updated = await LeaveRequest.updateOne({ _id: id, status: "pending" }, { $set: { status: "cancelled" } });
      if (updated.matchedCount === 0) return fail("Request is no longer pending", 409);
    }
    const result = await LeaveRequest.findById(id).select("-idempotencyKey").lean();
    return ok({ request: (await hydrateRequests([result as unknown as LeanRequest]))[0] });
  } catch (error) {
    return handleError(error);
  }
}
