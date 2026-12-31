import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "deal8_admin_session";
export const RUES_PRIME_COOKIE_NAME = "deal8_rues_prime_session";

const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RUES_PRIME_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function getAdminPin(): string {
  return process.env.ADMIN_PIN || "8888";
}

export function getRuesPrimePin(): string {
  return process.env.RUES_PRIME_PIN || "1390";
}

function getSigningSecret(scope: "admin" | "rues_prime"): string {
  const base = process.env.SESSION_SECRET || "deal8-fallback-change-in-env";
  const pin = scope === "admin" ? getAdminPin() : getRuesPrimePin();
  // Including the PIN in key derivation automatically invalidates old sessions when PIN rotates.
  return crypto.createHash("sha256").update(`${base}:${scope}:${pin}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyPin(input: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(scope: "admin" | "rues_prime"): string {
  const ttl = scope === "admin" ? ADMIN_SESSION_TTL_MS : RUES_PRIME_SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      scope,
      exp: Date.now() + ttl,
      nonce: crypto.randomBytes(12).toString("hex"),
    })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSigningSecret(scope))
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
  scope: "admin" | "rues_prime"
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret(scope))
    .update(payload)
    .digest("base64url");

  if (!safeEqual(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      scope?: string;
      exp?: number;
    };
    return parsed.scope === scope && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token, "admin");
}

export async function isRuesPrimeAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(RUES_PRIME_COOKIE_NAME)?.value;
  return verifySessionToken(token, "rues_prime");
}
