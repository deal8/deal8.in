import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export interface HealthCheckItem {
  dealId: string;
  title: string;
  store: string;
  url: string;
  statusCode: number;
  healthy: boolean;
  note: string;
}

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const activeDeals = db.deals
    .filter((d) => d.status === "active")
    .slice(0, 20);

  const results: HealthCheckItem[] = await Promise.all(
    activeDeals.map(async (deal) => {
      try {
        const res = await fetch(deal.primaryUrl, {
          method: "HEAD",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          },
          redirect: "follow",
          signal: AbortSignal.timeout(5000),
        });

        const healthy = res.status < 400 || res.status === 403 || res.status === 405;
        return {
          dealId: deal.id,
          title: deal.title,
          store: deal.primaryStore,
          url: deal.primaryUrl,
          statusCode: res.status,
          healthy,
          note:
            res.status === 404
              ? "404 Not Found — consider expiring"
              : res.status === 403 || res.status === 405
              ? "Reachable (bot-protected)"
              : `OK (${res.status})`,
        };
      } catch {
        return {
          dealId: deal.id,
          title: deal.title,
          store: deal.primaryStore,
          url: deal.primaryUrl,
          statusCode: 0,
          healthy: false,
          note: "Timeout or unreachable",
        };
      }
    })
  );

  return NextResponse.json({ results });
}
