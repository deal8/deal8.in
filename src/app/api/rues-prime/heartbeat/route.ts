import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { RuesPrimeInstall } from "@/lib/types";
import { isValidInstallId } from "@/lib/validation";
import {
  getHeartbeatStatsMySql,
  isMySqlConfigured,
  upsertHeartbeatMySql,
} from "@/lib/mysql";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_MS = 30 * DAY_MS;
const MIN_WRITE_INTERVAL_MS = 60 * 1000;
const MAX_INSTALLS = 10000;

function computeStats(installs: RuesPrimeInstall[]) {
  const now = Date.now();
  let active24h = 0;
  let active7d = 0;
  let active30d = 0;

  for (const item of installs) {
    const t = Date.parse(item.lastSeen);
    if (!Number.isFinite(t)) continue;
    const age = now - t;
    if (age <= DAY_MS) active24h++;
    if (age <= 7 * DAY_MS) active7d++;
    if (age <= 30 * DAY_MS) active30d++;
  }

  return {
    active24h,
    active7d,
    active30d,
    totalActive: active30d,
  };
}

export async function GET() {
  if (isMySqlConfigured()) {
    try {
      const stats = await getHeartbeatStatsMySql();
      return NextResponse.json(
        { ok: true, backend: "mysql", stats },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    } catch {
      // Fallback to JSON below if MySQL is temporarily unavailable
    }
  }
  const db = readDb();
  const list = Array.isArray(db.ruesPrimeInstalls) ? db.ruesPrimeInstalls : [];
  return NextResponse.json(
    { ok: true, backend: "json", stats: computeStats(list) },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { installId?: string; version?: string };
    const id = (body.installId ?? "").trim();
    if (!isValidInstallId(id)) {
      return NextResponse.json({ error: "Invalid installId" }, { status: 400 });
    }
    const version = (body.version ?? "1.9").trim().slice(0, 20);
    if (isMySqlConfigured()) {
      try {
        const stats = await upsertHeartbeatMySql(id, version);
        return NextResponse.json(
          { ok: true, backend: "mysql", stats },
          {
            headers: {
              "Cache-Control": "no-store",
              "Access-Control-Allow-Origin": "*",
            },
          }
        );
      } catch {
        // Fallback to JSON below if MySQL is temporarily unavailable
      }
    }
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    const db = readDb();
    const existing = Array.isArray(db.ruesPrimeInstalls)
      ? db.ruesPrimeInstalls
      : [];

    // Automatically prune stale installs (>30 days inactive / uninstalled)
    let activeList = existing.filter((item) => {
      const t = Date.parse(item.lastSeen);
      return Number.isFinite(t) && nowMs - t <= RETENTION_MS;
    });

    const idx = activeList.findIndex((i) => i.id === id);
    if (idx >= 0) {
      const lastSeenMs = Date.parse(activeList[idx].lastSeen);
      // Avoid rewriting db.json on duplicate heartbeats within 60s with same version
      if (
        activeList[idx].version === version &&
        Number.isFinite(lastSeenMs) &&
        nowMs - lastSeenMs < MIN_WRITE_INTERVAL_MS
      ) {
        return NextResponse.json(
          { ok: true, stats: computeStats(activeList), throttled: true },
          {
            headers: {
              "Cache-Control": "no-store",
              "Access-Control-Allow-Origin": "*",
            },
          }
        );
      }
      activeList[idx] = {
        ...activeList[idx],
        version,
        lastSeen: nowIso,
      };
    } else {
      activeList.push({
        id,
        version,
        firstSeen: nowIso,
        lastSeen: nowIso,
      });
      if (activeList.length > MAX_INSTALLS) {
        activeList = activeList
          .sort((a, b) => Date.parse(b.lastSeen) - Date.parse(a.lastSeen))
          .slice(0, MAX_INSTALLS);
      }
    }

    db.ruesPrimeInstalls = activeList;
    writeDb(db);

    return NextResponse.json(
      { ok: true, stats: computeStats(activeList) },
      {
        headers: {
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }
}
