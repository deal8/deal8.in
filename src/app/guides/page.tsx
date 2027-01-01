import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Flame, Sparkles, TrendingDown } from "lucide-react";
import { getAllGuides, matchDealsForGuide } from "@/lib/guides";
import { readDb } from "@/lib/db";
import { formatINR } from "@/lib/affiliate";
import { computeDealScore } from "@/lib/intelligence";
import { Deal } from "@/lib/types";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Smart Buying Guides & Live Deal Comparisons India — deal8.in",
  description:
    "Evergreen buying guides with live verified prices, discounts, and top picks across Amazon, Flipkart, Myntra, Ajio, and Nykaa in India.",
  keywords: [
    "buying guides India",
    "best earbuds under 1500",
    "best deals under 999",
    "best sneakers under 2000",
    "verified price drops India",
    "deal8.in guides",
  ],
  alternates: {
    canonical: "/guides",
  },
  openGraph: {
    title: "Smart Buying Guides & Live Deal Comparisons — deal8.in",
    description:
      "Honest product comparisons backed by live verified discounts from Amazon, Flipkart, Myntra, Ajio & Nykaa.",
    url: "https://deal8.in/guides",
    siteName: "deal8.in",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Smart Buying Guides — deal8.in",
    description:
      "Live deal comparisons updated automatically across India's top stores.",
  },
};

const CATEGORY_GRADIENTS: Record<string, string> = {
  Audio: "from-sky-500 to-indigo-600",
  "Tech & Gadgets": "from-slate-800 to-indigo-700",
  Fashion: "from-pink-500 to-rose-600",
  "Beauty & Grooming": "from-fuchsia-500 to-purple-600",
  "Home & Kitchen": "from-amber-500 to-orange-600",
  Fitness: "from-emerald-500 to-teal-600",
  Curated: "from-orange-500 to-rose-600",
};

function getPreviewDeals(matched: Deal[]): Deal[] {
  return [...matched]
    .filter((d) => Boolean(d.imageUrl))
    .sort((a, b) => computeDealScore(b).score - computeDealScore(a).score)
    .slice(0, 3);
}

