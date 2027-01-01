"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Info,
  MousePointerClick,
  Sparkles,
  Tag,
} from "lucide-react";
import { Deal } from "@/lib/types";
import { formatINR, formatRelativeTime } from "@/lib/affiliate";
import { computeDealScore } from "@/lib/intelligence";
import { useSavedDeals } from "@/lib/savedDeals";
import { StoreBadge } from "./StoreBadge";

const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="16" font-weight="600">deal8.in Product</text></svg>`
  );

interface DealCardProps {
  deal: Deal;
  onOpenDetails: (deal: Deal) => void;
}

export function DealCard({ deal, onOpenDetails }: DealCardProps) {
  const [imgSrc, setImgSrc] = useState(deal.imageUrl || FALLBACK_IMG);
  const [copiedCode, setCopiedCode] = useState(false);
  const { isSaved, toggleSave } = useSavedDeals();
  const saved = isSaved(deal.id);
  const isOutOfStock = deal.status === "out_of_stock";
  const isExpired = deal.status === "expired";
  const dealScore = computeDealScore(deal);

  return (
    <article className="group h-full bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-lg hover:shadow-slate-200/70 hover:-translate-y-0.5 hover:border-orange-200 transition-all duration-200 flex flex-col overflow-hidden">
      <Link
        href={`/deal/${deal.slug}`}
        className="relative aspect-[4/3] bg-slate-100 overflow-hidden block"
      >
        <img
          src={imgSrc}
          alt={deal.title}
          referrerPolicy="no-referrer"
          onError={() => setImgSrc(FALLBACK_IMG)}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
            isExpired || isOutOfStock ? "opacity-60 grayscale-[35%]" : ""
          }`}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/25 to-transparent" />

        {deal.discountPercent > 0 && (
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-emerald-600 text-white text-[10px] sm:text-xs font-bold shadow-sm">
            {deal.discountPercent}% OFF
          </span>
        )}

        {deal.badge && !isExpired && !isOutOfStock && (
          <span className="hidden sm:inline-block absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-orange-500 text-white text-[11px] font-bold shadow-sm">
            {deal.badge}
          </span>
        )}

        {!isExpired && !isOutOfStock && (
          <span
            className={`absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold shadow-xs ${dealScore.colorClass}`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>{dealScore.score}/100</span>
            <span className="hidden sm:inline">• {dealScore.label}</span>
          </span>
        )}

        {(isOutOfStock || isExpired) && (
          <span className="absolute inset-x-0 bottom-0 bg-slate-900/80 text-white text-center py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
            {isExpired ? "Deal Expired" : "Out of Stock"}
          </span>
        )}
      </Link>

      <div className="p-2.5 sm:p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
          <StoreBadge store={deal.primaryStore} />
          <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-slate-400 shrink-0">
            <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            {formatRelativeTime(deal.updatedAt)}
          </span>
        </div>

        <Link href={`/deal/${deal.slug}`}>
          <h3 className="text-[13px] sm:text-sm font-semibold text-slate-900 line-clamp-2 leading-snug mb-1 sm:mb-1.5 group-hover:text-orange-600 transition min-h-[2.4em]">
            {deal.title}
          </h3>
        </Link>

        <p className="hidden sm:line-clamp-2 text-xs text-slate-500 mb-3">
          {deal.description}
        </p>

        {deal.couponCode && (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(deal.couponCode!);
              setCopiedCode(true);
              setTimeout(() => setCopiedCode(false), 1800);
            }}
            title="Tap to copy coupon code"
            className="mb-2 sm:mb-3 inline-flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-300 text-amber-800 text-[10px] sm:text-xs font-medium w-fit max-w-full truncate transition"
          >
            {copiedCode ? (
              <>
                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-bold text-emerald-700 truncate">
                  Copied!
                </span>
              </>
            ) : (
              <>
                <Tag className="w-3 h-3 shrink-0" />
                <span className="truncate font-mono font-bold">
                  {deal.couponCode}
                </span>
              </>
            )}
          </button>
        )}

        <div className="mt-auto pt-2 sm:pt-3 border-t border-slate-100">
          <div className="flex items-baseline justify-between gap-1.5 mb-2 sm:mb-3">
            <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-base sm:text-xl font-extrabold text-slate-900">
                {formatINR(deal.dealPrice)}
              </span>
              {deal.originalPrice > deal.dealPrice && (
                <span className="text-[10px] sm:text-xs text-slate-400 line-through">
                  {formatINR(deal.originalPrice)}
                </span>
              )}
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400">
              <MousePointerClick className="w-3 h-3" />
              {deal.clicks}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href={`/go/${deal.slug}`}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className={`flex-1 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-bold transition-all duration-200 active:scale-[0.97] ${
                isExpired
                  ? "bg-slate-200 text-slate-600 hover:bg-slate-300"
                  : "bg-slate-900 text-white hover:bg-orange-600 hover:shadow-md hover:shadow-orange-500/20 shadow-xs"
              }`}
            >
              <span>Grab Deal</span>
              <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            </a>

            <button
              type="button"
              onClick={() => toggleSave(deal.id)}
              aria-label={saved ? "Remove from saved" : "Save deal"}
              className={`p-2 sm:p-2.5 rounded-xl border transition shrink-0 ${
                saved
                  ? "border-orange-300 bg-orange-50 text-orange-600"
                  : "border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${saved ? "fill-current" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenDetails(deal)}
              aria-label="Quick preview"
              className="hidden sm:inline-flex p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition shrink-0"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          {deal.fallbackStore && deal.fallbackUrl && (
            <a
              href={`/go/${deal.slug}?store=fallback`}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="mt-1.5 sm:mt-2 block text-center text-[10px] sm:text-[11px] font-medium text-slate-500 hover:text-orange-600 truncate transition"
            >
              Also on {deal.fallbackStore} →
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
