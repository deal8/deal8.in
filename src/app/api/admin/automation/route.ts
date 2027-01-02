import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { isMySqlConfigured } from "@/lib/mysql";
import {
  TELEGRAM_MAX_DAILY_POSTS,
  TELEGRAM_MIN_DEAL_SCORE,
  TELEGRAM_MIN_DISCOUNT_PERCENT,
  countTelegramPostsLast24h,
  getConfiguredNicheChannels,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const activeDeals = db.deals.filter((d) => d.status === "active").length;
  const expiredDeals = db.deals.filter((d) => d.status === "expired").length;
  const outOfStockDeals = db.deals.filter(
    (d) => d.status === "out_of_stock"
  ).length;
  const telegramPosted24h = countTelegramPostsLast24h(
    db.deals,
    db.telegramCapResetAt
  );
  const nicheChannels = getConfiguredNicheChannels(db);

  return NextResponse.json({
    status: {
      cuelinksConfigured: Boolean(
        db.settings.cuelinksApiKey || process.env.CUELINKS_API_KEY
      ),
      telegramBotConfigured: Boolean(
        db.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN
      ),
      telegramChannelConfigured: Boolean(
        db.settings.telegramChatId || process.env.TELEGRAM_CHAT_ID
      ),
      telegramAdminChatConfigured: Boolean(process.env.TELEGRAM_ADMIN_CHAT_ID),
      telegramWebhookSecretConfigured: Boolean(
        process.env.TELEGRAM_WEBHOOK_SECRET
      ),
      cronSecretConfigured: Boolean(process.env.CRON_SECRET),
      mysqlConfigured: isMySqlConfigured(),
      metaInstagramConfigured: Boolean(
        process.env.META_ACCESS_TOKEN && process.env.META_IG_USER_ID
      ),
      metaFacebookConfigured: Boolean(
        process.env.META_ACCESS_TOKEN && process.env.META_FB_PAGE_ID
      ),
    },
    stats: {
      activeDeals,
      expiredDeals,
      outOfStockDeals,
      totalDeals: db.deals.length,
      telegramPosted24h,
      telegramDailyCap: TELEGRAM_MAX_DAILY_POSTS,
      telegramMinDiscount: TELEGRAM_MIN_DISCOUNT_PERCENT,
      telegramMinScore: TELEGRAM_MIN_DEAL_SCORE,
      nicheChannels,
    },
    logs: Array.isArray(db.automationLogs) ? db.automationLogs : [],
  });
}

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const nowIso = new Date().toISOString();
  db.telegramCapResetAt = nowIso;
  db.telegramChannelPosts = {};
  writeDb(db);

  return NextResponse.json({
    ok: true,
    resetAt: nowIso,
  });
}
