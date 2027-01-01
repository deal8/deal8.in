"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Tag } from "lucide-react";
import { Deal } from "@/lib/types";
import { formatINR } from "@/lib/affiliate";
import { computeDealScore } from "@/lib/intelligence";
import { useSavedDeals } from "@/lib/savedDeals";

const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#ffffff"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="14" font-weight="600">deal8.in</text></svg>`
  );

interface DealCardProps {
  deal: Deal;
  onOpenDetails: (deal: Deal) => void;
}

export function DealCard({ deal }: DealCardProps) {
  const [imgSrc, setImgSrc] = useState(deal.imageUrl || FALLBACK_IMG);
  const [copiedCode, setCopiedCode] = useState(false);
  const { isSaved, toggleSave } = useSavedDeals();
  const saved = isSaved(deal.id);
  const isOutOfStock = deal.status === "out_of_stock";
  const isExpired = deal.status === "expired";
  const dealScore = computeDealScore(deal);

  return (
    <article className="group h-full bg-white rounded-xl sm:rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:shadow-[0_6px_24px_rgba(15,23,42,0.08)] transition-all duration-200 flex flex-col overflow-hidden">
      {/* Pure White Product Stage (Amazon / Flipkart Style — zero cropping!) */}
      <div className="relative aspect-square bg-white p-3 sm:p-4 flex items-center justify-center overflow-hidden">
        <Link
          href={`/deal/${deal.slug}`}
          className="w-full h-full flex items-center justify-center"
        >
          <img
            src={imgSrc}
            alt={deal.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgSrc(FALLBACK_IMG)}
            className={`max-w-full max-h-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-300 ${
              isExpired || isOutOfStock ? "opacity-50 grayscale" : ""
            }`}
          />
        </Link>

        {/* Top-left subtle discount pill */}
        {deal.discountPercent >= 15 && !isExpired && !isOutOfStock && (
          <span className="absolute top-2 left-2 px-1.5 sm:px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] sm:text-[11px] font-bold tracking-tight">
            {deal.discountPercent}% OFF
          </span>
        )}

        {/* Top-right floating circular save icon (Flipkart/Myntra pattern) */}
        <button
          type="button"
          onClick={() => toggleSave(deal.id)}
          aria-label={saved ? "Remove from saved" : "Save deal"}
          className={`absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition shadow-xs border ${
            saved
              ? "bg-orange-50 border-orange-200 text-orange-600"
              : "bg-white/95 border-slate-200 text-slate-400 hover:text-orange-600"
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${saved ? "fill-current" : ""}`} />
        </button>

        {(isOutOfStock || isExpired) && (
          <span className="absolute inset-x-0 bottom-0 bg-slate-900/80 text-white text-center py-1 text-[10px] font-bold uppercase tracking-wider">
            {isExpired ? "Expired" : "Out of Stock"}
          </span>
        )}
      </div>

      {/* Crisp Marketplace Details */}
      <div className="px-2.5 sm:px-3.5 pb-3 pt-1 flex flex-col flex-1 border-t border-slate-100/80">
        <div className="flex items-center justify-between gap-1 mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
            {deal.primaryStore}
          </span>
          {!isExpired && !isOutOfStock && dealScore.score >= 70 && (
            <span className="text-[10px] font-bold text-emerald-700 shrink-0">
              ★ {dealScore.score}
            </span>
          )}
        </div>

        <Link href={`/deal/${deal.slug}`}>
          <h3 className="text-[12.5px] sm:text-[13.5px] font-medium text-slate-800 line-clamp-2 leading-[1.35] mb-1.5 group-hover:text-orange-600 transition min-h-[2.7em]">
            {deal.title}
          </h3>
        </Link>

        {/* Inline Amazon/Flipkart Price Line */}
        <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 mb-2">
          <span className="text-[15px] sm:text-lg font-extrabold text-slate-900 tracking-tight">
            {formatINR(deal.dealPrice)}
          </span>
          {deal.originalPrice > deal.dealPrice && (
            <>
              <span className="text-[11px] sm:text-xs text-slate-400 line-through">
                {formatINR(deal.originalPrice)}
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-emerald-700">
                {deal.discountPercent}% off
              </span>
            </>
          )}
        </div>

        {deal.couponCode && (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(deal.couponCode!).catch(() => {});
              setCopiedCode(true);
              setTimeout(() => setCopiedCode(false), 1800);
            }}
            className="mb-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-dashed border-emerald-300 text-emerald-800 text-[10px] font-semibold w-fit max-w-full truncate"
          >
            {copiedCode ? (
              <>
                <Check className="w-3 h-3 shrink-0" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Tag className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate font-mono">{deal.couponCode}</span>
              </>
            )}
          </button>
        )}

        <div className="mt-auto pt-1">
          <a
            href={`/go/${deal.slug}`}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            className={`w-full inline-flex items-center justify-center py-2 rounded-lg sm:rounded-xl text-xs sm:text-[13px] font-bold transition-all active:scale-[0.98] ${
              isExpired
                ? "bg-slate-100 text-slate-500"
                : "bg-slate-900 hover:bg-orange-600 text-white"
            }`}
          >
            {isExpired ? "View Deal" : "Grab Deal →"}
          </a>
        </div>
      </div>
    </article>
  );
}
