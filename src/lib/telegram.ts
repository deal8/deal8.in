import { formatINR } from "./affiliate";
import { Deal, SiteSettings } from "./types";

export interface TelegramPublishResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export function getTelegramCredentials(settings?: SiteSettings): {
  botToken: string;
  chatId: string;
} {
  return {
    botToken:
      settings?.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "",
    chatId: settings?.telegramChatId || process.env.TELEGRAM_CHAT_ID || "",
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function publishDealToTelegram(
  deal: Deal,
  settings?: SiteSettings
): Promise<TelegramPublishResult> {
  const { botToken, chatId } = getTelegramCredentials(settings);
  if (!botToken || !chatId) {
    return {
      ok: false,
      skipped: true,
      error: "Telegram Bot Token or Channel Chat ID not configured.",
    };
  }

  const goUrl = `https://deal8.in/go/${deal.slug}?src=telegram`;
  const pageUrl = `https://deal8.in/deal/${deal.slug}`;
  const safeTitle = escapeHtml(deal.title);
  const couponLine = deal.couponCode
    ? `\n🎟️ Coupon: <code>${escapeHtml(deal.couponCode)}</code>`
    : "";

  const priceLine =
    deal.originalPrice > deal.dealPrice && deal.discountPercent > 0
      ? `💰 Deal Price: <b>${formatINR(deal.dealPrice)}</b> (MRP <s>${formatINR(deal.originalPrice)}</s> • <b>${deal.discountPercent}% OFF</b>)`
      : `💰 Deal Price: <b>${formatINR(deal.dealPrice)}</b>`;

  const caption = `🔥 <b>${safeTitle}</b>

${priceLine}
🏪 Store: ${escapeHtml(deal.primaryStore)}${couponLine}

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

  try {
    const tgRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });

    const tgJson = (await tgRes.json()) as { ok?: boolean; description?: string };
    if (!tgRes.ok || !tgJson.ok) {
      return {
        ok: false,
        error: tgJson.description || "Telegram API rejected the post.",
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reach Telegram API.",
    };
  }
}

export async function sendTelegramReply(
  chatId: string | number,
  text: string,
  settings?: SiteSettings
): Promise<void> {
  const { botToken } = getTelegramCredentials(settings);
  if (!botToken) return;
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    // ignore reply failure
  }
}

export function extractFirstUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>()"']+/i);
  if (!m) return null;
  return m[0].replace(/[.,;!?]+$/, "");
}
