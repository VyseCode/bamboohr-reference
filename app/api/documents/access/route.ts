import { ok, fail } from "@/lib/api";
import { storage } from "@/lib/adapters/storage";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key") ?? "";
  const token = url.searchParams.get("token") ?? "";
  const owner = url.searchParams.get("owner") ?? "";
  if (!key || !token) return fail("Missing signed access parameters", 400);
  const result = storage.verifyAccess(key, owner, token);
  if (!result.valid) return fail(result.reason ?? "Access denied", 403);
  return ok({
    granted: true,
    storageKey: key,
    note: "Simulated storage adapter — metadata only, no object bytes are stored.",
    contentDisposition: "attachment",
  });
}
