import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { queryDealsFeed } from "@/lib/feed";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = readDb();
  const col = db.collections.find((c) => c.slug === slug);
  if (!col) return { title: "Collection Not Found — deal8.in" };

  return {
    title: `${col.title} — Curated Deals | deal8.in`,
    description: col.subtitle || `Explore ${col.title} on deal8.in`,
    alternates: {
      canonical: `/collections/${col.slug}`,
    },
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = readDb();
  const exists = db.collections.some((c) => c.slug === slug);

  if (!exists) {
    notFound();
  }

  const feed = queryDealsFeed(db.deals, {
    page: 1,
    limit: 12,
    collection: slug,
  });

  return (
    <HomeClient
      initialDeals={feed.deals}
      initialTotal={feed.total}
      initialHasMore={feed.hasMore}
      collections={db.collections}
      telegramUrl={db.settings.telegramChannelUrl}
      initialCollectionSlug={slug}
    />
  );
}
