# Production release and recovery — MAIL

Use main. The upstream Dashboard Update workflow replaces the tracked source tree: do not run it to redeploy customized MAIL.

## Before deploying

Record the active Cloudflare Worker version and source commit. Require lint, TypeScript, full regression tests, build and security audit. Do not suppress audit failures or force incompatible downgrades. Create a completed full database backup and download securely; database JSON does not include R2 file bytes. Back up object storage separately. Test schema changes on a disposable staging database.

## Deploy and verify

Use the existing Workers Builds Git integration. Confirm the Workers Builds check and version ID, then verify the active version in Cloudflare production Deployments. With dedicated test accounts, exercise mail send/receive, drafts, attachments, signatures, schedules, calendar and Drive owner/editor/viewer/guest access. Revoke test guest invitations after testing.

## Rollback

Select the previous known-good Worker version in Cloudflare Workers → Deployments → rollback after checking schema compatibility. Worker rollback does not roll back database migrations, queue configuration or stored data. For source recovery revert the specific faulty commits on main rather than resetting to upstream or force-pushing. Repeat smoke tests.

## Database restore

Restore is destructive. Validate the backup on an isolated database first, preserve a current full database backup and R2 data, arrange a maintenance window to stop concurrent writes and queue processing. Verify all table groups, mailbox access, Drive guest grants and file availability. Current restoration runs in batches and is not transactional. Restore production only when necessary; verify record counts, authentication and delivery afterwards. Revoke exposed or stale credentials and guest links.
