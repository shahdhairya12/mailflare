CREATE TABLE drive_guest_shares (id text PRIMARY KEY NOT NULL, item_id text NOT NULL REFERENCES drive_items(id) ON DELETE CASCADE, email text NOT NULL, role text NOT NULL CHECK (role IN ('view','edit')), token_hash text NOT NULL, expires_at bigint NOT NULL, created_at bigint NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX drive_guest_item_email_idx ON drive_guest_shares(item_id,email);
--> statement-breakpoint
CREATE UNIQUE INDEX drive_guest_token_idx ON drive_guest_shares(token_hash);
