import { formatINR } from "./affiliate";
import { computeDealScore } from "./intelligence";
import { Deal, DatabaseSchema, SiteSettings } from "./types";

export interface TelegramPublishResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export const TELEGRAM_MIN_DISCOUNT_PERCENT = 50;
export const TELEGRAM_MIN_DEAL_SCORE = 78;
export const TELEGRAM_MIN_PRICE_INR = 249;
export const TELEGRAM_MIN_DEMAND_SCORE = 45;
export const TELEGRAM_MAX_DAILY_POSTS = 12;
export const TELEGRAM_QUIET_START_HOUR_IST = 23; // 11:00 PM IST
export const TELEGRAM_QUIET_END_HOUR_IST = 8; // 8:00 AM IST

/**
 * Returns true during night quiet hours (11:00 PM – 8:00 AM IST)
 * so scheduled autoposting never wakes subscribers up and causes channel mutes.
 */
export function isTelegramQuietHoursIST(now: Date = new Date()): boolean {
  const istHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(now)
  );
  const h = istHour === 24 ? 0 : istHour;
  return h >= TELEGRAM_QUIET_START_HOUR_IST || h < TELEGRAM_QUIET_END_HOUR_IST;
}

const TELEGRAM_LOW_DEMAND_PATTERN =
  /\b(phone\s*covers?|back\s*covers?|mobile\s*cases?|flip\s*covers?|tempered\s*glass|screen\s*guards?|screen\s*protectors?|camera\s*lens\s*protectors?|cable\s*ties?|cable\s*protectors?|stickers?|keychains?|key\s*rings?|lanyards?|bookmarks?|brooch(?:es)?|safety\s*pins?|hair\s*clips?|bobby\s*pins?|scrunchies?|rubber\s*bands?|handkerchiefs?|napkins?|tissues?|cotton\s*buds|toothpicks?|ear\s*picks?|loofahs?|scrubbers?|sponges?|wipers?|brooms?|dustpans?|trash\s*bags?|garbage\s*bags?|clothespins?|adhesive\s*hooks?|wall\s*hooks?|fridge\s*magnets?|duct\s*tape|refills?|replacement\s*parts?|spare\s*parts?|zipper\s*bags?|pouches?|needles?|threads?)\b/i;

