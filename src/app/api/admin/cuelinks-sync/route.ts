import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import { detectCategoryFromText, detectStoreFromUrl } from "@/lib/intelligence";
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
      return NextResponse.json({ importedCount: 0, message: "No offers returned." });
    }

    const now = new Date().toISOString();
    let importedCount = 0;

    for (const offer of offers.slice(0, 15)) {
      const title = String(offer.title || "").trim();
      const targetUrl = String(offer.affiliate_url || offer.url || "").trim();
      if (!title || !targetUrl) continue;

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

      const newDeal: Deal = {
        id: `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slug: finalSlug,
        title: title.slice(0, 110),
        description:
          String(offer.description || "").trim().slice(0, 180) ||
          `Verified ${offer.store_name || store} offer imported via Cuelinks.`,
        highlights: [
          `Verified ${offer.store_name || store} offer`,
          offer.coupon_code
            ? `Use coupon code: ${offer.coupon_code}`
            : "Direct affiliate offer",
        ],
        imageUrl:
          offer.image_url ||
          "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=800&q=80",
        category,
        originalPrice: 1499,
        dealPrice: 999,
        discountPercent: calculateDiscount(1499, 999),
        priceHistory: [{ date: now.slice(0, 10), price: 999 }],
        primaryStore: store,
        primaryUrl: targetUrl,
        couponCode: offer.coupon_code || undefined,
        collections: [],
        badge: "Hot Deal",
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
    return NextResponse.json({ importedCount });
  } catch {
    return NextResponse.json(
      { error: "Failed to sync Cuelinks offers." },
      { status: 500 }
    );
  }
}
