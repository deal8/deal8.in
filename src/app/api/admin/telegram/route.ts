import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { publishDealToTelegram } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const dealId = String(body?.dealId || "").trim();
    const db = readDb();

    const deal = db.deals.find((d) => d.id === dealId);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const result = await publishDealToTelegram(deal, db.settings);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Failed to post to Telegram." },
        { status: 400 }
      );
    }

    deal.telegramPostedAt = new Date().toISOString();
    const { writeDb } = await import("@/lib/db");
    writeDb(db);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to post to Telegram." },
      { status: 500 }
    );
  }
}
