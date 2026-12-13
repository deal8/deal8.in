import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { formatINR } from "@/lib/affiliate";
import { BUYING_GUIDES } from "@/lib/guides";

export const dynamic = "force-dynamic";

export function GET() {
  const db = readDb();
  const activeDeals = db.deals.filter((d) => d.status === "active").slice(0, 15);

  const lines: string[] = [
    "# deal8.in",
    "",
    "> deal8.in is an Indian curated e-commerce deals, price-drop tracking, and buying guide platform covering Amazon, Flipkart, Myntra, Ajio, Nykaa, and D2C brands.",
    "",
    "## Key Pages",
    "- [Home & Live Deals](https://deal8.in/): Browse verified daily deals with Deal Score and multi-store filters.",
    "- [Buying Guides](https://deal8.in/guides): Evergreen product comparison guides updated with live prices.",
    "- [About](https://deal8.in/about): Platform mission and curation methodology.",
    "- [Affiliate Disclosure](https://deal8.in/disclosure): Transparent affiliate partnership disclosure.",
    `- [Contact](https://deal8.in/contact): Reach us at ${db.settings.contactEmail}.`,
    "",
    "## Store Hubs",
    "- [Amazon Deals](https://deal8.in/store/amazon)",
    "- [Flipkart Deals](https://deal8.in/store/flipkart)",
    "- [Myntra Deals](https://deal8.in/store/myntra)",
    "- [Ajio Deals](https://deal8.in/store/ajio)",
    "- [Nykaa Deals](https://deal8.in/store/nykaa)",
    "",
    "## Buying Guides",
    ...BUYING_GUIDES.map(
      (g) => `- [${g.title}](https://deal8.in/guides/${g.slug}): ${g.subtitle}`
    ),
    "",
    "## Top Active Deals",
    ...activeDeals.map(
      (d) =>
        `- [${d.title}](https://deal8.in/deal/${d.slug}): ${formatINR(d.dealPrice)} (${d.discountPercent}% off MRP ${formatINR(d.originalPrice)}) on ${d.primaryStore}`
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
