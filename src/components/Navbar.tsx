"use client";

import Link from "next/link";
import { BookOpen, Search, Send, X } from "lucide-react";

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  telegramUrl?: string;
}

export function Navbar({
  searchQuery = "",
  onSearchChange,
  telegramUrl = "https://t.me/deal8in",
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 supports-[backdrop-filter]:bg-white/80 backdrop-blur-md border-b border-slate-200/75 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="h-14 sm:h-16 flex items-center justify-between gap-2.5 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <img
              src="/logo.svg"
              alt="deal8.in logo"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl shadow-xs group-hover:scale-105 transition-transform"
            />
            <div className="leading-tight">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                deal8<span className="text-orange-600">.in</span>
              </span>
              <p className="text-[10px] font-medium text-slate-500 hidden sm:block">
                Verified India Deals
              </p>
            </div>
          </Link>

          {onSearchChange ? (
            <div className="hidden md:block flex-1 max-w-lg relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search earbuds, sneakers, serum, Amazon..."
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-100/90 border border-slate-200/70 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 rounded-xl outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex-1" />
          )}

          <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/guides"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 text-xs sm:text-sm font-semibold transition"
            >
              <BookOpen className="w-3.5 h-3.5 hidden sm:inline text-slate-500" />
              <span>Guides</span>
            </Link>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="sm:hidden">Alerts</span>
              <span className="hidden sm:inline">Join Telegram</span>
            </a>
          </nav>
        </div>

        {/* Dedicated full-width search bar on mobile / small tablets (exact height: 40px + 10px pb = 50px) */}
        {onSearchChange && (
          <div className="md:hidden pb-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search earbuds, sneakers, Amazon..."
                className="w-full h-10 pl-9 pr-9 text-base sm:text-sm bg-slate-100 border border-slate-200/70 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 rounded-xl outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
