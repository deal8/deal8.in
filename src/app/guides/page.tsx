import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { getAllGuides, matchDealsForGuide } from "@/lib/guides";
import { readDb } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Smart Buying Guides & Top Picks — deal8.in",
  description:
    "Evergreen buying guides comparing verified Indian deals across Amazon, Flipkart, Myntra, and Ajio.",
};

export default function GuidesIndexPage() {
  const db = readDb();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar telegramUrl={db.settings.telegramChannelUrl} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5" />
            Evergreen Buying Guides
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            Smart Shopping Guides (Updated with Live Deals)
          </h1>
          <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
            Honest comparisons and budget picks—every guide automatically pulls
            live verified prices from our database.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {getAllGuides(db.deals).map((guide) => {
            const count = matchDealsForGuide(guide, db.deals).length;
            return (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="group bg-white rounded-3xl border border-slate-200 p-6 flex flex-col justify-between hover:border-orange-300 hover:shadow-md transition"
              >
                <div>
                  <span className="text-xs font-bold text-orange-600 uppercase">
                    {guide.category || "Curated"} • {count} Live Picks
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-2 group-hover:text-orange-600 transition">
                    {guide.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2">
                    {guide.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 mt-5">
                  Read Guide &amp; Compare <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
