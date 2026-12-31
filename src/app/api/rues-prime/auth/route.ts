import { NextRequest, NextResponse } from "next/server";
import {
  RUES_PRIME_COOKIE_NAME,
  createSessionToken,
  getRuesPrimePin,
  isAdminAuthenticated,
  isRuesPrimeAuthenticated,
  verifyPin,
} from "@/lib/auth";

interface AttemptRecord {
  attempts: number;
  lockedUntil: number;
}

const globalForAuth = globalThis as unknown as {
  __deal8RuesPrimeAuthAttempts?: Map<string, AttemptRecord>;
};

const authAttempts =
  globalForAuth.__deal8RuesPrimeAuthAttempts || new Map<string, AttemptRecord>();
globalForAuth.__deal8RuesPrimeAuthAttempts = authAttempts;

const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ unlocked: false }, { status: 401 });
  }
  const unlocked = await isRuesPrimeAuthenticated();
  return NextResponse.json({ unlocked });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const ip = getClientIp(req);
    const now = Date.now();
    const record = authAttempts.get(ip);

    if (record && record.lockedUntil > now) {
      const minsLeft = Math.ceil((record.lockedUntil - now) / 60000);
      return NextResponse.json(
        {
          error: `Too many failed attempts. Locked for ${minsLeft} minute(s).`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const pin = String(body?.pin || "").trim();

    if (!verifyPin(pin, getRuesPrimePin())) {
      const prevAttempts =
        record && record.lockedUntil <= now ? record.attempts : 0;
      const nextAttempts = prevAttempts + 1;
      const lockedUntil =
        nextAttempts >= MAX_ATTEMPTS ? now + LOCK_DURATION_MS : 0;

      authAttempts.set(ip, { attempts: nextAttempts, lockedUntil });

      if (lockedUntil > now) {
        return NextResponse.json(
          {
            error:
              "Too many failed attempts. Rues Prime locked for 15 minutes.",
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error: `Wrong password (${MAX_ATTEMPTS - nextAttempts} attempts left).`,
        },
        { status: 401 }
      );
    }

    authAttempts.delete(ip);

    const res = NextResponse.json({ unlocked: true });
    res.cookies.set(RUES_PRIME_COOKIE_NAME, createSessionToken("rues_prime"), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ unlocked: false });
  res.cookies.delete(RUES_PRIME_COOKIE_NAME);
  return res;
}
