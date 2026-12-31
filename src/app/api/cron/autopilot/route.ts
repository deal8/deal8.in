import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import { detectCategoryFromText, detectStoreFromUrl } from "@/lib/intelligence";
import { publishDealToTelegram } from "@/lib/telegram";
import { isSafeHttpUrl } from "@/lib/validation";
import { Deal } from "@/lib/types";

export const dynamic = "force-dynamic";

interface CuelinksOffer {
  id?: string | number;
  title?: string;
  description?: string;
  url?: string;
  affiliate_url?: string;
  image_url?: string;
  coupon_code?: string;
  store_name?: string;
}

const DEFAULT_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=800&q=80";

async function runAutopilot(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const querySecret = req.nextUrl.searchParams.get("secret");
  const isCronAuth =
    Boolean(cronSecret) &&
    (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret);
  const isAdmin = await isAdminAuthenticated();

  if (!isAdmin && !isCronAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expireDays = Math.min(
    90,
    Math.max(1, Number(req.nextUrl.searchParams.get("expireDays") || 10))
  );
  const maxImport = Math.min(
    20,
    Math.max(0, Number(req.nextUrl.searchParams.get("limit") || 10))
  );
  const maxTgPosts = Math.min(
    5,
    Math.max(0, Number(req.nextUrl.searchParams.get("tgLimit") || 3))
  );

  const db = readDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const expireCutoffMs = now.getTime() - expireDays * 24 * 60 * 60 * 1000;

  // 1) Auto-expire stale active deals
  let expiredCount = 0;
  for (const deal of db.deals) {
    if (deal.status === "active") {
      const updatedMs = Date.parse(deal.updatedAt || deal.createdAt);
      if (Number.isFinite(updatedMs) && updatedMs < expireCutoffMs) {
        deal.status = "expired";
        deal.updatedAt = nowIso;
        expiredCount++;
      }
    }
  }

  // 2) Auto-import fresh offers from Cuelinks API (if configured)
  const apiKey = db.settings.cuelinksApiKey || process.env.CUELINKS_API_KEY || "";
  const newlyImported: Deal[] = [];
  let cuelinksStatus: string = apiKey ? "ok" : "skipped_no_api_key";

  if (apiKey && maxImport > 0) {
    try {
      const res = await fetch(
        `https://www.cuelinks.com/api/v2/offers.json?per_page=${Math.max(15, maxImport)}`,
        {
          headers: {
            Authorization: `Token token="${apiKey}"`,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(8000),
        }
      );

      if (!res.ok) {
        cuelinksStatus = `error_http_${res.status}`;
      } else {
        const json = await res.json();
        const offers: CuelinksOffer[] = json?.offers || json?.data || [];

        for (const offer of offers) {
          if (newlyImported.length >= maxImport) break;
          const title = String(offer.title || "").trim();
          const targetUrl = String(offer.affiliate_url || offer.url || "").trim();
          if (!title || !targetUrl || !isSafeHttpUrl(targetUrl)) continue;

          const exists = db.deals.some(
            (d) =>
              d.primaryUrl === targetUrl ||
              d.title.toLowerCase() === title.toLowerCase()
          );
          if (exists) continue;

          const baseSlug = slugify(title) || `offer-${Date.now()}`;
          let finalSlug = baseSlug;
          let counter = 2;
          while (db.deals.some((d) => d.slug === finalSlug)) {
            finalSlug = `${baseSlug}-${counter++}`;
          }

          const store = detectStoreFromUrl(targetUrl);
          const category = detectCategoryFromText(
            `${title} ${offer.description || ""}`
          );
          const img = String(offer.image_url || "").trim();

          const newDeal: Deal = {
            id: `deal-ap-${Date.now()}-${newlyImported.length}`,
            slug: finalSlug,
            title: title.slice(0, 140),
            description: String(offer.description || title).trim().slice(0, 280),
            highlights: [],
            imageUrl: img && isSafeHttpUrl(img) ? img : DEFAULT_FALLBACK_IMG,
            category,
            originalPrice: 1999,
            dealPrice: 999,
            discountPercent: calculateDiscount(1999, 999),
            priceHistory: [{ date: nowIso.slice(0, 10), price: 999 }],
            primaryStore: store,
            primaryUrl: targetUrl,
            couponCode: offer.coupon_code
              ? String(offer.coupon_code).trim()
              : undefined,
            collections: [],
            badge: "Hot Deal",
            status: "active",
            clicks: 0,
            reportCount: 0,
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          db.deals.unshift(newDeal);
          newlyImported.push(newDeal);
        }
      }
    } catch {
      cuelinksStatus = "error_network";
    }
  }

  if (expiredCount > 0 || newlyImported.length > 0) {
    writeDb(db);
  }

  // 3) Auto-post newly imported deals to Telegram (capped to avoid spam)
  let telegramPosted = 0;
  for (const deal of newlyImported.slice(0, maxTgPosts)) {
    const tg = await publishDealToTelegram(deal, db.settings);
    if (tg.ok) telegramPosted++;
  }

  return NextResponse.json({
    ok: true,
    timestamp: nowIso,
    cuelinksStatus,
    importedCount: newlyImported.length,
    telegramPosted,
    expiredCount,
    totalActiveDeals: db.deals.filter((d) => d.status === "active").length,
  });
}

export async function GET(req: NextRequest) {
  return runAutopilot(req);
}

export async function POST(req: NextRequest) {
  return runAutopilot(req);
}
