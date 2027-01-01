import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount } from "@/lib/affiliate";
import { isSafeHttpUrl } from "@/lib/validation";

const ALLOWED_PATCH_FIELDS = [
  "title",
  "slug",
  "description",
  "highlights",
  "imageUrl",
  "category",
  "primaryStore",
  "primaryUrl",
  "fallbackStore",
  "fallbackUrl",
  "couponCode",
  "collections",
  "badge",
  "status",
] as const;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { id } = await context.params;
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

  if (!Number.isFinite(dealPrice) || dealPrice <= 0) {
    return NextResponse.json(
      { error: "Deal price must be a positive number." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    return NextResponse.json(
      { error: "Original price must be a valid number." },
      { status: 400 }
    );
  }

  if (body.primaryUrl !== undefined && !isSafeHttpUrl(String(body.primaryUrl))) {
    return NextResponse.json(
      { error: "Primary URL must be a valid http:// or https:// URL." },
      { status: 400 }
    );
  }
  if (
    body.fallbackUrl !== undefined &&
    body.fallbackUrl !== "" &&
    body.fallbackUrl !== null &&
    !isSafeHttpUrl(String(body.fallbackUrl))
  ) {
    return NextResponse.json(
      { error: "Fallback URL must be a valid http:// or https:// URL." },
      { status: 400 }
    );
  }
  if (
    body.imageUrl !== undefined &&
    body.imageUrl !== "" &&
    !isSafeHttpUrl(String(body.imageUrl))
  ) {
    return NextResponse.json(
      { error: "Image URL must be a valid http:// or https:// URL." },
      { status: 400 }
    );
  }

  const safePatch: Record<string, unknown> = {};
  for (const field of ALLOWED_PATCH_FIELDS) {
    if (body[field] !== undefined) {
      safePatch[field] = body[field];
    }
  }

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
    ...safePatch,
    id: existing.id,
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