const HIGH_DEMAND_BRAND_PATTERN =
  /\b(apple|iphone|macbook|ipad|samsung|oneplus|sony|jbl|bose|marshall|sennheiser|boat|boAt|noise|boult|realme|redmi|xiaomi|poco|iqoo|motorola|nothing|anker|ugreen|portronics|ambrane|logitech|razer|hyperx|hp|dell|lenovo|asus|acer|sandisk|kingston|crucial|nike|adidas|puma|reebok|asics|new\s*balance|skechers|campus|red\s*tape|woodland|bata|crocs|levi'?s|zara|uniqlo|h&m|allen\s*solly|van\s*heusen|peter\s*england|us\s*polo|rare\s*rabbit|snitch|bewakoof|souled\s*store|damensch|jockey|titan|fastrack|casio|g-?shock|fossil|timex|minimalist|cetaphil|derma\s*co|dot\s*&?\s*key|plum|nivea|neutrogena|loreal|maybelline|lakme|philips|bella\s*vita|beardo|ustraa|muscleblaze|optimum\s*nutrition|myprotein|boldfit|milton|prestige|hawkins|agaro|bajaj|havells|atomberg|wakefit|mokobara|american\s*tourister|skybags)\b/i;

const HIGH_DEMAND_PRODUCT_PATTERN =
  /\b(earbud|earbuds|tws|airpods|headphone|headphones|speaker|soundbar|neckband|smart\s*watch|smartwatch|power\s*bank|powerbank|gan\s*charger|fast\s*charger|keyboard|mouse|monitor|laptop|tablet|smartphone|5g\s*phone|ssd|router|camera|projector|trimmer|shaver|perfume|edp|eau\s*de\s*parfum|sneaker|sneakers|running\s*shoe|shoes|jacket|hoodie|sweatshirt|jeans|shirt|t-?shirt|kurta|analog\s*watch|watch|backpack|trolley|luggage|air\s*fryer|electric\s*kettle|mixer\s*grinder|whey|protein|creatine|dumbbell|sunscreen|serum|moisturizer|face\s*wash)\b/i;

/**
 * Scores how high-demand & click-worthy a product is for Indian Telegram deal channels.
 * Higher = better known brand/store + sought-after product type + real savings.
 */
export function computeTelegramDemandScore(deal: Deal): number {
  const hay = `${deal.title} ${deal.primaryUrl}`.toLowerCase();
  let score = 0;

  // Major Indian marketplaces convert far better than random unknown D2C stores
  if (
    deal.primaryStore === "Amazon" ||
    deal.primaryStore === "Flipkart" ||
    deal.primaryStore === "Myntra" ||
    deal.primaryStore === "Ajio" ||
    deal.primaryStore === "Nykaa"
  ) {
    score += 25;
  } else {
    score += 5;
  }

  if (HIGH_DEMAND_BRAND_PATTERN.test(hay)) score += 25;
  if (HIGH_DEMAND_PRODUCT_PATTERN.test(hay)) score += 20;

  if (deal.discountPercent >= 60) score += 20;
  else if (deal.discountPercent >= 50) score += 15;
  else if (deal.discountPercent >= 40) score += 10;

  const savings = Math.max(0, deal.originalPrice - deal.dealPrice);
  if (savings >= 1000) score += 12;
  else if (savings >= 500) score += 8;

  if (deal.dealPrice >= 399 && deal.dealPrice <= 4999) score += 8;
  else if (deal.dealPrice < TELEGRAM_MIN_PRICE_INR) score -= 20;

  return Math.max(0, Math.min(100, score));
}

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
  demandScore?: number;
  reason?: string;
}

/**
 * Ensures ONLY high-demand, trusted, big-discount, non-duplicate deals get posted to Telegram.
 * Low-demand filler items can still live on the website without wasting the 12/day Telegram slots.
 */
export function evaluateTelegramWorthiness(
  deal: Deal,
  opts?: { allowAlreadyPosted?: boolean; isNicheChannel?: boolean }
): TelegramQualityCheck {
  if (deal.status !== "active") {
    return { worthy: false, reason: "Deal is not active." };
  }
  if (!opts?.allowAlreadyPosted && deal.telegramPostedAt) {
    return { worthy: false, reason: "Already posted to Telegram." };
  }
  const minPrice = opts?.isNicheChannel ? 199 : TELEGRAM_MIN_PRICE_INR;
  if (
    !deal.dealPrice ||
    deal.dealPrice < minPrice ||
    deal.originalPrice <= deal.dealPrice
  ) {
    return {
      worthy: false,
      reason: `Missing real discount or price below ₹${minPrice}.`,
    };
  }
  if (!isRealProductImage(deal.imageUrl)) {
    return { worthy: false, reason: "Missing real product image." };
  }
  if (TELEGRAM_LOW_DEMAND_PATTERN.test(deal.title)) {
    return {
      worthy: false,
      reason: "Skipped low-demand accessory/filler item for Telegram.",
    };
  }

  const dealScore = computeDealScore(deal).score;
  const demandScore = computeTelegramDemandScore(deal);

  // Niche channels (especially Fitness/Gym) allow solid high-buying deals even with smaller discounts
  if (opts?.isNicheChannel) {
    const goodNicheDiscount = deal.discountPercent >= 25;
    const solidNicheScore = dealScore >= 64 || demandScore >= 35;
    if (goodNicheDiscount && solidNicheScore) {
      return { worthy: true, demandScore };
    }
    return {
      worthy: false,
      demandScore,
      reason: `Below niche channel bar (${deal.discountPercent}% off, score ${dealScore}/100, demand ${demandScore}/100).`,
    };
  }

  const highDiscount = deal.discountPercent >= TELEGRAM_MIN_DISCOUNT_PERCENT;
  const highScore = dealScore >= TELEGRAM_MIN_DEAL_SCORE;
  const strongBrandedDrop = deal.discountPercent >= 35 && demandScore >= 60;

  if (!highDiscount && !highScore && !strongBrandedDrop) {
    return {
      worthy: false,
      demandScore,
      reason: `Below Telegram bar (${deal.discountPercent}% off, score ${dealScore}/100, demand ${demandScore}/100).`,
    };
  }

  if (demandScore < TELEGRAM_MIN_DEMAND_SCORE) {
    return {
      worthy: false,
      demandScore,
      reason: `Low demand score (${demandScore}/100 < ${TELEGRAM_MIN_DEMAND_SCORE}) — saved to website only.`,
    };
  }

  return { worthy: true, demandScore };
}

