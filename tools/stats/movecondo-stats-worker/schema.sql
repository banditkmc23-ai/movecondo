-- MoveCondo stats + partner applications for Cloudflare D1 (SQLite).
-- Apply with:
--   npx wrangler d1 execute movecondo-stats-db --local --file=./schema.sql
--   npx wrangler d1 execute movecondo-stats-db --remote --file=./schema.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  day TEXT NOT NULL,
  path TEXT NOT NULL CHECK (length(path) BETWEEN 1 AND 200),
  lang TEXT CHECK (lang IS NULL OR lang IN ('th', 'en')),
  referrer_host TEXT CHECK (referrer_host IS NULL OR length(referrer_host) <= 120),
  device TEXT CHECK (device IS NULL OR device IN ('mobile', 'desktop')),
  visitor_kind TEXT NOT NULL DEFAULT 'human' CHECK (visitor_kind IN ('human', 'ai_bot', 'search_bot', 'other_bot')),
  agent_name TEXT CHECK (agent_name IS NULL OR length(agent_name) <= 60),
  visitor_hash TEXT CHECK (visitor_hash IS NULL OR length(visitor_hash) <= 40),
  source TEXT NOT NULL DEFAULT 'js' CHECK (source IN ('js', 'edge')),
  pv_id TEXT CHECK (pv_id IS NULL OR (length(pv_id) BETWEEN 6 AND 24)),
  session_id TEXT CHECK (session_id IS NULL OR (length(session_id) BETWEEN 6 AND 24))
);

CREATE INDEX IF NOT EXISTS visits_day_idx ON visits (day);
CREATE INDEX IF NOT EXISTS visits_kind_day_idx ON visits (visitor_kind, day);
CREATE INDEX IF NOT EXISTS visits_source_day_idx ON visits (source, day);
CREATE INDEX IF NOT EXISTS visits_session_idx ON visits (session_id);
CREATE INDEX IF NOT EXISTS visits_path_idx ON visits (path);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  day TEXT NOT NULL,
  name TEXT NOT NULL CHECK (name IN (
    'engage', 'search', 'match', 'line_click', 'photo_swipe',
    'map_open', 'map_pin', 'map_card', 'map_tile'
  )),
  path TEXT NOT NULL CHECK (length(path) BETWEEN 1 AND 200),
  visitor_hash TEXT CHECK (visitor_hash IS NULL OR length(visitor_hash) <= 40),
  session_id TEXT CHECK (session_id IS NULL OR (length(session_id) BETWEEN 6 AND 24)),
  pv_id TEXT CHECK (pv_id IS NULL OR (length(pv_id) BETWEEN 6 AND 24)),
  props TEXT NOT NULL DEFAULT '{}' CHECK (length(props) <= 500),
  source TEXT NOT NULL DEFAULT 'js' CHECK (source IN ('js', 'edge'))
);

CREATE INDEX IF NOT EXISTS events_day_name_idx ON events (day, name);
CREATE INDEX IF NOT EXISTS events_session_idx ON events (session_id);
CREATE INDEX IF NOT EXISTS events_pv_idx ON events (pv_id);

CREATE TABLE IF NOT EXISTS partner_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'done')),
  business_name TEXT NOT NULL CHECK (length(business_name) BETWEEN 2 AND 120),
  business_type TEXT NOT NULL CHECK (business_type IN (
    'shop', 'restaurant', 'moving', 'cleaning', 'furniture', 'owner', 'coagent', 'other'
  )),
  contact_name TEXT NOT NULL CHECK (length(contact_name) BETWEEN 2 AND 80),
  phone TEXT NOT NULL CHECK (length(phone) BETWEEN 9 AND 20),
  email TEXT NOT NULL CHECK (length(email) <= 120),
  line_id TEXT CHECK (line_id IS NULL OR length(line_id) <= 40),
  areas TEXT NOT NULL DEFAULT '[]',
  interests TEXT NOT NULL,
  website TEXT CHECK (website IS NULL OR length(website) <= 200),
  message TEXT CHECK (message IS NULL OR length(message) <= 2000),
  consent INTEGER NOT NULL CHECK (consent = 1),
  lang TEXT CHECK (lang IS NULL OR lang IN ('th', 'en')),
  admin_note TEXT CHECK (admin_note IS NULL OR length(admin_note) <= 1000),
  agent_rooms TEXT CHECK (agent_rooms IS NULL OR agent_rooms IN ('0', '1-5', '6-20', '21-50', '50+')),
  agent_kind TEXT CHECK (agent_kind IS NULL OR agent_kind IN ('independent', 'company')),
  agent_years INTEGER CHECK (agent_years IS NULL OR (agent_years BETWEEN 0 AND 60)),
  owner_permission INTEGER CHECK (owner_permission IS NULL OR owner_permission IN (0, 1)),
  agent_modes TEXT
);

CREATE INDEX IF NOT EXISTS partner_created_idx ON partner_applications (created_at DESC);
CREATE INDEX IF NOT EXISTS partner_status_idx ON partner_applications (status);
CREATE INDEX IF NOT EXISTS partner_email_created_idx ON partner_applications (email, created_at);
CREATE INDEX IF NOT EXISTS partner_phone_created_idx ON partner_applications (phone, created_at);
