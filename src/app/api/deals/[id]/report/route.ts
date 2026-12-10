import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { DealReport } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const reason: DealReport["reason"] = body.reason || "Expired";

  const db = readDb();
  const deal = db.deals.find((d) => d.id === id);

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  deal.reportCount = (deal.reportCount || 0) + 1;
  db.reports.unshift({
    id: `rep-${Date.now()}`,
    dealId: deal.id,
    dealTitle: deal.title,
    reason,
    timestamp: new Date().toISOString(),
    resolved: false,
  });

  writeDb(db);
  return NextResponse.json({ success: true });
}
