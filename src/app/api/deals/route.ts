import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import { queryDealsFeed } from "@/lib/feed";
import { Deal } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/validation";
import {
  evaluateTelegramWorthiness,
  publishDealToTelegram,
} from "@/lib/telegram";

export async function GET(req: NextRequest) {
  const db = readDb();
  const sp = req.nextUrl.searchParams;
  const includeAll = sp.get("all") === "1";

  if (includeAll) {
    const isAdmin = await isAdminAuthenticated();
    const deals = isAdmin
      ? db.deals
      : db.deals.filter((d) => d.status !== "expired");
    return NextResponse.json({
      deals,
      total: deals.length,
      collections: db.collections,
      settings: {
        siteName: db.settings.siteName,
        telegramChannelUrl: db.settings.telegramChannelUrl,
        whatsappChannelUrl: db.settings.whatsappChannelUrl,
        contactEmail: db.settings.contactEmail,
      },
    });
  }

  const feed = queryDealsFeed(db.deals, {
    page: Number(sp.get("page") || 1),
    limit: Number(sp.get("limit") || 12),
    store: sp.get("store") || "All",
    category: sp.get("category") || "All",
    budget: sp.get("budget") || "all",
    sort: sp.get("sort") || "newest",
    q: sp.get("q") || "",
    collection: sp.get("collection") || "",
  });

  return NextResponse.json({
    ...feed,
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

    if (!title || !primaryUrl || dealPrice <= 0 || !Number.isFinite(dealPrice)) {
      return NextResponse.json(
        { error: "Title, Primary URL, and Deal Price are required." },
        { status: 400 }
      );
    }

    if (!isSafeHttpUrl(primaryUrl)) {
      return NextResponse.json(
        { error: "Primary URL must be a valid http:// or https:// URL." },
        { status: 400 }
      );
    }

    const fallbackUrl = body.fallbackUrl ? String(body.fallbackUrl).trim() : undefined;
    if (fallbackUrl && !isSafeHttpUrl(fallbackUrl)) {
      return NextResponse.json(
        { error: "Fallback URL must be a valid http:// or https:// URL." },
        { status: 400 }
      );
    }

    const rawImageUrl = String(body.imageUrl || "").trim();
    const safeImageUrl =
      rawImageUrl && isSafeHttpUrl(rawImageUrl)
        ? rawImageUrl
        : "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";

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
      id: `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slug: finalSlug,
      title,
      description: String(body.description || "").trim(),
      highlights: Array.isArray(body.highlights)
        ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
        : [],
      imageUrl: safeImageUrl,
      category: body.category || "Tech & Gadgets",
      originalPrice: originalPrice > dealPrice ? originalPrice : dealPrice,
      dealPrice,
      discountPercent: calculateDiscount(originalPrice, dealPrice),
      priceHistory: [{ date: now.slice(0, 10), price: dealPrice }],
      primaryStore: body.primaryStore || "Amazon",
      primaryUrl,
      fallbackStore: body.fallbackStore || undefined,
      fallbackUrl,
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

    let telegramPosted = false;
    let telegramSkipReason: string | undefined;
    if (body.autoPostTelegram !== false) {
      const check = body.forceTelegram
        ? { worthy: true }
        : evaluateTelegramWorthiness(newDeal);
      if (check.worthy) {
        const tgResult = await publishDealToTelegram(newDeal, db.settings);
        telegramPosted = tgResult.ok;
        if (tgResult.ok) {
          newDeal.telegramPostedAt = new Date().toISOString();
          writeDb(db);
        } else {
          telegramSkipReason = tgResult.error;
        }
      } else {
        telegramSkipReason = check.reason;
      }
    }

    return NextResponse.json(
      { deal: newDeal, telegramPosted, telegramSkipReason },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid deal payload" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { ids?: unknown };
    const ids = Array.isArray(body?.ids)
      ? body.ids.map((id) => String(id).trim()).filter(Boolean)
      : [];

    if (ids.length === 0) {
      return NextResponse.json(
        { error: "Select at least one deal to delete." },
        { status: 400 }
      );
    }

    const idSet = new Set(ids);
    const db = readDb();
    const before = db.deals.length;
    db.deals = db.deals.filter((d) => !idSet.has(d.id));
    const deletedCount = before - db.deals.length;
    writeDb(db);

    return NextResponse.json({ ok: true, deletedCount });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete selected deals." },
      { status: 400 }
    );
  }
}
