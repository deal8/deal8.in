import { isSafeHttpUrl } from "./validation";

const STRIP_PARAMS = [
  "tag",
  "ascsubtag",
  "linkcode",
  "linkid",
  "creative",
  "creativeasin",
  "affid",
  "affextparam1",
  "affextparam2",
  "subid",
  "cid",
  "source",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "ref",
  "ref_",
  "pd_rd_r",
  "pd_rd_w",
  "pd_rd_wg",
  "pf_rd_r",
  "pf_rd_p",
];

const STRIP_PARAMS_SET = new Set(STRIP_PARAMS);

const SUPPORTED_STORE_HOSTS = [
  "amazon.in",
  "flipkart.com",
  "myntra.com",
  "ajio.com",
  "nykaa.com",
];

/**
 * Strips any third-party affiliate/tracking query params so deal8.in can
 * cleanly attach the owner's own Amazon tag or Cuelinks ID on /go/[slug].
 */
export function stripThirdPartyAffiliateTags(rawUrl: string): string {
  try {
    const trimmed = rawUrl.trim();
    // Decode IndiaDesire Amazon redirect links directly to clean Amazon.in /dp/<ASIN>
    const asinMatch = trimmed.match(/redirectpid1=([A-Z0-9]{10})\b/i);
    if (asinMatch && /store=amazon/i.test(trimmed)) {
      return `https://www.amazon.in/dp/${asinMatch[1].toUpperCase()}`;
    }

    const u = new URL(trimmed);
    // Unwrap linksredirect.com/?url=... if present
    if (u.hostname.toLowerCase().includes("linksredirect.com")) {
      const inner = u.searchParams.get("url");
      if (inner && isSafeHttpUrl(inner)) {
        return stripThirdPartyAffiliateTags(inner);
      }
    }
    for (const key of Array.from(u.searchParams.keys())) {
      if (STRIP_PARAMS_SET.has(key.toLowerCase())) {
        u.searchParams.delete(key);
      }
    }
    return u.toString();
  } catch {
    return rawUrl.trim();
  }
}

export function isMajorIndianStoreUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return SUPPORTED_STORE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export interface RssCandidate {
  title: string;
  productUrl: string;
  feedUrl: string;
}

function decodeBasicXml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

export function parseRssForStoreLinks(
  xml: string,
  feedUrl: string
): RssCandidate[] {
  const results: RssCandidate[] = [];
  const seen = new Set<string>();
  const blocks = xml.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];

  for (const block of blocks) {
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeBasicXml(titleMatch[1]).replace(/<[^>]+>/g, "").trim() : "";

    const rawDecoded = decodeBasicXml(block);
    const urls = rawDecoded.match(/https?:\/\/[^\s<>"')]+/gi) || [];
    for (const rawUrl of urls) {
      const cleaned = stripThirdPartyAffiliateTags(rawUrl.replace(/[.,;!?]+$/, ""));
      if (!isSafeHttpUrl(cleaned) || !isMajorIndianStoreUrl(cleaned)) continue;
      if (seen.has(cleaned)) continue;
      seen.add(cleaned);
      results.push({ title, productUrl: cleaned, feedUrl });
      break;
    }
  }

  return results;
}

export function getConfiguredRssFeeds(): string[] {
  const raw = (process.env.RSS_FEED_URLS || "").trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((u) => isSafeHttpUrl(u));
}

export async function fetchRssCandidates(
  feedUrls: string[],
  maxPerFeed = 12
): Promise<RssCandidate[]> {
  const all: RssCandidate[] = [];
  await Promise.all(
    feedUrls.slice(0, 6).map(async (feedUrl) => {
      try {
        const res = await fetch(feedUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; Deal8Bot/1.0; +https://deal8.in)",
            Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
          },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return;
        const xml = await res.text();
        all.push(...parseRssForStoreLinks(xml, feedUrl).slice(0, maxPerFeed));
      } catch {
        // Ignore individual unreachable feeds cleanly
      }
    })
  );
  return all;
}
