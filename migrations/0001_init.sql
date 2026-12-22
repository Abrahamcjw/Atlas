-- Great Game Platform · Slice B Local D1 (SQLite) Schema
-- Covers: Q16.02/Q16.03 (name-only drafts & unknown flags), Q18.01-Q18.03 (D1 + project isolation + incremental diff),
-- Q19.01-Q19.02 (aliases disambiguation, layered coordinate cascade, referential integrity),
-- and D06 authoring baseline (4-level citations, undated stop ordering, rawCoords preservation).

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS projects (
  project_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  era_summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS places (
  place_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  name TEXT NOT NULL,
  name_en TEXT,
  name_ru TEXT,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  lon REAL,
  lat REAL,
  unlocated_reason TEXT,
  unknown_flags_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_places_project ON places(project_id, deleted_at);

CREATE TABLE IF NOT EXISTS sources (
  source_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  year TEXT NOT NULL DEFAULT '',
  edition TEXT NOT NULL DEFAULT '',
  url TEXT,
  notes TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sources_project ON sources(project_id, deleted_at);

CREATE TABLE IF NOT EXISTS routes (
  route_uid TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  name TEXT NOT NULL,
  name_en TEXT,
  name_ru TEXT,
  actor TEXT NOT NULL DEFAULT 'Draft',
  legacy_type TEXT NOT NULL DEFAULT 'actual',
  start_year INTEGER,
  end_year INTEGER,
  start_date_raw TEXT,
  end_date_raw TEXT,
  connection_text TEXT NOT NULL DEFAULT '',
  events_text TEXT NOT NULL DEFAULT '',
  geometry_source TEXT NOT NULL DEFAULT 'derived_from_stops',
  custom_geometry_json TEXT,
  needs_geometry_review INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_routes_project ON routes(project_id, deleted_at);

CREATE TABLE IF NOT EXISTS route_stops (
  stop_id TEXT PRIMARY KEY,
  route_uid TEXT NOT NULL REFERENCES routes(route_uid) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  stop_order INTEGER NOT NULL,
  place_id TEXT NOT NULL REFERENCES places(place_id),
  raw_lon REAL,
  raw_lat REAL,
  arrival_date_raw TEXT,
  events_text TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(route_uid, stop_order)
);

CREATE INDEX IF NOT EXISTS idx_route_stops_place ON route_stops(project_id, place_id);
CREATE INDEX IF NOT EXISTS idx_route_stops_route ON route_stops(route_uid, stop_order);

CREATE TABLE IF NOT EXISTS citations (
  citation_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  target_type TEXT NOT NULL, -- 'place' | 'route' | 'route_stop' | 'source'
  target_id TEXT NOT NULL,
  target_field TEXT NOT NULL DEFAULT '', -- '' means whole object; otherwise field name e.g. 'coordinates', 'eventsText', 'arrivalDateRaw'
  source_id TEXT NOT NULL REFERENCES sources(source_id),
  locator TEXT NOT NULL DEFAULT '',
  quote_text TEXT NOT NULL DEFAULT '',
  stance TEXT NOT NULL DEFAULT 'supporting', -- 'supporting' | 'conflicting' | 'uncertain'
  dedupe_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(project_id, dedupe_hash)
);

CREATE INDEX IF NOT EXISTS idx_citations_target ON citations(project_id, target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_citations_source ON citations(project_id, source_id);

CREATE TABLE IF NOT EXISTS revisions (
  revision_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  entity_type TEXT NOT NULL, -- 'place' | 'source' | 'route'
  entity_id TEXT NOT NULL,
  revision_no INTEGER NOT NULL,
  diff_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_revisions_entity ON revisions(project_id, entity_type, entity_id, revision_no DESC);

-- Seed default Great Game project and 5 initial reusable places + 2 scholarly sources so scholars can start immediately
INSERT OR IGNORE INTO projects (project_id, name, era_summary)
VALUES ('great-game', '大博弈中亚历史地理（1797–1921）', '1797–1921');

INSERT OR IGNORE INTO places (place_id, project_id, name, name_en, name_ru, aliases_json, lon, lat, notes) VALUES
  ('pl_orenburg', 'great-game', '奥伦堡', 'Orenburg', 'Оренбург', '["Orenbourg"]', 55.1, 51.77, '俄国进入中亚草原与布哈拉的重要起点'),
  ('pl_bukhara', 'great-game', '布哈拉', 'Bukhara', 'Бухара', '["Bokhara","布哈拉汗国都城"]', 64.42, 39.77, '中亚核心绿洲城市与汗国都城'),
  ('pl_tehran', 'great-game', '德黑兰', 'Tehran', 'Тегеран', '["Teheran"]', 51.42, 35.69, '卡扎尔波斯首都'),
  ('pl_tabriz', 'great-game', '大不里士', 'Tabriz', 'Тебриз', '["Tauris"]', 46.3, 38.07, '波斯西北部重镇'),
  ('pl_kabul', 'great-game', '喀布尔', 'Kabul', 'Кабул', '["Cabool","Caubul"]', 69.17, 34.53, '阿富汗核心要地');

INSERT OR IGNORE INTO sources (source_id, project_id, title, author, year, edition, notes) VALUES
  ('src_meyendorff_1826', 'great-game', 'Voyage d''Orenbourg à Boukhara, fait en 1820', 'Georges de Meyendorff', '1826', 'Paris: Dondey-Dupré', '1820 年俄国梅延多夫使团赴布哈拉纪行原刊本'),
  ('src_khalfin_1974', 'great-game', 'Россия и ханства Средней Азии (первая половина XIX века)', 'Н. А. Халфин', '1974', 'Москва: Наука', '关于 19 世纪上半叶俄国与中亚诸汗国及德梅松使团的档案研究');
