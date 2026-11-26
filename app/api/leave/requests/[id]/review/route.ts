import { Types } from "mongoose";
import { z } from "zod";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { LeaveBalance } from "@/models/LeaveBalance";
import { LeaveRequest } from "@/models/LeaveRequest";
import { User } from "@/models/User";
import { reviewDecisionSchema } from "@/lib/schemas";
import { hasOverlap, hydrateRequests, type LeanRequest } from "@/lib/leave";
import { mailer } from "@/lib/adapters/mailer";

type Ctx = RouteContext<"/api/leave/requests/[id]/review">;

export async function POST(request: Request, ctx: Ctx) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role === "employee") return fail("Only managers and administrators can review leave", 403);
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return fail("Invalid request id", 400);
  try {
    const body: z.infer<typeof reviewDecisionSchema> = reviewDecisionSchema.parse(await readJson(request));
    await connectDB();
    const doc = await LeaveRequest.findById(id).lean();
    if (!doc) return fail("Leave request not found", 404);
    if (doc.user.toString() === actor.id) return fail("You cannot review your own leave request", 403);
    const owner = await User.findById(doc.user).select("manager email name").lean() as { manager: Types.ObjectId | null; email: string; name: string } | null;
    if (!owner) return fail("Employee not found", 404);
    if (actor.role !== "admin" && owner.manager?.toString() !== actor.id) {
      return fail("You can only review requests from your direct reports", 403);
    }
    if (doc.status !== "pending") return fail("Only pending requests can be reviewed", 409);

    if (body.decision === "approve") {
      if (await hasOverlap(doc.user.toString(), doc.startDate, doc.endDate, id)) {
        return fail("This request overlaps an approved or pending request", 409);
      }
      const balance = await LeaveBalance.findOneAndUpdate(
        { user: doc.user, type: doc.type, remaining: { $gte: doc.days } },
        { $inc: { used: doc.days, remaining: -doc.days } },
        { returnDocument: "after" },
      ).lean();
      if (!balance) return fail("Insufficient leave balance to approve this request", 400);
      const updated = await LeaveRequest.updateOne(
        { _id: id, status: "pending" },
        { $set: { status: "approved", reviewedBy: new Types.ObjectId(actor.id), reviewedAt: new Date(), reviewNote: body.note } },
      );
      if (updated.matchedCount === 0) {
        await LeaveBalance.updateOne(
          { user: doc.user, type: doc.type },
          { $inc: { used: -doc.days, remaining: doc.days } },
        );
        return fail("Request status changed while reviewing. Try again.", 409);
      }
    } else {
      const updated = await LeaveRequest.updateOne(
        { _id: id, status: "pending" },
        { $set: { status: "rejected", reviewedBy: new Types.ObjectId(actor.id), reviewedAt: new Date(), reviewNote: body.note } },
      );
      if (updated.matchedCount === 0) return fail("Request is no longer pending", 409);
    }

    if (owner) {
      void mailer.send({
        to: owner.email,
        subject: `Leave request ${body.decision === "approve" ? "approved" : "rejected"}`,
        body: `Hello ${owner.name}, your ${doc.type} request was ${body.decision === "approve" ? "approved" : "rejected"}.${body.note ? ` Note: ${body.note}` : ""}`,
      });
    }
    const result = await LeaveRequest.findById(id).select("-idempotencyKey").lean();
    return ok({ request: (await hydrateRequests([result as unknown as LeanRequest]))[0] });
  } catch (error) {
    return handleError(error);
  }
}
