import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_RUES_PRIME_CONFIG, readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated, isRuesPrimeAuthenticated } from "@/lib/auth";
import { NoticeType, RuesPrimeConfig } from "@/lib/types";
import {
  FESTIVAL_THEMES,
  getIstDateParts,
  resolveActiveTheme,
  ThemeMode,
} from "@/lib/festivalThemes";

export const dynamic = "force-dynamic";

function isValidNoticeType(v: unknown): v is NoticeType {
  return v === "info" || v === "warning" || v === "promo";
}

function isValidThemeMode(v: unknown): v is ThemeMode {
  return typeof v === "string" && (v === "auto" || v in FESTIVAL_THEMES);
}

function buildResponsePayload(config: RuesPrimeConfig) {
  const now = new Date();
  const ist = getIstDateParts(now);
  const mode: ThemeMode = isValidThemeMode(config.themeMode)
    ? config.themeMode
    : "auto";
  const activeTheme = resolveActiveTheme(mode, now);

  return {
    ok: true,
    serverTime: now.toISOString(),
    serverDate: ist.dateStr,
    timezone: "Asia/Kolkata",
    activeTheme,
    config: {
      ...config,
      noticeType: isValidNoticeType(config.noticeType)
        ? config.noticeType
        : "info",
      noticePopup: Boolean(config.noticePopup),
      themeMode: mode,
    },
  };
}

export async function GET() {
  const db = readDb();
  const config: RuesPrimeConfig = {
    ...DEFAULT_RUES_PRIME_CONFIG,
    ...(db.ruesPrime ?? {}),
  };

  return NextResponse.json(buildResponsePayload(config), {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await isRuesPrimeAuthenticated())) {
    return NextResponse.json(
      { error: "Rues Prime is locked. Please unlock with password." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as Partial<RuesPrimeConfig>;
    const db = readDb();
    const current: RuesPrimeConfig = {
      ...DEFAULT_RUES_PRIME_CONFIG,
      ...(db.ruesPrime ?? {}),
    };

    const next: RuesPrimeConfig = {
      maintenanceEnabled:
        typeof body.maintenanceEnabled === "boolean"
          ? body.maintenanceEnabled
          : current.maintenanceEnabled,
      maintenanceMessage:
        typeof body.maintenanceMessage === "string"
          ? body.maintenanceMessage.trim()
          : current.maintenanceMessage,
      latestVersion:
        typeof body.latestVersion === "string"
          ? body.latestVersion.trim()
          : current.latestVersion,
      forceUpdate:
        typeof body.forceUpdate === "boolean"
          ? body.forceUpdate
          : current.forceUpdate,
      updateUrl:
        typeof body.updateUrl === "string"
          ? body.updateUrl.trim()
          : current.updateUrl,
      updateMessage:
        typeof body.updateMessage === "string"
          ? body.updateMessage.trim()
          : current.updateMessage,
      noticeEnabled:
        typeof body.noticeEnabled === "boolean"
          ? body.noticeEnabled
          : current.noticeEnabled,
      noticeTitle:
        typeof body.noticeTitle === "string"
          ? body.noticeTitle.trim()
          : current.noticeTitle,
      noticeMessage:
        typeof body.noticeMessage === "string"
          ? body.noticeMessage.trim()
          : current.noticeMessage,
      noticeType: isValidNoticeType(body.noticeType)
        ? body.noticeType
        : isValidNoticeType(current.noticeType)
          ? current.noticeType
          : "info",
      noticePopup:
        typeof body.noticePopup === "boolean"
          ? body.noticePopup
          : Boolean(current.noticePopup),
      themeMode: isValidThemeMode(body.themeMode)
        ? body.themeMode
        : isValidThemeMode(current.themeMode)
          ? current.themeMode
          : "auto",
      telegramUrl:
        typeof body.telegramUrl === "string"
          ? body.telegramUrl.trim()
          : current.telegramUrl,
      whatsappUrl:
        typeof body.whatsappUrl === "string"
          ? body.whatsappUrl.trim()
          : current.whatsappUrl,
      firewallEnabled:
        typeof body.firewallEnabled === "boolean"
          ? body.firewallEnabled
          : current.firewallEnabled,
      crosshairEnabled:
        typeof body.crosshairEnabled === "boolean"
          ? body.crosshairEnabled
          : current.crosshairEnabled,
      boosterEnabled:
        typeof body.boosterEnabled === "boolean"
          ? body.boosterEnabled
          : current.boosterEnabled,
      floatingEnabled:
        typeof body.floatingEnabled === "boolean"
          ? body.floatingEnabled
          : current.floatingEnabled,
      workspaceEnabled:
        typeof body.workspaceEnabled === "boolean"
          ? body.workspaceEnabled
          : current.workspaceEnabled,
      updatedAt: new Date().toISOString(),
    };

    db.ruesPrime = next;
    writeDb(db);

    return NextResponse.json(buildResponsePayload(next));
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
