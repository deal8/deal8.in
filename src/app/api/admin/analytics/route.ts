import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const activeDeals = db.deals.filter((d) => d.status === "active").length;
  const expiredDeals = db.deals.filter((d) => d.status === "expired").length;
  const outOfStockDeals = db.deals.filter(
    (d) => d.status === "out_of_stock"
  ).length;

  const totalClicks = db.deals.reduce((sum, d) => sum + (d.clicks || 0), 0);

  const storeClicks: Record<string, number> = {};
  for (const deal of db.deals) {
    storeClicks[deal.primaryStore] =
      (storeClicks[deal.primaryStore] || 0) + (deal.clicks || 0);
  }

  const sourceClicks: Record<string, number> = {};
  for (const click of db.clicks) {
    const src = click.source || "website";
    sourceClicks[src] = (sourceClicks[src] || 0) + 1;
  }

  const topDeals = [...db.deals]
    .sort((a, b) => (b.clicks || 0) - (a.clicks || 0))
    .slice(0, 5);

  const openReports = db.reports.filter((r) => !r.resolved);

  return NextResponse.json({
    summary: {
      totalDeals: db.deals.length,
      activeDeals,
      expiredDeals,
      outOfStockDeals,
      totalClicks,
      openReportsCount: openReports.length,
    },
    storeClicks,
    sourceClicks,
    topDeals,
    recentClicks: db.clicks.slice(0, 20),
    reports: db.reports.slice(0, 50),
  });
}
