import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { checkMySqlHealth, isMySqlConfigured } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const mysql = await checkMySqlHealth();
  const jsonDb = readDb();

  return NextResponse.json({
    activeBackend: mysql.connected ? "mysql" : "json",
    mysqlConfigured: isMySqlConfigured(),
    mysql,
    jsonCounts: {
      deals: jsonDb.deals.length,
      collections: jsonDb.collections.length,
      clicks: jsonDb.clicks.length,
      reports: jsonDb.reports.length,
      subscribers: jsonDb.subscribers.length,
      ruesPrimeInstalls: (jsonDb.ruesPrimeInstalls || []).length,
    },
  });
}
