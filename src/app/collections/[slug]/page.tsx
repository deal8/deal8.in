import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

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

  const visibleDeals = db.deals.filter((d) => d.status !== "expired");

  return (
    <HomeClient
      initialDeals={visibleDeals}
      collections={db.collections}
      telegramUrl={db.settings.telegramChannelUrl}
      initialCollectionSlug={slug}
    />
  );
}
