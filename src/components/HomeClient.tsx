"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Dumbbell,
  Headphones,
  Home as HomeIcon,
  LayoutGrid,
  Loader2,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { CategoryName, Collection, Deal, StoreName } from "@/lib/types";
import { useSavedDeals } from "@/lib/savedDeals";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { DealCard } from "./DealCard";
import { DealModal } from "./DealModal";
import { HeroDealCarousel } from "./HeroDealCarousel";
import { AlertSubscribeBox } from "./AlertSubscribeBox";
import { ScrollToTop } from "./ScrollToTop";

interface HomeClientProps {
  initialDeals: Deal[];
  initialTotal: number;
  initialHasMore: boolean;
  collections: Collection[];
  telegramUrl: string;
  initialCollectionSlug?: string;
  initialStoreFilter?: "All" | StoreName;
  storePageTitle?: string;
}

const CATEGORY_ITEMS: {
  key: "All" | CategoryName;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { key: "All", label: "All Deals", shortLabel: "All", Icon: LayoutGrid },
  { key: "Tech & Gadgets", label: "Tech & Gadgets", shortLabel: "Tech", Icon: Smartphone },
  { key: "Audio", label: "Audio", shortLabel: "Audio", Icon: Headphones },
  { key: "Fashion", label: "Fashion", shortLabel: "Fashion", Icon: Shirt },
  { key: "Home & Kitchen", label: "Home & Kitchen", shortLabel: "Home", Icon: HomeIcon },
  { key: "Beauty & Grooming", label: "Beauty", shortLabel: "Beauty", Icon: Wand2 },
  { key: "Fitness", label: "Fitness", shortLabel: "Fitness", Icon: Dumbbell },
];

type BudgetFilter = "all" | "under499" | "under999" | "under1999" | "off50";
type SortOption = "newest" | "score" | "popular" | "discount" | "price_asc";

