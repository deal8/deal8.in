import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isValidReportReason } from "@/lib/validation";

const globalForReports = globalThis as unknown as {
  __deal8ReportCooldowns?: Map<string, number>;
};
const reportCooldowns =
  globalForReports.__deal8ReportCooldowns || new Map<string, number>();
globalForReports.__deal8ReportCooldowns = reportCooldowns;

const REPORT_COOLDOWN_MS = 60 * 1000;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const body = await req.json();
    const rawReason = body?.reason ?? "Expired";
    if (!isValidReportReason(rawReason)) {
      return NextResponse.json(
        { error: "Invalid report reason." },
        { status: 400 }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const key = `${ip}:${id}`;
    const now = Date.now();
    if (reportCooldowns.size > 2000) {
      for (const [k, ts] of reportCooldowns) {
        if (now - ts > REPORT_COOLDOWN_MS) reportCooldowns.delete(k);
      }
    }
    const last = reportCooldowns.get(key) || 0;
    if (now - last < REPORT_COOLDOWN_MS) {
      return NextResponse.json(
        { error: "Please wait a moment before reporting this deal again." },
        { status: 429 }
      );
    }

    const db = readDb();
    const deal = db.deals.find((d) => d.id === id);

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    reportCooldowns.set(key, now);
    deal.reportCount = (deal.reportCount || 0) + 1;
    db.reports.unshift({
      id: `rep-${now}`,
      dealId: deal.id,
      dealTitle: deal.title,
      reason: rawReason,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
    if (db.reports.length > 500) {
      db.reports = db.reports.slice(0, 500);
    }

    writeDb(db);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid report request." },
      { status: 400 }
    );
  }
}
