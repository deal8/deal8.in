"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, Sparkles } from "lucide-react";
import { Deal } from "@/lib/types";
import { formatINR } from "@/lib/affiliate";
import { computeDealScore } from "@/lib/intelligence";

const HERO_FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#ffffff"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="14" font-weight="600">deal8.in</text></svg>`
  );

interface HeroDealCarouselProps {
  deals: Deal[];
}

const SLIDE_INTERVAL_MS = 4500;

const FALLBACK_BANNER_THEMES = [
  "from-slate-900 via-slate-800 to-orange-950",
  "from-slate-900 via-indigo-950 to-slate-800",
  "from-slate-900 via-emerald-950 to-slate-800",
  "from-slate-900 via-rose-950 to-slate-800",
  "from-slate-900 via-sky-950 to-slate-800",
  "from-slate-900 via-amber-950 to-slate-800",
];

export function HeroDealCarousel({ deals }: HeroDealCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  // Automatically pick the top 6 best active deals (highest Deal Score + real discount + real image)
  const spotlightDeals = useMemo(() => {
    const active = deals.filter(
      (d) =>
        d.status === "active" &&
        Boolean(d.imageUrl) &&
        !d.imageUrl.includes("unsplash.com") &&
        d.dealPrice > 0
    );
    return [...active]
      .sort((a, b) => {
        const diff = computeDealScore(b).score - computeDealScore(a).score;
        if (diff !== 0) return diff;
        return b.discountPercent - a.discountPercent;
      })
      .slice(0, 6);
  }, [deals]);

  const count = spotlightDeals.length;
  const safeIndex = count > 0 ? index % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  const current = spotlightDeals[safeIndex];
  const score = computeDealScore(current);
  const savings = Math.max(0, current.originalPrice - current.dealPrice);
  const theme = FALLBACK_BANNER_THEMES[safeIndex % FALLBACK_BANNER_THEMES.length];

  const goPrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setIndex((prev) => (prev + 1) % count);

  return (
    <section
      aria-label="Top Featured Deals"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        const end = e.changedTouches[0]?.clientX ?? null;
        touchStartX.current = null;
        setPaused(false);
        if (start === null || end === null || count <= 1) return;
        const delta = start - end;
        if (delta > 45) goNext();
        else if (delta < -45) goPrev();
      }}
      className={`relative rounded-2xl bg-gradient-to-r ${theme} text-white overflow-hidden shadow-sm transition-colors duration-500`}
    >
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-orange-500/20 blur-3xl" />

      <div className="relative z-10 grid grid-cols-12 items-center gap-3 sm:gap-6 px-4 sm:px-8 lg:px-10 py-4 sm:py-6 min-h-[170px] sm:min-h-[240px]">
        {/* Left: Crisp Deal Info & CTA */}
        <div className="col-span-7 sm:col-span-7 lg:col-span-8 flex flex-col justify-center space-y-1.5 sm:space-y-3 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] sm:text-xs font-bold uppercase tracking-wide">
              <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              {current.discountPercent >= 40
                ? `${current.discountPercent}% OFF`
                : "Top Pick"}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-slate-100 text-[10px] sm:text-xs font-semibold">
              {current.primaryStore}
            </span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
              Deal Score {score.score}/100
            </span>
          </div>

          <Link href={`/deal/${current.slug}`}>
            <h2 className="text-sm sm:text-2xl lg:text-[26px] font-extrabold tracking-tight leading-snug line-clamp-2 hover:text-orange-300 transition">
              {current.title}
            </h2>
          </Link>

          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
            <span className="text-lg sm:text-3xl font-extrabold text-white tracking-tight">
              {formatINR(current.dealPrice)}
            </span>
            {current.originalPrice > current.dealPrice && (
              <span className="text-xs sm:text-sm text-slate-300 line-through">
                {formatINR(current.originalPrice)}
              </span>
            )}
            {savings > 0 && (
              <span className="hidden sm:inline-block text-xs font-bold text-emerald-300">
                Save {formatINR(savings)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <a
              href={`/go/${current.slug}`}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-[0.98]"
            >
              <span>Grab Deal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <Link
              href={`/deal/${current.slug}`}
              className="hidden sm:inline-flex items-center px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition"
            >
              Price Details
            </Link>
          </div>
        </div>

        {/* Right: Clean White Framed Product Image (Amazon/Flipkart Spotlight Style) */}
        <Link
          href={`/deal/${current.slug}`}
          className="col-span-5 sm:col-span-5 lg:col-span-4 flex items-center justify-center"
        >
          <div className="w-full max-w-[150px] sm:max-w-[210px] aspect-square rounded-2xl bg-white p-2.5 sm:p-4 shadow-xl flex items-center justify-center overflow-hidden">
            <img
              key={current.id}
              src={brokenIds[current.id] ? HERO_FALLBACK_IMG : current.imageUrl}
              alt={current.title}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() =>
                setBrokenIds((prev) =>
                  prev[current.id] ? prev : { ...prev, [current.id]: true }
                )
              }
              className="max-w-full max-h-full w-auto h-auto object-contain transition-transform duration-300 hover:scale-105"
            />
          </div>
        </Link>
      </div>

      {/* Desktop Left / Right Arrows */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous featured deal"
            className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur items-center justify-center text-white transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next featured deal"
            className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur items-center justify-center text-white transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Bottom Indicator Dots */}
      {count > 1 && (
        <div className="relative z-20 flex items-center justify-center gap-1.5 pb-2.5 sm:pb-3">
          {spotlightDeals.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Show featured deal ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === safeIndex
                  ? "w-6 bg-orange-400"
                  : "w-1.5 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
