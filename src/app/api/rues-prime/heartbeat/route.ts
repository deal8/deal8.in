import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { RuesPrimeInstall } from "@/lib/types";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_MS = 30 * DAY_MS;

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
  const db = readDb();
  const list = Array.isArray(db.ruesPrimeInstalls) ? db.ruesPrimeInstalls : [];
  return NextResponse.json(
    { ok: true, stats: computeStats(list) },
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
    if (!id || id.length < 8 || id.length > 80) {
      return NextResponse.json({ error: "Invalid installId" }, { status: 400 });
    }
    const version = (body.version ?? "1.9").trim().slice(0, 20);
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    const db = readDb();
    const existing = Array.isArray(db.ruesPrimeInstalls)
      ? db.ruesPrimeInstalls
      : [];

    // Automatically prune stale installs (>30 days inactive / uninstalled)
    const activeList = existing.filter((item) => {
      const t = Date.parse(item.lastSeen);
      return Number.isFinite(t) && nowMs - t <= RETENTION_MS;
    });

    const idx = activeList.findIndex((i) => i.id === id);
    if (idx >= 0) {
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
