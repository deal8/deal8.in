import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { formatINR } from "@/lib/affiliate";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const dealId = String(body?.dealId || "").trim();
    const db = readDb();

    const botToken =
      db.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "";
    const chatId =
      db.settings.telegramChatId || process.env.TELEGRAM_CHAT_ID || "";

    if (!botToken || !chatId) {
      return NextResponse.json(
        {
          error:
            "Configure Telegram Bot Token & Channel Chat ID in Affiliate Settings first.",
        },
        { status: 400 }
      );
    }

    const deal = db.deals.find((d) => d.id === dealId);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const goUrl = `https://deal8.in/go/${deal.slug}`;
    const pageUrl = `https://deal8.in/deal/${deal.slug}`;
    const couponLine = deal.couponCode
      ? `\n🎟️ Coupon: <code>${deal.couponCode}</code>`
      : "";

    const caption = `🔥 <b>${deal.title}</b>

💰 Deal Price: <b>${formatINR(deal.dealPrice)}</b> (MRP <s>${formatINR(deal.originalPrice)}</s> • <b>${deal.discountPercent}% OFF</b>)
🏪 Store: ${deal.primaryStore}${couponLine}

👉 <a href="${goUrl}">Grab Deal Now</a> • <a href="${pageUrl}">Price History</a>`;

    const endpoint = deal.imageUrl
      ? `https://api.telegram.org/bot${botToken}/sendPhoto`
      : `https://api.telegram.org/bot${botToken}/sendMessage`;

    const payload = deal.imageUrl
      ? {
          chat_id: chatId,
          photo: deal.imageUrl,
          caption,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[{ text: "🔥 Grab Deal", url: goUrl }]],
          },
        }
      : {
          chat_id: chatId,
          text: caption,
          parse_mode: "HTML",
          disable_web_page_preview: false,
        };

    const tgRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const tgJson = await tgRes.json();
    if (!tgRes.ok || !tgJson.ok) {
      return NextResponse.json(
        { error: tgJson.description || "Telegram API rejected the post." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to post to Telegram." },
      { status: 500 }
    );
  }
}
