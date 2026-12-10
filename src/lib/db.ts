import fs from "fs";
import path from "path";
import { DatabaseSchema } from "./types";
import { INITIAL_DB } from "./seed";

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const globalForDb = globalThis as unknown as {
  __deal8DbCache?: DatabaseSchema | null;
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
  if (globalForDb.__deal8DbCache) {
    return globalForDb.__deal8DbCache;
  }

  ensureDbFile();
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
    };
    globalForDb.__deal8DbCache = normalized;
    return normalized;
  } catch {
    return INITIAL_DB;
  }
}

export function writeDb(data: DatabaseSchema): void {
  ensureDbFile();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpPath, DB_PATH);
  globalForDb.__deal8DbCache = data;
}
