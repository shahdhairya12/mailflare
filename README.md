# Mailflare

A self-hosted email workspace you own: mail, calendar, contacts and files for your own domains. It runs on Cloudflare Workers by default, and the same code also runs in Docker or on Vercel.

![Mailflare screenshot](screenshots/1.png)

## What you get

- **Mail** with multiple domains and mailboxes, aliases, shared mailboxes, threaded conversations, rich-text composer, undo send, scheduled send, follow-up reminders and optional read receipts.
- **Routing rules** per domain (store, forward, reject) and per mailbox (folders, spam, trash), plus webhooks with retries.
- **Calendar, contacts and Drive**, with booking pages and CalDAV/CardDAV so phones can sync.
- **Open protocols and APIs**: JMAP, a REST API with API keys, and an MCP endpoint for AI tools. A built-in email assistant is optional.
- **Deliverability tooling**: spam scoring, bounce and complaint suppression list, DMARC and TLS-RPT reports, MTA-STS.
- **Security**: passkeys, TOTP two-factor, recovery codes, per-device keys and step-up checks.
- **Import** from Google Takeout and IMAP, with backups and restore.
- **Promotions** sorting that keeps bulk mail out of the primary inbox.

## Choose your setup

| | Cloudflare (default) | Docker | Vercel |
| --- | --- | --- | --- |
| Runtime | Workers, vinext | One Node container | Next.js on Vercel |
| Database | D1, or PostgreSQL / MySQL / libSQL via `DATABASE_URL` | SQLite file, or an external database | Hosted `DATABASE_URL` |
| Files | R2 (or Backblaze B2 / AWS S3) | Local volume, B2 or S3 | S3, B2 or Vercel Blob |
| Receiving mail | Email Routing, Resend or Amazon SES | SMTP on port 25, relay Worker, Resend or SES | Resend or SES |
| Sending mail | Cloudflare Email Sending, Resend or SES | SMTP relay, Cloudflare, Resend or SES | Resend or SES |
| Guide | [Cloudflare](docs/deploy-cloudflare.md) | [Docker](docs/deploy-docker.md) | [Vercel](docs/deploy-vercel.md) |

Sending and receiving providers are chosen per domain. See [providers](docs/providers.md) and [databases](docs/databases.md).

## Quick start

### Cloudflare

1. Create a scoped `CF_TOKEN` (see the [Cloudflare guide](docs/deploy-cloudflare.md#1-create-cf_token)).
2. Deploy with the button, keep the app name exactly `mailflare`, and add `CF_TOKEN` when asked:

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/shahdhairya12/mailflare)

3. Open your Worker URL, go to `/setup`, create the admin account and add your domain.

### Docker

```bash
git clone https://github.com/shahdhairya12/mailflare && cd mailflare
cp .env.docker.example .env.docker
# edit .env.docker: how to receive and send mail
docker compose up -d --build
```

Open `http://your-host:3000/setup`. Data lives in the `mailflare-data` volume. Details, reverse proxy and HTTPS: [Docker guide](docs/deploy-docker.md).

## Local development

Requires Node.js 22 or newer.

```bash
git clone https://github.com/shahdhairya12/mailflare && cd mailflare
npm install
cp .dev.vars.example .dev.vars   # set CF_TOKEN at minimum
npm run dev                      # http://localhost:3000
```

Then open `/setup`. Use `npm run db:migrate:local` to apply D1 migrations locally if setup asks for it.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (Vite + vinext in local workerd) |
| `npm run build` | Production build, including the Worker |
| `npm run preview` | Build and preview locally |
| `npm run deploy` | Build and deploy with Wrangler |
| `npm run lint` | Lint with `vp lint` |
| `npm run build:node` / `start:node` | Build and run the self-hosted Node server |
| `npm run build:vercel` | Build for Vercel |
| `npm run db:generate` | Generate a SQLite migration (`:pg` and `:mysql` variants exist) |
| `npm run db:migrate:local` / `db:migrate:remote` | Apply D1 migrations |
| `npm run db:smoke -- <DATABASE_URL>` | Check migrations on any supported database |
| `npm run push:keys` | Generate VAPID keys for web push |
| `npm run test:e2e` | Playwright tests |
| `node --test tests/*.test.mjs` | Unit tests |

A schema change needs migrations for all three dialects (SQLite, PostgreSQL, MySQL). Read [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) before contributing.

## How it works

```
Inbound  Email Routing / SMTP / Resend / SES
           -> raw MIME to object storage -> queue
           -> parse, route, store -> webhooks + realtime push

Outbound composer / API / JMAP -> queue -> Cloudflare, Resend, SES or SMTP
```

- `worker.ts` is the Workers entrypoint (fetch, email, queue and cron handlers).
- `src/app` holds the Next.js App Router pages and API routes; `src/lib` holds mail, auth, JMAP, DAV and provider logic.
- `src/db/schema/index.ts` is the single schema, with migrations in `drizzle/`.
- `server/` is the self-hosted Node runtime; `deploy/cloudflare-email-relay` is a relay Worker for Docker installs that receive through Cloudflare.
- `src/design-system` owns all UI components.

## Configuration

Copy `.dev.vars.example` for local work, or `.env.docker.example` for Docker. Common settings:

| Variable | Purpose |
| --- | --- |
| `CF_TOKEN` | Cloudflare API token used at runtime for DNS and Email Routing |
| `DATABASE_URL` | Use PostgreSQL, MySQL or libSQL instead of D1 |
| `APP_URL` | Public HTTPS address, needed for Resend and SES receiving |
| `RESEND_API_KEY`, `AWS_*` | Send or receive through Resend or Amazon SES |
| `B2_*`, `S3_*` | Store files in Backblaze B2 or AWS S3 |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Bot protection on login and setup |

The full list is in [deployment and configuration](docs/deployment.md).

## Documentation

- [Documentation index](docs/README.md): deployment, providers, deliverability, security
- [Usage guides](docs/usage/README.md): getting started, email, calendar, Drive, contacts
- [API and integrations](docs/api.md) and [email assistant and MCP](docs/email-assistant-and-mcp.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Changelog](changelog/README.md)

## Security

Report vulnerabilities as described in [.github/SECURITY.md](.github/SECURITY.md). Do not open public issues for them.

## License

Released under the [GNU AGPL v3](LICENSE).
