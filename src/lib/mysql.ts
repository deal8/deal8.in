import fs from "fs";
import path from "path";
import mysql, { Pool, RowDataPacket } from "mysql2/promise";

const globalForMySql = globalThis as unknown as {
  __deal8MySqlPool?: Pool | null;
  __deal8MySqlSchemaReady?: Promise<void> | null;
};

export function isMySqlConfigured(): boolean {
  if (process.env.DATABASE_URL) return true;
  return Boolean(
    process.env.MYSQL_HOST &&
      process.env.MYSQL_USER &&
      process.env.MYSQL_DATABASE
  );
}

export function getMySqlPool(): Pool {
  if (globalForMySql.__deal8MySqlPool) {
    return globalForMySql.__deal8MySqlPool;
  }

  if (!isMySqlConfigured()) {
    throw new Error(
      "MySQL is not configured. Set MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE (or DATABASE_URL)."
    );
  }

  const pool = process.env.DATABASE_URL
    ? mysql.createPool({
        uri: process.env.DATABASE_URL,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        timezone: "Z",
      })
    : mysql.createPool({
        host: process.env.MYSQL_HOST,
        port: Number(process.env.MYSQL_PORT || 3306),
        user: process.env.MYSQL_USER,
        password: process.env.MYSQL_PASSWORD || "",
        database: process.env.MYSQL_DATABASE,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        timezone: "Z",
      });

  globalForMySql.__deal8MySqlPool = pool;
  return pool;
}

export async function ensureMySqlSchema(): Promise<void> {
  if (!isMySqlConfigured()) return;
  if (!globalForMySql.__deal8MySqlSchemaReady) {
    globalForMySql.__deal8MySqlSchemaReady = (async () => {
      const schemaPath = path.join(
        process.cwd(),
        "src",
        "lib",
        "mysql-schema.sql"
      );
      const sql = fs.readFileSync(schemaPath, "utf-8");
      const statements = sql
        .split(/;\s*(?:\r?\n|$)/)
        .map((s) =>
          s
            .split(/\r?\n/)
            .filter((line) => !line.trim().startsWith("--"))
            .join("\n")
            .trim()
        )
        .filter((s) => s.length > 0);

      const pool = getMySqlPool();
      for (const stmt of statements) {
        await pool.query(stmt);
      }
    })().catch((err) => {
      globalForMySql.__deal8MySqlSchemaReady = null;
      throw err;
    });
  }
  return globalForMySql.__deal8MySqlSchemaReady;
}

export interface HeartbeatStats {
  active24h: number;
  active7d: number;
  active30d: number;
  totalActive: number;
}

interface StatsRow extends RowDataPacket {
  active24h: number | null;
  active7d: number | null;
  active30d: number | null;
}

export async function getHeartbeatStatsMySql(): Promise<HeartbeatStats> {
  await ensureMySqlSchema();
  const pool = getMySqlPool();
  const [rows] = await pool.query<StatsRow[]>(
    `SELECT
       SUM(CASE WHEN last_seen >= UTC_TIMESTAMP() - INTERVAL 1 DAY THEN 1 ELSE 0 END) AS active24h,
       SUM(CASE WHEN last_seen >= UTC_TIMESTAMP() - INTERVAL 7 DAY THEN 1 ELSE 0 END) AS active7d,
       SUM(CASE WHEN last_seen >= UTC_TIMESTAMP() - INTERVAL 30 DAY THEN 1 ELSE 0 END) AS active30d
     FROM rues_prime_installs`
  );
  const r = rows[0];
  const active24h = Number(r?.active24h ?? 0);
  const active7d = Number(r?.active7d ?? 0);
  const active30d = Number(r?.active30d ?? 0);
  return {
    active24h,
    active7d,
    active30d,
    totalActive: active30d,
  };
}

export async function upsertHeartbeatMySql(
  installId: string,
  version: string
): Promise<HeartbeatStats> {
  await ensureMySqlSchema();
  const pool = getMySqlPool();

  await pool.query(
    `INSERT INTO rues_prime_installs (id, version, first_seen, last_seen)
     VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE
       version = VALUES(version),
       last_seen = UTC_TIMESTAMP()`,
    [installId, version]
  );

  // Prune stale installs (>30 days inactive) periodically (~5% of writes)
  if (Math.random() < 0.05) {
    await pool.query(
      `DELETE FROM rues_prime_installs WHERE last_seen < UTC_TIMESTAMP() - INTERVAL 30 DAY`
    );
  }

  return getHeartbeatStatsMySql();
}

export async function logClickMySql(params: {
  id: string;
  dealId: string;
  dealTitle: string;
  store: string;
  source: string;
  referrer: string;
}): Promise<void> {
  await ensureMySqlSchema();
  const pool = getMySqlPool();
  await pool.query(
    `INSERT INTO click_logs (id, deal_id, deal_title, store, source, referrer, created_at)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [
      params.id,
      params.dealId,
      params.dealTitle.slice(0, 255),
      params.store.slice(0, 32),
      params.source.slice(0, 32),
      params.referrer.slice(0, 1000),
    ]
  );
  // Keep deal click counter synced if the deal row exists in MySQL
  await pool.query(`UPDATE deals SET clicks = clicks + 1 WHERE id = ?`, [
    params.dealId,
  ]);
}

interface CountRow extends RowDataPacket {
  cnt: number;
}

export async function checkMySqlHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  latencyMs?: number;
  tables?: Record<string, number>;
  error?: string;
}> {
  if (!isMySqlConfigured()) {
    return { configured: false, connected: false };
  }

  const start = Date.now();
  try {
    await ensureMySqlSchema();
    const pool = getMySqlPool();
    await pool.query("SELECT 1");
    const latencyMs = Date.now() - start;

    const tableNames = [
      "deals",
      "collections",
      "click_logs",
      "deal_reports",
      "subscribers",
      "rues_prime_installs",
    ];
    const tables: Record<string, number> = {};
    for (const t of tableNames) {
      const [rows] = await pool.query<CountRow[]>(
        `SELECT COUNT(*) AS cnt FROM \`${t}\``
      );
      tables[t] = Number(rows[0]?.cnt ?? 0);
    }

    return { configured: true, connected: true, latencyMs, tables };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      error: err instanceof Error ? err.message : "Unknown MySQL error",
    };
  }
}
