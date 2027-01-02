import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { DatabaseSchema } from "@/lib/types";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  return new NextResponse(JSON.stringify(db, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="deal8-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<DatabaseSchema>;
    if (!Array.isArray(body.deals) || !Array.isArray(body.collections)) {
      return NextResponse.json(
        { error: "Invalid backup JSON format." },
        { status: 400 }
      );
    }

    const current = readDb();
    writeDb({
      deals: body.deals,
      collections: body.collections,
      clicks: Array.isArray(body.clicks) ? body.clicks : current.clicks,
      reports: Array.isArray(body.reports) ? body.reports : current.reports,
      subscribers: Array.isArray(body.subscribers)
        ? body.subscribers
        : current.subscribers,
      settings: { ...current.settings, ...(body.settings || {}) },
      ruesPrime: body.ruesPrime
        ? { ...(current.ruesPrime || {}), ...body.ruesPrime }
        : current.ruesPrime,
      ruesPrimeInstalls: Array.isArray(body.ruesPrimeInstalls)
        ? body.ruesPrimeInstalls
        : current.ruesPrimeInstalls,
      automationLogs: Array.isArray(body.automationLogs)
        ? body.automationLogs
        : current.automationLogs,
      cuelinksNextPage:
        typeof body.cuelinksNextPage === "number" &&
        Number.isFinite(body.cuelinksNextPage) &&
        body.cuelinksNextPage >= 1
          ? Math.floor(body.cuelinksNextPage)
          : current.cuelinksNextPage,
      lastAutopilotSource:
        body.lastAutopilotSource === "rss" || body.lastAutopilotSource === "cuelinks"
          ? body.lastAutopilotSource
          : current.lastAutopilotSource,
      lastWeeklyRecapKey:
        typeof body.lastWeeklyRecapKey === "string"
          ? body.lastWeeklyRecapKey
          : current.lastWeeklyRecapKey,
      recentTelegramTitles: Array.isArray(body.recentTelegramTitles)
        ? body.recentTelegramTitles
        : current.recentTelegramTitles,
      telegramCapResetAt:
        typeof body.telegramCapResetAt === "string"
          ? body.telegramCapResetAt
          : current.telegramCapResetAt,
      telegramChannelPosts:
        body.telegramChannelPosts && typeof body.telegramChannelPosts === "object"
          ? body.telegramChannelPosts
          : current.telegramChannelPosts,
    });

    return NextResponse.json({
      restored: true,
      dealsCount: body.deals.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to restore backup." },
      { status: 400 }
    );
  }
}
