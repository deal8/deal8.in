import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  const db = readDb();
  const isAdmin = await isAdminAuthenticated();

  if (isAdmin) {
    return NextResponse.json({ settings: db.settings });
  }

  return NextResponse.json({
    settings: {
      siteName: db.settings.siteName,
      telegramChannelUrl: db.settings.telegramChannelUrl,
      whatsappChannelUrl: db.settings.whatsappChannelUrl,
      contactEmail: db.settings.contactEmail,
    },
  });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const db = readDb();
  db.settings = {
    ...db.settings,
    ...body,
  };
  writeDb(db);
  return NextResponse.json({ settings: db.settings });
}
