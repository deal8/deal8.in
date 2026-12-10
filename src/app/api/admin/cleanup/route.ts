import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const cutoffMs = Date.now() - 14 * 24 * 3600 * 1000;
  let archivedCount = 0;

  for (const deal of db.deals) {
    const updatedMs = new Date(deal.updatedAt).getTime();
    if (deal.status === "active" && updatedMs < cutoffMs) {
      deal.status = "expired";
      deal.updatedAt = new Date().toISOString();
      archivedCount++;
    }
  }

  if (archivedCount > 0) {
    writeDb(db);
  }

  return NextResponse.json({ archivedCount });
}
