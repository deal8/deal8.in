import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = readDb();
  return NextResponse.json({ subscribers: db.subscribers || [] });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const contact = String(body?.contact || "").trim();
    const channel = body?.channel === "whatsapp" ? "whatsapp" : "email";
    const category = String(body?.category || "All Deals").trim();

    if (!contact || contact.length < 5) {
      return NextResponse.json(
        { error: "Please enter a valid email or WhatsApp number." },
        { status: 400 }
      );
    }

    const db = readDb();
    const exists = (db.subscribers || []).some(
      (s) => s.contact.toLowerCase() === contact.toLowerCase()
    );

    if (!exists) {
      db.subscribers = db.subscribers || [];
      db.subscribers.unshift({
        id: `sub-${Date.now()}`,
        contact,
        channel,
        category,
        createdAt: new Date().toISOString(),
      });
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
