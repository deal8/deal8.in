import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { buildAffiliateUrl } from "@/lib/affiliate";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const storeParam = req.nextUrl.searchParams.get("store");

  const db = readDb();
  const deal = db.deals.find((d) => d.slug === slug || d.id === slug);

  if (!deal) {
    return NextResponse.redirect(new URL("/?notice=deal-not-found", req.url));
  }

  const useFallback =
    storeParam === "fallback" && deal.fallbackUrl && deal.fallbackStore;

  const targetStore = useFallback ? deal.fallbackStore! : deal.primaryStore;
  const rawTargetUrl = useFallback ? deal.fallbackUrl! : deal.primaryUrl;
  const destinationUrl = buildAffiliateUrl(
    rawTargetUrl,
    targetStore,
    db.settings
  );

  // Log click atomically
  deal.clicks = (deal.clicks || 0) + 1;
  db.clicks.unshift({
    id: `clk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dealId: deal.id,
    dealTitle: deal.title,
    store: targetStore,
    timestamp: new Date().toISOString(),
    referrer: req.headers.get("referer") || "direct",
  });
  // Keep latest 500 click logs
  if (db.clicks.length > 500) {
    db.clicks = db.clicks.slice(0, 500);
  }
  writeDb(db);

  return NextResponse.redirect(destinationUrl, { status: 302 });
}
