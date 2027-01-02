import fs from "fs";
import path from "path";
import { DatabaseSchema, RuesPrimeConfig } from "./types";
import { INITIAL_DB } from "./seed";

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

export const DEFAULT_RUES_PRIME_CONFIG: RuesPrimeConfig = {
  maintenanceEnabled: false,
  maintenanceMessage: "Rues Prime is under scheduled maintenance. Please check back soon.",
  latestVersion: "1.9",
  forceUpdate: false,
  updateUrl: "https://telegram.me/ruesprime",
  updateMessage: "A new version of Rues Prime is available with improvements and fixes.",
  noticeEnabled: false,
  noticeTitle: "Rues Prime Notice",
  noticeMessage: "",
  noticeType: "info",
  noticePopup: false,
  themeMode: "auto",
  telegramUrl: "https://telegram.me/ruesprime",
  whatsappUrl: "https://whatsapp.com/channel/0029VbE97wjGufIpyLVD1a2v",
  firewallEnabled: true,
  crosshairEnabled: true,
  boosterEnabled: true,
  floatingEnabled: true,
  workspaceEnabled: true,
  updatedAt: new Date().toISOString(),
};

const globalForDb = globalThis as unknown as {
  __deal8DbCache?: DatabaseSchema | null;
  __deal8DbMtimeMs?: number | null;
};

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DB, null, 2), "utf-8");
  }
}

export function readDb(): DatabaseSchema {
  ensureDbFile();
  let currentMtime: number | null = null;
  try {
    currentMtime = fs.statSync(DB_PATH).mtimeMs;
  } catch {
    currentMtime = null;
  }

  if (
    globalForDb.__deal8DbCache &&
    currentMtime !== null &&
    globalForDb.__deal8DbMtimeMs === currentMtime
  ) {
    return globalForDb.__deal8DbCache;
  }

  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as DatabaseSchema;
    const normalized: DatabaseSchema = {
      deals: parsed.deals ?? [],
      collections: parsed.collections ?? [],
      clicks: parsed.clicks ?? [],
      reports: parsed.reports ?? [],
      subscribers: parsed.subscribers ?? [],
      settings: { ...INITIAL_DB.settings, ...(parsed.settings ?? {}) },
      ruesPrime: {
        ...DEFAULT_RUES_PRIME_CONFIG,
        ...(parsed.ruesPrime ?? {}),
      },
      ruesPrimeInstalls: Array.isArray(parsed.ruesPrimeInstalls)
        ? parsed.ruesPrimeInstalls
        : [],
      automationLogs: Array.isArray(parsed.automationLogs)
        ? parsed.automationLogs
        : [],
      cuelinksNextPage:
        typeof parsed.cuelinksNextPage === "number" && parsed.cuelinksNextPage >= 1
          ? Math.floor(parsed.cuelinksNextPage)
          : 1,
      lastAutopilotSource:
        parsed.lastAutopilotSource === "rss" ? "rss" : "cuelinks",
      lastWeeklyRecapKey:
        typeof parsed.lastWeeklyRecapKey === "string"
          ? parsed.lastWeeklyRecapKey
          : undefined,
      recentTelegramTitles: Array.isArray(parsed.recentTelegramTitles)
        ? parsed.recentTelegramTitles
        : [],
      telegramCapResetAt:
        typeof parsed.telegramCapResetAt === "string"
          ? parsed.telegramCapResetAt
          : undefined,
      telegramChannelPosts:
        parsed.telegramChannelPosts && typeof parsed.telegramChannelPosts === "object"
          ? parsed.telegramChannelPosts
          : {},
    };
    globalForDb.__deal8DbCache = normalized;
    globalForDb.__deal8DbMtimeMs = currentMtime;
    return normalized;
  } catch {
    return {
      ...INITIAL_DB,
      ruesPrime: { ...DEFAULT_RUES_PRIME_CONFIG },
      ruesPrimeInstalls: [],
      automationLogs: [],
      cuelinksNextPage: 1,
    };
  }
}

export function writeDb(data: DatabaseSchema): void {
  ensureDbFile();
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tmpPath, DB_PATH);
    globalForDb.__deal8DbCache = data;
    try {
      globalForDb.__deal8DbMtimeMs = fs.statSync(DB_PATH).mtimeMs;
    } catch {
      globalForDb.__deal8DbMtimeMs = null;
    }
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
}
