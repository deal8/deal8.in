import { formatINR } from "./affiliate";
import { computeDealScore } from "./intelligence";
import { Deal, SiteSettings } from "./types";

export interface TelegramPublishResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export const TELEGRAM_MIN_DISCOUNT_PERCENT = 50;
export const TELEGRAM_MIN_DEAL_SCORE = 78;
export const TELEGRAM_MIN_PRICE_INR = 149;
export const TELEGRAM_MAX_DAILY_POSTS = 12;

const FALLBACK_IMAGE_PATTERNS = [
  "images.unsplash.com/photo-1523275335684-37898b6baf30",
  "images.unsplash.com/photo-1607082348824-0a96f2a4b9da",
  "cdn0.cuelinks.com/merchant",
  "whatsapp-thumbnail",
  "website-sharing",
  "open-graph",
  "default-og",
  "placeholder",
  "no-image",
  "noimage",
  "favicon",
  "/logo",
  "logo.",
  ".svg",
];

export function isRealProductImage(url: string | undefined): boolean {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  const lower = url.toLowerCase();
  return !FALLBACK_IMAGE_PATTERNS.some((p) => lower.includes(p));
}

export interface TelegramQualityCheck {
  worthy: boolean;
  reason?: string;
}

/**
 * Ensures ONLY high-quality, non-duplicate, real deals get posted to Telegram.
 * Lower-discount or incomplete deals can still live on the website without spamming Telegram.
 */
export function evaluateTelegramWorthiness(
  deal: Deal,
  opts?: { allowAlreadyPosted?: boolean }
): TelegramQualityCheck {
  if (deal.status !== "active") {
    return { worthy: false, reason: "Deal is not active." };
  }
  if (!opts?.allowAlreadyPosted && deal.telegramPostedAt) {
    return { worthy: false, reason: "Already posted to Telegram." };
  }
  if (!deal.dealPrice || deal.dealPrice < TELEGRAM_MIN_PRICE_INR || deal.originalPrice <= deal.dealPrice) {
    return { worthy: false, reason: `Missing real discount or price below ₹${TELEGRAM_MIN_PRICE_INR}.` };
  }
  if (!isRealProductImage(deal.imageUrl)) {
    return { worthy: false, reason: "Missing real product image." };
  }

  const score = computeDealScore(deal).score;
  const highDiscount = deal.discountPercent >= TELEGRAM_MIN_DISCOUNT_PERCENT;
  const highScore = score >= TELEGRAM_MIN_DEAL_SCORE;

  if (!highDiscount && !highScore) {
    return {
      worthy: false,
      reason: `Below Telegram bar (${deal.discountPercent}% off, score ${score}/100). Need ≥${TELEGRAM_MIN_DISCOUNT_PERCENT}% off or score ≥${TELEGRAM_MIN_DEAL_SCORE}.`,
    };
  }

  return { worthy: true };
}

export function countTelegramPostsLast24h(deals: Deal[]): number {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  let count = 0;
  for (const d of deals) {
    if (!d.telegramPostedAt) continue;
    const t = Date.parse(d.telegramPostedAt);
    if (Number.isFinite(t) && t >= cutoff) count++;
  }
  return count;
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

export function escapeHtml(text: string): string {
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

  const usePhoto = isRealProductImage(deal.imageUrl);
  const endpoint = usePhoto
    ? `https://api.telegram.org/bot${botToken}/sendPhoto`
    : `https://api.telegram.org/bot${botToken}/sendMessage`;

  const payload = usePhoto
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
      // If Telegram couldn't fetch the merchant image URL, gracefully fall back to text post
      if (usePhoto && /http url|wrong file|image|photo|webpage/i.test(tgJson.description || "")) {
        const fallbackRes = await fetch(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: caption,
              parse_mode: "HTML",
              disable_web_page_preview: false,
            }),
            signal: AbortSignal.timeout(8000),
          }
        );
        const fbJson = (await fallbackRes.json()) as { ok?: boolean; description?: string };
        if (fallbackRes.ok && fbJson.ok) return { ok: true };
      }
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
