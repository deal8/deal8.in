#!/usr/bin/env node
/**
 * One-time idempotent migration from data/db.json -> Hostinger MySQL.
 * Usage:
 *   MYSQL_HOST=... MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=... npm run db:migrate
 * Or set DATABASE_URL instead of MYSQL_* variables.
 */
import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";

const toMySqlDatetime = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 19).replace("T", " ");
  return d.toISOString().slice(0, 19).replace("T", " ");
};

async function main() {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(process.cwd(), "data");
  const dbPath = path.join(dataDir, "db.json");
  const schemaPath = path.join(process.cwd(), "src", "lib", "mysql-schema.sql");

  if (!fs.existsSync(dbPath)) {
    throw new Error(`db.json not found at ${dbPath}`);
  }

  const hasUri = Boolean(process.env.DATABASE_URL);
  const hasParts = Boolean(
    process.env.MYSQL_HOST && process.env.MYSQL_USER && process.env.MYSQL_DATABASE
  );
  if (!hasUri && !hasParts) {
    throw new Error(
      "Set MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE (or DATABASE_URL) before running migration."
    );
  }

  const conn = hasUri
    ? await mysql.createConnection(process.env.DATABASE_URL)
    : await mysql.createConnection({
        host: process.env.MYSQL_HOST,
        port: Number(process.env.MYSQL_PORT || 3306),
        user: process.env.MYSQL_USER,
        password: process.env.MYSQL_PASSWORD || "",
        database: process.env.MYSQL_DATABASE,
      });

  try {
    console.log("Applying schema from src/lib/mysql-schema.sql ...");
    const sql = fs.readFileSync(schemaPath, "utf-8");
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith("--"));
    for (const stmt of statements) {
      await conn.query(stmt);
    }

    const db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    let dealsCount = 0;
    for (const d of db.deals || []) {
      await conn.query(
        `INSERT INTO deals (
          id, slug, title, description, highlights, image_url, category,
          original_price, deal_price, discount_percent, price_history,
          primary_store, primary_url, fallback_store, fallback_url,
          coupon_code, collections, badge, status, clicks, report_count,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          title = VALUES(title),
          description = VALUES(description),
          highlights = VALUES(highlights),
          image_url = VALUES(image_url),
          category = VALUES(category),
          original_price = VALUES(original_price),
          deal_price = VALUES(deal_price),
          discount_percent = VALUES(discount_percent),
          price_history = VALUES(price_history),
          primary_store = VALUES(primary_store),
          primary_url = VALUES(primary_url),
          fallback_store = VALUES(fallback_store),
          fallback_url = VALUES(fallback_url),
          coupon_code = VALUES(coupon_code),
          collections = VALUES(collections),
          badge = VALUES(badge),
          status = VALUES(status),
          clicks = GREATEST(clicks, VALUES(clicks)),
          report_count = GREATEST(report_count, VALUES(report_count)),
          updated_at = VALUES(updated_at)`,
        [
          d.id,
          d.slug,
          String(d.title || "").slice(0, 255),
          d.description || "",
          JSON.stringify(d.highlights || []),
          d.imageUrl || "",
          d.category || "Tech & Gadgets",
          Number(d.originalPrice || 0),
          Number(d.dealPrice || 0),
          Number(d.discountPercent || 0),
          JSON.stringify(d.priceHistory || []),
          d.primaryStore || "Amazon",
          d.primaryUrl || "",
          d.fallbackStore || null,
          d.fallbackUrl || null,
          d.couponCode || null,
          JSON.stringify(d.collections || []),
          d.badge || null,
          d.status || "active",
          Number(d.clicks || 0),
          Number(d.reportCount || 0),
          toMySqlDatetime(d.createdAt),
          toMySqlDatetime(d.updatedAt),
        ]
      );
      dealsCount++;
    }

    let colCount = 0;
    for (const c of db.collections || []) {
      await conn.query(
        `INSERT INTO collections (id, slug, title, subtitle, accent_color, featured)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           subtitle = VALUES(subtitle),
           accent_color = VALUES(accent_color),
           featured = VALUES(featured)`,
        [c.id, c.slug, c.title, c.subtitle || "", c.accentColor || "", Boolean(c.featured)]
      );
      colCount++;
    }

    let clickCount = 0;
    for (const clk of db.clicks || []) {
      await conn.query(
        `INSERT IGNORE INTO click_logs (id, deal_id, deal_title, store, source, referrer, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          clk.id,
          clk.dealId,
          String(clk.dealTitle || "").slice(0, 255),
          String(clk.store || "").slice(0, 32),
          String(clk.source || "direct").slice(0, 32),
          String(clk.referrer || "direct").slice(0, 1000),
          toMySqlDatetime(clk.timestamp),
        ]
      );
      clickCount++;
    }

    let reportCount = 0;
    for (const r of db.reports || []) {
      await conn.query(
        `INSERT IGNORE INTO deal_reports (id, deal_id, deal_title, reason, resolved, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          r.id,
          r.dealId,
          String(r.dealTitle || "").slice(0, 255),
          String(r.reason || "Expired").slice(0, 32),
          Boolean(r.resolved),
          toMySqlDatetime(r.timestamp),
        ]
      );
      reportCount++;
    }

    let subCount = 0;
    for (const s of db.subscribers || []) {
      await conn.query(
        `INSERT IGNORE INTO subscribers (id, contact, channel, category, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [s.id, s.contact, s.channel || "email", s.category || "All Deals", toMySqlDatetime(s.createdAt)]
      );
      subCount++;
    }

    if (db.settings) {
      await conn.query(
        `INSERT INTO site_settings (id, payload, updated_at)
         VALUES (1, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = UTC_TIMESTAMP()`,
        [JSON.stringify(db.settings)]
      );
    }

    if (db.ruesPrime) {
      await conn.query(
        `INSERT INTO rues_prime_config (id, payload, updated_at)
         VALUES (1, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = UTC_TIMESTAMP()`,
        [JSON.stringify(db.ruesPrime)]
      );
    }

    let installCount = 0;
    for (const inst of db.ruesPrimeInstalls || []) {
      await conn.query(
        `INSERT INTO rues_prime_installs (id, version, first_seen, last_seen)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           version = VALUES(version),
           last_seen = GREATEST(last_seen, VALUES(last_seen))`,
        [
          inst.id,
          String(inst.version || "1.9").slice(0, 24),
          toMySqlDatetime(inst.firstSeen),
          toMySqlDatetime(inst.lastSeen),
        ]
      );
      installCount++;
    }

    console.log(
      `Migration complete: ${dealsCount} deals, ${colCount} collections, ${clickCount} clicks, ${reportCount} reports, ${subCount} subscribers, ${installCount} Rues Prime installs.`
    );
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
