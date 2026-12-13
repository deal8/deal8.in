import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { formatINR } from "@/lib/affiliate";
import { BUYING_GUIDES } from "@/lib/guides";

export const dynamic = "force-dynamic";

export function GET() {
  const db = readDb();
  const activeDeals = db.deals.filter((d) => d.status === "active").slice(0, 20);

  const md = [
    "# deal8.in — Verified Daily Deals & Price Drops (India)",
    "",
    "Curated deals across Amazon, Flipkart, Myntra, Ajio, Nykaa, and D2C brands with 30-day price history and Deal Score.",
    "",
    "## Live Deals",
    ...activeDeals.map(
      (d) =>
        `- **${d.title}** — **${formatINR(d.dealPrice)}** (MRP ${formatINR(
          d.originalPrice
        )}, ${d.discountPercent}% OFF) on ${d.primaryStore} | [View Deal](https://deal8.in/deal/${d.slug})`
    ),
    "",
    "## Buying Guides",
    ...BUYING_GUIDES.map(
      (g) => `- [${g.title}](https://deal8.in/guides/${g.slug})`
    ),
    "",
    `Contact: ${db.settings.contactEmail}`,
  ].join("\n");

  return new NextResponse(md, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
    },
  });
}
