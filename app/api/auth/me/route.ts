import { getActor } from "@/lib/auth";
import { ok } from "@/lib/api";

export async function GET() {
  const actor = await getActor();
  return ok({ user: actor });
}
