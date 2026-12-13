CREATE TABLE drive_guest_shares (id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL REFERENCES drive_items(id) ON DELETE CASCADE, email TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('view','edit')), token_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE UNIQUE INDEX drive_guest_item_email_idx ON drive_guest_shares(item_id,email);
CREATE UNIQUE INDEX drive_guest_token_idx ON drive_guest_shares(token_hash);
