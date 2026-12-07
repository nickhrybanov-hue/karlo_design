-- KARLO AI — database (Cloudflare D1, SQLite)
CREATE TABLE conversations(
  id INTEGER PRIMARY KEY, sid TEXT UNIQUE NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
  lang TEXT, page TEXT, ip_hash TEXT, verified INTEGER NOT NULL DEFAULT 0, owner_live INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open', unread INTEGER NOT NULL DEFAULT 0, client_email TEXT, owner_notes TEXT
);
CREATE INDEX conv_updated ON conversations(updated);
CREATE TABLE messages(
  id INTEGER PRIMARY KEY, conv_id INTEGER NOT NULL, created INTEGER NOT NULL, role TEXT NOT NULL,
  api TEXT,   -- the content blocks sent to / received from the model (JSON), NULL for screen-only rows
  ui TEXT     -- what the visitor sees (JSON {role,text,images,works,order}), NULL for model-only rows
);
CREATE INDEX msg_conv ON messages(conv_id, id);
CREATE TABLE events(id INTEGER PRIMARY KEY, conv_id INTEGER NOT NULL, created INTEGER NOT NULL, type TEXT NOT NULL, text TEXT);
CREATE INDEX ev_conv ON events(conv_id, id);
CREATE TABLE uploads(id TEXT PRIMARY KEY, conv_id INTEGER NOT NULL, created INTEGER NOT NULL, r2key TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL);
CREATE INDEX up_conv ON uploads(conv_id);
CREATE TABLE orders(
  id TEXT PRIMARY KEY, conv_id INTEGER NOT NULL, number TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'draft',
  created INTEGER NOT NULL, updated INTEGER NOT NULL, submitted INTEGER, data TEXT NOT NULL, photos TEXT,
  consent INTEGER NOT NULL DEFAULT 0, email_status TEXT, wa_status TEXT, owner_note TEXT
);
CREATE INDEX ord_conv ON orders(conv_id);
CREATE INDEX ord_status ON orders(status, submitted);
CREATE TABLE owner_questions(
  id INTEGER PRIMARY KEY, conv_id INTEGER NOT NULL, created INTEGER NOT NULL, question TEXT NOT NULL, context TEXT,
  urgent INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'open', answer TEXT, answered INTEGER, channel TEXT,
  wa_msg_id TEXT, notified TEXT, delivered INTEGER NOT NULL DEFAULT 0, timeout_sent INTEGER NOT NULL DEFAULT 0, client_notified INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX oq_status ON owner_questions(status, created);
CREATE TABLE unresolved(id INTEGER PRIMARY KEY, conv_id INTEGER, created INTEGER NOT NULL, query TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open');
CREATE TABLE kb_items(
  id INTEGER PRIMARY KEY, section TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '',
  price TEXT, image TEXT, url TEXT, verified INTEGER NOT NULL DEFAULT 1, published INTEGER NOT NULL DEFAULT 1,
  source TEXT, updated INTEGER NOT NULL DEFAULT 0
);
CREATE VIRTUAL TABLE kb_fts USING fts5(title, body, tags, content='kb_items', content_rowid='id', tokenize='unicode61 remove_diacritics 2');
CREATE TRIGGER kb_ai AFTER INSERT ON kb_items BEGIN INSERT INTO kb_fts(rowid, title, body, tags) VALUES (new.id, new.title, new.body, new.tags); END;
CREATE TRIGGER kb_ad AFTER DELETE ON kb_items BEGIN INSERT INTO kb_fts(kb_fts, rowid, title, body, tags) VALUES ('delete', old.id, old.title, old.body, old.tags); END;
CREATE TRIGGER kb_au AFTER UPDATE ON kb_items BEGIN
  INSERT INTO kb_fts(kb_fts, rowid, title, body, tags) VALUES ('delete', old.id, old.title, old.body, old.tags);
  INSERT INTO kb_fts(rowid, title, body, tags) VALUES (new.id, new.title, new.body, new.tags);
END;
CREATE TABLE kb_files(id TEXT PRIMARY KEY, name TEXT NOT NULL, r2key TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL, text TEXT, status TEXT NOT NULL DEFAULT 'new');
CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE counters(name TEXT PRIMARY KEY, value INTEGER NOT NULL);
CREATE TABLE rl(key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset INTEGER NOT NULL);
CREATE TABLE usage(day TEXT PRIMARY KEY, input INTEGER NOT NULL DEFAULT 0, output INTEGER NOT NULL DEFAULT 0, cache_read INTEGER NOT NULL DEFAULT 0, cache_write INTEGER NOT NULL DEFAULT 0, requests INTEGER NOT NULL DEFAULT 0, tts_chars INTEGER NOT NULL DEFAULT 0);
INSERT INTO settings(key, value) VALUES
  ('mode', 'on'), ('voice_enabled', '0'), ('voice_id', ''), ('calls_enabled', '0'),
  ('work_hours', '{"tz":"Europe/Helsinki","days":[1,2,3,4,5],"from":"10:00","to":"18:00"}'),
  ('owner_timeout_min', '120'), ('daily_budget_usd', '5'),
  ('contacts', '{"phone":"+358 40 583 2066","whatsapp":"+358405832066","instagram":"@karlo_design","address":"Keskustori 4, Tampere"}');
