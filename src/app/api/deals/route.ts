import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import { Deal } from "@/lib/types";

export async function GET(req: NextRequest) {
  const db = readDb();
  const includeAll = req.nextUrl.searchParams.get("all") === "1";

  const deals = includeAll
    ? db.deals
    : db.deals.filter((d) => d.status !== "expired");

  return NextResponse.json({
    deals,
    collections: db.collections,
    settings: {
      siteName: db.settings.siteName,
      telegramChannelUrl: db.settings.telegramChannelUrl,
      whatsappChannelUrl: db.settings.whatsappChannelUrl,
      contactEmail: db.settings.contactEmail,
    },
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const primaryUrl = String(body.primaryUrl || "").trim();
    const originalPrice = Number(body.originalPrice || 0);
    const dealPrice = Number(body.dealPrice || 0);

    if (!title || !primaryUrl || dealPrice <= 0) {
      return NextResponse.json(
        { error: "Title, Primary URL, and Deal Price are required." },
        { status: 400 }
      );
    }

    const db = readDb();
    let baseSlug = slugify(body.slug || title);
    if (!baseSlug) baseSlug = `deal-${Date.now()}`;
    let finalSlug = baseSlug;
    let counter = 2;
    while (db.deals.some((d) => d.slug === finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const now = new Date().toISOString();
    const newDeal: Deal = {
      id: `deal-${Date.now()}`,
      slug: finalSlug,
      title,
      description: String(body.description || "").trim(),
      highlights: Array.isArray(body.highlights)
        ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
        : [],
      imageUrl:
        String(body.imageUrl || "").trim() ||
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
      category: body.category || "Tech & Gadgets",
      originalPrice: originalPrice > dealPrice ? originalPrice : dealPrice,
      dealPrice,
      discountPercent: calculateDiscount(originalPrice, dealPrice),
      priceHistory: [{ date: now.slice(0, 10), price: dealPrice }],
      primaryStore: body.primaryStore || "Amazon",
      primaryUrl,
      fallbackStore: body.fallbackStore || undefined,
      fallbackUrl: body.fallbackUrl ? String(body.fallbackUrl).trim() : undefined,
      couponCode: body.couponCode ? String(body.couponCode).trim() : undefined,
      collections: Array.isArray(body.collections) ? body.collections : [],
      badge: body.badge || undefined,
      status: body.status || "active",
      clicks: 0,
      reportCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    db.deals.unshift(newDeal);
    writeDb(db);

    return NextResponse.json({ deal: newDeal }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid deal payload" }, { status: 400 });
  }
}