export function countTelegramPostsLast24h(
  deals: Deal[],
  resetAtIso?: string
): number {
  const rollingCutoff = Date.now() - 24 * 60 * 60 * 1000;
  const resetMs = resetAtIso ? Date.parse(resetAtIso) : 0;
  const cutoff = Number.isFinite(resetMs) && resetMs > rollingCutoff ? resetMs : rollingCutoff;
  let count = 0;
  for (const d of deals) {
    if (!d.telegramPostedAt) continue;
    const t = Date.parse(d.telegramPostedAt);
    if (Number.isFinite(t) && t >= cutoff) count++;
  }
  return count;
}

export function getNicheChannelKey(category: string): string | null {
  if (category === "Fitness") return "fitness";
  if (category === "Tech & Gadgets" || category === "Audio") return "tech";
  if (category === "Fashion") return "fashion";
  if (category === "Beauty & Grooming") return "beauty";
  if (category === "Home & Kitchen") return "home";
  return null;
}

export function countChannelPostsLast24h(
  db: DatabaseSchema,
  channelKey: string
): number {
  const rollingCutoff = Date.now() - 24 * 60 * 60 * 1000;
  const resetMs = db.telegramCapResetAt ? Date.parse(db.telegramCapResetAt) : 0;
  const cutoff = Number.isFinite(resetMs) && resetMs > rollingCutoff ? resetMs : rollingCutoff;
  const list = db.telegramChannelPosts?.[channelKey] || [];
  let count = 0;
  for (const iso of list) {
    const t = Date.parse(iso);
    if (Number.isFinite(t) && t >= cutoff) count++;
  }
  return count;
}

export function recordChannelPost(
  db: DatabaseSchema,
  channelKey: string,
  nowIso: string = new Date().toISOString()
): void {
  const rollingCutoff = Date.now() - 24 * 60 * 60 * 1000;
  db.telegramChannelPosts = db.telegramChannelPosts || {};
  const prev = (db.telegramChannelPosts[channelKey] || []).filter((iso) => {
    const t = Date.parse(iso);
    return Number.isFinite(t) && t >= rollingCutoff;
  });
  db.telegramChannelPosts[channelKey] = [nowIso, ...prev].slice(0, 50);
}

export function getConfiguredNicheChannels(
  db: DatabaseSchema
): { key: string; label: string; chatId: string; posted24h: number; cap: number }[] {
  const defs: { key: string; label: string; chatId: string }[] = [
    {
      key: "fitness",
      label: "Fitness",
      chatId: (db.settings.telegramFitnessChatId || process.env.TELEGRAM_FITNESS_CHAT_ID || "").trim(),
    },
    {
      key: "tech",
      label: "Tech",
      chatId: (db.settings.telegramTechChatId || process.env.TELEGRAM_TECH_CHAT_ID || "").trim(),
    },
    {
      key: "fashion",
      label: "Fashion",
      chatId: (db.settings.telegramFashionChatId || process.env.TELEGRAM_FASHION_CHAT_ID || "").trim(),
    },
    {
      key: "beauty",
      label: "Beauty",
      chatId: (db.settings.telegramBeautyChatId || process.env.TELEGRAM_BEAUTY_CHAT_ID || "").trim(),
    },
    {
      key: "home",
      label: "Home",
      chatId: (db.settings.telegramHomeChatId || process.env.TELEGRAM_HOME_CHAT_ID || "").trim(),
    },
  ];
  return defs
    .filter((d) => Boolean(d.chatId))
    .map((d) => ({
      ...d,
      posted24h: countChannelPostsLast24h(db, d.key),
      cap: TELEGRAM_MAX_DAILY_POSTS,
    }));
}

