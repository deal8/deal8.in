import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { extractDealFromUrl, normalizeProductUrl } from "@/lib/intelligence";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const url = String(body?.url || "").trim();

    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "Please paste a valid http/https product URL." },
        { status: 400 }
      );
    }

    const db = readDb();
    const normalizedInput = normalizeProductUrl(url);
    const existing = db.deals.find(
      (d) => normalizeProductUrl(d.primaryUrl) === normalizedInput
    );

    const draft = await extractDealFromUrl(url);
    return NextResponse.json({
      draft,
      duplicateDeal: existing
        ? { id: existing.id, title: existing.title, slug: existing.slug }
        : null,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to extract details from URL." },
      { status: 500 }
    );
  }
}
