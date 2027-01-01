import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import {
  detectCategoryFromText,
  detectStoreFromUrl,
  extractDealFromUrl,
  isLikelyProductUrl,
  normalizeProductUrl,
} from "@/lib/intelligence";
import { isRealProductImage } from "@/lib/telegram";
import { isSafeHttpUrl } from "@/lib/validation";
import { Deal } from "@/lib/types";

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

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = readDb();
    const body = await req.json().catch(() => ({}));
    const apiKey =
      body?.apiKey ||
      db.settings.cuelinksApiKey ||
      process.env.CUELINKS_API_KEY ||
      "";

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Add your Cuelinks API Key in Affiliate Settings first (or use Bulk Import URLs).",
        },
        { status: 400 }
      );
    }

    const res = await fetch(
      "https://www.cuelinks.com/api/v2/offers.json?per_page=15",
      {
        headers: {
          Authorization: `Token token="${apiKey}"`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Cuelinks API returned ${res.status}. Check your API Key.` },
        { status: 400 }
      );
    }

    const json = await res.json();
    const offers: CuelinksOffer[] = json?.offers || json?.data || [];
    if (!Array.isArray(offers) || offers.length === 0) {
      return NextResponse.json({
        importedCount: 0,
        skippedIncomplete: 0,
        message: "No offers returned.",
      });
    }

    const now = new Date().toISOString();
    let importedCount = 0;
    let skippedIncomplete = 0;

    for (const offer of offers.slice(0, 12)) {
      const rawTitle = String(offer.title || "").trim();
      const targetUrl = String(offer.affiliate_url || offer.url || "").trim();
      const sourceUrl = String(offer.url || targetUrl).trim();
      if (!rawTitle || !targetUrl || !isSafeHttpUrl(targetUrl)) continue;

      if (!isLikelyProductUrl(sourceUrl)) {
        skippedIncomplete++;
        continue;
      }

      const normTarget = normalizeProductUrl(targetUrl);
      const exists = db.deals.some(
        (d) =>
          normalizeProductUrl(d.primaryUrl) === normTarget ||
          d.title.toLowerCase() === rawTitle.toLowerCase()
      );
      if (exists) continue;

      const draft = isSafeHttpUrl(sourceUrl)
        ? await extractDealFromUrl(sourceUrl)
        : null;

      const offerImg = String(offer.image_url || "").trim();
      const bestImage =
        (draft?.imageUrl && isRealProductImage(draft.imageUrl) && draft.imageUrl) ||
        (isRealProductImage(offerImg) ? offerImg : "");

      const dealPrice =
        draft?.estimatedPrice && draft.estimatedPrice > 0
          ? Math.round(draft.estimatedPrice)
          : 0;
      const originalPrice =
        draft?.estimatedOriginalPrice && draft.estimatedOriginalPrice > dealPrice
          ? Math.round(draft.estimatedOriginalPrice)
          : dealPrice;

      const hasCoupon = Boolean(offer.coupon_code && String(offer.coupon_code).trim());
      const discountPercent = calculateDiscount(originalPrice, dealPrice);

      // Never import store logos, fake prices, or weak (<15% off) deals without coupon
      if (!bestImage || dealPrice <= 0 || (discountPercent < 15 && !hasCoupon)) {
        skippedIncomplete++;
        continue;
      }

      const title = (draft?.title || rawTitle).slice(0, 110);
      const baseSlug = slugify(title) || `offer-${Date.now()}`;
      let finalSlug = baseSlug;
      let counter = 2;
      while (db.deals.some((d) => d.slug === finalSlug)) {
        finalSlug = `${baseSlug}-${counter++}`;
      }

      const store = detectStoreFromUrl(sourceUrl || targetUrl);
      const category = detectCategoryFromText(title, store, {
        url: sourceUrl || targetUrl,
        description: String(offer.description || draft?.description || ""),
        storeName: String(offer.store_name || ""),
      });

      const newDeal: Deal = {
        id: `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slug: finalSlug,
        title,
        description:
          String(draft?.description || offer.description || "")
            .trim()
            .slice(0, 180) ||
          `Verified ${offer.store_name || store} offer imported via Cuelinks.`,
        highlights:
          draft?.highlights?.length
            ? draft.highlights
            : [
                `Verified ${offer.store_name || store} offer`,
                offer.coupon_code
                  ? `Use coupon code: ${offer.coupon_code}`
                  : "Direct affiliate offer",
              ],
        imageUrl: bestImage,
        category,
        originalPrice,
        dealPrice,
        discountPercent,
        priceHistory: [{ date: now.slice(0, 10), price: dealPrice }],
        primaryStore: store,
        primaryUrl: targetUrl,
        couponCode: offer.coupon_code || undefined,
        collections: [],
        badge: discountPercent >= 40 ? "Hot Deal" : undefined,
        status: "active",
        clicks: 0,
        reportCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      db.deals.unshift(newDeal);
      importedCount++;
    }

    if (importedCount > 0) writeDb(db);
    return NextResponse.json({ importedCount, skippedIncomplete });
  } catch {
    return NextResponse.json(
      { error: "Failed to sync Cuelinks offers." },
      { status: 500 }
    );
  }
}