export async function publishDealToSingleChannel(
  deal: Deal,
  chatId: string,
  settings?: SiteSettings
): Promise<TelegramPublishResult> {
  const { botToken } = getTelegramCredentials(settings);
  if (!botToken || !chatId) {
    return { ok: false, skipped: true, error: "Telegram not configured." };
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
  const caption = `🔥 <b>${safeTitle}</b>\n\n${priceLine}\n🏪 Store: ${escapeHtml(deal.primaryStore)}${couponLine}\n\n👉 <a href="${goUrl}">Grab Deal Now</a> • <a href="${pageUrl}">Price History</a>`;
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
        reply_markup: { inline_keyboard: [[{ text: "🔥 Grab Deal", url: goUrl }]] },
      }
    : {
        chat_id: chatId,
        text: caption,
        parse_mode: "HTML",
        disable_web_page_preview: false,
      };
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json()) as { ok?: boolean; description?: string };
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.description || "Telegram rejected post." };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Telegram request failed." };
  }
}

const DUP_STOP_WORDS = new Set([
  "for", "the", "and", "with", "pack", "set", "off", "men", "women", "mens",
  "womens", "unisex", "buy", "get", "free", "combo", "new", "online", "best",
  "price", "india", "size", "color", "black", "white", "blue", "red", "green",
]);

function normalizeTitleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !DUP_STOP_WORDS.has(t))
  );
}

function titlesLookSimilar(a: string, b: string): boolean {
  const ta = normalizeTitleTokens(a);
  const tb = normalizeTitleTokens(b);
  if (ta.size === 0 || tb.size === 0) return a.trim().toLowerCase() === b.trim().toLowerCase();
  let overlap = 0;
  for (const tok of ta) {
    if (tb.has(tok)) overlap++;
  }
  const union = ta.size + tb.size - overlap;
  const jaccard = union > 0 ? overlap / union : 0;
  const containment = overlap / Math.min(ta.size, tb.size);
  return jaccard >= 0.65 || (overlap >= 3 && containment >= 0.8);
}

/**
 * Checks if the exact or a very similar product title was already posted
 * to Telegram within the last 14 days — even if deleted & re-imported!
 */
export function wasSimilarDealPostedRecently(
  title: string,
  db: DatabaseSchema,
  days = 14
): boolean {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const history = Array.isArray(db.recentTelegramTitles) ? db.recentTelegramTitles : [];
  for (const item of history) {
    const t = Date.parse(item.postedAt);
    if (Number.isFinite(t) && t >= cutoff && titlesLookSimilar(title, item.title)) {
      return true;
    }
  }
  for (const d of db.deals) {
    if (!d.telegramPostedAt) continue;
    const t = Date.parse(d.telegramPostedAt);
    if (Number.isFinite(t) && t >= cutoff && titlesLookSimilar(title, d.title)) {
      return true;
    }
  }
  return false;
}

