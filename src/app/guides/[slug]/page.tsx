import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Flame,
  HelpCircle,
  Sparkles,
  TrendingDown,
  Trophy,
} from "lucide-react";
import { findGuideBySlug, matchDealsForGuide } from "@/lib/guides";
import { readDb } from "@/lib/db";
import { formatINR } from "@/lib/affiliate";
import { computeDealScore } from "@/lib/intelligence";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StoreBadge } from "@/components/StoreBadge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = readDb();
  const guide = findGuideBySlug(slug);
  if (!guide) return { title: "Guide Not Found — deal8.in" };

  const matched = matchDealsForGuide(guide, db.deals).sort(
    (a, b) => computeDealScore(b).score - computeDealScore(a).score
  );
  const ogImage = matched.find((d) => Boolean(d.imageUrl))?.imageUrl;

  return {
    title: `${guide.title} — deal8.in`,
    description: guide.subtitle,
    keywords: [
      guide.title,
      ...(guide.keywords || []),
      guide.category || "online deals India",
      guide.store ? `${guide.store} deals` : "best deals India",
      "verified price drops",
      "deal8.in",
    ],
    alternates: {
      canonical: `/guides/${guide.slug}`,
    },
    openGraph: {
      title: `${guide.title} — deal8.in`,
      description: guide.subtitle,
      url: `https://deal8.in/guides/${guide.slug}`,
      siteName: "deal8.in",
      type: "article",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${guide.title} — deal8.in`,
      description: guide.subtitle,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = readDb();
  const guide = findGuideBySlug(slug);
  if (!guide) notFound();

  const matchedDeals = matchDealsForGuide(guide, db.deals).sort(
    (a, b) => computeDealScore(b).score - computeDealScore(a).score
  );

  const heroPreviews = matchedDeals.filter((d) => Boolean(d.imageUrl)).slice(0, 3);
  const maxDiscount = matchedDeals.reduce(
    (max, d) => Math.max(max, d.discountPercent || 0),
    0
  );
  const minPrice = matchedDeals.reduce(
    (min, d) => (d.dealPrice > 0 ? Math.min(min, d.dealPrice) : min),
    Infinity
  );

  const relatedCollections = db.collections.filter((c) =>
    (guide.relatedCollectionSlugs || []).includes(c.slug)
  );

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
      {
        "@type": "ListItem",
        position: 3,
        name: guide.title,
        item: `https://deal8.in/guides/${guide.slug}`,
      },
    ],
  };

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.subtitle,
    image: heroPreviews.map((d) => d.imageUrl),
    dateModified: new Date().toISOString(),
    author: {
      "@type": "Organization",
      name: "deal8.in",
      url: "https://deal8.in",
    },
    publisher: {
      "@type": "Organization",
      name: "deal8.in",
      logo: {
        "@type": "ImageObject",
        url: "https://deal8.in/icon-512.png",
      },
    },
    mainEntityOfPage: `https://deal8.in/guides/${guide.slug}`,
  };

  const itemListLd =
    matchedDeals.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: guide.title,
          numberOfItems: Math.min(matchedDeals.length, 10),
          itemListElement: matchedDeals.slice(0, 10).map((d, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: d.title,
            url: `https://deal8.in/deal/${d.slug}`,
          })),
        }
      : null;

  const faqLd =
    guide.faqs && guide.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: guide.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer,
            },
          })),
        }
      : null;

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
          __html: JSON.stringify(articleLd).replace(/</g, "\\u003c"),
        }}
      />
      {itemListLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(itemListLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Navbar telegramUrl={db.settings.telegramChannelUrl} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-7">
        <Link
          href="/guides"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> All Buying Guides
        </Link>

        {/* Stylish Visual Hero with Live Deal Photo Showcase */}
        <header className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 text-white p-5 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/30 text-orange-200 text-[11px] font-bold uppercase tracking-wide">
                  <Sparkles className="w-3 h-3" />
                  {guide.isAutoGenerated ? "Live Auto-Updated" : "Buying Guide"}
                </span>
                {maxDiscount >= 15 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[11px] font-bold">
                    <TrendingDown className="w-3 h-3" />
                    Up to {maxDiscount}% OFF
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {guide.title}
              </h1>
              <p className="text-slate-300 text-xs sm:text-base leading-relaxed">
                {guide.intro}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 text-xs font-bold">
                  <Flame className="w-3.5 h-3.5 text-orange-300" />
                  {matchedDeals.length} Verified Picks
                </span>
                {Number.isFinite(minPrice) && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 text-xs font-bold">
                    Starting {formatINR(minPrice)}
                  </span>
                )}
              </div>
            </div>

            {heroPreviews.length > 0 && (
              <div className="lg:col-span-5 grid grid-cols-3 gap-2 sm:gap-3">
                {heroPreviews.map((deal, idx) => (
                  <Link
                    key={deal.id}
                    href={`/deal/${deal.slug}`}
                    className={`group rounded-2xl bg-white p-2 sm:p-2.5 flex flex-col items-center justify-between shadow-lg aspect-[4/5] overflow-hidden ${
                      idx === 0 ? "ring-2 ring-orange-400" : ""
                    }`}
                  >
                    <span className="self-start px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold">
                      #{idx + 1}
                    </span>
                    <img
                      src={deal.imageUrl}
                      alt={deal.title}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-[64%] object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="text-[11px] sm:text-xs font-extrabold text-slate-900">
                      {formatINR(deal.dealPrice)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Quick Buying Tips */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 space-y-2.5">
          <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500">
            Quick Buying Tips Before You Buy
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {guide.tips.map((t, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Quick Comparison Table with Product Thumbnails (Great for Users & Featured Snippets) */}
        {matchedDeals.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                Quick Price Comparison Table
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">
                Live Prices
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[10px] sm:text-xs uppercase text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="px-3 sm:px-4 py-2.5">#</th>
                    <th className="px-3 sm:px-4 py-2.5">Product</th>
                    <th className="px-3 sm:px-4 py-2.5">Store</th>
                    <th className="px-3 sm:px-4 py-2.5">Price</th>
                    <th className="px-3 sm:px-4 py-2.5">Off</th>
                    <th className="px-3 sm:px-4 py-2.5">Score</th>
                    <th className="px-3 sm:px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matchedDeals.slice(0, 8).map((deal, idx) => {
                    const sc = computeDealScore(deal);
                    return (
                      <tr key={deal.id} className="hover:bg-slate-50/70">
                        <td className="px-3 sm:px-4 py-2.5 font-bold text-orange-600">
                          {idx + 1}
                        </td>
                        <td className="px-3 sm:px-4 py-2.5 min-w-[210px] max-w-xs">
                          <Link
                            href={`/deal/${deal.slug}`}
                            className="flex items-center gap-2.5 font-semibold text-slate-900 hover:text-orange-600"
                          >
                            <img
                              src={deal.imageUrl}
                              alt={deal.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200/80 p-0.5 shrink-0"
                            />
                            <span className="line-clamp-1">{deal.title}</span>
                          </Link>
                        </td>
                        <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap">
                          {deal.primaryStore}
                        </td>
                        <td className="px-3 sm:px-4 py-2.5 font-bold whitespace-nowrap">
                          {formatINR(deal.dealPrice)}
                        </td>
                        <td className="px-3 sm:px-4 py-2.5 font-bold text-emerald-600 whitespace-nowrap">
                          {deal.discountPercent}%
                        </td>
                        <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${sc.colorClass}`}
                          >
                            {sc.score}
                          </span>
                        </td>
                        <td className="px-3 sm:px-4 py-2.5 text-right whitespace-nowrap">
                          <a
                            href={`/go/${deal.slug}`}
                            target="_blank"
                            rel="nofollow sponsored noopener noreferrer"
                            className="text-xs font-bold text-orange-600 hover:underline"
                          >
                            Buy →
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Ranked Live Picks Showcase */}
        <section className="space-y-3.5 sm:space-y-4">
          <h2 className="text-base sm:text-xl font-extrabold text-slate-900">
            Top Verified Picks ({matchedDeals.length})
          </h2>

          {matchedDeals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No active deals match this guide right now.
            </div>
          ) : (
            <div className="space-y-3.5">
              {matchedDeals.map((deal, idx) => {
                const score = computeDealScore(deal);
                const savings = Math.max(0, deal.originalPrice - deal.dealPrice);
                const isTopPick = idx === 0;
                return (
                  <article
                    key={deal.id}
                    className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center transition hover:shadow-md ${
                      isTopPick
                        ? "border-orange-300 ring-1 ring-orange-100"
                        : "border-slate-200/90 hover:border-slate-300"
                    }`}
                  >
                    <Link
                      href={`/deal/${deal.slug}`}
                      className="w-full sm:w-32 h-36 sm:h-32 rounded-xl bg-white border border-slate-200/80 p-2.5 flex items-center justify-center shrink-0 overflow-hidden"
                    >
                      <img
                        src={deal.imageUrl}
                        alt={deal.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="max-w-full max-h-full w-auto h-auto object-contain hover:scale-105 transition-transform duration-300"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {isTopPick ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-bold">
                            <Trophy className="w-3 h-3" /> #1 Editor&apos;s Pick
                          </span>
                        ) : (
                          <span className="text-xs font-extrabold text-orange-600">
                            #{idx + 1} Pick
                          </span>
                        )}
                        <StoreBadge store={deal.primaryStore} />
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${score.colorClass}`}
                        >
                          Score {score.score}/100
                        </span>
                      </div>

                      <Link
                        href={`/deal/${deal.slug}`}
                        className="block text-base sm:text-lg font-bold text-slate-900 hover:text-orange-600 leading-snug"
                      >
                        {deal.title}
                      </Link>
                      <p className="text-xs sm:text-[13px] text-slate-600 line-clamp-2">
                        {deal.description}
                      </p>

                      {deal.highlights && deal.highlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {deal.highlights.slice(0, 2).map((h, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md line-clamp-1 max-w-full"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="truncate">{h}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div className="sm:text-right">
                        <div className="flex sm:justify-end items-baseline gap-1.5">
                          <p className="text-xl font-extrabold text-slate-900">
                            {formatINR(deal.dealPrice)}
                          </p>
                          {deal.originalPrice > deal.dealPrice && (
                            <span className="text-xs text-slate-400 line-through">
                              {formatINR(deal.originalPrice)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-emerald-600 font-bold">
                          {deal.discountPercent}% OFF
                          {savings > 0 ? ` • Save ${formatINR(savings)}` : ""}
                        </p>
                      </div>
                      <a
                        href={`/go/${deal.slug}`}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold transition active:scale-[0.98] ${
                          isTopPick
                            ? "bg-orange-600 hover:bg-orange-700"
                            : "bg-slate-900 hover:bg-orange-600"
                        }`}
                      >
                        Grab Deal <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Internal Linking for SEO & Discovery */}
        {(relatedCollections.length > 0 ||
          (guide.relatedStores && guide.relatedStores.length > 0)) && (
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900">
              Explore Related Deals &amp; Stores
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedCollections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-xs font-semibold hover:bg-orange-100 transition"
                >
                  {col.title} →
                </Link>
              ))}
              {(guide.relatedStores || []).map((st) => (
                <Link
                  key={st}
                  href={`/store/${st.toLowerCase()}`}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition"
                >
                  All {st} Deals →
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FAQ Section for Google Rich Snippets */}
        {guide.faqs && guide.faqs.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-orange-600" />
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {guide.faqs.map((f, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-slate-50 border border-slate-100 p-4"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {f.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {f.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
