-- Optional Hostinger MySQL Schema for deal8.in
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
  updated_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS collections (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(128) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  subtitle TEXT,
  accent_color VARCHAR(64),
  featured BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS click_logs (
  id VARCHAR(64) PRIMARY KEY,
  deal_id VARCHAR(64) NOT NULL,
  deal_title VARCHAR(255) NOT NULL,
  store VARCHAR(32) NOT NULL,
  referrer TEXT,
  created_at DATETIME NOT NULL,
  INDEX idx_deal_id (deal_id)
);

CREATE TABLE IF NOT EXISTS subscribers (
  id VARCHAR(64) PRIMARY KEY,
  contact VARCHAR(255) NOT NULL UNIQUE,
  channel VARCHAR(24) NOT NULL,
  category VARCHAR(64) NOT NULL,
  created_at DATETIME NOT NULL
);
