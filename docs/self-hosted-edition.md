# Mail — Self-Hosted Enterprise Edition

This independent AGPL fork provides local account management, unlimited application seats, mailbox sharing, branding and forwarding. It does not issue or simulate a commercial upstream license. The upstream license endpoints retain their validation logic; actual upstream license status remains separate from the local feature policy.

Administrator roles, mailbox ACLs, API scopes, mutation-origin checks, password and passkey authentication, MFA and initial administrator setup remain in effect. No public self-registration is introduced. Account creation after setup is administrator-managed. There are no database migrations in this change. Hosting and external provider fees and quotas still apply.

Validation: run `npm ci`, `npm run db:bundle`, `npm run lint`, `npx tsc --noEmit`, `node --test tests/*.test.mjs`, `npm run build`, and `npm audit --audit-level=high`. The new self-hosted edition regression test is included in the existing test suite. Before deploying, exercise administrator and non-administrator accounts, shared mailbox grants/revocation, forwarding, branding, and password/passkey/MFA sign-in on a staging installation.

Keep upstream copyright and AGPL notices, and make the corresponding source available to network users.
