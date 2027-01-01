import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import {
  calculateDiscount,
  formatINR,
  slugify,
} from "@/lib/affiliate";
import {
  detectCategoryFromText,
  detectStoreFromUrl,
  extractDealFromUrl,
  normalizeProductUrl,
} from "@/lib/intelligence";
import {
  escapeHtml,
  evaluateTelegramWorthiness,
  extractFirstUrl,
  isRealProductImage,
  publishDealToTelegram,
  sendTelegramReply,
} from "@/lib/telegram";
import { isSafeHttpUrl } from "@/lib/validation";
import { Deal } from "@/lib/types";

export const dynamic = "force-dynamic";

interface TelegramUpdate {
  message?: {
    chat?: { id?: number | string };
    from?: { id?: number | string };
    text?: string;
    caption?: string;
  };
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const gotSecret = req.headers.get("x-telegram-bot-api-secret-token") || "";
    const a = Buffer.from(gotSecret);
    const b = Buffer.from(expectedSecret);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const adminChatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || "").trim();
  if (!adminChatId) {
    return NextResponse.json(
      { ok: false, error: "TELEGRAM_ADMIN_CHAT_ID is not configured." },
      { status: 503 }
    );
  }

  try {
    const update = (await req.json()) as TelegramUpdate;
    const msg = update.message;
    const chatId = msg?.chat?.id;
    const text = (msg?.text || msg?.caption || "").trim();

    if (!chatId || !text) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // Only allow the owner's private chat ID to publish deals
    if (String(chatId) !== adminChatId && String(msg?.from?.id) !== adminChatId) {
      return NextResponse.json({ ok: true, unauthorized_chat: true });
    }

    const db = readDb();
    const url = extractFirstUrl(text);
    if (!url || !isSafeHttpUrl(url)) {
      await sendTelegramReply(
        chatId,
        "Send or forward any <b>Amazon / Flipkart / Myntra / Ajio</b> product link to auto-publish on deal8.in.",
        db.settings
      );
      return NextResponse.json({ ok: true, no_url: true });
    }

    const normalizedInput = normalizeProductUrl(url);
    const duplicate = db.deals.find(
      (d) => normalizeProductUrl(d.primaryUrl) === normalizedInput
    );
    if (duplicate) {
      await sendTelegramReply(
        chatId,
        `⚠️ Already listed: <b>${escapeHtml(duplicate.title)}</b>\nhttps://deal8.in/deal/${duplicate.slug}`,
        db.settings
      );
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const draft = await extractDealFromUrl(url);

    // Optional Quick-Add fallback when a store blocks scraping (e.g., Amazon/Flipkart/EarnKaro shortlink)
    // Supports formats like:
    //   https://fktr.in/abc 799 1999 boAt Airdopes 141
    //   https://amzn.to/abc ₹999 MRP ₹2,999 Product Title
    const remainder = text.replace(url, " ").replace(/\s+/g, " ").trim();
    const numMatches = [...remainder.matchAll(/(?:₹|rs\.?\s*)?([\d,]{2,7})/gi)]
      .map((m) => Math.round(Number(m[1].replace(/,/g, ""))))
      .filter((n) => Number.isFinite(n) && n >= 49 && n < 500000);
    const manualDealPrice = numMatches[0] || 0;
    const manualOriginalPrice =
      numMatches.length >= 2 && numMatches[1] > manualDealPrice ? numMatches[1] : 0;
    const manualTitle = remainder
      .replace(/(?:mrp|price|at|now|only|deal|rs\.?|₹|:|\(|\)|-)/gi, " ")
      .replace(/[\d,]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const dealPrice =
      draft.estimatedPrice && draft.estimatedPrice > 0
        ? Math.round(draft.estimatedPrice)
        : manualDealPrice;
    if (dealPrice <= 0) {
      await sendTelegramReply(
        chatId,
        "⚠️ Store blocked auto-reading the price.\n\nJust resend like this (Quick-Add):\n<code>" +
          escapeHtml(url) +
          " 799 1999 Product Name</code>",
        db.settings
      );
      return NextResponse.json({ ok: true, skipped_no_price: true });
    }
    const store = draft.primaryStore || detectStoreFromUrl(url);
    const title = (
      (draft.title && draft.title !== `${store} Featured Product` && draft.title !== `${store} Featured Deal`
        ? draft.title
        : "") ||
      manualTitle ||
      draft.title ||
      "New Verified Deal"
    ).trim();
    const originalPrice =
      draft.estimatedOriginalPrice && draft.estimatedOriginalPrice > dealPrice
        ? Math.round(draft.estimatedOriginalPrice)
        : manualOriginalPrice > dealPrice
        ? manualOriginalPrice
        : dealPrice;
    const discountPercent = calculateDiscount(originalPrice, dealPrice);
    const category = detectCategoryFromText(title, store, {
      url,
      description: String(draft.description || ""),
    });

    let baseSlug = slugify(title);
    if (!baseSlug) baseSlug = `deal-${Date.now()}`;
    let finalSlug = baseSlug;
    let counter = 2;
    while (db.deals.some((d) => d.slug === finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const nowIso = new Date().toISOString();
    const newDeal: Deal = {
      id: `deal-tg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slug: finalSlug,
      title,
      description: String(draft.description || title).trim(),
      highlights: Array.isArray(draft.highlights) ? draft.highlights : [],
      imageUrl:
        draft.imageUrl && isRealProductImage(draft.imageUrl)
          ? draft.imageUrl
          : "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
      category,
      originalPrice,
      dealPrice,
      discountPercent,
      priceHistory: [{ date: nowIso.slice(0, 10), price: dealPrice }],
      primaryStore: store,
      primaryUrl: url,
      collections: [],
      badge: discountPercent >= 40 ? "Hot Deal" : undefined,
      status: "active",
      clicks: 0,
      reportCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.deals.unshift(newDeal);
    writeDb(db);

    const check = evaluateTelegramWorthiness(newDeal);
    let channelNote = "";
    let telegramPosted = false;

    if (check.worthy) {
      const tgPost = await publishDealToTelegram(newDeal, db.settings);
      telegramPosted = tgPost.ok;
      if (tgPost.ok) {
        newDeal.telegramPostedAt = new Date().toISOString();
        writeDb(db);
        channelNote = "✅ High-quality deal posted to your Telegram channel!";
      } else {
        channelNote = `ℹ️ Saved to site (channel post skipped: ${tgPost.error || "not configured"})`;
      }
    } else {
      channelNote = `ℹ️ Saved to website only (skipped Telegram channel: ${check.reason})`;
    }

    await sendTelegramReply(
      chatId,
      `🚀 <b>Published Live!</b>\n<b>${escapeHtml(newDeal.title)}</b>\n💰 ${formatINR(newDeal.dealPrice)}\n\n🔗 Page: https://deal8.in/deal/${newDeal.slug}\n👉 Affiliate: https://deal8.in/go/${newDeal.slug}\n\n${escapeHtml(channelNote)}`,
      db.settings
    );

    return NextResponse.json({
      ok: true,
      slug: newDeal.slug,
      telegramPosted,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Webhook error" }, { status: 500 });
  }
}
