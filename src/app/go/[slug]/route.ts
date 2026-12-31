import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { buildAffiliateUrl } from "@/lib/affiliate";
import { isMySqlConfigured, logClickMySql } from "@/lib/mysql";

function resolveTrafficSource(req: NextRequest): string {
  const srcParam =
    req.nextUrl.searchParams.get("src") ||
    req.nextUrl.searchParams.get("utm_source");
  if (srcParam) {
    return srcParam.trim().toLowerCase().slice(0, 32);
  }

  const ref = (req.headers.get("referer") || "").toLowerCase();
  if (!ref) return "direct";
  if (ref.includes("deal8.in") || ref.includes("localhost")) return "website";
  if (ref.includes("instagram.com") || ref.includes("l.instagram.com"))
    return "instagram";
  if (ref.includes("t.me") || ref.includes("telegram")) return "telegram";
  if (ref.includes("youtube.com") || ref.includes("youtu.be"))
    return "youtube";
  if (ref.includes("google.")) return "google";
  return "referral";
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const storeParam = req.nextUrl.searchParams.get("store");

  const db = readDb();
  const deal = db.deals.find((d) => d.slug === slug || d.id === slug);

  if (!deal) {
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const host =
      req.headers.get("x-forwarded-host") ||
      req.headers.get("host") ||
      "deal8.in";
    const origin = host.includes("0.0.0.0")
      ? "https://deal8.in"
      : `${proto}://${host}`;
    const res = NextResponse.redirect(`${origin}/?notice=deal-not-found`, {
      status: 302,
    });
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  const useFallback =
    storeParam === "fallback" && deal.fallbackUrl && deal.fallbackStore;

  const targetStore = useFallback ? deal.fallbackStore! : deal.primaryStore;
  const rawTargetUrl = useFallback ? deal.fallbackUrl! : deal.primaryUrl;
  const source = resolveTrafficSource(req);
  const destinationUrl = buildAffiliateUrl(
    rawTargetUrl,
    targetStore,
    db.settings,
    source
  );

  const ua = (req.headers.get("user-agent") || "").toLowerCase();
  const isBot =
    /bot|crawler|spider|slurp|googlebot|bingbot|ahrefs|semrush|yandex|baidu/i.test(
      ua
    );

  if (!isBot) {
    const clickId = `clk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const referrer = req.headers.get("referer") || "direct";

    if (isMySqlConfigured()) {
      try {
        await logClickMySql({
          id: clickId,
          dealId: deal.id,
          dealTitle: deal.title,
          store: targetStore,
          source,
          referrer,
        });
      } catch {
        // Fallback to JSON below if MySQL is temporarily unavailable
        deal.clicks = (deal.clicks || 0) + 1;
        db.clicks.unshift({
          id: clickId,
          dealId: deal.id,
          dealTitle: deal.title,
          store: targetStore,
          source,
          timestamp: new Date().toISOString(),
          referrer,
        });
        if (db.clicks.length > 500) {
          db.clicks = db.clicks.slice(0, 500);
        }
        writeDb(db);
      }
    } else {
      deal.clicks = (deal.clicks || 0) + 1;
      db.clicks.unshift({
        id: clickId,
        dealId: deal.id,
        dealTitle: deal.title,
        store: targetStore,
        source,
        timestamp: new Date().toISOString(),
        referrer,
      });
      if (db.clicks.length > 500) {
        db.clicks = db.clicks.slice(0, 500);
      }
      writeDb(db);
    }
  }

  const response = NextResponse.redirect(destinationUrl, { status: 302 });
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
