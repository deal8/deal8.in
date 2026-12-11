import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { extractDealFromUrl } from "@/lib/intelligence";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import { Deal } from "@/lib/types";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawLines = String(body?.urls || "")
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s))
      .slice(0, 10);

    if (rawLines.length === 0) {
      return NextResponse.json(
        { error: "Paste at least one valid http/https URL." },
        { status: 400 }
      );
    }

    const db = readDb();
    const createdDeals: Deal[] = [];
    const now = new Date().toISOString();

    for (const url of rawLines) {
      const draft = await extractDealFromUrl(url);
      const baseSlug = slugify(draft.title) || `deal-${Date.now()}`;
      let finalSlug = baseSlug;
      let counter = 2;
      while (db.deals.some((d) => d.slug === finalSlug)) {
        finalSlug = `${baseSlug}-${counter++}`;
      }

      const dealPrice = draft.estimatedPrice || 999;
      const originalPrice = Math.round(dealPrice * 1.4);

      const newDeal: Deal = {
        id: `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slug: finalSlug,
        title: draft.title,
        description: draft.description,
        highlights: draft.highlights,
        imageUrl:
          draft.imageUrl ||
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
        category: draft.category,
        originalPrice,
        dealPrice,
        discountPercent: calculateDiscount(originalPrice, dealPrice),
        priceHistory: [{ date: now.slice(0, 10), price: dealPrice }],
        primaryStore: draft.primaryStore,
        primaryUrl: url,
        collections: [],
        badge: "Hot Deal",
        status: "active",
        clicks: 0,
        reportCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      db.deals.unshift(newDeal);
      createdDeals.push(newDeal);
    }

    writeDb(db);
    return NextResponse.json({
      importedCount: createdDeals.length,
      deals: createdDeals,
    });
  } catch {
    return NextResponse.json(
      { error: "Bulk import failed." },
      { status: 500 }
    );
  }
}
