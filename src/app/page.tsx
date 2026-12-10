import { readDb } from "@/lib/db";
import { queryDealsFeed } from "@/lib/feed";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDb();
  const feed = queryDealsFeed(db.deals, { page: 1, limit: 12 });

  return (
    <HomeClient
      initialDeals={feed.deals}
      initialTotal={feed.total}
      initialHasMore={feed.hasMore}
      collections={db.collections}
      telegramUrl={db.settings.telegramChannelUrl}
    />
  );
}
