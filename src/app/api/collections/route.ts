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

  const body = await req.json();
  const title = String(body.title || "").trim();
  if (!title) {
    return NextResponse.json(
      { error: "Collection title is required" },
      { status: 400 }
    );
  }

  const db = readDb();
  const slug = slugify(body.slug || title) || `col-${Date.now()}`;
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
    subtitle: String(body.subtitle || "").trim(),
    accentColor: body.accentColor || "from-orange-500 to-rose-500",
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
  db.collections = db.collections.filter((c) => c.id !== id);
  writeDb(db);
  return NextResponse.json({ deleted: true });
}
