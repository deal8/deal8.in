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
  ShieldCheck,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  TrendingDown,
  Wand2,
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

const STORES: ("All" | StoreName)[] = [
  "All",
  "Amazon",
  "Flipkart",
  "Myntra",
  "Ajio",
  "Nykaa",
  "D2C",
];

const CATEGORIES: ("All" | CategoryName)[] = [
  "All",
  "Tech & Gadgets",
  "Audio",
  "Fashion",
  "Home & Kitchen",
  "Beauty & Grooming",
  "Fitness",
];

const CATEGORY_ITEMS: {
  key: "All" | CategoryName;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  tone: string;
}[] = [
  { key: "All", label: "All Deals", Icon: LayoutGrid, tone: "bg-orange-50 text-orange-600" },
  { key: "Tech & Gadgets", label: "Tech", Icon: Smartphone, tone: "bg-sky-50 text-sky-600" },
  { key: "Audio", label: "Audio", Icon: Headphones, tone: "bg-indigo-50 text-indigo-600" },
  { key: "Fashion", label: "Fashion", Icon: Shirt, tone: "bg-pink-50 text-pink-600" },
  { key: "Home & Kitchen", label: "Home", Icon: HomeIcon, tone: "bg-amber-50 text-amber-600" },
  { key: "Beauty & Grooming", label: "Beauty", Icon: Wand2, tone: "bg-fuchsia-50 text-fuchsia-600" },
  { key: "Fitness", label: "Fitness", Icon: Dumbbell, tone: "bg-emerald-50 text-emerald-600" },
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
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedStore, selectedCategory, budgetFilter, sortBy]);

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
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        telegramUrl={telegramUrl}
      />

      {/* Sleek Animated Live Trust Ticker */}
      <div className="bg-slate-950 text-slate-200 text-[11px] font-semibold border-b border-slate-800 overflow-hidden select-none">
        <div className="animate-ticker py-1.5">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 pr-8 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Verified Price Drops
              </span>
              <span className="text-orange-400">•</span>
              <span>Auto-Updated Every 2 Hours</span>
              <span className="text-orange-400">•</span>
              <span>Amazon, Flipkart, Myntra &amp; Top D2C Brands</span>
              <span className="text-orange-400">•</span>
              <span>1-Tap Coupon Copy &amp; Direct Store Links</span>
              <span className="text-orange-400">•</span>
              <span>Zero Fake MRPs • Zero Expired Clutter</span>
            </div>
          ))}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-7 space-y-5 sm:space-y-8">
        {noticeBanner && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
            <span>
              That deal link expired or moved — here are today&apos;s freshest
              active deals instead!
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
            className={`rounded-3xl bg-gradient-to-r ${activeCollection.accentColor} text-white p-6 sm:p-10 shadow-md`}
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full mb-4 transition"
            >
              ← Back to All Deals
            </Link>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-2">
              {activeCollection.title}
            </h1>
            <p className="text-white/90 text-sm sm:text-base max-w-2xl">
              {activeCollection.subtitle}
            </p>
          </section>
        ) : storePageTitle ? (
          <section className="rounded-3xl bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 sm:p-10 shadow-md">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 hover:bg-white/25 px-3 py-1 rounded-full mb-4 transition"
            >
              ← Back to All Deals
            </Link>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-2">
              {storePageTitle}
            </h1>
            <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
              Verified price drops, active coupons, and multi-store fallback
              links updated hourly.
            </p>
          </section>
        ) : (
          <>
            <section className="animate-fade-up rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white p-4 sm:p-9 lg:p-10 relative overflow-hidden shadow-xl shadow-slate-900/15">
              <div className="animate-pulse-glow pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-orange-500/25 blur-3xl" />
              <div className="animate-pulse-glow pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
                <div className="lg:col-span-8">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-[11px] sm:text-xs font-semibold mb-2.5 sm:mb-4">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>Handpicked Price Drops • Updated Hourly</span>
                  </div>
                  <h1 className="text-xl sm:text-4xl font-extrabold tracking-tight leading-snug sm:leading-tight mb-2 sm:mb-3">
                    Today&apos;s Best Verified Deals Across{" "}
                    <span className="text-orange-400">
                      Amazon, Flipkart &amp; Myntra
                    </span>
                  </h1>
                  <p className="text-slate-300 text-xs sm:text-base mb-3.5 sm:mb-5">
                    No fake MRPs, no expired clutter. Direct multi-store links
                    so you always get the lowest live price.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setBudgetFilter("under499")}
                      className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition"
                    >
                      Under ₹499 Steals
                    </button>
                    <button
                      type="button"
                      onClick={() => setBudgetFilter("off50")}
                      className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition"
                    >
                      50%+ Off Deals
                    </button>
                  </div>
                  <DealFinderBar />
                </div>

                {/* Branded Trust Showcase (replaces generic Flame icon) */}
                <div className="animate-float hidden lg:flex lg:col-span-4 flex-col items-center justify-center bg-white/[0.06] border border-white/15 rounded-3xl p-6 text-center space-y-4 backdrop-blur-sm shadow-2xl">
                  <img
                    src="/logo.svg"
                    alt="deal8.in"
                    className="w-20 h-20 rounded-2xl shadow-lg"
                  />
                  <div>
                    <p className="text-lg font-extrabold tracking-tight">
                      deal8<span className="text-orange-400">.in</span>
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Smart Shopping &amp; Price-Drop Engine
                    </p>
                  </div>
                  <div className="w-full space-y-2 text-left text-xs text-slate-200 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>30-Day Price History Verified</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-orange-400 shrink-0" />
                      <span>Multi-Store Best Price Links</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>AI Deal Score on Every Pick</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* Flipkart-Style Visual Category Strip */}
        {!activeCollection && (
          <section className="bg-white rounded-2xl border border-slate-200/90 px-2.5 sm:px-4 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory sm:justify-around">
              {CATEGORY_ITEMS.map(({ key, label, Icon, tone }) => {
                const active = selectedCategory === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedCategory(key)}
                    className={`snap-start flex flex-col items-center gap-1.5 min-w-[66px] sm:min-w-[84px] py-1.5 px-2 rounded-xl transition-all duration-200 active:scale-95 shrink-0 ${
                      active
                        ? "bg-orange-50 ring-1 ring-orange-300 shadow-xs"
                        : "hover:bg-slate-50 hover:-translate-y-0.5"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition ${
                        active ? "bg-orange-500 text-white shadow-xs" : tone
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                        active ? "text-orange-700" : "text-slate-700"
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-3 sm:p-4 space-y-2.5 sm:space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {STORES.map((store) => (
                <button
                  key={store}
                  type="button"
                  onClick={() => setSelectedStore(store)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                    selectedStore === store
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {store}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 sm:ml-auto shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="flex-1 sm:flex-none text-xs font-semibold bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 outline-none focus:border-orange-400"
              >
                <option value="newest">Newest First</option>
                <option value="score">Highest Deal Score</option>
                <option value="popular">Most Popular</option>
                <option value="discount">Biggest Discount</option>
                <option value="price_asc">Price: Low to High</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 pt-2.5 border-t border-slate-100 overflow-x-auto no-scrollbar">
            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as "All" | CategoryName)
              }
              className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 shrink-0 outline-none focus:border-orange-400"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All Categories" : cat}
                </option>
              ))}
            </select>

            {(
              [
                ["all", "Any Budget"],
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
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition shrink-0 ${
                  budgetFilter === key
                    ? "bg-orange-100 text-orange-800 border border-orange-300"
                    : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                savedOnly
                  ? "bg-orange-500 text-white"
                  : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${savedOnly ? "fill-current" : ""}`} />
              Saved ({savedIds.length})
            </button>

            {(searchQuery ||
              savedOnly ||
              selectedStore !== initialStoreFilter ||
              selectedCategory !== "All" ||
              budgetFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSavedOnly(false);
                  resetFilters();
                }}
                className="text-xs font-semibold text-rose-600 hover:underline whitespace-nowrap ml-auto shrink-0 pl-2"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Active Filter Chips */}
          {(selectedStore !== initialStoreFilter ||
            selectedCategory !== "All" ||
            budgetFilter !== "all" ||
            savedOnly ||
            searchQuery) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Active:
              </span>
              {selectedStore !== initialStoreFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedStore(initialStoreFilter)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-semibold"
                >
                  {selectedStore} <X className="w-3 h-3" />
                </button>
              )}
              {selectedCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-600 text-white text-[11px] font-semibold"
                >
                  {selectedCategory} <X className="w-3 h-3" />
                </button>
              )}
              {budgetFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setBudgetFilter("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold"
                >
                  {budgetFilter} <X className="w-3 h-3" />
                </button>
              )}
              {savedOnly && (
                <button
                  type="button"
                  onClick={() => setSavedOnly(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[11px] font-semibold"
                >
                  Saved <X className="w-3 h-3" />
                </button>
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[11px] font-semibold"
                >
                  &ldquo;{searchQuery}&rdquo; <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Deals Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Showing {deals.length} of {total}{" "}
              {total === 1 ? "Deal" : "Deals"}
            </h2>
            {loadingFeed && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Updating...
              </span>
            )}
          </div>

          {deals.length === 0 && !loadingFeed ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
              <p className="text-slate-700 font-semibold mb-2">
                No matching deals found right now.
              </p>
              <p className="text-sm text-slate-500 mb-4">
                Try clearing filters or searching a broader keyword.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-orange-600 transition"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 transition-opacity ${
                  loadingFeed ? "opacity-60" : "opacity-100"
                }`}
              >
                {(savedOnly
                  ? deals.filter((d) => savedIds.includes(d.id))
                  : deals
                ).map((deal, idx) => (
                  <div
                    key={deal.id}
                    className="animate-fade-up flex flex-col"
                    style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                  >
                    <DealCard
                      deal={deal}
                      onOpenDetails={(d) => setActiveDeal(d)}
                    />
                  </div>
                ))}
              </div>

              {hasMore && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => fetchDealsPage(page + 1, true)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-orange-600 text-white text-sm font-bold transition shadow-xs"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading
                        more...
                      </>
                    ) : (
                      `Load More Deals (${total - deals.length} remaining)`
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {!activeCollection && collections.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-500" />
                Curated Collections
              </h2>
            </div>
            <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4">
              {collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className={`snap-start group rounded-2xl p-4 bg-gradient-to-br ${col.accentColor} text-white shadow-xs hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 flex flex-col justify-between min-h-[104px] min-w-[235px] sm:min-w-0 shrink-0 sm:shrink`}
                >
                  <div>
                    <h3 className="font-bold text-sm sm:text-base leading-snug">
                      {col.title}
                    </h3>
                    <p className="text-xs text-white/85 line-clamp-1 mt-0.5">
                      {col.subtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold mt-3 group-hover:translate-x-0.5 transition-transform">
                    Explore picks <ArrowRight className="w-3.5 h-3.5" />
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
