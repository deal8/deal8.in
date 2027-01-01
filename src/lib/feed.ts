import { Deal } from "./types";
import { computeDealScore } from "./intelligence";

export interface FeedQueryOptions {
  page?: number;
  limit?: number;
  store?: string;
  category?: string;
  budget?: string;
  sort?: string;
  q?: string;
  collection?: string;
  includeExpired?: boolean;
}

export interface FeedResult {
  deals: Deal[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export function queryDealsFeed(
  allDeals: Deal[],
  opts: FeedQueryOptions = {}
): FeedResult {
  const rawPage = Number(opts.page);
  const rawLimit = Number(opts.limit);
  const page = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(48, Math.max(1, Math.floor(rawLimit)))
    : 12;
  const store = (opts.store || "All").trim();
  const category = (opts.category || "All").trim();
  const budget = (opts.budget || "all").trim();
  const sort = (opts.sort || "newest").trim();
  const q = (opts.q || "").trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const collection = (opts.collection || "").trim();

  const filtered = allDeals.filter((deal) => {
    if (!opts.includeExpired && deal.status === "expired") return false;

    if (collection && !deal.collections.includes(collection)) {
      return false;
    }

    if (
      store !== "All" &&
      deal.primaryStore !== store &&
      deal.fallbackStore !== store
    ) {
      return false;
    }

    if (category !== "All" && deal.category !== category) {
      return false;
    }

    if (budget === "under499" && deal.dealPrice > 499) return false;
    if (budget === "under999" && deal.dealPrice > 999) return false;
    if (budget === "under1999" && deal.dealPrice > 1999) return false;
    if (budget === "off50" && deal.discountPercent < 50) return false;

    if (tokens.length > 0) {
      const hay =
        `${deal.title} ${deal.description} ${deal.category} ${deal.primaryStore} ${deal.couponCode || ""} ${deal.highlights.join(" ")} ${deal.collections.join(" ")}`.toLowerCase();
      if (!tokens.every((t) => hay.includes(t))) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "score") {
      return computeDealScore(b).score - computeDealScore(a).score;
    }
    if (sort === "popular") return (b.clicks || 0) - (a.clicks || 0);
    if (sort === "discount") return b.discountPercent - a.discountPercent;
    if (sort === "price_asc") return a.dealPrice - b.dealPrice;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const deals = sorted.slice(start, start + limit);

  return {
    deals,
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
  };
}
