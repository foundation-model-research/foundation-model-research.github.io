-- Cloudflare D1 schema for Resolution Hypothesis Global Leaderboard
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player TEXT NOT NULL,
  mode TEXT NOT NULL,
  seed TEXT NOT NULL,
  is_daily INTEGER NOT NULL DEFAULT 0,
  true_score REAL NOT NULL,
  inloop_score REAL NOT NULL,
  elapsed_ms INTEGER NOT NULL,
  gate_acc INTEGER NOT NULL DEFAULT 0,
  won INTEGER NOT NULL DEFAULT 0,
  cards_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_mode_rank
ON scores(mode, won DESC, true_score DESC, elapsed_ms ASC);
