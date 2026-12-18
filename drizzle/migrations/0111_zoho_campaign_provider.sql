CREATE TABLE IF NOT EXISTS campaign_zoho_credentials (
  sender TEXT PRIMARY KEY,
  region TEXT NOT NULL,
  encrypted_key TEXT NOT NULL,
  validated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS campaign_delivery_providers (
  campaign_id TEXT PRIMARY KEY REFERENCES mail_campaigns(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK(provider IN ('zoho'))
);
