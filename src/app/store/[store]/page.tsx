import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { queryDealsFeed } from "@/lib/feed";
import { StoreName } from "@/lib/types";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

const STORE_MAP: Record<string, StoreName> = {
  amazon: "Amazon",
  flipkart: "Flipkart",
  myntra: "Myntra",
  ajio: "Ajio",
  nykaa: "Nykaa",
  d2c: "D2C",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ store: string }>;
}): Promise<Metadata> {
  const { store } = await params;
  const storeName = STORE_MAP[store.toLowerCase()];
  if (!storeName) return { title: "Store Not Found — deal8.in" };

  return {
    title: `Today's Best ${storeName} Deals, Offers & Coupons — deal8.in`,
    description: `Browse verified ${storeName} price drops, flash deals, and active coupon codes updated hourly on deal8.in.`,
    alternates: {
      canonical: `/store/${store.toLowerCase()}`,
    },
  };
}

export default async function StoreHubPage({
  params,
}: {
  params: Promise<{ store: string }>;
}) {
  const { store } = await params;
  const storeName = STORE_MAP[store.toLowerCase()];
  if (!storeName) notFound();

  const db = readDb();
  const feed = queryDealsFeed(db.deals, {
    page: 1,
    limit: 12,
    store: storeName,
  });

  if (feed.total === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar telegramUrl={db.settings.telegramChannelUrl} />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {storeName} Deals Hub
          </h1>
          <p className="text-slate-600 text-sm">
            No active {storeName} deals right now—check back shortly or browse
            all live deals.
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
          >
            Browse All Deals
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <HomeClient
      initialDeals={feed.deals}
      initialTotal={feed.total}
      initialHasMore={feed.hasMore}
      collections={db.collections}
      telegramUrl={db.settings.telegramChannelUrl}
      initialStoreFilter={storeName}
      storePageTitle={`Today's Best ${storeName} Deals & Offers`}
    />
  );
}
