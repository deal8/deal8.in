import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: { action?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const action = body?.action;
  if (action !== "resolve" && action !== "expire_deal") {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const db = readDb();
  const report = db.reports.find((r) => r.id === id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  report.resolved = true;
  if (action === "expire_deal") {
    const deal = db.deals.find((d) => d.id === report.dealId);
    if (deal) {
      deal.status = "expired";
      deal.updatedAt = new Date().toISOString();
    }
  }

  writeDb(db);
  return NextResponse.json({ report });
}
