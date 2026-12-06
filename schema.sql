-- D1 database: nichefield-usage
-- Schema only. Do not dump production rows (usage, trials, or cached tokens).

CREATE TABLE app_keys (
  name TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE daily_use (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE etsy_cache (
  keyword TEXT,
  market TEXT,
  count INTEGER,
  fetched_at INTEGER,
  payload TEXT,
  PRIMARY KEY (keyword, market)
);

CREATE TABLE provider_pause (
  provider TEXT PRIMARY KEY,
  until_ms INTEGER NOT NULL
);

CREATE TABLE research_imports (
  user_id TEXT,
  market TEXT,
  payload TEXT NOT NULL,
  PRIMARY KEY (user_id, market)
);

CREATE TABLE research_use (
  id TEXT PRIMARY KEY NOT NULL,
  user_key TEXT NOT NULL,
  month TEXT NOT NULL,
  market TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  metrics_used INTEGER NOT NULL DEFAULT 0 CHECK (metrics_used IN (0, 1))
);

CREATE INDEX research_use_month_user ON research_use (month, user_key);

CREATE TABLE trials (
  user_id TEXT PRIMARY KEY NOT NULL,
  started_at INTEGER NOT NULL,
  searches INTEGER NOT NULL DEFAULT 0
);
