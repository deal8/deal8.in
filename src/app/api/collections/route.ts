import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { slugify } from "@/lib/affiliate";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ collections: db.collections });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const title = String(body.title || "").trim().slice(0, 80);
  if (!title) {
    return NextResponse.json(
      { error: "Collection title is required" },
      { status: 400 }
    );
  }

  const db = readDb();
  const slug = slugify(String(body.slug || title)) || `col-${Date.now()}`;
  if (db.collections.some((c) => c.slug === slug)) {
    return NextResponse.json(
      { error: "Collection slug already exists" },
      { status: 409 }
    );
  }

  const newCollection = {
    id: `col-${Date.now()}`,
    slug,
    title,
    subtitle: String(body.subtitle || "").trim().slice(0, 140),
    accentColor:
      typeof body.accentColor === "string" && body.accentColor.trim()
        ? body.accentColor.trim()
        : "from-orange-500 to-rose-500",
    featured: Boolean(body.featured ?? true),
  };

  db.collections.push(newCollection);
  writeDb(db);
  return NextResponse.json({ collection: newCollection }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = readDb();
  const target = db.collections.find((c) => c.id === id);
  if (!target) {
    return NextResponse.json(
      { error: "Collection not found" },
      { status: 404 }
    );
  }

  db.collections = db.collections.filter((c) => c.id !== id);
  // Clean up orphan slug references on deals
  for (const deal of db.deals) {
    if (deal.collections.includes(target.slug)) {
      deal.collections = deal.collections.filter((s) => s !== target.slug);
    }
  }
  writeDb(db);
  return NextResponse.json({ deleted: true });
}
