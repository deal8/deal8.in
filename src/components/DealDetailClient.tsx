"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  MessageCircle,
  MousePointerClick,
  Share2,
  Sparkles,
} from "lucide-react";
import { Deal } from "@/lib/types";
import { formatINR, formatRelativeTime } from "@/lib/affiliate";
import { computeDealScore } from "@/lib/intelligence";
import { useSavedDeals } from "@/lib/savedDeals";
import { StoreBadge } from "./StoreBadge";
import { DealCard } from "./DealCard";
import { DealModal } from "./DealModal";
import { PriceHistoryChart } from "./PriceHistoryChart";

interface DealDetailClientProps {
  deal: Deal;
  relatedDeals: Deal[];
}

const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="18" font-weight="600">deal8.in Product</text></svg>`
  );

export function DealDetailClient({
  deal,
  relatedDeals,
}: DealDetailClientProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPage, setCopiedPage] = useState(false);
  const [reportReason, setReportReason] = useState<
    "Expired" | "Price Changed" | "Out of Stock" | "Broken Link"
  >("Expired");
  const [reportSent, setReportSent] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState("");
  const [modalDeal, setModalDeal] = useState<Deal | null>(null);
  const { isSaved, toggleSave } = useSavedDeals();
  const saved = isSaved(deal.id);

  const isExpired = deal.status === "expired";
  const isOutOfStock = deal.status === "out_of_stock";
  const dealScore = computeDealScore(deal);
  const savings = Math.max(0, deal.originalPrice - deal.dealPrice);
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${deal.title} at ${formatINR(deal.dealPrice)} (${deal.discountPercent}% OFF) on ${deal.primaryStore} — https://deal8.in/deal/${deal.slug}`
  )}`;

  const copyCoupon = async () => {
    if (!deal.couponCode) return;
    try {
      await navigator.clipboard?.writeText(deal.couponCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard permission errors in restricted webviews
    }
  };

  const sharePage = async () => {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopiedPage(true);
      setTimeout(() => setCopiedPage(false), 2000);
    } catch {
      // Ignore clipboard permission errors in restricted webviews
    }
  };

  const submitReport = async () => {
    setReportError("");
    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/deals/${deal.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason }),
      });
      if (res.ok) {
        setReportSent(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setReportError(data.error || "Could not submit report. Try again later.");
      }
    } catch {
      setReportError("Network error. Please try again.");
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8 space-y-6 sm:space-y-10">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Deals
        </Link>
        <span className="text-xs text-slate-400">
          {deal.category} • {deal.primaryStore}
        </span>
      </div>

      {(isExpired || isOutOfStock) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium flex flex-wrap items-center justify-between gap-2">
          <span>
            {isExpired
              ? "This deal has expired — price or stock on the store may have changed."
              : "This product was recently reported out of stock."}
          </span>
          <Link href="/" className="font-bold text-amber-800 hover:underline shrink-0">
            Browse live deals →
          </Link>
        </div>
      )}

      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] sm:aspect-square rounded-2xl bg-white p-4 sm:p-6 flex items-center justify-center overflow-hidden border border-slate-200">
              <img
                src={deal.imageUrl || FALLBACK_IMG}
                alt={deal.title}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (e.currentTarget.src !== FALLBACK_IMG) {
                    e.currentTarget.src = FALLBACK_IMG;
                  }
                }}
                className={`max-w-full max-h-full w-auto h-auto object-contain ${
                  isExpired || isOutOfStock ? "opacity-60 grayscale" : ""
                }`}
              />
              {deal.discountPercent > 0 && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-emerald-600 text-white text-sm font-extrabold shadow-sm">
                  {deal.discountPercent}% OFF
                </span>
              )}
              <span
                className={`absolute bottom-4 left-4 inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-bold shadow-sm ${dealScore.colorClass}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Deal Score: {dealScore.score}/100 ({dealScore.label})
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <StoreBadge store={deal.primaryStore} />
              {deal.badge && (
                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
                  {deal.badge}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                Verified {formatRelativeTime(deal.updatedAt)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 ml-auto">
                <MousePointerClick className="w-3.5 h-3.5" />
                {deal.clicks} shoppers grabbed
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mb-3">
              {deal.title}
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-5">
              {deal.description}
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 mb-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                  {formatINR(deal.dealPrice)}
                </span>
                {deal.originalPrice > deal.dealPrice && (
                  <span className="text-base text-slate-400 line-through">
                    MRP {formatINR(deal.originalPrice)}
                  </span>
                )}
                {savings > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                    You Save {formatINR(savings)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Live price on {deal.primaryStore} may vary. Click below to
                verify final checkout price.
              </p>
            </div>

            {deal.couponCode && (
              <button
                type="button"
                onClick={copyCoupon}
                className="mb-5 inline-flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-amber-50 border border-dashed border-amber-300 text-amber-900 text-sm font-medium hover:bg-amber-100 transition w-full sm:w-fit"
              >
                <span>
                  Apply Coupon:{" "}
                  <strong className="font-mono">{deal.couponCode}</strong>
                </span>
                {copiedCode ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-bold">
                    <Check className="w-4 h-4" /> Copied
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                    <Copy className="w-3.5 h-3.5" /> Copy Code
                  </span>
                )}
              </button>
            )}

            <div className="flex flex-wrap gap-3 mb-6">
              <a
                href={`/go/${deal.slug}`}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className={`flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-white text-sm sm:text-base font-bold transition shadow-sm ${
                  isExpired || isOutOfStock
                    ? "bg-slate-600 hover:bg-slate-700"
                    : "bg-slate-900 hover:bg-orange-600"
                }`}
              >
                <span>
                  {isExpired || isOutOfStock
                    ? `Check Price on ${deal.primaryStore}`
                    : `Grab Deal on ${deal.primaryStore}`}
                </span>
                <ExternalLink className="w-4 h-4" />
              </a>

              {deal.fallbackStore && deal.fallbackUrl && (
                <a
                  href={`/go/${deal.slug}?store=fallback`}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold transition"
                >
                  Compare on {deal.fallbackStore}
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="text-xs font-bold">WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => toggleSave(deal.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl border text-sm font-medium transition ${
                  saved
                    ? "border-orange-300 bg-orange-50 text-orange-700"
                    : "border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
                <span className="text-xs font-semibold">
                  {saved ? "Saved" : "Save"}
                </span>
              </button>

              <button
                type="button"
                onClick={sharePage}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-medium transition"
              >
                {copiedPage ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-700">
                      Copied
                    </span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span className="text-xs font-semibold">Share</span>
                  </>
                )}
              </button>
            </div>

            {deal.highlights.length > 0 && (
              <div className="space-y-2 mb-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Key Highlights
                </h2>
                <ul className="space-y-2">
                  {deal.highlights.map((h, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mb-6">
              <PriceHistoryChart deal={deal} />
            </div>

            <div className="mt-auto pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Affiliate link • Zero extra cost to you
              </span>
              {reportSent ? (
                <span className="text-xs font-semibold text-emerald-700">
                  ✓ Issue reported — thank you!
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <select
                    value={reportReason}
                    onChange={(e) =>
                      setReportReason(e.target.value as typeof reportReason)
                    }
                    className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700"
                  >
                    <option value="Expired">Expired</option>
                    <option value="Price Changed">Price Changed</option>
                    <option value="Out of Stock">Out of Stock</option>
                    <option value="Broken Link">Broken Link</option>
                  </select>
                  <button
                    type="button"
                    disabled={submittingReport}
                    onClick={submitReport}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 border border-rose-200 transition"
                  >
                    <Flag className="w-3 h-3" />
                    {submittingReport ? "Sending..." : "Report"}
                  </button>
                </div>
              )}
              {reportError && (
                <p className="w-full text-xs font-semibold text-rose-600">
                  {reportError}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {relatedDeals.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Similar Deals You Might Like
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedDeals.map((d) => (
              <DealCard
                key={d.id}
                deal={d}
                onOpenDetails={(item) => setModalDeal(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Conversion Buy Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-slate-900 leading-none">
                {formatINR(deal.dealPrice)}
              </span>
              {deal.discountPercent > 0 && (
                <span className="text-[11px] font-bold text-emerald-600">
                  {deal.discountPercent}% OFF
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-0.5">
              On {deal.primaryStore}
            </p>
          </div>
          <a
            href={`/go/${deal.slug}`}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-sm font-bold shadow-sm shrink-0 transition ${
              isExpired || isOutOfStock
                ? "bg-slate-600 hover:bg-slate-700"
                : "bg-orange-600 hover:bg-orange-700"
            }`}
          >
            <span>{isExpired || isOutOfStock ? "Check Price" : "Grab Deal"}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      <DealModal deal={modalDeal} onClose={() => setModalDeal(null)} />
    </main>
  );
}
