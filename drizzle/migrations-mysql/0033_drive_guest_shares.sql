CREATE TABLE drive_guest_shares (id varchar(191) PRIMARY KEY NOT NULL, item_id varchar(191) NOT NULL, email varchar(320) NOT NULL, role varchar(64) NOT NULL, token_hash varchar(191) NOT NULL, expires_at bigint NOT NULL, created_at bigint NOT NULL, CONSTRAINT drive_guest_item_fk FOREIGN KEY (item_id) REFERENCES drive_items(id) ON DELETE CASCADE);
--> statement-breakpoint
CREATE UNIQUE INDEX drive_guest_item_email_idx ON drive_guest_shares(item_id,email);
--> statement-breakpoint
CREATE UNIQUE INDEX drive_guest_token_idx ON drive_guest_shares(token_hash);
