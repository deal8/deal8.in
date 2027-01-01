import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { isValidEmail, isValidPhone } from "@/lib/validation";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = readDb();
  return NextResponse.json({ subscribers: db.subscribers || [] });
}

const globalForSub = globalThis as unknown as {
  __deal8SubCooldowns?: Map<string, number>;
};
const subCooldowns =
  globalForSub.__deal8SubCooldowns || new Map<string, number>();
globalForSub.__deal8SubCooldowns = subCooldowns;

const SUB_COOLDOWN_MS = 10 * 1000;
const MAX_SUBSCRIBERS = 5000;

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const now = Date.now();
    if (subCooldowns.size > 2000) {
      for (const [k, ts] of subCooldowns) {
        if (now - ts > SUB_COOLDOWN_MS) subCooldowns.delete(k);
      }
    }
    const last = subCooldowns.get(ip) || 0;
    if (now - last < SUB_COOLDOWN_MS) {
      return NextResponse.json(
        { error: "Please wait a few seconds before trying again." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const contact = String(body?.contact || "").trim().slice(0, 120);
    const channel = body?.channel === "whatsapp" ? "whatsapp" : "email";
    const category = String(body?.category || "All Deals").trim().slice(0, 60);

    if (channel === "email" && !isValidEmail(contact)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (channel === "whatsapp" && !isValidPhone(contact)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-15 digit WhatsApp number." },
        { status: 400 }
      );
    }

    subCooldowns.set(ip, now);
    const db = readDb();
    const exists = (db.subscribers || []).some(
      (s) => s.contact.toLowerCase() === contact.toLowerCase()
    );

    if (!exists) {
      db.subscribers = db.subscribers || [];
      db.subscribers.unshift({
        id: `sub-${now}`,
        contact,
        channel,
        category,
        createdAt: new Date().toISOString(),
      });
      if (db.subscribers.length > MAX_SUBSCRIBERS) {
        db.subscribers = db.subscribers.slice(0, MAX_SUBSCRIBERS);
      }
      writeDb(db);
    }

    return NextResponse.json({ success: true, alreadySubscribed: exists });
  } catch {
    return NextResponse.json(
      { error: "Invalid subscription request." },
      { status: 400 }
    );
  }
}
