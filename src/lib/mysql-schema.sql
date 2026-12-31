-- Complete Hostinger MySQL 8+ / MariaDB Schema for deal8.in & Rues Prime
-- Safe to run multiple times (all statements use IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS deals (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(128) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  highlights JSON,
  image_url TEXT,
  category VARCHAR(64) NOT NULL,
  original_price INT NOT NULL,
  deal_price INT NOT NULL,
  discount_percent INT NOT NULL DEFAULT 0,
  price_history JSON,
  primary_store VARCHAR(32) NOT NULL,
  primary_url TEXT NOT NULL,
  fallback_store VARCHAR(32),
  fallback_url TEXT,
  coupon_code VARCHAR(64),
  collections JSON,
  badge VARCHAR(32),
  status VARCHAR(24) NOT NULL DEFAULT 'active',
  clicks INT NOT NULL DEFAULT 0,
  report_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_deals_status_created (status, created_at),
  INDEX idx_deals_store (primary_store),
  INDEX idx_deals_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS collections (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(128) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  subtitle TEXT,
  accent_color VARCHAR(64),
  featured BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS click_logs (
  id VARCHAR(64) PRIMARY KEY,
  deal_id VARCHAR(64) NOT NULL,
  deal_title VARCHAR(255) NOT NULL,
  store VARCHAR(32) NOT NULL,
  source VARCHAR(32) DEFAULT 'direct',
  referrer TEXT,
  created_at DATETIME NOT NULL,
  INDEX idx_clicks_deal_id (deal_id),
  INDEX idx_clicks_created_at (created_at),
  INDEX idx_clicks_source (source)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS deal_reports (
  id VARCHAR(64) PRIMARY KEY,
  deal_id VARCHAR(64) NOT NULL,
  deal_title VARCHAR(255) NOT NULL,
  reason VARCHAR(32) NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL,
  INDEX idx_reports_deal_id (deal_id),
  INDEX idx_reports_resolved (resolved)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscribers (
  id VARCHAR(64) PRIMARY KEY,
  contact VARCHAR(255) NOT NULL UNIQUE,
  channel VARCHAR(24) NOT NULL,
  category VARCHAR(64) NOT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_subscribers_channel (channel)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  payload JSON NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rues_prime_config (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  payload JSON NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rues_prime_installs (
  id VARCHAR(80) PRIMARY KEY,
  version VARCHAR(24) NOT NULL DEFAULT '1.9',
  first_seen DATETIME NOT NULL,
  last_seen DATETIME NOT NULL,
  INDEX idx_installs_last_seen (last_seen)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
