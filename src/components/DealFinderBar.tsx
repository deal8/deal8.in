"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, Sparkles, X } from "lucide-react";
import { Deal } from "@/lib/types";
import { formatINR } from "@/lib/affiliate";
import { StoreBadge } from "./StoreBadge";

interface FinderRec {
  deal: Deal;
  score: { score: number; label: string; colorClass: string };
  reason: string;
}

const QUICK_PROMPTS = [
  "Earbuds under 1500",
  "WFH desk gadgets under 2000",
  "Sneakers under 2000",
  "Gym essentials under 1000",
];

export function DealFinderBar() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [recs, setRecs] = useState<FinderRec[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const runFinder = async (searchText: string) => {
    const q = searchText.trim();
    if (!q) return;
    setQuery(q);
    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch("/api/finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary || "");
        setRecs(data.recommendations || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const clearFinder = () => {
    setQuery("");
    setSummary("");
    setRecs([]);
    setHasSearched(false);
  };

  return (
    <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4">
      <form
        toolname="search_deal8_deals"
        tooldescription="Find verified Indian e-commerce deals on deal8.in by product keyword or budget in INR"
        onSubmit={(e) => {
          e.preventDefault();
          runFinder(query);
        }}
        className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-1.5 sm:p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
      >
        <div className="flex items-center gap-2 flex-1 px-2">
          <Sparkles className="w-4 h-4 text-orange-400 shrink-0" />
          <input
            type="text"
            name="query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask AI Finder: 'earbuds under 1500'..."
            className="w-full bg-transparent text-white placeholder:text-slate-300 text-base sm:text-sm outline-none py-1.5"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 sm:py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Finding...
            </>
          ) : (
            "Find Best Deals"
          )}
        </button>
      </form>

      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2">
        <span className="text-[11px] text-slate-400 font-medium shrink-0">Try:</span>
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => runFinder(prompt)}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-medium whitespace-nowrap shrink-0 transition"
          >
            {prompt}
          </button>
        ))}
      </div>

      {hasSearched && !loading && (
        <div className="bg-white text-slate-900 rounded-2xl p-4 sm:p-5 shadow-xl border border-slate-200 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-orange-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> AI Deal Recommendations
              </p>
              <p className="text-sm font-semibold text-slate-800 mt-0.5">
                {summary}
              </p>
            </div>
            <button
              type="button"
              onClick={clearFinder}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {recs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {recs.map(({ deal, score, reason }) => (
                <div
                  key={deal.id}
                  className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between bg-slate-50/70"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <StoreBadge store={deal.primaryStore} />
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${score.colorClass}`}
                      >
                        {score.score}/100
                      </span>
                    </div>
                    <Link
                      href={`/deal/${deal.slug}`}
                      className="text-sm font-bold text-slate-900 hover:text-orange-600 line-clamp-2"
                    >
                      {deal.title}
                    </Link>
                    <p className="text-[11px] text-slate-600 mt-1.5">
                      {reason}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-base font-extrabold text-slate-900">
                      {formatINR(deal.dealPrice)}
                    </span>
                    <a
                      href={`/go/${deal.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-orange-600 text-white text-xs font-bold transition"
                    >
                      Grab <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
