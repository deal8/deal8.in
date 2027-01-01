import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { smartDealFinder } from "@/lib/intelligence";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = String(body?.query || "").trim().slice(0, 200);

    if (!query || query.length < 2) {
      return NextResponse.json(
        { error: "Please enter what you are looking for." },
        { status: 400 }
      );
    }

    const db = readDb();
    const result = await smartDealFinder(query, db.deals);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to process deal finder query." },
      { status: 500 }
    );
  }
}
