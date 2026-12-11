import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { BUYING_GUIDES, matchDealsForGuide } from "@/lib/guides";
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
  const guide = BUYING_GUIDES.find((g) => g.slug === slug);
  if (!guide) return { title: "Guide Not Found — deal8.in" };

  return {
    title: `${guide.title} — deal8.in`,
    description: guide.subtitle,
    alternates: {
      canonical: `/guides/${guide.slug}`,
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = BUYING_GUIDES.find((g) => g.slug === slug);
  if (!guide) notFound();

  const db = readDb();
  const matchedDeals = matchDealsForGuide(guide, db.deals).sort(
    (a, b) => computeDealScore(b).score - computeDealScore(a).score
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar telegramUrl={db.settings.telegramChannelUrl} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        <Link
          href="/guides"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> All Buying Guides
        </Link>

        <header className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
            deal8.in Buying Guide
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            {guide.title}
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            {guide.intro}
          </p>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
            <h2 className="text-xs font-bold uppercase text-slate-500">
              Quick Buying Tips
            </h2>
            <ul className="space-y-1.5">
              {guide.tips.map((t, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-sm text-slate-700"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Top Verified Picks ({matchedDeals.length})
          </h2>

          {matchedDeals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No active deals match this guide right now.
            </div>
          ) : (
            <div className="space-y-4">
              {matchedDeals.map((deal, idx) => {
                const score = computeDealScore(deal);
                return (
                  <article
                    key={deal.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                  >
                    <img
                      src={deal.imageUrl}
                      alt={deal.title}
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-32 h-32 object-cover rounded-xl bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-orange-600">
                          #{idx + 1} Pick
                        </span>
                        <StoreBadge store={deal.primaryStore} />
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${score.colorClass}`}
                        >
                          Score {score.score}/100
                        </span>
                      </div>
                      <Link
                        href={`/deal/${deal.slug}`}
                        className="block text-base font-bold text-slate-900 hover:text-orange-600"
                      >
                        {deal.title}
                      </Link>
                      <p className="text-xs text-slate-600">
                        {deal.description}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0">
                      <div className="text-right">
                        <p className="text-xl font-extrabold text-slate-900">
                          {formatINR(deal.dealPrice)}
                        </p>
                        <p className="text-xs text-emerald-600 font-bold">
                          {deal.discountPercent}% OFF
                        </p>
                      </div>
                      <a
                        href={`/go/${deal.slug}`}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-xs font-bold transition"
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
      </main>

      <Footer />
    </div>
  );
}
