import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { formatINR } from "@/lib/affiliate";
import { isRealProductImage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function guessImageMime(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export function GET() {
  const db = readDb();
  const baseUrl = "https://deal8.in";
  const activeDeals = db.deals
    .filter((d) => d.status === "active")
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 30);

  const itemsXml = activeDeals
    .map((d) => {
      const link = `${baseUrl}/deal/${d.slug}`;
      const ts = Date.parse(d.updatedAt || d.createdAt);
      const pubDate = (Number.isFinite(ts) ? new Date(ts) : new Date()).toUTCString();
      const desc = `${d.title} is available on ${d.primaryStore} for ${formatINR(d.dealPrice)} (${d.discountPercent}% OFF, MRP ${formatINR(d.originalPrice)}). ${d.description}`;
      const hasImg = isRealProductImage(d.imageUrl);
      const mediaXml = hasImg
        ? `\n      <enclosure url="${escapeXml(d.imageUrl)}" length="0" type="${guessImageMime(d.imageUrl)}" />\n      <media:content url="${escapeXml(d.imageUrl)}" medium="image" />`
        : "";
      return `    <item>
      <title>${escapeXml(`${d.title} — ${formatINR(d.dealPrice)} (${d.discountPercent}% Off)`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(d.category)}</category>
      <description>${escapeXml(desc)}</description>${mediaXml}
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>deal8.in — Verified Daily Deals &amp; Price Drops</title>
    <link>${baseUrl}</link>
    <description>Live verified Indian e-commerce deals across Amazon, Flipkart, Myntra, Ajio, and Nykaa.</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=900",
    },
  });
}
