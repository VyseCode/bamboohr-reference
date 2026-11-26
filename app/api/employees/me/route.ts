import { getActor } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { selfUpdateSchema } from "@/lib/schemas";
import { findEmployee } from "@/lib/queries";

export async function GET() {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  await connectDB();
  const employee = await findEmployee(actor.id, actor.role === "admin");
  return ok({ employee });
}

export async function PATCH(request: Request) {
  const actor = await getActor();
  if (!actor) return fail("Authentication required", 401);
  try {
    const body = selfUpdateSchema.parse(await readJson(request));
    await connectDB();
    await User.updateOne({ _id: actor.id }, { $set: body });
    const employee = await findEmployee(actor.id, actor.role === "admin");
    return ok({ employee });
  } catch (error) {
    return handleError(error);
  }
}
