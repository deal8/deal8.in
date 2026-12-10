import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount } from "@/lib/affiliate";

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCronAuth =
    Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;
  const isAdmin = await isAdminAuthenticated();

  if (!isAdmin && !isCronAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const activeDeals = db.deals.filter((d) => d.status === "active").slice(0, 15);
  const today = new Date().toISOString().slice(0, 10);

  let checked = 0;
  let priceDrops = 0;
  let flaggedOos = 0;

  await Promise.all(
    activeDeals.map(async (deal) => {
      checked++;
      try {
        const res = await fetch(deal.primaryUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Accept-Language": "en-IN,en;q=0.9",
          },
          redirect: "follow",
          signal: AbortSignal.timeout(5000),
        });

        if (res.status === 404) {
          deal.status = "out_of_stock";
          deal.updatedAt = new Date().toISOString();
          flaggedOos++;
          return;
        }

        if (res.ok) {
          const html = await res.text();
          if (/currently unavailable|out of stock|sold out/i.test(html)) {
            deal.status = "out_of_stock";
            deal.updatedAt = new Date().toISOString();
            flaggedOos++;
            return;
          }

          const priceMatch = html.match(/₹\s*([\d,]{2,7})/);
          if (priceMatch) {
            const livePrice = Number(priceMatch[1].replace(/,/g, ""));
            if (
              livePrice > 50 &&
              livePrice < deal.originalPrice * 1.5 &&
              livePrice < deal.dealPrice
            ) {
              deal.dealPrice = livePrice;
              deal.discountPercent = calculateDiscount(
                deal.originalPrice,
                livePrice
              );
              const hist = deal.priceHistory || [];
              hist.push({ date: today, price: livePrice });
              deal.priceHistory = hist.slice(-30);
              deal.updatedAt = new Date().toISOString();
              priceDrops++;
            }
          }
        }
      } catch {
        // Ignore transient network errors
      }
    })
  );

  writeDb(db);
  return NextResponse.json({ checked, priceDrops, flaggedOos });
}
