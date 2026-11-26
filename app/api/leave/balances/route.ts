import { Types } from "mongoose";
import { getActor } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { balancesFor } from "@/lib/leave";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  const requested = new URL(request.url).searchParams.get("userId");
  const target = requested && requested !== actor.id ? requested : actor.id;
  if (target !== actor.id && actor.role === "employee") {
    return fail("You can only view your own balances", 403);
  }
  try {
    await connectDB();
    if (target !== actor.id) {
      if (!Types.ObjectId.isValid(target)) return fail("Invalid employee", 400);
      const user = await User.findById(target).select("manager").lean() as { manager: Types.ObjectId | null } | null;
      if (!user) return fail("Employee not found", 404);
      if (actor.role !== "admin" && user.manager?.toString() !== actor.id) {
        return fail("You can only view balances for your direct reports", 403);
      }
    }
    return ok({ userId: target, balances: await balancesFor(target) });
  } catch (error) {
    return handleError(error);
  }
}
