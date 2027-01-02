import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { isSafeHttpUrl } from "@/lib/validation";

const ALLOWED_SETTINGS_KEYS = [
  "siteName",
  "amazonTag",
  "cuelinksId",
  "cuelinksApiKey",
  "telegramChannelUrl",
  "whatsappChannelUrl",
  "telegramBotToken",
  "telegramChatId",
  "telegramFitnessChatId",
  "telegramTechChatId",
  "telegramFashionChatId",
  "telegramBeautyChatId",
  "telegramHomeChatId",
  "contactEmail",
] as const;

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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  for (const urlKey of ["telegramChannelUrl", "whatsappChannelUrl"] as const) {
    const val = body[urlKey];
    if (val !== undefined && val !== "" && !isSafeHttpUrl(String(val))) {
      return NextResponse.json(
        { error: `${urlKey} must be a valid http:// or https:// URL.` },
        { status: 400 }
      );
    }
  }

  const safeUpdate: Record<string, string> = {};
  for (const key of ALLOWED_SETTINGS_KEYS) {
    if (body[key] !== undefined) {
      safeUpdate[key] = String(body[key]).trim();
    }
  }

  const db = readDb();
  db.settings = {
    ...db.settings,
    ...safeUpdate,
  };
  writeDb(db);
  return NextResponse.json({ settings: db.settings });
}
