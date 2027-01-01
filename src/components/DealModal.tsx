"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  Share2,
  X,
} from "lucide-react";
import { Deal } from "@/lib/types";
import { formatINR, formatRelativeTime } from "@/lib/affiliate";
import { StoreBadge } from "./StoreBadge";

interface DealModalProps {
  deal: Deal | null;
  onClose: () => void;
}

const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="16" font-weight="600">deal8.in Product</text></svg>`
  );

export function DealModal({ deal, onClose }: DealModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [reportReason, setReportReason] = useState<
    "Expired" | "Price Changed" | "Out of Stock" | "Broken Link"
  >("Expired");
  const [reportSent, setReportSent] = useState(false);
  const [reportError, setReportError] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    if (!deal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deal, onClose]);

  if (!deal) return null;

  const isExpired = deal.status === "expired";
  const isOutOfStock = deal.status === "out_of_stock";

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

  const shareDeal = async () => {
    try {
      const url = `${window.location.origin}/deal/${deal.slug}`;
      await navigator.clipboard?.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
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
        setReportError(data.error || "Could not submit report.");
      }
    } catch {
      setReportError("Network error. Please try again.");
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[88vh] sm:max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white/95 backdrop-blur px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-4 z-10">
          <div className="flex items-center gap-2">
            <StoreBadge store={deal.primaryStore} />
            <span className="text-xs text-slate-500">
              Updated {formatRelativeTime(deal.updatedAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deal modal"
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-5">
            <div className="sm:col-span-2 aspect-square rounded-2xl bg-white p-4 flex items-center justify-center overflow-hidden border border-slate-200">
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
            </div>

            <div className="sm:col-span-3 flex flex-col">
              <span className="text-xs font-semibold text-orange-600 uppercase tracking-wider mb-1">
                {deal.category}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-2">
                {deal.title}
              </h2>
              <p className="text-sm text-slate-600 mb-4">{deal.description}</p>

              <div className="flex items-baseline gap-3 mb-4">
                <span className="text-3xl font-extrabold text-slate-900">
                  {formatINR(deal.dealPrice)}
                </span>
                {deal.originalPrice > deal.dealPrice && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatINR(deal.originalPrice)}
                  </span>
                )}
                {deal.discountPercent > 0 && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                    Save {deal.discountPercent}%
                  </span>
                )}
              </div>

              {deal.couponCode && (
                <button
                  type="button"
                  onClick={copyCoupon}
                  className="mb-4 inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-50 border border-dashed border-amber-300 text-amber-900 text-sm font-medium hover:bg-amber-100 transition"
                >
                  <span>
                    Coupon:{" "}
                    <strong className="font-mono">{deal.couponCode}</strong>
                  </span>
                  {copiedCode ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-bold">
                      <Check className="w-4 h-4" /> Copied
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </span>
                  )}
                </button>
              )}

              <div className="mt-auto flex flex-wrap gap-2">
                <a
                  href={`/go/${deal.slug}`}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-sm font-bold transition shadow-sm"
                >
                  Buy on {deal.primaryStore}
                  <ExternalLink className="w-4 h-4" />
                </a>

                {deal.fallbackStore && deal.fallbackUrl && (
                  <a
                    href={`/go/${deal.slug}?store=fallback`}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold transition"
                  >
                    Check {deal.fallbackStore}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={shareDeal}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-medium transition"
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {deal.highlights.length > 0 && (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Why This Deal Is Worth It
              </h3>
              <ul className="space-y-1.5">
                {deal.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-slate-400">
              Prices &amp; stock are live on {deal.primaryStore} and may change
              anytime.
            </p>

            {reportSent ? (
              <span className="text-xs font-semibold text-emerald-700">
                ✓ Thanks! Reported to deal8.in team.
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
                  {submittingReport ? "Sending..." : "Report Issue"}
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
    </div>
  );
}
