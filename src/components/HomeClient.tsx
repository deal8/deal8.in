"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Cpu,
  Dumbbell,
  Headphones,
  Home,
  LayoutGrid,
  Loader2,
  Shirt,
  SlidersHorizontal,
  Sparkle,
  Sparkles,
  X,
} from "lucide-react";
import { CategoryName, Collection, Deal, StoreName } from "@/lib/types";
import { useSavedDeals } from "@/lib/savedDeals";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { DealCard } from "./DealCard";
import { DealModal } from "./DealModal";
import { DealFinderBar } from "./DealFinderBar";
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
  { key: "Tech & Gadgets", label: "Tech & Gadgets", shortLabel: "Tech", Icon: Cpu },
  { key: "Audio", label: "Audio", shortLabel: "Audio", Icon: Headphones },
  { key: "Fashion", label: "Fashion", shortLabel: "Style", Icon: Shirt },
  { key: "Home & Kitchen", label: "Home & Kitchen", shortLabel: "Home", Icon: Home },
  { key: "Beauty & Grooming", label: "Beauty", shortLabel: "Beauty", Icon: Sparkle },
  { key: "Fitness", label: "Fitness", shortLabel: "Fit", Icon: Dumbbell },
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
  const { savedIds } = useSavedDeals();

  const isFirstRender = useRef(true);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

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
      if (res.ok) {
        const data = await res.json();
        setDeals((prev) =>
          append ? [...prev, ...(data.deals || [])] : data.deals || []
        );
        setTotal(data.total ?? 0);
        setPage(data.page ?? targetPage);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      setLoadingFeed(false);
      setLoadingMore(false);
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

      {/* Sticky Category Bar: Minimal Icons on Mobile (zero horizontal scroll!), Slim Text Nav on Desktop */}
      {!activeCollection && !storePageTitle && (
        <nav
          aria-label="Categories"
          className="sticky top-[104px] md:top-[64px] z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
        >
          {/* Mobile: All 7 fit cleanly in 1 row with crisp monochrome icons (no scrolling needed!) */}
          <div className="md:hidden grid grid-cols-7 px-1">
            {CATEGORY_ITEMS.map(({ key, shortLabel, Icon }) => {
              const active = selectedCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`relative flex flex-col items-center justify-center gap-1 py-2.5 transition-colors cursor-pointer ${
                    active ? "text-orange-600" : "text-slate-500 active:text-slate-900"
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.2 : 1.7} />
                  <span
                    className={`text-[10px] leading-none tracking-tight ${
                      active ? "font-bold text-slate-900" : "font-medium"
                    }`}
                  >
                    {shortLabel}
                  </span>
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-orange-600" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Desktop: Razor-clean single-line text nav with underline */}
          <div className="hidden md:flex max-w-7xl mx-auto px-6 items-center gap-7">
            {CATEGORY_ITEMS.map(({ key, label }) => {
              const active = selectedCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`relative py-3 text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "font-bold text-slate-900"
                      : "font-medium text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-orange-600" />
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
          /* Clean Slim Marketplace Promo Banner (replaces giant SaaS wall!) */
          <section className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-4 sm:p-6 relative overflow-hidden shadow-sm">
            <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-orange-500/20 blur-3xl" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="max-w-xl">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug">
                  Verified Daily Deals &amp; Price Drops{" "}
                  <span className="text-orange-400">Across India</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Real discounts checked automatically every 2 hours. Direct
                  links to Amazon, Flipkart, Myntra &amp; top D2C stores.
                </p>
              </div>
              <div className="w-full lg:max-w-lg">
                <DealFinderBar />
              </div>
            </div>
          </section>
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
                  {budgetFilter} <X className="w-3 h-3" />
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
          {deals.length === 0 && !loadingFeed ? (
            <div className="py-12 text-center">
              <p className="text-slate-700 font-semibold mb-1.5">
                No matching deals right now.
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mb-4">
                Try clearing filters or browsing all categories.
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
          ) : (
            <>
              <div
                className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3.5 transition-opacity ${
                  loadingFeed ? "opacity-60" : "opacity-100"
                }`}
              >
                {(savedOnly
                  ? deals.filter((d) => savedIds.includes(d.id))
                  : deals
                ).map((deal) => (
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
          )}
        </section>

        {/* Collections White Shelf */}
        {!activeCollection && collections.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-5 space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              Curated Collections
            </h2>
            <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-4">
              {collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className={`snap-start group rounded-xl p-4 bg-gradient-to-br ${col.accentColor} text-white hover:shadow-md active:scale-[0.98] transition-all flex flex-col justify-between min-h-[96px] min-w-[225px] sm:min-w-0 shrink-0 sm:shrink`}
                >
                  <div>
                    <h3 className="font-bold text-sm leading-snug">
                      {col.title}
                    </h3>
                    <p className="text-xs text-white/85 line-clamp-1 mt-0.5">
                      {col.subtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold mt-2.5 group-hover:translate-x-0.5 transition-transform">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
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
