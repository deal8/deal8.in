import { CategoryName, Deal, StoreName } from "./types";
import { formatINR } from "./affiliate";

export interface DealScoreResult {
  score: number;
  label: "Steal" | "Great" | "Good" | "Fair";
  colorClass: string;
}

/**
 * Algorithmic 0-100 Deal Worthiness Score based on discount, popularity,
 * freshness, and community report health.
 */
export function computeDealScore(deal: Deal): DealScoreResult {
  if (deal.status === "expired") {
    return {
      score: 0,
      label: "Fair",
      colorClass: "bg-slate-200 text-slate-600",
    };
  }

  let score = 45;
  // Discount weight (up to +35)
  score += Math.min(35, Math.round(deal.discountPercent * 0.55));
  // Popularity weight (up to +12)
  score += Math.min(12, Math.round(Math.log10((deal.clicks || 0) + 1) * 4.5));
  // Multi-store fallback bonus (+4)
  if (deal.fallbackUrl) score += 4;
  // Coupon bonus (+3)
  if (deal.couponCode) score += 3;
  // Freshness bonus (within 24h = +4)
  const ageHours =
    (Date.now() - new Date(deal.updatedAt).getTime()) / (1000 * 3600);
  if (ageHours <= 24) score += 4;
  // Penalty for unresolved/frequent reports
  score -= Math.min(25, (deal.reportCount || 0) * 8);

  const clamped = Math.max(10, Math.min(99, score));
  if (clamped >= 85) {
    return {
      score: clamped,
      label: "Steal",
      colorClass: "bg-emerald-600 text-white",
    };
  }
  if (clamped >= 72) {
    return {
      score: clamped,
      label: "Great",
      colorClass: "bg-indigo-600 text-white",
    };
  }
  if (clamped >= 58) {
    return {
      score: clamped,
      label: "Good",
      colorClass: "bg-amber-500 text-white",
    };
  }
  return {
    score: clamped,
    label: "Fair",
    colorClass: "bg-slate-600 text-white",
  };
}

export interface FinderRecommendation {
  deal: Deal;
  score: DealScoreResult;
  reason: string;
}

const STOP_WORDS = new Set([
  "best",
  "under",
  "below",
  "for",
  "with",
  "the",
  "and",
  "top",
  "good",
  "cheap",
  "budget",
  "rs",
  "inr",
  "price",
  "buy",
  "need",
  "want",
  "find",
  "me",
  "in",
  "on",
  "to",
]);

/**
 * Natural-language shopping finder: extracts budget ceiling, store preference,
 * and intent keywords to rank the best matching active deals.
 */
