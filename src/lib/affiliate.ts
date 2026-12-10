import { Deal, SiteSettings } from "./types";

/**
 * Appends affiliate tracking parameters cleanly without breaking existing query strings.
 */
export function buildAffiliateUrl(
  rawUrl: string,
  store: string,
  settings: SiteSettings
): string {
  try {
    const url = new URL(rawUrl);

    if (
      store === "Amazon" ||
      url.hostname.includes("amazon.in") ||
      url.hostname.includes("amazon.com")
    ) {
      if (settings.amazonTag && !url.searchParams.has("tag")) {
        url.searchParams.set("tag", settings.amazonTag);
      }
      return url.toString();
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
  const diffMs = Date.now() - new Date(isoDate).getTime();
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
): { telegram: string; whatsapp: string } {
  const link = `${baseUrl}/go/${deal.slug}`;
  const couponLine = deal.couponCode ? `\n🎟️ Coupon: ${deal.couponCode}` : "";
  const storeTag = `#${deal.primaryStore}`;

  const telegram = `🔥 ${deal.badge ? `[${deal.badge.toUpperCase()}] ` : ""}${deal.title}

💰 Deal Price: ${formatINR(deal.dealPrice)} (MRP ${formatINR(deal.originalPrice)} • ${deal.discountPercent}% OFF)
🏪 Store: ${deal.primaryStore}${couponLine}

👉 Grab Deal: ${link}

⚡ Price & stock can change fast! ${storeTag} #DealsIndia`;

  const whatsapp = `*${deal.title}*
✅ Now at *${formatINR(deal.dealPrice)}* (MRP ${formatINR(deal.originalPrice)} - ${deal.discountPercent}% OFF) on *${deal.primaryStore}*${couponLine}

🔗 Buy here: ${link}`;

  return { telegram, whatsapp };
}
