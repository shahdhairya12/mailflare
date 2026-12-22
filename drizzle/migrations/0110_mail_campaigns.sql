CREATE TABLE IF NOT EXISTS mail_campaigns (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mailbox_id TEXT NOT NULL,
  sender TEXT NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','cancelled','completed')),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS mail_campaign_recipients (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES mail_campaigns(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  fields TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','accepted','review','cancelled')),
  attempted_at INTEGER,
  message_id TEXT,
  error TEXT,
  UNIQUE(campaign_id,email)
);
CREATE INDEX IF NOT EXISTS mail_campaign_owner ON mail_campaigns(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS mail_campaign_pending ON mail_campaign_recipients(status,campaign_id);
CREATE INDEX IF NOT EXISTS mail_campaign_attempted ON mail_campaign_recipients(attempted_at);