export function recordTelegramPostedTitle(
  db: DatabaseSchema,
  title: string,
  nowIso: string = new Date().toISOString()
): void {
  const prev = Array.isArray(db.recentTelegramTitles) ? db.recentTelegramTitles : [];
  db.recentTelegramTitles = [{ title, postedAt: nowIso }, ...prev].slice(0, 120);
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

/**
 * Optional niche Telegram channel auto-routing by deal category.
 * Same bot posts to both main @deal8in AND matching niche channel (if configured).
 */
export function getCategoryTelegramChatId(
  category: string,
  settings?: SiteSettings
): string {
  const map: Record<string, string | undefined> = {
    Fitness: settings?.telegramFitnessChatId || process.env.TELEGRAM_FITNESS_CHAT_ID,
    "Tech & Gadgets": settings?.telegramTechChatId || process.env.TELEGRAM_TECH_CHAT_ID,
    Audio: settings?.telegramTechChatId || process.env.TELEGRAM_TECH_CHAT_ID,
    Fashion: settings?.telegramFashionChatId || process.env.TELEGRAM_FASHION_CHAT_ID,
    "Beauty & Grooming": settings?.telegramBeautyChatId || process.env.TELEGRAM_BEAUTY_CHAT_ID,
    "Home & Kitchen": settings?.telegramHomeChatId || process.env.TELEGRAM_HOME_CHAT_ID,
  };
  return (map[category] || "").trim();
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
        if (!fallbackRes.ok || !fbJson.ok) {
          return {
            ok: false,
            error: tgJson.description || "Telegram API rejected the post.",
          };
        }
      } else {
        return {
          ok: false,
          error: tgJson.description || "Telegram API rejected the post.",
        };
      }
    }

    // Automatically cross-post to matching niche Telegram channel (if configured)
    const nicheChatId = getCategoryTelegramChatId(deal.category, settings);
    if (nicheChatId && nicheChatId !== chatId) {
      const nichePayload = { ...payload, chat_id: nicheChatId };
      try {
        await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nichePayload),
          signal: AbortSignal.timeout(6000),
        });
      } catch {
        // Niche cross-post failure should never fail the main channel post
      }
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

/**
 * Returns a stable Sunday-date key (YYYY-MM-DD in IST) when inside the
 * weekly recap window (Sunday 6:00 PM – 9:59 PM IST), otherwise null.
 */
export function getWeeklyRecapKeyIST(now: Date = new Date()): string | null {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  }).format(now);
  const hourRaw = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(now)
  );
  const hour = hourRaw === 24 ? 0 : hourRaw;
  if (weekday !== "Sun" || hour < 18 || hour > 21) return null;

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Posts a once-a-week "Top 5 Verified Drops" roundup to Telegram on Sunday evening.
 */
export async function publishWeeklyRecapToTelegram(
  deals: Deal[],
  settings?: SiteSettings
): Promise<TelegramPublishResult> {
  const { botToken, chatId } = getTelegramCredentials(settings);
  if (!botToken || !chatId) {
    return { ok: false, skipped: true, error: "Telegram not configured." };
  }

  const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const top5 = deals
    .filter((d) => {
      if (d.status !== "active") return false;
      if (!isRealProductImage(d.imageUrl)) return false;
      if (d.originalPrice <= d.dealPrice || d.dealPrice < TELEGRAM_MIN_PRICE_INR) return false;
      if (TELEGRAM_LOW_DEMAND_PATTERN.test(d.title)) return false;
      const t = Date.parse(d.createdAt || d.updatedAt);
      return Number.isFinite(t) && t >= weekAgoMs;
    })
    .sort(
      (a, b) =>
        computeTelegramDemandScore(b) +
        computeDealScore(b).score -
        (computeTelegramDemandScore(a) + computeDealScore(a).score)
    )
    .slice(0, 5);

  if (top5.length < 3) {
    return { ok: false, skipped: true, error: "Not enough deals for weekly recap." };
  }

  const lines = top5.map((d, i) => {
    const title = escapeHtml(d.title.slice(0, 62));
    const goUrl = `https://deal8.in/go/${d.slug}?src=telegram_recap`;
    return `${i + 1}. <b><a href="${goUrl}">${title}</a></b>\n   💰 ${formatINR(d.dealPrice)} (${d.discountPercent}% OFF • ${escapeHtml(d.primaryStore)})`;
  });

  const text = `🏆 <b>Top ${top5.length} Verified Deals This Week — deal8.in</b>\n\n${lines.join("\n\n")}\n\n🌐 Browse all live deals &amp; guides: https://deal8.in/guides`;

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json()) as { ok?: boolean; description?: string };
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.description || "Telegram rejected weekly recap." };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send weekly recap.",
    };
  }
}