export default function GuidesIndexPage() {
  const db = readDb();
  const guides = getAllGuides(db.deals).map((guide) => {
    const matched = matchDealsForGuide(guide, db.deals);
    const previews = getPreviewDeals(matched);
    const maxDiscount = matched.reduce(
      (max, d) => Math.max(max, d.discountPercent || 0),
      0
    );
    const minPrice = matched.reduce(
      (min, d) => (d.dealPrice > 0 ? Math.min(min, d.dealPrice) : min),
      Infinity
    );
    const gradient =
      CATEGORY_GRADIENTS[guide.category || "Curated"] ||
      CATEGORY_GRADIENTS.Curated;
    return {
      guide,
      count: matched.length,
      previews,
      maxDiscount,
      minPrice: Number.isFinite(minPrice) ? minPrice : null,
      gradient,
    };
  });

  const featured = guides[0];
  const restGuides = guides.slice(1);

  const totalLivePicks = db.deals.filter((d) => d.status === "active").length;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://deal8.in" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Buying Guides",
        item: "https://deal8.in/guides",
      },
    ],
  };

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "deal8.in Smart Buying Guides",
    numberOfItems: guides.length,
    itemListElement: guides.map((g, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: g.guide.title,
      url: `https://deal8.in/guides/${g.guide.slug}`,
    })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f3f6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListLd).replace(/</g, "\\u003c"),
        }}
      />
      <Navbar telegramUrl={db.settings.telegramChannelUrl} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Stylish Editorial Header */}
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 text-white p-5 sm:p-8 lg:p-10 shadow-sm relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-200 text-xs font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                Live-Updated Buying Guides
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Smart Shopping Guides Backed by Live Verified Deals
              </h1>
              <p className="text-slate-300 text-xs sm:text-base leading-relaxed">
                Real price comparison tables, buying tips &amp; top-rated picks
                auto-updated from Amazon, Flipkart, Myntra, Ajio &amp; Nykaa.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-orange-300" />
                {guides.length} Guides
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs font-bold">
                <Flame className="w-3.5 h-3.5" />
                {totalLivePicks} Active Deals
              </span>
            </div>
          </div>
        </section>

        {/* Featured #1 Guide — Full-width Magazine Card (eliminates orphan grid slot!) */}
        {featured && (
          <Link
            href={`/guides/${featured.guide.slug}`}
            className="group block bg-white rounded-3xl border border-slate-200/90 hover:border-orange-300 hover:shadow-[0_12px_36px_rgba(15,23,42,0.08)] overflow-hidden transition-all duration-300"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-6 p-5 sm:p-8 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full bg-gradient-to-r ${featured.gradient} text-white text-[10px] sm:text-xs font-bold uppercase tracking-wide`}
                    >
                      Featured • {featured.guide.category || "Curated"}
                    </span>
                    {featured.maxDiscount >= 15 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] sm:text-xs font-bold">
                        <TrendingDown className="w-3 h-3" />
                        Up to {featured.maxDiscount}% OFF
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight group-hover:text-orange-600 transition">
                    {featured.guide.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {featured.guide.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <span>{featured.count} Live Picks</span>
                    {featured.minPrice !== null && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-900">
                          From {formatINR(featured.minPrice)}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 group-hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition">
                    Read Guide &amp; Compare
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>

              {/* Live Deals 3-Product Visual Collage */}
              <div className="lg:col-span-6 bg-slate-100/80 p-3 sm:p-5 grid grid-cols-3 gap-2.5 sm:gap-3 items-stretch min-h-[160px] sm:min-h-[210px]">
                {featured.previews.length > 0 ? (
                  featured.previews.map((deal, idx) => (
                    <div
                      key={deal.id}
                      className={`relative rounded-2xl bg-white border border-slate-200/80 p-2.5 sm:p-3 flex flex-col items-center justify-between overflow-hidden shadow-xs ${
                        idx === 0 ? "ring-1 ring-orange-200" : ""
                      }`}
                    >
                      {deal.discountPercent >= 15 && (
                        <span className="self-start px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] sm:text-[10px] font-bold">
                          {deal.discountPercent}% OFF
                        </span>
                      )}
                      <img
                        src={deal.imageUrl}
                        alt={deal.title}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-20 sm:h-28 w-auto max-w-full object-contain my-1.5 group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="text-[11px] sm:text-xs font-extrabold text-slate-900">
                        {formatINR(deal.dealPrice)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 flex items-center justify-center text-xs text-slate-400">
                    Live deal previews loading automatically
                  </div>
                )}
              </div>
            </div>
          </Link>
        )}

        {/* Symmetrical 3-Column Visual Guide Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {restGuides.map(({ guide, count, previews, maxDiscount, minPrice, gradient }) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="group bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 hover:border-orange-300 hover:shadow-[0_10px_30px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col transition-all duration-250 active:scale-[0.99]"
            >
              {/* Top Visual Collage of Live Deals */}
              <div className="relative bg-slate-100/90 p-2.5 sm:p-3 border-b border-slate-100">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`px-2 py-0.5 rounded-full bg-gradient-to-r ${gradient} text-white text-[10px] font-bold uppercase tracking-wide`}
                  >
                    {guide.category || "Curated"}
                  </span>
                  {maxDiscount >= 15 && (
                    <span className="px-2 py-0.5 rounded-full bg-white text-rose-600 border border-rose-100 text-[10px] font-extrabold shadow-xs">
                      Up to {maxDiscount}% OFF
                    </span>
                  )}
                </div>

                {previews.length > 0 ? (
                  <div
                    className={`grid gap-2 ${
                      previews.length === 1
                        ? "grid-cols-1"
                        : previews.length === 2
                        ? "grid-cols-2"
                        : "grid-cols-3"
                    }`}
                  >
                    {previews.map((deal) => (
                      <div
                        key={deal.id}
                        className="rounded-xl bg-white border border-slate-200/70 p-2 flex flex-col items-center justify-between aspect-square overflow-hidden"
                      >
                        <img
                          src={deal.imageUrl}
                          alt={deal.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-[76%] object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="text-[10px] font-extrabold text-slate-900 leading-none">
                          {formatINR(deal.dealPrice)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`h-24 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white/90`}
                  >
                    <BookOpen className="w-7 h-7" />
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between">
                <div>
                  <h2 className="text-base sm:text-[17px] font-extrabold text-slate-900 leading-snug line-clamp-2 group-hover:text-orange-600 transition">
                    {guide.title}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                    {guide.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-100">
                  <div className="text-[11px] font-bold text-slate-500">
                    <span>{count} picks</span>
                    {minPrice !== null && (
                      <span className="text-slate-900">
                        {" "}• from {formatINR(minPrice)}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 group-hover:translate-x-0.5 transition-transform shrink-0">
                    Compare <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
