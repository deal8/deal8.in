import { Deal, SiteSettings } from "./types";

const ALREADY_MONETIZED_HOSTS = [
  "linksredirect.com",
  "ekaro.in",
  "earnkaro.com",
  "earnkaro.in",
  "topdeal.app.link",
  "fkrt.it",
  "fkrt.co",
  "fktr.in",
  "myntr.it",
  "ajiio.in",
  "amzn.to",
  "bitli.in",
  "extp.in",
  "clnk.in",
  "admitad.com",
];

/**
 * Appends affiliate tracking parameters cleanly without breaking existing query strings
 * or double-wrapping already-monetized shortlinks.
 */
export function buildAffiliateUrl(
  rawUrl: string,
  store: string,
  settings: SiteSettings,
  subId?: string
): string {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    const cleanSubId = subId
      ? subId.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32)
      : "";

    const isAlreadyMonetized =
      ALREADY_MONETIZED_HOSTS.some((h) => host.includes(h)) ||
      url.searchParams.has("affid") ||
      url.searchParams.has("tag");

    if (isAlreadyMonetized) {
      return url.toString();
    }

    if (
      store === "Amazon" ||
      host.includes("amazon.in") ||
      host.includes("amazon.com")
    ) {
      if (settings.amazonTag && !url.searchParams.has("tag")) {
        url.searchParams.set("tag", settings.amazonTag);
      }
      if (cleanSubId && !url.searchParams.has("ascsubtag")) {
        url.searchParams.set("ascsubtag", cleanSubId);
      }
      return url.toString();
    }

    if (settings.cuelinksId) {
      const subParam = cleanSubId
        ? `&subid=${encodeURIComponent(cleanSubId)}`
        : "";
      return `https://linksredirect.com/?cid=${encodeURIComponent(
        settings.cuelinksId
      )}&source=linkkit${subParam}&url=${encodeURIComponent(url.toString())}`;
    }

    return url.toString();
  } catch {
    return rawUrl;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 64);
}

export function calculateDiscount(originalPrice: number, dealPrice: number): number {
  if (!originalPrice || originalPrice <= dealPrice) return 0;
  return Math.round(((originalPrice - dealPrice) / originalPrice) * 100);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return "Recently";
  const diffMs = Date.now() - ts;
  if (diffMs < 0) return "Just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function generateSocialCaption(
  deal: Deal,
  baseUrl: string = "https://deal8.in"
): { telegram: string; whatsapp: string; reels: string } {
  const tgLink = `${baseUrl}/go/${deal.slug}?src=telegram`;
  const waLink = `${baseUrl}/go/${deal.slug}?src=whatsapp`;
  const pageLink = `${baseUrl}/deal/${deal.slug}`;
  const couponLine = deal.couponCode ? `\n🎟️ Coupon: ${deal.couponCode}` : "";
  const storeTag = `#${deal.primaryStore}`;

  const telegram = `🔥 ${deal.badge ? `[${deal.badge.toUpperCase()}] ` : ""}${deal.title}

💰 Deal Price: ${formatINR(deal.dealPrice)} (MRP ${formatINR(deal.originalPrice)} • ${deal.discountPercent}% OFF)
🏪 Store: ${deal.primaryStore}${couponLine}

👉 Grab Deal: ${tgLink}
📄 Full Specs: ${pageLink}

⚡ Price & stock can change fast! ${storeTag} #DealsIndia`;

  const whatsapp = `*${deal.title}*
✅ Now at *${formatINR(deal.dealPrice)}* (MRP ${formatINR(deal.originalPrice)} - ${deal.discountPercent}% OFF) on *${deal.primaryStore}*${couponLine}

🔗 Buy here: ${waLink}`;

  const reels = `🎬 [HOOK - 0-3s]:
"Bhai ${formatINR(deal.originalPrice)} ki cheez sirf ${formatINR(deal.dealPrice)} mein mil rahi hai — ${deal.discountPercent}% OFF!"

📱 [BODY - 3-12s]:
"Ye hai ${deal.title}. ${deal.highlights[0] || "Top quality aur massive price drop."} Abhi ${deal.primaryStore} par live hai."

👉 [CTA - 12-15s]:
"Link bio mein deal8.in par hai — search karo '${deal.title.split(" ").slice(0, 2).join(" ")}' ya Telegram channel join kar lo!"`;

  return { telegram, whatsapp, reels };
}
