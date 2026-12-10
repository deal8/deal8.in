import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount } from "@/lib/affiliate";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const db = readDb();
  const idx = db.deals.findIndex((d) => d.id === id);

  if (idx === -1) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const existing = db.deals[idx];
  const originalPrice =
    body.originalPrice !== undefined
      ? Number(body.originalPrice)
      : existing.originalPrice;
  const dealPrice =
    body.dealPrice !== undefined ? Number(body.dealPrice) : existing.dealPrice;

  const today = new Date().toISOString().slice(0, 10);
  const prevHistory = existing.priceHistory || [
    { date: existing.createdAt.slice(0, 10), price: existing.dealPrice },
  ];
  const nextHistory =
    dealPrice !== existing.dealPrice
      ? [...prevHistory, { date: today, price: dealPrice }].slice(-30)
      : prevHistory;

  const updated = {
    ...existing,
    ...body,
    originalPrice,
    dealPrice,
    discountPercent: calculateDiscount(originalPrice, dealPrice),
    priceHistory: nextHistory,
    updatedAt: new Date().toISOString(),
  };

  db.deals[idx] = updated;
  writeDb(db);

  return NextResponse.json({ deal: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = readDb();
  const before = db.deals.length;
  db.deals = db.deals.filter((d) => d.id !== id);

  if (db.deals.length === before) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  writeDb(db);
  return NextResponse.json({ deleted: true });
}