export function HomeClient({
  initialDeals,
  initialTotal,
  initialHasMore,
  collections,
  telegramUrl,
  initialCollectionSlug,
  initialStoreFilter = "All",
  storePageTitle,
}: HomeClientProps) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [total, setTotal] = useState<number>(initialTotal);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore);
  const [loadingFeed, setLoadingFeed] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] =
    useState<"All" | StoreName>(initialStoreFilter);
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | CategoryName
  >("All");
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [noticeBanner, setNoticeBanner] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { savedIds } = useSavedDeals();

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        // Hysteresis prevents jitter/flicker right at the scroll threshold
        setIsScrolled((prev) => (prev ? y > 28 : y > 96));
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isFirstRender = useRef(true);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("notice") ===
        "deal-not-found"
    ) {
      const t = setTimeout(() => setNoticeBanner(true), 0);
      return () => clearTimeout(t);
    }
  }, []);

  const fetchDealsPage = async (
    targetPage: number,
    append: boolean,
    opts?: {
      q?: string;
      store?: string;
      category?: string;
      budget?: string;
      sort?: string;
    }
  ) => {
    const reqId = ++requestIdRef.current;
    if (append) setLoadingMore(true);
    else setLoadingFeed(true);

    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "12",
        store: opts?.store ?? selectedStore,
        category: opts?.category ?? selectedCategory,
        budget: opts?.budget ?? budgetFilter,
        sort: opts?.sort ?? sortBy,
        q: opts?.q ?? searchQuery,
      });
      if (initialCollectionSlug) {
        params.set("collection", initialCollectionSlug);
      }

      const res = await fetch(`/api/deals?${params.toString()}`);
      if (reqId !== requestIdRef.current) return;
      if (res.ok) {
        const data = await res.json();
        const incoming: Deal[] = data.deals || [];
        setDeals((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((d) => d.id));
          return [...prev, ...incoming.filter((d) => !seen.has(d.id))];
        });
        setTotal(data.total ?? 0);
        setPage(data.page ?? targetPage);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoadingFeed(false);
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchDealsPage(1, false);
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedStore, selectedCategory, budgetFilter, sortBy]);

  useEffect(() => {
    if (!hasMore || loadingMore || loadingFeed || savedOnly) return;
    const el = loadMoreRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchDealsPage(page + 1, true);
        }
      },
      { rootMargin: "320px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, loadingMore, loadingFeed, savedOnly, page]);

  const activeCollection = collections.find(
    (c) => c.slug === initialCollectionSlug
  );

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedStore(initialStoreFilter);
    setSelectedCategory("All");
    setBudgetFilter("all");
    setSortBy("newest");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f3f6]">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        telegramUrl={telegramUrl}
      />

      {/* Sticky Category Bar: icon-above-label on mobile & desktop at top; icons hide cleanly on scroll with frosted glass */}
      {!activeCollection && !storePageTitle && (
        <nav
          aria-label="Categories"
          className={`sticky top-[107px] md:top-[65px] z-30 bg-white/95 supports-[backdrop-filter]:bg-white/80 backdrop-blur-md border-b border-slate-200/75 transition-shadow duration-150 ${
            isScrolled ? "shadow-[0_4px_14px_rgba(15,23,42,0.06)]" : ""
          }`}
        >
          <div className="max-w-7xl mx-auto px-1 sm:px-6 grid grid-cols-7">
            {CATEGORY_ITEMS.map(({ key, label, shortLabel, Icon }) => {
              const active = selectedCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`relative flex flex-col items-center justify-center gap-1 px-0.5 cursor-pointer transition-colors ${
                    isScrolled ? "py-2.5" : "py-2 md:py-2.5"
                  } ${
                    active
                      ? "text-orange-600"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {!isScrolled && (
                    <Icon
                      className={`w-[18px] h-[18px] md:w-5 md:h-5 ${
                        active ? "text-orange-600" : "text-slate-500"
                      }`}
                      strokeWidth={active ? 2.2 : 1.75}
                    />
                  )}
                  <span
                    className={`text-[10.5px] sm:text-xs whitespace-nowrap leading-tight ${
                      active ? "font-bold text-slate-900" : "font-medium"
                    }`}
                  >
                    <span className="md:hidden">{shortLabel}</span>
                    <span className="hidden md:inline">{label}</span>
                  </span>
                  {active && (
                    <span className="absolute inset-x-1.5 md:inset-x-6 bottom-0 h-[2.5px] rounded-full bg-orange-600" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-6 py-3 sm:py-5 space-y-3 sm:space-y-4">
        {noticeBanner && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
            <span>
              That deal link expired — here are today&apos;s live verified deals
              instead!
            </span>
            <button
              type="button"
              onClick={() => setNoticeBanner(false)}
              className="font-bold text-amber-700 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeCollection ? (
          <section
            className={`rounded-2xl bg-gradient-to-r ${activeCollection.accentColor} text-white p-5 sm:p-8 shadow-sm`}
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full mb-3 transition"
            >
              ← All Deals
            </Link>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              {activeCollection.title}
            </h1>
            <p className="text-white/90 text-xs sm:text-sm mt-1 max-w-2xl">
              {activeCollection.subtitle}
            </p>
          </section>
        ) : storePageTitle ? (
          <section className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 sm:p-8 shadow-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 hover:bg-white/25 px-3 py-1 rounded-full mb-3 transition"
            >
              ← All Deals
            </Link>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              {storePageTitle}
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
              Verified price drops and active coupons updated automatically.
            </p>
          </section>
        ) : (
          /* Flipkart / Amazon-Style Auto-Rotating Spotlight Deals Carousel */
          <HeroDealCarousel deals={deals.length > 0 ? deals : initialDeals} />
        )}

        {/* Main White Deals Shelf (Exact Amazon / Flipkart Marketplace Layout!) */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-3 sm:p-5 space-y-4">
          {/* Shelf Header + Clean Inline Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {selectedCategory === "All"
                  ? "Today's Top Deals"
                  : `${selectedCategory} Deals`}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                {total}
              </span>
              {loadingFeed && (
                <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(
                [
                  ["all", "All"],
                  ["under499", "Under ₹499"],
                  ["under999", "Under ₹999"],
                  ["under1999", "Under ₹1,999"],
                  ["off50", "50%+ Off"],
                ] as [BudgetFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBudgetFilter(key)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                    budgetFilter === key
                      ? "bg-orange-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                  savedOnly
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Bookmark
                  className={`w-3 h-3 ${savedOnly ? "fill-current" : ""}`}
                />
                Saved ({savedIds.length})
              </button>

              <div className="inline-flex items-center gap-1.5 pl-1 shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="text-[11px] sm:text-xs font-semibold bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 outline-none focus:border-orange-400"
                >
                  <option value="newest">Newest</option>
                  <option value="score">Best Score</option>
                  <option value="popular">Popular</option>
                  <option value="discount">Biggest % Off</option>
                  <option value="price_asc">Price: Low → High</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active filter chips */}
          {(selectedCategory !== "All" ||
            budgetFilter !== "all" ||
            savedOnly ||
            searchQuery) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-semibold"
                >
                  {selectedCategory} <X className="w-3 h-3" />
                </button>
              )}
              {budgetFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setBudgetFilter("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold"
                >
                  {budgetFilter === "under499"
                    ? "Under ₹499"
                    : budgetFilter === "under999"
                    ? "Under ₹999"
                    : budgetFilter === "under1999"
                    ? "Under ₹1,999"
                    : "50%+ Off"}{" "}
                  <X className="w-3 h-3" />
                </button>
              )}
              {savedOnly && (
                <button
                  type="button"
                  onClick={() => setSavedOnly(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold"
                >
                  Saved <X className="w-3 h-3" />
                </button>
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold"
                >
                  &ldquo;{searchQuery}&rdquo; <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSavedOnly(false);
                  resetFilters();
                }}
                className="text-xs font-semibold text-rose-600 hover:underline ml-auto"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Product Grid */}
          {(() => {
            const visibleDeals = savedOnly
              ? deals.filter((d) => savedIds.includes(d.id))
              : deals;
            if (visibleDeals.length === 0 && !loadingFeed) {
              return (
                <div className="py-12 text-center">
                  <p className="text-slate-700 font-semibold mb-1.5">
                    {savedOnly
                      ? "No saved deals match this view."
                      : "No matching deals right now."}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 mb-4">
                    {savedOnly
                      ? "Save deals using the bookmark icon, or switch off Saved filter."
                      : "Try clearing filters or browsing all categories."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSavedOnly(false);
                      resetFilters();
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-orange-600 transition"
                  >
                    Show All Deals
                  </button>
                </div>
              );
            }
            return (
              <>
                <div
                  className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3.5 transition-opacity ${
                    loadingFeed ? "opacity-60" : "opacity-100"
                  }`}
                >
                  {visibleDeals.map((deal) => (
                    <DealCard
                      key={deal.id}
                      deal={deal}
                      onOpenDetails={(d) => setActiveDeal(d)}
                    />
                  ))}
                </div>

                {/* Automatic Infinite Scroll Loader */}
                {hasMore && !savedOnly && (
                  <div
                    ref={loadMoreRef}
                    className="pt-6 pb-2 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500"
                  >
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                    <span>
                      {loadingMore
                        ? "Loading more deals..."
                        : "Scroll for more deals"}
                    </span>
                  </div>
                )}
              </>
            );
          })()}
        </section>

        {/* Collections White Shelf: clean 2-col grid on mobile, 4-col on desktop */}
        {!activeCollection && collections.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-5 space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5 sm:gap-2">
                <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
                Curated Collections
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">
                {collections.length} lists
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              {collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className={`group min-w-0 rounded-xl p-3 sm:p-4 bg-gradient-to-br ${col.accentColor} text-white hover:shadow-md active:scale-[0.98] transition-all flex flex-col justify-between min-h-[92px] sm:min-h-[104px]`}
                >
                  <div className="min-w-0">
                    <h3 className="font-bold text-[13px] sm:text-sm leading-snug line-clamp-2">
                      {col.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-white/85 line-clamp-1 mt-0.5">
                      {col.subtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold mt-2 text-white/95 group-hover:translate-x-0.5 transition-transform">
                    Explore <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <AlertSubscribeBox />
      </main>

      <Footer />

      <DealModal deal={activeDeal} onClose={() => setActiveDeal(null)} />
      <ScrollToTop />
    </div>
  );
}
