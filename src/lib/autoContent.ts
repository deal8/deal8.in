import { Collection, DatabaseSchema, Deal } from "./types";

interface AutoCollectionRule {
  slug: string;
  title: string;
  subtitle: string;
  accentColor: string;
  minDeals: number;
  match: (deal: Deal) => boolean;
}

export const AUTO_COLLECTION_RULES: AutoCollectionRule[] = [
  {
    slug: "deals-under-499",
    title: "Steals Under ₹499",
    subtitle: "Verified everyday picks and pocket-friendly price drops under ₹499.",
    accentColor: "from-emerald-600 to-teal-700",
    minDeals: 2,
    match: (d) => d.dealPrice > 0 && d.dealPrice <= 499,
  },
  {
    slug: "viral-gadgets-999",
    title: "Viral Gadgets Under ₹999",
    subtitle: "Trending tech accessories, audio gear & desk finds under ₹999.",
    accentColor: "from-orange-500 to-rose-600",
    minDeals: 2,
    match: (d) =>
      d.dealPrice > 0 &&
      d.dealPrice <= 999 &&
      (d.category === "Tech & Gadgets" || d.category === "Audio"),
  },
  {
    slug: "mega-discount-50",
    title: "50%+ Mega Discounts",
    subtitle: "Real half-price and deeper markdowns verified across top Indian stores.",
    accentColor: "from-violet-600 to-indigo-700",
    minDeals: 2,
    match: (d) => d.discountPercent >= 50,
  },
  {
    slug: "fashion-steals",
    title: "Fashion & Sneakers Steals",
    subtitle: "Handpicked Myntra, Ajio & Flipkart fashion drops and coupon steals.",
    accentColor: "from-pink-600 to-rose-600",
    minDeals: 2,
    match: (d) => d.category === "Fashion",
  },
  {
    slug: "audio-steals",
    title: "Audio & Earbuds Drops",
    subtitle: "TWS earbuds, neckbands, speakers & ANC headphones at low prices.",
    accentColor: "from-sky-600 to-blue-700",
    minDeals: 2,
    match: (d) => d.category === "Audio",
  },
  {
    slug: "beauty-glow-deals",
    title: "Beauty & Grooming Deals",
    subtitle: "Skincare, haircare & grooming steals from Nykaa, Amazon & more.",
    accentColor: "from-fuchsia-600 to-purple-700",
    minDeals: 2,
    match: (d) => d.category === "Beauty & Grooming",
  },
  {
    slug: "home-kitchen-steals",
    title: "Home & Kitchen Value Picks",
    subtitle: "Appliances, organizers & daily home upgrades at verified discounts.",
    accentColor: "from-amber-600 to-orange-600",
    minDeals: 2,
    match: (d) => d.category === "Home & Kitchen",
  },
  {
    slug: "fitness-essentials",
    title: "Fitness & Gym Essentials",
    subtitle: "Workout gear, supplements & sports accessories at deal prices.",
    accentColor: "from-lime-600 to-emerald-700",
    minDeals: 2,
    match: (d) => d.category === "Fitness",
  },
];

const AUTO_SLUGS = new Set(AUTO_COLLECTION_RULES.map((r) => r.slug));

export interface AutoCollectionSyncResult {
  created: number;
  removed: number;
  updatedDeals: number;
  activeAutoSlugs: string[];
}

/**
 * Automatically assigns active deals to smart collections, creates new
 * collections when enough live deals match, and removes empty auto-managed
 * collections so Google never indexes dead/thin collection pages.
 */
export function syncAutoCollections(db: DatabaseSchema): AutoCollectionSyncResult {
  const activeDeals = db.deals.filter((d) => d.status === "active");
  let created = 0;
  let removed = 0;
  let updatedDeals = 0;
  const qualifyingSlugs = new Set<string>();

  for (const rule of AUTO_COLLECTION_RULES) {
    const matched = activeDeals.filter(rule.match);
    const qualifies = matched.length >= rule.minDeals;

    if (qualifies) {
      qualifyingSlugs.add(rule.slug);
      const exists = db.collections.some((c) => c.slug === rule.slug);
      if (!exists) {
        const newCol: Collection = {
          id: `col-auto-${rule.slug}`,
          slug: rule.slug,
          title: rule.title,
          subtitle: rule.subtitle,
          accentColor: rule.accentColor,
          featured: true,
          autoManaged: true,
        };
        db.collections.push(newCol);
        created++;
      }
    }
  }

  // Keep deal.collections in sync with active smart rules
  for (const deal of db.deals) {
    const existing = Array.isArray(deal.collections) ? deal.collections : [];
    const manualOnly = existing.filter((s) => !AUTO_SLUGS.has(s));
    const nextAuto =
      deal.status === "active"
        ? AUTO_COLLECTION_RULES.filter(
            (r) => qualifyingSlugs.has(r.slug) && r.match(deal)
          ).map((r) => r.slug)
        : [];
    const nextAll = Array.from(new Set([...manualOnly, ...nextAuto]));
    const changed =
      nextAll.length !== existing.length ||
      nextAll.some((s, i) => s !== existing[i]);
    if (changed) {
      deal.collections = nextAll;
      updatedDeals++;
    }
  }

  // Remove empty auto-managed collections (never delete custom manual collections)
  const keptCollections: Collection[] = [];
  for (const col of db.collections) {
    if (col.autoManaged && !qualifyingSlugs.has(col.slug)) {
      removed++;
      continue;
    }
    keptCollections.push(col);
  }
  db.collections = keptCollections;

  return {
    created,
    removed,
    updatedDeals,
    activeAutoSlugs: Array.from(qualifyingSlugs),
  };
}
