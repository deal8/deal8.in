"use client";

import Link from "next/link";
import { Flame, Search, Send, ShieldCheck } from "lucide-react";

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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/logo.svg"
            alt="deal8.in logo"
            className="w-9 h-9 rounded-xl shadow-xs"
          />
          <div className="leading-tight">
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              deal8<span className="text-orange-600">.in</span>
            </span>
            <p className="text-[10px] font-medium text-slate-500 hidden sm:block">
              Verified India Deals
            </p>
          </div>
        </Link>

        {onSearchChange ? (
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search earbuds, sneakers, serum, Amazon..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-100 border border-transparent focus:border-orange-400 focus:bg-white rounded-xl outline-none transition"
            />
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <nav className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/guides"
            className="hidden sm:inline-flex items-center px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-semibold transition"
          >
            Guides
          </Link>
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs sm:text-sm font-semibold transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Join Telegram</span>
          </a>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium transition"
          >
            <ShieldCheck className="w-4 h-4 text-slate-500" />
            <span className="hidden md:inline">Admin</span>
          </Link>
        </nav>
      </div>

      {/* Mobile-friendly Quick Navigation Strip */}
      <div className="border-t border-slate-100 bg-slate-50/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center gap-4 overflow-x-auto text-xs font-semibold text-slate-600">
          <Link href="/" className="hover:text-orange-600 whitespace-nowrap">
            All Deals
          </Link>
          <Link
            href="/guides"
            className="hover:text-orange-600 whitespace-nowrap"
          >
            Buying Guides
          </Link>
          <Link
            href="/store/amazon"
            className="hover:text-orange-600 whitespace-nowrap"
          >
            Amazon
          </Link>
          <Link
            href="/store/flipkart"
            className="hover:text-orange-600 whitespace-nowrap"
          >
            Flipkart
          </Link>
          <Link
            href="/store/myntra"
            className="hover:text-orange-600 whitespace-nowrap"
          >
            Myntra
          </Link>
          <Link
            href="/store/ajio"
            className="hover:text-orange-600 whitespace-nowrap"
          >
            Ajio
          </Link>
          <Link
            href="/store/nykaa"
            className="hover:text-orange-600 whitespace-nowrap"
          >
            Nykaa
          </Link>
        </div>
      </div>
    </header>
  );
}
