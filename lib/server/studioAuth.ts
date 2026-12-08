/**
 * The studio lock. Only someone who knows STUDIO_PASSWORD (set in .env.local) can open /studio.
 * After signing in, the browser keeps a cookie holding a fingerprint of the password, never the password itself.
 */
import { createHash, timingSafeEqual } from "node:crypto";

export const STUDIO_COOKIE = "bw_studio";

export function studioPassword(): string | null {
  const p = process.env.STUDIO_PASSWORD?.trim();
  return p ? p : null;
}

/** What the cookie must contain. Changing the password signs everyone out. */
export function studioToken(password: string): string {
  return createHash("sha256").update(`books-world-studio:${password}`).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function isStudioToken(value: string | undefined): boolean {
  const password = studioPassword();
  if (!password || !value) return false;
  return safeEqual(value, studioToken(password));
}
