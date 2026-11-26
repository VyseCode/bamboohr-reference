import { z } from "zod";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { LeaveBalance } from "@/models/LeaveBalance";

const schema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid employee"),
  type: z.enum(["vacation", "sick", "personal"]),
  delta: z.number().int().min(-100).max(100),
  reason: z.string().trim().min(5).max(300),
});

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  if (actor.role !== "admin") return fail("Only administrators can adjust balances", 403);
  try {
    const body = schema.parse(await readJson(request));
    await connectDB();
    if (!body.delta) return fail("Nothing to adjust", 400);
    const updated = await LeaveBalance.findOneAndUpdate(
      {
        user: body.userId,
        type: body.type,
        remaining: { $gte: -body.delta },
        used: { $lte: 1_000_000 },
      },
      { $inc: { allocated: body.delta, remaining: body.delta } },
      { returnDocument: "after" },
    ).lean();
    if (!updated) {
      return fail("Adjustment would produce a negative balance or exceed the current allocation", 400);
    }
    return ok({
      balance: {
        id: updated._id.toString(),
        userId: updated.user.toString(),
        type: updated.type,
        allocated: updated.allocated,
        used: updated.used,
        remaining: updated.remaining,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