export async function smartDealFinder(
  query: string,
  deals: Deal[]
): Promise<{
  summary: string;
  recommendations: FinderRecommendation[];
  parsedBudget: number | null;
}> {
  const activeDeals = deals.filter((d) => d.status === "active");
  const normalized = query.toLowerCase().trim();

  // Extract budget like "under 1500", "below ₹999", "within 2000"
  const budgetMatch = normalized.match(
    /(?:under|below|within|less than|max|upto|₹|rs\.?)\s*(\d{2,6})/i
  );
  const parsedBudget = budgetMatch ? Number(budgetMatch[1]) : null;

  const tokens = normalized
    .replace(/[₹,?!.]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const scored = activeDeals
    .map((deal) => {
      let matchPoints = 0;
      const hay =
        `${deal.title} ${deal.description} ${deal.category} ${deal.primaryStore} ${deal.highlights.join(" ")} ${deal.collections.join(" ")}`.toLowerCase();

      for (const token of tokens) {
        if (hay.includes(token)) matchPoints += 20;
      }

      // Intent synonyms
      if (
        (normalized.includes("gym") || normalized.includes("workout")) &&
        (hay.includes("fitness") ||
          hay.includes("blender") ||
          hay.includes("earbuds") ||
          hay.includes("gripper"))
      ) {
        matchPoints += 18;
      }
      if (
        (normalized.includes("office") ||
          normalized.includes("wfh") ||
          normalized.includes("coding") ||
          normalized.includes("laptop")) &&
        (hay.includes("desk") ||
          hay.includes("charger") ||
          hay.includes("monitor") ||
          hay.includes("wfh"))
      ) {
        matchPoints += 18;
      }
      if (
        (normalized.includes("gift") || normalized.includes("college")) &&
        deal.dealPrice <= 1500
      ) {
        matchPoints += 8;
      }

      if (parsedBudget !== null) {
        if (deal.dealPrice <= parsedBudget) {
          matchPoints += 25;
        } else {
          matchPoints -= 40;
        }
      }

      const dealScore = computeDealScore(deal);
      const totalRank = matchPoints + dealScore.score * 0.4;

      return { deal, dealScore, matchPoints, totalRank };
    })
    .filter((item) =>
      parsedBudget !== null ? item.deal.dealPrice <= parsedBudget * 1.15 : true
    )
    .sort((a, b) => b.totalRank - a.totalRank);

  const top = scored.slice(0, 3);

  // Optional Gemini enhancement when GEMINI_API_KEY is configured
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && top.length > 0) {
    try {
      const prompt = `User query: "${query}".
Pick and explain concisely (1 short sentence per item) why these deals fit:
${top
  .map(
    (t, i) =>
      `${i + 1}. ${t.deal.title} at ₹${t.deal.dealPrice} (${t.deal.discountPercent}% off on ${t.deal.primaryStore})`
  )
  .join("\n")}
Return JSON: {"summary": "...", "reasons": ["...", "...", "..."]}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          return {
            summary:
              parsed.summary ||
              `Top ${top.length} verified picks matching "${query}"`,
            parsedBudget,
            recommendations: top.map((item, idx) => ({
              deal: item.deal,
              score: item.dealScore,
              reason:
                parsed.reasons?.[idx] ||
                `${item.deal.discountPercent}% off (${formatINR(item.deal.dealPrice)}) with Deal Score ${item.dealScore.score}/100 on ${item.deal.primaryStore}.`,
            })),
          };
        }
      }
    } catch {
      // Fall back cleanly to deterministic reasoning
    }
  }

  const recommendations: FinderRecommendation[] = top.map((item) => {
    const parts: string[] = [];
    if (parsedBudget && item.deal.dealPrice <= parsedBudget) {
      parts.push(`Fits within your ${formatINR(parsedBudget)} budget`);
    }
    parts.push(`${item.deal.discountPercent}% off MRP on ${item.deal.primaryStore}`);
    if (item.deal.couponCode) {
      parts.push(`extra savings with code ${item.deal.couponCode}`);
    }
    parts.push(`Deal Score ${item.dealScore.score}/100`);

    return {
      deal: item.deal,
      score: item.dealScore,
      reason: parts.join(" • "),
    };
  });

  const summary =
    recommendations.length > 0
      ? `Found ${recommendations.length} top-rated ${
          parsedBudget ? `deals around ${formatINR(parsedBudget)}` : "verified deals"
        } for "${query}".`
      : `No exact match under your criteria — try increasing the budget or browsing all deals below.`;

  return { summary, recommendations, parsedBudget };
}

export function normalizeProductUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const dropParams = [
      "tag",
      "ref",
      "ref_",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "ascsubtag",
      "linkCode",
      "linkId",
      "pf_rd_r",
      "pf_rd_p",
      "pd_rd_r",
      "pd_rd_w",
      "pd_rd_wg",
    ];
    for (const p of dropParams) u.searchParams.delete(p);
    return `${u.origin}${u.pathname.replace(/\/+$/, "")}${u.search}`.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

export function isLikelyProductUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    const p = u.pathname.toLowerCase().replace(/\/+$/, "");
    if (!p || p === "/") return false;
    // Reject obvious store homepages, generic category/collection/sale landing pages
    if (/^\/(collections?|categor(?:y|ies)|pages?|blogs?|sale|offers?|brand|brands|store|all|new-arrivals|bestsellers?)(\/[^/]+)?$/i.test(p)) {
      // Allow /collections/<x>/products/<handle>
      if (!/\/products?\//i.test(p)) return false;
    }
    // Positive signals for real product pages across Indian stores & Shopify D2C
    return (
      /\/(products?|dp|gp\/product|p|itm|buy|item|shop\/product)\b/i.test(p) ||
      /-\d{5,}\/?$/.test(p) ||
      p.split("/").filter(Boolean).length >= 2
    );
  } catch {
    return false;
  }
}

function extractShopifyProductJsonUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const m = u.pathname.match(/\/products\/([^/?#]+)/i);
    if (!m?.[1]) return null;
    return `${u.origin}/products/${m[1]}.json`;
  } catch {
    return null;
  }
}

export function detectStoreFromUrl(rawUrl: string): StoreName {
  const lower = rawUrl.toLowerCase();
  if (lower.includes("amazon.") || lower.includes("amzn.")) return "Amazon";
  if (lower.includes("flipkart.") || lower.includes("fkrt.")) return "Flipkart";
  if (lower.includes("myntra.")) return "Myntra";
  if (lower.includes("ajio.")) return "Ajio";
  if (lower.includes("nykaa.")) return "Nykaa";
  return "D2C";
}

export function detectCategoryFromText(
  text: string,
  store?: StoreName
): CategoryName {
  const lower = text.toLowerCase();

  if (
    /\b(earbud|earbuds|headphone|headphones|earphone|earphones|tws|anc|speaker|soundbar|neckband|airpods|buds|audio)\b/i.test(
      lower
    )
  ) {
    return "Audio";
  }

  if (
    /\b(serum|face\s*wash|sunscreen|moisturizer|cleanser|toner|shampoo|conditioner|trimmer|shaver|perfume|deodorant|lipstick|kajal|makeup|skincare|hair|beard|lotion|cream|nykaa)\b/i.test(
      lower
    )
  ) {
    return "Beauty & Grooming";
  }

  if (
    /\b(sneaker|sneakers|shoe|shoes|sandal|slipper|loafer|boot|shirt|t-shirt|tshirt|tee|overshirt|hoodie|sweatshirt|jacket|jeans|trouser|pant|kurta|saree|dress|top|legging|bag|backpack|trolley|luggage|suitcase|duffel|wallet|belt|watch|sunglass|cap|apparel|clothing|footwear)\b/i.test(
      lower
    )
  ) {
    return "Fashion";
  }

  if (
    /\b(blender|mixer|grinder|toaster|kettle|cookware|pan|tawa|pressure\s*cooker|bottle|flask|thermos|container|lunch\s*box|kitchen|home|decor|lamp|curtain|bedsheet|pillow|mattress|vacuum|mop|organizer|storage|chair|table)\b/i.test(
      lower
    )
  ) {
    return "Home & Kitchen";
  }

  if (
    /\b(gym|fitness|workout|protein|whey|creatine|dumbbell|kettlebell|yoga|mat|resistance\s*band|gripper|skipping|treadmill|cycle|sport|running)\b/i.test(
      lower
    )
  ) {
    return "Fitness";
  }

  if (
    /\b(laptop|macbook|ipad|tablet|phone|mobile|charger|adapter|gan|powerbank|power\s*bank|cable|usb|hdmi|keyboard|mouse|monitor|webcam|ssd|pendrive|router|smartwatch|camera|tripod|ssd)\b/i.test(
      lower
    )
  ) {
    return "Tech & Gadgets";
  }

  // Store-aware smart fallback when URL/title has no explicit keyword
  if (store === "Myntra" || store === "Ajio") return "Fashion";
  if (store === "Nykaa") return "Beauty & Grooming";
  return "Tech & Gadgets";
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMetaTag(html: string, key: string): string {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
    "i"
  );
  const match = html.match(regex);
  return match ? decodeHtmlEntities(match[1] || match[2] || "") : "";
}

function normalizeImageUrl(raw: string): string {
  if (!raw) return "";
  let cleaned = raw
    .replace(/\\u002[fF]/g, "/")
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&")
    .trim();
  if (cleaned.startsWith("//")) cleaned = `https:${cleaned}`;
  if (cleaned.startsWith("http://")) {
    cleaned = cleaned.replace("http://", "https://");
  }
  // Fix Myntra template placeholders: h_($height),q_($qualityPercentage),w_($width)
  cleaned = cleaned
    .replace(/h_\(\$height\)/gi, "h_720")
    .replace(/q_\(\$qualityPercentage\)/gi, "q_90")
    .replace(/w_\(\$width\)/gi, "w_540")
    .replace(/\{@width\}/gi, "800")
    .replace(/\{@height\}/gi, "800")
    .replace(/\{@quality\}/gi, "80");

  // Ignore generic store logos / favicons / tracking pixels / Cuelinks merchant logos / generic OG banners
  if (
    /logo|favicon|sprite|placeholder|og-default|1x1|blank\.|cdn0\.cuelinks\.com\/merchant|whatsapp-thumbnail|website-sharing|open-graph/i.test(
      cleaned
    )
  ) {
    return "";
  }
  return /^https:\/\//i.test(cleaned) ? cleaned : "";
}

function findProductNode(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductNode(item);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const type = String(obj["@type"] || "").toLowerCase();
  if (type === "product" || type === "productgroup") {
    return obj;
  }
  if (Array.isArray(obj["@graph"])) {
    const found = findProductNode(obj["@graph"]);
    if (found) return found;
  }
  if (obj.name && (obj.offers || obj.image)) {
    return obj;
  }
  return null;
}

function extractJsonLdProduct(html: string): {
  title?: string;
  description?: string;
  image?: string;
  price?: number;
  originalPrice?: number;
} {
  const scripts = html.match(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  if (!scripts) return {};

  for (const tag of scripts) {
    try {
      const jsonText = tag
        .replace(/<script[^>]*>/i, "")
        .replace(/<\/script>/i, "")
        .trim();
      const parsed = JSON.parse(jsonText);
      const item = findProductNode(parsed);
      if (!item) continue;

      const imgField = item.image;
      const rawImg = Array.isArray(imgField)
        ? typeof imgField[0] === "object"
          ? (imgField[0] as Record<string, unknown>)?.url
          : imgField[0]
        : typeof imgField === "object" && imgField !== null
        ? (imgField as Record<string, unknown>)?.url
        : imgField;

      const offersField = item.offers;
      const offer = (
        Array.isArray(offersField) ? offersField[0] : offersField
      ) as Record<string, unknown> | undefined;

      const rawPrice = offer?.price ?? offer?.lowPrice;
      const rawHigh = offer?.highPrice;
      const priceNum = rawPrice ? Number(String(rawPrice).replace(/,/g, "")) : undefined;
      const highNum = rawHigh ? Number(String(rawHigh).replace(/,/g, "")) : undefined;

      return {
        title: item.name ? String(item.name) : undefined,
        description: item.description ? String(item.description) : undefined,
        image: rawImg ? normalizeImageUrl(String(rawImg)) : undefined,
        price: priceNum && Number.isFinite(priceNum) ? Math.round(priceNum) : undefined,
        originalPrice:
          highNum && Number.isFinite(highNum) ? Math.round(highNum) : undefined,
      };
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return {};
}

function extractStoreCdnImage(html: string): string {
  const patterns = [
    // Myntra (both escaped & unescaped, with or without query/template)
    /https?:(?:\\?\/|\\u002[fF]){2}assets\.myntassets\.com(?:\\?\/|\\u002[fF])[^"'\s<>]+\.(?:jpg|jpeg|png|webp)/i,
    /"(?:imageURL|searchImage|secureSrc)"\s*:\s*"(https?:[^"]+myntassets\.com[^"]+)"/i,
    // Ajio
    /https?:(?:\\?\/|\\u002[fF]){2}assets\.ajio\.com(?:\\?\/|\\u002[fF])[^"'\s<>]+\.(?:jpg|jpeg|png|webp)/i,
    // Nykaa
    /https?:(?:\\?\/|\\u002[fF]){2}images-static\.nykaa\.com(?:\\?\/|\\u002[fF])[^"'\s<>]+\.(?:jpg|jpeg|png|webp)/i,
    // Amazon
    /https?:(?:\\?\/|\\u002[fF]){2}m\.media-amazon\.com(?:\\?\/|\\u002[fF])images(?:\\?\/|\\u002[fF])I(?:\\?\/|\\u002[fF])[^"'\s<>]+\.(?:jpg|jpeg|png|webp)/i,
    // Flipkart
    /https?:(?:\\?\/|\\u002[fF]){2}rukminim\d*\.flixcart\.com(?:\\?\/|\\u002[fF])image(?:\\?\/|\\u002[fF])[^"'\s<>]+\.(?:jpg|jpeg|png|webp)/i,
  ];
  for (const regex of patterns) {
    const match = html.match(regex);
    const candidate = match?.[1] || match?.[0];
    if (candidate) {
      const normalized = normalizeImageUrl(candidate);
      if (normalized) return normalized;
    }
  }
  return "";
}

export interface ExtractedDealDraft {
  title: string;
  description: string;
  highlights: string[];
  imageUrl: string;
  primaryStore: StoreName;
  category: CategoryName;
  estimatedPrice: number | null;
  estimatedOriginalPrice: number | null;
  reelsHook: string;
  usedAi: boolean;
}

const NOISE_HIGHLIGHT_REGEX =
  /cookie|privacy|sign in|login|return policy|terms|copyright|cart|wishlist|menu|home|help|emi|bank offer|cashback|no cost|seller|delivery|download app|flipkart plus|myntra studio|make sure this fits|see more|click here|ratings|reviews/i;

function isCleanHighlight(text: string): boolean {
  return (
    text.length >= 12 &&
    text.length <= 125 &&
    !NOISE_HIGHLIGHT_REGEX.test(text) &&
    !/^\d+(\.\d+)?\s*★/.test(text)
  );
}

function buildSmartHighlights(
  title: string,
  description: string,
  html: string,
  store: StoreName,
  category: CategoryName
): string[] {
  const candidates: string[] = [];
  const pushUnique = (raw: string) => {
    const clean = decodeHtmlEntities(raw.replace(/<[^>]+>/g, " "));
    if (isCleanHighlight(clean) && !candidates.includes(clean)) {
      candidates.push(clean);
    }
  };

  // 1. Store-specific targeted HTML sections (avoids navbar/footer <li> noise)
  if (store === "Amazon") {
    const bulletBlock = html.match(/id=["']feature-bullets["'][\s\S]{0,6000}/i)?.[0];
    if (bulletBlock) {
      const items = bulletBlock.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || [];
      for (const li of items) {
        pushUnique(li);
        if (candidates.length >= 4) break;
      }
    }
  } else if (store === "Flipkart") {
    const hlBlock =
      html.match(/(?:Highlights|xFVion|_7eSDEz|_21Ahn-)[\s\S]{0,4000}/i)?.[0] || "";
    const items = hlBlock.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || [];
    for (const li of items) {
      pushUnique(li);
      if (candidates.length >= 4) break;
    }
  } else if (store === "Myntra") {
    const pdpBlock =
      html.match(/(?:pdp-product-description|index-tableContainer)[\s\S]{0,4000}/i)?.[0] || "";
    const items = pdpBlock.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || [];
    for (const li of items) {
      pushUnique(li);
      if (candidates.length >= 4) break;
    }
    const rowMatches = pdpBlock.matchAll(
      /index-rowKey[^>]*>([^<]+)<[\s\S]{0,200}?index-rowValue[^>]*>([^<]+)</gi
    );
    for (const m of rowMatches) {
      pushUnique(`${m[1]}: ${m[2]}`);
      if (candidates.length >= 4) break;
    }
  }

  // 2. Fallback to clean description sentences/clauses
  if (candidates.length < 3 && description) {
    const cleanDesc = decodeHtmlEntities(description);
    const parts = cleanDesc
      .split(/(?:\.\s+|\s*\|\s*|\s*;\s*|\s*•\s*)/)
      .map((s) => s.trim())
      .filter((s) => !/^(buy|shop|order|check out|get|available)\s/i.test(s));
    for (const part of parts) {
      pushUnique(part);
      if (candidates.length >= 4) break;
    }
  }

  // 3. Extract specs from title (parentheses / comma / pipe chunks)
  if (candidates.length < 3 && title) {
    const paren = title.match(/\(([^)]+)\)/g) || [];
    for (const p of paren) {
      const inner = p.replace(/[()]/g, "").trim();
      if (inner.length >= 6 && inner.length <= 90) {
        pushUnique(inner);
      }
    }
    const titleChunks = title
      .split(/[,|•]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 10 && s.length <= 80);
    for (const chunk of titleChunks.slice(1)) {
      pushUnique(chunk);
      if (candidates.length >= 4) break;
    }
  }

  // 4. Category-specific intelligent fallback only if HTML & description gave nothing
  if (candidates.length === 0) {
    if (category === "Fashion") {
      candidates.push(
        `Original ${store} fashion listing with easy size exchange & returns`,
        `Compare price & bank/coupon offers before checkout`
      );
    } else if (category === "Beauty & Grooming") {
      candidates.push(
        `100% authentic ${store} personal care listing`,
        `Check combo/prepaid coupon savings at checkout`
      );
    } else if (category === "Audio" || category === "Tech & Gadgets") {
      candidates.push(
        `Verified ${store} electronics listing with manufacturer warranty`,
        `Check bank card instant discount on checkout`
      );
    } else {
      candidates.push(
        `Verified ${store} ${category} pick with fast delivery`,
        `Check live coupon & bank offers at checkout`
      );
    }
  }

  return candidates.slice(0, 4);
}

/**
 * Fetches product metadata from a URL and structures it into a clean deal draft.
 */
export async function extractDealFromUrl(
  rawUrl: string
): Promise<ExtractedDealDraft> {
  const store = detectStoreFromUrl(rawUrl);
  let title = "";
  let description = "";
  let imageUrl = "";
  let estimatedPrice: number | null = null;
  let estimatedOriginalPrice: number | null = null;
  let html = "";

  try {
    // 0. Fast & exact Shopify JSON API (gives real deal price, compare_at_price MRP, and high-res product photo!)
    const shopifyJsonUrl = extractShopifyProductJsonUrl(rawUrl);
    if (shopifyJsonUrl) {
      try {
        const sRes = await fetch(shopifyJsonUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(5000),
        });
        if (sRes.ok) {
          const sData = (await sRes.json()) as {
            product?: {
              title?: string;
              body_html?: string;
              images?: { src?: string }[];
              image?: { src?: string };
              variants?: { price?: string; compare_at_price?: string | null }[];
            };
          };
          const p = sData?.product;
          if (p?.title) {
            title = String(p.title).trim();
            description = decodeHtmlEntities(
              String(p.body_html || "").replace(/<[^>]+>/g, " ")
            ).slice(0, 220);
            const rawImg = p.image?.src || p.images?.[0]?.src || "";
            imageUrl = normalizeImageUrl(rawImg);
            const v0 = p.variants?.[0];
            if (v0?.price) {
              const dp = Math.round(Number(v0.price));
              if (Number.isFinite(dp) && dp > 0 && dp < 500000) {
                estimatedPrice = dp;
              }
            }
            if (v0?.compare_at_price) {
              const mrp = Math.round(Number(v0.compare_at_price));
              if (Number.isFinite(mrp) && mrp > (estimatedPrice || 0) && mrp < 500000) {
                estimatedOriginalPrice = mrp;
              }
            }
          }
        }
      } catch {
        // Fall through to HTML scraping if store blocks .json
      }
    }

    const needHtml = !title || !imageUrl || !estimatedPrice;
    const res = needHtml
      ? await fetch(rawUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "en-IN,en;q=0.9",
            "Cache-Control": "no-cache",
            "Upgrade-Insecure-Requests": "1",
          },
          redirect: "follow",
          signal: AbortSignal.timeout(8000),
        })
      : null;

    if (res && res.ok) {
      html = await res.text();
      const ld = extractJsonLdProduct(html);

      if (!title) {
        title =
          ld.title ||
          extractMetaTag(html, "og:title") ||
          extractMetaTag(html, "twitter:title") ||
          decodeHtmlEntities(
            html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || ""
          );
      }
      if (!description) {
        description =
          ld.description ||
          extractMetaTag(html, "og:description") ||
          extractMetaTag(html, "twitter:description") ||
          extractMetaTag(html, "description");
      }
      if (!imageUrl) {
        imageUrl =
          ld.image ||
          normalizeImageUrl(extractMetaTag(html, "og:image")) ||
          normalizeImageUrl(extractMetaTag(html, "og:image:secure_url")) ||
          normalizeImageUrl(extractMetaTag(html, "twitter:image")) ||
          normalizeImageUrl(extractMetaTag(html, "twitter:image:src")) ||
          extractStoreCdnImage(html);
      }

      if (!estimatedPrice) {
        const metaPriceRaw =
          extractMetaTag(html, "product:price:amount") ||
          extractMetaTag(html, "og:price:amount");
        const metaPrice = metaPriceRaw
          ? Math.round(Number(metaPriceRaw.replace(/,/g, "")))
          : null;

        if (ld.price && ld.price > 50 && ld.price < 500000) {
          estimatedPrice = ld.price;
        } else if (metaPrice && Number.isFinite(metaPrice) && metaPrice > 50 && metaPrice < 500000) {
          estimatedPrice = metaPrice;
        } else {
          const priceMatch = html.match(/₹\s*([\d,]{2,7})/);
          if (priceMatch) {
            const parsed = Number(priceMatch[1].replace(/,/g, ""));
            if (parsed > 50 && parsed < 500000) estimatedPrice = parsed;
          }
        }
      }

      if (!estimatedOriginalPrice) {
        if (ld.originalPrice && ld.originalPrice > (estimatedPrice || 0) && ld.originalPrice < 500000) {
          estimatedOriginalPrice = ld.originalPrice;
        } else {
          const mrpMatch = html.match(
            /(?:compare_at_price|mrp|maxPrice|listPrice|highPrice|originalPrice)["']?\s*[:=]\s*["']?([\d,.]{2,8})/i
          );
          if (mrpMatch?.[1]) {
            const mrp = Math.round(Number(mrpMatch[1].replace(/,/g, "")));
            if (mrp > (estimatedPrice || 0) && mrp < 500000) {
              estimatedOriginalPrice = mrp;
            }
          }
        }
      }
    }
  } catch {
    // Merchant may block bots; return clean URL-derived fallback
  }

  // Clean merchant suffixes & SEO boilerplate from title
  title = decodeHtmlEntities(title)
    .replace(/^Buy\s+/i, "")
    .replace(/\s+Online at Best Price.*$/i, "")
    .replace(/\s*[:|-]\s*(Amazon\.in|Flipkart\.com|Myntra|Ajio|Nykaa).*$/i, "")
    .trim();

  if (!title) {
    try {
      const u = new URL(rawUrl);
      const pathPart = u.pathname
        .split("/")
        .filter((s) => s.length > 3 && s !== "dp" && s !== "gp")
        .join(" ")
        .replace(/[-_]/g, " ");
      title = pathPart
        ? pathPart.slice(0, 80).replace(/\b\w/g, (c) => c.toUpperCase())
        : `${store} Featured Product`;
    } catch {
      title = `${store} Featured Deal`;
    }
  }

  const category = detectCategoryFromText(
    `${title} ${description} ${rawUrl}`,
    store
  );
  let highlights = buildSmartHighlights(
    title,
    description,
    html,
    store,
    category
  );
  let reelsHook = `Stop overpaying! Ye ${category} find abhi ${store} par massive discount mein mil raha hai — link deal8.in par hai!`;
  let usedAi = false;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt = `Clean up this Indian e-commerce product for a deals site (deal8.in):
Raw Title: ${title}
Raw Description: ${description}
Store: ${store}
Category: ${category}
Return JSON with:
- "title": crisp max 75 char product title
- "description": 1 punchy sentence (max 140 chars)
- "highlights": array of 3 short bullet points
- "reelsHook": 1 catchy 15-sec Hinglish Reels/Shorts opening line`;

      const aiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(6000),
        }
      );

      if (aiRes.ok) {
        const aiData = await aiRes.json();
        const text = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          if (parsed.title) title = parsed.title;
          if (parsed.description) description = parsed.description;
          if (Array.isArray(parsed.highlights) && parsed.highlights.length > 0) {
            highlights = parsed.highlights.slice(0, 4);
          }
          if (parsed.reelsHook) reelsHook = parsed.reelsHook;
          usedAi = true;
        }
      }
    } catch {
      // Fallback to deterministic extraction
    }
  }

  return {
    title,
    description:
      description.slice(0, 180) ||
      `Handpicked ${category} deal available now on ${store}.`,
    highlights,
    imageUrl,
    primaryStore: store,
    category,
    estimatedPrice,
    estimatedOriginalPrice,
    reelsHook,
    usedAi,
  };
}
