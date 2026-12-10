"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Flame,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { CategoryName, Collection, Deal, StoreName } from "@/lib/types";
import { computeDealScore } from "@/lib/intelligence";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { DealCard } from "./DealCard";
import { DealModal } from "./DealModal";
import { DealFinderBar } from "./DealFinderBar";
import { AlertSubscribeBox } from "./AlertSubscribeBox";

interface HomeClientProps {
  initialDeals: Deal[];
  collections: Collection[];
  telegramUrl: string;
  initialCollectionSlug?: string;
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

type BudgetFilter = "all" | "under499" | "under999" | "under1999" | "off50";
type SortOption = "newest" | "score" | "popular" | "discount" | "price_asc";

export function HomeClient({
  initialDeals,
  collections,
  telegramUrl,
  initialCollectionSlug,
}: HomeClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState<"All" | StoreName>("All");
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | CategoryName
  >("All");
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [noticeBanner, setNoticeBanner] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("notice") ===
        "deal-not-found"
    ) {
      setNoticeBanner(true);
    }
  }, []);

  const activeCollection = collections.find(
    (c) => c.slug === initialCollectionSlug
  );

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = initialDeals.filter((deal) => {
      if (
        initialCollectionSlug &&
        !deal.collections.includes(initialCollectionSlug)
      ) {
        return false;
      }

      if (
        selectedStore !== "All" &&
        deal.primaryStore !== selectedStore &&
        deal.fallbackStore !== selectedStore
      ) {
        return false;
      }

      if (
        selectedCategory !== "All" &&
        deal.category !== selectedCategory
      ) {
        return false;
      }

      if (budgetFilter === "under499" && deal.dealPrice > 499) return false;
      if (budgetFilter === "under999" && deal.dealPrice > 999) return false;
      if (budgetFilter === "under1999" && deal.dealPrice > 1999) return false;
      if (budgetFilter === "off50" && deal.discountPercent < 50) return false;

      if (q) {
        const haystack =
          `${deal.title} ${deal.description} ${deal.category} ${deal.primaryStore} ${deal.collections.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "score")
        return computeDealScore(b).score - computeDealScore(a).score;
      if (sortBy === "popular") return (b.clicks || 0) - (a.clicks || 0);
      if (sortBy === "discount")
        return b.discountPercent - a.discountPercent;
      if (sortBy === "price_asc") return a.dealPrice - b.dealPrice;
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }, [
    initialDeals,
    initialCollectionSlug,
    searchQuery,
    selectedStore,
    selectedCategory,
    budgetFilter,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedStore("All");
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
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
        ) : (
          <>
            {/* Hero */}
            <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-10 relative overflow-hidden shadow-md">
              <div className="relative z-10 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-semibold mb-4">
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>Handpicked Price Drops • Updated Hourly</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
                  Today&apos;s Best Verified Deals Across{" "}
                  <span className="text-orange-400">
                    Amazon, Flipkart &amp; Myntra
                  </span>
                </h1>
                <p className="text-slate-300 text-sm sm:text-base mb-5">
                  No fake MRPs, no expired clutter. Direct multi-store links so
                  you always get the lowest live price.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setBudgetFilter("under499")}
                    className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition"
                  >
                    Under ₹499 Steals
                  </button>
                  <button
                    type="button"
                    onClick={() => setBudgetFilter("off50")}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    50%+ Off Deals
                  </button>
                </div>
                <DealFinderBar />
              </div>
              <div className="hidden lg:block absolute right-8 bottom-6 opacity-10">
                <Flame className="w-48 h-48 text-orange-400" />
              </div>
            </section>

            {/* Featured Collections */}
            {collections.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-orange-500" />
                    Curated Collections
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {collections.map((col) => (
                    <Link
                      key={col.id}
                      href={`/collections/${col.slug}`}
                      className={`group rounded-2xl p-4 bg-gradient-to-br ${col.accentColor} text-white shadow-xs hover:shadow-md transition flex flex-col justify-between min-h-[104px]`}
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
          </>
        )}

        {/* Filter Bar */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {STORES.map((store) => (
                <button
                  key={store}
                  type="button"
                  onClick={() => setSelectedStore(store)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    selectedStore === store
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {store}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="text-xs font-semibold bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="score">Highest Deal Score</option>
                <option value="popular">Most Popular</option>
                <option value="discount">Biggest Discount</option>
                <option value="price_asc">Price: Low to High</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as "All" | CategoryName)
              }
              className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700"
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
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                  budgetFilter === key
                    ? "bg-orange-100 text-orange-800 border border-orange-300"
                    : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}

            {(searchQuery ||
              selectedStore !== "All" ||
              selectedCategory !== "All" ||
              budgetFilter !== "all") && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-rose-600 hover:underline ml-auto"
              >
                Clear Filters
              </button>
            )}
          </div>
        </section>

        {/* Deals Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {filteredDeals.length}{" "}
              {filteredDeals.length === 1 ? "Deal" : "Deals"} Available
            </h2>
          </div>

          {filteredDeals.length === 0 ? (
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredDeals.map((deal) => (
                <DealCard
                  key={deal.id}
                  deal={deal}
                  onOpenDetails={(d) => setActiveDeal(d)}
                />
              ))}
            </div>
          )}
        </section>

        <AlertSubscribeBox />
      </main>

      <Footer />

      <DealModal deal={activeDeal} onClose={() => setActiveDeal(null)} />
    </div>
  );
}
