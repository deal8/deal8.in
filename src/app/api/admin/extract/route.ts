import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { extractDealFromUrl } from "@/lib/intelligence";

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

    const draft = await extractDealFromUrl(url);
    return NextResponse.json({ draft });
  } catch {
    return NextResponse.json(
      { error: "Failed to extract details from URL." },
      { status: 500 }
    );
  }
}
