import { formatINR } from "./affiliate";
import { computeDealScore } from "./intelligence";
import {
  computeTelegramDemandScore,
  evaluateTelegramWorthiness,
  isRealProductImage,
} from "./telegram";
import { Deal } from "./types";

const META_GRAPH_VERSION = "v21.0";
export const IG_MAX_DAILY_POSTS = 3;
export const FB_MAX_DAILY_POSTS = 4;

export interface MetaPublishResult {
  ok: boolean;
  skipped?: boolean;
  postId?: string;
  error?: string;
}

export function getMetaConfig(): {
  accessToken: string;
  fbPageId: string;
  igUserId: string;
} {
  return {
    accessToken: (process.env.META_ACCESS_TOKEN || "").trim(),
    fbPageId: (process.env.META_FB_PAGE_ID || "").trim(),
    igUserId: (process.env.META_IG_USER_ID || "").trim(),
  };
}

export function countPostsLast24h(
  deals: Deal[],
  field: "instagramPostedAt" | "facebookPostedAt"
): number {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  let count = 0;
  for (const d of deals) {
    const val = d[field];
    if (!val) continue;
    const t = Date.parse(val);
    if (Number.isFinite(t) && t >= cutoff) count++;
  }
  return count;
}

export function pickBestMetaCandidate(
  deals: Deal[],
  field: "instagramPostedAt" | "facebookPostedAt"
): Deal | null {
  const eligible = deals
    .filter((d) => {
      if (d[field]) return false;
      return evaluateTelegramWorthiness(d, { allowAlreadyPosted: true }).worthy;
    })
    .sort(
      (a, b) =>
        computeTelegramDemandScore(b) +
        computeDealScore(b).score -
        (computeTelegramDemandScore(a) + computeDealScore(a).score)
    );
  return eligible[0] || null;
}

function buildCategoryHashtag(category: string): string {
  const map: Record<string, string> = {
    "Tech & Gadgets": "#TechDeals #GadgetsIndia",
    Audio: "#AudioDeals #EarbudsIndia",
    Fashion: "#FashionDeals #StyleIndia",
    "Home & Kitchen": "#HomeDeals #KitchenFinds",
    "Beauty & Grooming": "#BeautyDeals #SkincareIndia",
    Fitness: "#FitnessDeals #GymIndia",
  };
  return map[category] || "#DealsIndia";
}

/**
 * Publishes a single product photo deal to the Deal8.in Facebook Page.
 */
export async function publishDealToFacebookPage(
  deal: Deal
): Promise<MetaPublishResult> {
  const { accessToken, fbPageId } = getMetaConfig();
  if (!accessToken || !fbPageId) {
    return { ok: false, skipped: true, error: "Facebook Page not configured." };
  }
  if (!isRealProductImage(deal.imageUrl)) {
    return { ok: false, skipped: true, error: "Missing real product image." };
  }

  const goUrl = `https://deal8.in/go/${deal.slug}?src=facebook`;
  const savings = Math.max(0, deal.originalPrice - deal.dealPrice);
  const caption = [
    `🔥 ${deal.title}`,
    "",
    `💰 Deal Price: ${formatINR(deal.dealPrice)}${
      deal.originalPrice > deal.dealPrice
        ? ` (MRP ${formatINR(deal.originalPrice)} • ${deal.discountPercent}% OFF)`
        : ""
    }`,
    savings > 0 ? `✅ You Save: ${formatINR(savings)}` : "",
    `🏪 Store: ${deal.primaryStore}`,
    deal.couponCode ? `🎟️ Coupon: ${deal.couponCode}` : "",
    "",
    `👉 Grab Deal: ${goUrl}`,
    `📄 More verified drops: https://deal8.in`,
    "",
    `#deal8in #DealsIndia #OnlineShoppingIndia ${buildCategoryHashtag(deal.category)}`,
  ]
    .filter((line) => line !== "")
    .join("\n");

  try {
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${fbPageId}/photos`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: deal.imageUrl,
          caption,
          access_token: accessToken,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    const json = (await res.json()) as {
      id?: string;
      post_id?: string;
      error?: { message?: string };
    };
    if (!res.ok || json.error || (!json.id && !json.post_id)) {
      return {
        ok: false,
        error: json.error?.message || "Facebook API rejected photo post.",
      };
    }
    return { ok: true, postId: json.post_id || json.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Facebook request failed.",
    };
  }
}

/**
 * Publishes a single product photo deal to the @deal8.in Instagram Business account.
 * Two-step official Meta flow: 1) create media container, 2) publish container.
 */
export async function publishDealToInstagram(
  deal: Deal
): Promise<MetaPublishResult> {
  const { accessToken, igUserId } = getMetaConfig();
  if (!accessToken || !igUserId) {
    return { ok: false, skipped: true, error: "Instagram not configured." };
  }
  if (!isRealProductImage(deal.imageUrl)) {
    return { ok: false, skipped: true, error: "Missing real product image." };
  }

  const savings = Math.max(0, deal.originalPrice - deal.dealPrice);
  const caption = [
    `🔥 ${deal.title}`,
    "",
    `💰 Now: ${formatINR(deal.dealPrice)}${
      deal.originalPrice > deal.dealPrice
        ? ` (MRP ${formatINR(deal.originalPrice)} • ${deal.discountPercent}% OFF)`
        : ""
    }`,
    savings > 0 ? `💸 Save ${formatINR(savings)} on ${deal.primaryStore}` : `🏪 Available on ${deal.primaryStore}`,
    deal.couponCode ? `🎟️ Coupon: ${deal.couponCode}` : "",
    "",
    `🔗 Direct link in bio → deal8.in`,
    `📩 Save this post before price changes!`,
    "",
    `#deal8in #DealsIndia #LootDeals #ShoppingIndia ${buildCategoryHashtag(deal.category)}`,
  ]
    .filter((line) => line !== "")
    .join("\n");

  try {
    // Step 1: Create IG media container
    const createRes = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${igUserId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: deal.imageUrl,
          caption,
          access_token: accessToken,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    const createJson = (await createRes.json()) as {
      id?: string;
      error?: { message?: string };
    };
    if (!createRes.ok || createJson.error || !createJson.id) {
      return {
        ok: false,
        error:
          createJson.error?.message || "Instagram failed to create media container.",
      };
    }

    // Step 2: Publish container
    const pubRes = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${igUserId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: createJson.id,
          access_token: accessToken,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    const pubJson = (await pubRes.json()) as {
      id?: string;
      error?: { message?: string };
    };
    if (!pubRes.ok || pubJson.error || !pubJson.id) {
      return {
        ok: false,
        error:
          pubJson.error?.message || "Instagram failed to publish media container.",
      };
    }

    return { ok: true, postId: pubJson.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Instagram request failed.",
    };
  }
}
