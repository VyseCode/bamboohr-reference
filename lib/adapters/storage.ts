import { createHmac, timingSafeEqual } from "node:crypto";

export interface StoragePut {
  key: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface SignedAccess {
  url: string;
  token: string;
  expiresAt: string;
}

export interface StorageAdapter {
  put(input: StoragePut): Promise<{ key: string; version: number }>;
  signAccess(key: string, ownerId: string, ttlSeconds?: number): Promise<SignedAccess>;
  verifyAccess(key: string, ownerId: string, token: string): { valid: boolean; reason?: string };
  remove(key: string): Promise<void>;
}

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-only-secret-change-me-before-deploying",
);

function sign(payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

class SimulatedStorage implements StorageAdapter {
  async put(input: StoragePut) {
    if (!input.key || input.size < 0) throw new Error("Invalid storage object");
    return { key: input.key, version: 1 };
  }

  async signAccess(key: string, ownerId: string, ttlSeconds = 900): Promise<SignedAccess> {
    const expires = Date.now() + ttlSeconds * 1000;
    const payload = `${key}|${ownerId}|${expires}`;
    const token = `v1.${expires}.${sign(payload)}`;
    return {
      url: `/api/documents/access?key=${encodeURIComponent(key)}&owner=${encodeURIComponent(ownerId)}&token=${encodeURIComponent(token)}`,
      token,
      expiresAt: new Date(expires).toISOString(),
    };
  }

  verifyAccess(key: string, ownerId: string, token: string) {
    const parts = token.split(".");
    if (parts.length !== 3 || parts[0] !== "v1") return { valid: false, reason: "Malformed token" };
    const expires = Number(parts[1]);
    if (!Number.isFinite(expires) || expires < Date.now()) {
      return { valid: false, reason: "Expired token" };
    }
    const expected = sign(`${key}|${ownerId}|${expires}`);
    const a = Buffer.from(expected);
    const b = Buffer.from(parts[2]);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return { valid: false, reason: "Invalid signature" };
    }
    return { valid: true };
  }

  async remove(key: string) {
    void key;
    return;
  }
}

export const storage: StorageAdapter = new SimulatedStorage();
