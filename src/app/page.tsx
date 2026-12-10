import { readDb } from "@/lib/db";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDb();
  const visibleDeals = db.deals.filter((d) => d.status !== "expired");

  return (
    <HomeClient
      initialDeals={visibleDeals}
      collections={db.collections}
      telegramUrl={db.settings.telegramChannelUrl}
    />
  );
}
