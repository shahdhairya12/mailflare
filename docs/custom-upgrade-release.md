# Custom Mailflare upgrade validation and release

This fork tracks Mailflare 0.5.7. Preserve the existing database, R2 objects, email routing, authentication settings, and Worker bindings.

## Before release

- Run `npm ci`, `npm run db:bundle`, `npm run lint`, `npx tsc --noEmit`, `node --test tests/*.test.mjs`, `npm run build`, and `npm audit --audit-level=high`. Investigate any failure; never use `npm audit fix --force` blindly.
- In a staging installation with separate database/storage bindings, check light/dark and mobile layouts, message selection, keyboard navigation, compose, drafts, reply and attachments.
- Verify password/passkey login, logout, session revocation, mailbox permissions, cross-origin rejection, and HTML/remote-image safeguards.
- In signature settings, add a public HTTPS image, save and preview by explicitly allowing remote images. Send to controlled Gmail/Outlook test accounts; inspect the delivered HTML/MIME and confirm image URL returns 200 with an image content type. Recipients may block external images.
- Review audit findings and resolve compatible dependencies with the lockfile regenerated and full checks repeated. Do not publish an unverified vulnerability-free claim.

## Deploy and rollback

1. Export a backup using Mailflare's existing backup facility and securely retain it. Record the deployed Worker version and commit.
2. Verify the existing production build/deployment pipeline, binding names and secrets without exposing secret values. Use a dedicated staging environment; never reuse production D1/R2 resources for tests.
3. Merge only after successful checks, then deploy via the existing Cloudflare pipeline or authenticated Wrangler from the verified installation configuration. Do not run a deployment from an example config.
4. Smoke-test the live inbox, login and controlled inbound/outbound mail. If a regression appears, roll back to the previous Worker version and verify health; these changes require no schema migration.

## Important: upstream updates

The upstream Dashboard Update workflow deliberately uses `git read-tree --reset -u` to replace the complete tracked source tree. It can erase fork customizations, including validation workflows. Do not trigger that update while maintaining this custom build; integrate upstream fixes on a separate branch and review/retest the merge. This guide does not change the existing updater or deploy settings.

## Validation status

The two new isolated test files were copied from the changed source and exercised with Node 22.16.0 and type stripping (4 tests passed). A full dependency installation and build were not executed locally because outbound GitHub/registry network access was unavailable. Production delivery and rendering remain unverified until staging and CI complete.
