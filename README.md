<div align="center">

<img src="public/mail-brand-artwork.webp" alt="Mail by shahdhairyah.in" width="220" />

# Mailflare

### Your own email workspace. Mail, calendar, contacts and files on domains you control.

Runs on **Cloudflare Workers**, **Docker** or **Vercel**, from one codebase.

[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.5.7-brightgreen.svg)](changelog/0.5.7.md)
[![Node](https://img.shields.io/badge/node-%E2%89%A522-339933.svg)](https://nodejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6.svg)](https://www.typescriptlang.org)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020.svg)](docs/deploy-cloudflare.md)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED.svg)](docs/deploy-docker.md)
[![Languages](https://img.shields.io/badge/interface-34%20languages-orange.svg)](docs/localization.md)

[Quick start](#-quick-start) ·
[Features](#-features) ·
[Screenshots](#-a-tour-in-pictures) ·
[Architecture](#-architecture) ·
[Deploy](#-deployment) ·
[API](#-api-jmap-and-mcp) ·
[Develop](#-local-development) ·
[Docs](#-documentation-map)

<br />

<img src="screenshots/1.png" alt="The Mailflare inbox with the composer open" width="860" />

</div>

---

## Table of contents

1. [What is Mailflare?](#-what-is-mailflare)
2. [Why you might want it](#-why-you-might-want-it)
3. [Features](#-features)
4. [A tour in pictures](#-a-tour-in-pictures)
5. [Quick start](#-quick-start)
6. [Architecture](#-architecture)
7. [How mail flows](#-how-mail-flows)
8. [Routing rules](#-routing-rules)
9. [Webhooks](#-webhooks)
10. [Providers](#-sending-and-receiving-providers)
11. [Deployment](#-deployment)
12. [Configuration reference](#-configuration-reference)
13. [Databases and storage](#-databases-and-storage)
14. [Deliverability and spam](#-deliverability-and-spam)
15. [Security](#-security)
16. [API, JMAP and MCP](#-api-jmap-and-mcp)
17. [Calendar, booking and Drive](#-calendar-booking-and-drive)
18. [Importing your data](#-importing-your-data)
19. [Languages](#-languages)
20. [Local development](#-local-development)
21. [Project structure](#-project-structure)
22. [Testing and CI](#-testing-and-ci)
23. [Keeping it up to date](#-keeping-it-up-to-date)
24. [Troubleshooting](#-troubleshooting)
25. [FAQ](#-faq)
26. [Contributing](#-contributing)
27. [Documentation map](#-documentation-map)
28. [License](#-license)

---

## 📮 What is Mailflare?

Mailflare is a **self-hosted email workspace**. You bring a domain, it gives you
real mailboxes on that domain, with a web inbox, a calendar with public booking
pages, contacts, a Drive for files, and the protocols other apps expect.

It is built for people who want the convenience of a hosted mail product
without handing their mail to someone else:

- **One person** who wants `me@my-domain.com` with a clean inbox.
- **A small team** that needs shared mailboxes such as `support@` and `billing@`.
- **A developer** who wants a mail API, webhooks and an MCP endpoint for AI tools.
- **A tinkerer** who wants to run the whole thing in a single Docker container.

All your mail lives in **your own database and your own file storage**. The
mail providers (Cloudflare, Resend, Amazon SES) only carry messages.

> [!NOTE]
> Mailflare is licensed under the **GNU AGPL v3**. If you run a modified
> version as a network service, you must offer its source to your users. See
> [License](#-license).

---

## 🎯 Why you might want it

| You want | Mailflare gives you |
| --- | --- |
| Mail on your own domain without running Postfix and Dovecot | Cloudflare Email Routing, Resend or SES carry the mail; Mailflare is the app on top |
| Data you own | Your database (D1, PostgreSQL, MySQL, libSQL, SQLite) and your bucket (R2, Backblaze B2, AWS S3, local disk) |
| A modern inbox | Conversations, rich-text composer, undo send, snooze, stars, folders, promotions sorting |
| Team features | Shared mailboxes, per-mailbox access levels, drafts private to their author |
| Automation | REST API, JMAP, signed webhooks with retries, an MCP server, API keys with scopes |
| Peace of mind | Passkeys, two-step verification, app passwords, signed forwarding-loop markers, audit log |
| Freedom to move | Run on Workers today, Docker tomorrow; move databases with a backup and restore |

---

## ✨ Features

### Mail

- **Multiple domains and mailboxes**, personal or shared, with aliases and a catch-all.
- **Conversation view** that threads by `In-Reply-To` and `References`.
- **Rich-text composer** with quoted-reply folding, forwarding with attachments, drafts and templates.
- **Undo send** (0, 5, 10, 15 or 30 seconds), **scheduled send** and **follow-up reminders** for unanswered mail.
- **Opt-in read receipts** through a tracking pixel served from your own domain.
- **Snooze, star, archive, spam and trash**, plus user folders with colors.
- **Gmail-style search**: `from:`, `to:`, `subject:`, `has:attachment`, `is:unread`, `after:`, `before:`.
- **Promotions**: sort newsletters and marketing mail out of the main inbox, per mailbox.
- **Masked aliases** and **auto-reply** support for the mail you do not want to expose.

### Collaboration

- **Calendar** with day, week and month views, repeating events, guests, reminders and invitations by email.
- **Booking pages** so people can reserve time with you without an account.
- **Contacts** built from the people you write to, with details and import.
- **Drive** with resumable uploads, folders, sharing by email or link, and a 30-day trash.

### Developer platform

- **REST API** with scoped API keys (`send`, `read`, calendar scopes, `jmap` and admin scopes).
- **JMAP** server at `/.well-known/jmap` for modern mail clients.
- **CalDAV and CardDAV** change log so phones can sync events and contacts.
- **Webhooks** for inbound and outbound messages, with a delivery log and automatic retries.
- **MCP endpoint** at `/mcp` so AI tools can read and draft mail without being able to send on their own.
- **Built-in email assistant**, optional, using Cloudflare Workers AI or any OpenAI-compatible service.

### Trust and safety

- **Spam scoring** with Bayesian learning, sender reputation and optional Spamhaus, URLhaus and domain-age checks.
- **Bounce and complaint suppression list** fed by Resend, SES and DSN messages.
- **DMARC aggregate reports**, **TLS-RPT** and **MTA-STS** management.
- **Passkeys, TOTP, recovery codes, app passwords and device keys.**
- **Attachment risk checks** that block one-click downloads of dangerous file types.

### Operations

- **Three runtimes** from one code base: Cloudflare Workers, Node (Docker) and Vercel.
- **Five databases**, **three object stores**, **three mail providers**.
- **Scheduled backups** and restore, plus a Google Takeout and IMAP importer.
- **34 interface languages**.
- **One-click updates** from the admin dashboard through a GitHub Action.

---

## 🖼 A tour in pictures

### The inbox

A familiar three-pane layout with a compose window that stays out of the way.
The sidebar holds your system folders, your own folders and a keyboard
shortcut cheat sheet. The product name and icon are configurable, which is why
the screenshots show a custom brand.

<p align="center">
  <img src="screenshots/1.png" alt="Inbox, message reader and composer" width="820" />
</p>

### Domains and DNS health

Add a domain once and Mailflare checks the records that matter for delivery:
**MX**, **SPF**, **DKIM** and **DMARC**. Each domain shows whether it is
active, routing and ready to send.

<p align="center">
  <img src="screenshots/2.png" alt="Admin domains page with MX, SPF, DKIM and DMARC checks" width="820" />
</p>

### Mailboxes

Personal and shared mailboxes side by side, with roles such as Owner, Team
inbox, Admins only, Member and Catch-all.

<p align="center">
  <img src="screenshots/3.png" alt="Admin mailboxes list" width="820" />
</p>

### Calendar

Week view with an agenda column, repeating events, colors and a live
"now" marker.

<p align="center">
  <img src="screenshots/4.png" alt="Calendar week view with agenda" width="820" />
</p>

### Booking pages

A public page where guests pick a date and a time in their own time zone. No
account needed on their side.

<p align="center">
  <img src="screenshots/5.png" alt="Public booking page with a calendar and time slots" width="820" />
</p>

### Drive

Files, attachments saved from mail, shared items and a trash, with storage
usage at the bottom.

<p align="center">
  <img src="screenshots/6.png" alt="Drive file list" width="820" />
</p>

### Routing rules

Block rules run first, a real mailbox always beats a catch-all, and forwarding
rules run only when nothing matched. The page explains the order right in the UI.

<p align="center">
  <img src="docs/screenshots/routing-rules.png" alt="Routing rules page" width="820" />
</p>

<p align="center">
  <img src="docs/screenshots/routing-rule-dialog.png" alt="Add routing rule dialog" width="620" />
</p>

### Webhooks

Deliver message events to your own endpoints. Every attempt is recorded with
its status, response time and next retry.

<p align="center">
  <img src="docs/screenshots/webhooks.png" alt="Webhook endpoints with delivery counters" width="820" />
</p>

<p align="center">
  <img src="docs/screenshots/webhook-deliveries.png" alt="Webhook delivery log showing a retrying attempt" width="820" />
</p>

> A short product demo is in [`docs/demo.mp4`](docs/demo.mp4).

---

## 🚀 Quick start

Pick the path that matches how you want to run it. You need a **domain on
Cloudflare DNS** for the Cloudflare path, and a way to receive and send mail
for the Docker path.

### Path A: Cloudflare Workers (recommended)

1. **Create `CF_TOKEN`**, a scoped API token Mailflare uses while it runs.
   In Cloudflare open **Manage Account → Account API Tokens**, create a token
   limited to your domains, and grant:

   | Permission | Access |
   | --- | --- |
   | DNS & Zones → DNS | Edit |
   | DNS & Zones → Zone | Read |
   | DNS & Zones → Zone Settings | Edit |
   | Email & Messaging → Email Routing Rules | Edit |
   | Email & Messaging → Email Sending (only to send through Cloudflare) | Edit |

2. **Deploy** with the button. Keep the app name exactly `mailflare`.

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/shahdhairya12/mailflare)

3. **Finish setup.** Open your Worker URL, go to `/setup`, let Mailflare check
   the configuration, create the admin account, then add your domain.
4. **Send yourself a test message** at the first mailbox address.

### Path B: Docker

```bash
git clone https://github.com/shahdhairya12/mailflare
cd mailflare
cp .env.docker.example .env.docker
# edit .env.docker: choose how to receive and send mail
docker compose up -d --build
```

Open `http://your-host:3000/setup`. Everything (database, files, queue,
realtime, backups) lives in the `mailflare-data` volume.

### Path C: Vercel

Needs a hosted database, object storage and a `CRON_SECRET`. Follow the
[Vercel guide](docs/deploy-vercel.md).

### Your first ten minutes

```text
 1. Open /setup                         create the admin account
 2. Connect mail routing                add your domain
 3. Confirm MX handling                 read the warning before replacing records
 4. Create your first mailbox           pick the address
 5. Go to inbox                         send a test message from another account
 6. Settings → Account                  add a recovery email (password reset needs it)
 7. Settings → Security                 add a passkey or two-step verification
 8. Admin → Domains                     check that SPF, DKIM and DMARC are green
```

> [!WARNING]
> **Delete MX records and continue** removes your current mail records. Your
> previous mail provider stops receiving mail for that domain.

---

## 🏛 Architecture

Mailflare is a Next.js App Router application running on Cloudflare Workers
through **vinext**. The same code also runs as a Node server (Docker) and on
Vercel. The app never talks to platform services directly: everything goes
through one `getEnv()` helper, so a Worker binding, a Node object and a Vercel
service all look the same to application code.

```mermaid
flowchart TB
    subgraph Clients["Clients"]
        WEB["Web app<br/>inbox, calendar, drive, admin"]
        MOBILE["Mail and calendar apps<br/>JMAP, CalDAV, CardDAV"]
        AI["AI tools<br/>MCP over HTTP"]
        SCRIPTS["Your code<br/>REST API and webhooks"]
    end

    subgraph Runtime["Mailflare runtime"]
        direction TB
        EDGE["Entrypoint<br/>fetch, email, queue, scheduled"]
        APP["Next.js App Router<br/>pages and /api routes"]
        LIB["Core libraries<br/>mail, auth, jmap, dav, spam,<br/>deliverability, calendar"]
        ENV["getEnv() abstraction"]
    end

    subgraph Platform["Platform services"]
        DB[("Database<br/>D1, Postgres, MySQL,<br/>libSQL, SQLite")]
        OBJ[("Object storage<br/>R2, B2, S3, disk")]
        Q["Queues<br/>inbound, outbound, agent"]
        RT["Realtime hub<br/>Durable Object or in-process"]
        CRON["Scheduler<br/>cron every 5 minutes"]
    end

    subgraph Mail["Mail providers"]
        CF["Cloudflare<br/>Email Routing and Sending"]
        RS["Resend"]
        SES["Amazon SES"]
        SMTP["SMTP listener and relay"]
    end

    WEB --> EDGE
    MOBILE --> EDGE
    AI --> EDGE
    SCRIPTS --> EDGE
    EDGE --> APP
    APP --> LIB
    LIB --> ENV
    ENV --> DB
    ENV --> OBJ
    ENV --> Q
    ENV --> RT
    CRON --> EDGE
    CF <--> EDGE
    RS <--> APP
    SES <--> APP
    SMTP <--> EDGE
```

### The three runtimes

| | Cloudflare Workers | Node and Docker | Vercel |
| --- | --- | --- | --- |
| Entrypoint | `worker.ts` | `server/index.ts` | Next.js routes plus cron routes |
| Database default | D1 | SQLite file in `/data` | Hosted `DATABASE_URL` or Turso |
| Queues | Cloudflare Queues | In-process | Vercel Queues or QStash |
| Realtime | Durable Object per user | WebSocket hub | Polling |
| Receiving | Email Routing handler | SMTP listener, signed relay webhook | Resend or SES |
| Scheduled jobs | Cron trigger | Built-in scheduler | Cron routes every five minutes |

### Design choices worth knowing

- **One schema, three SQL dialects.** The schema is written once against a small
  kit of builders. SQLite, PostgreSQL and MySQL each get their own migration
  directory, and a test fails if they drift apart.
- **Raw mail first, parsing later.** The `email` handler writes the raw MIME to
  object storage and enqueues it. It never parses inline, so a slow message
  cannot make the mail edge time out.
- **Idempotent retries.** Queue messages retry with backoff, and inbound
  processing skips a message whose raw object is already stored.
- **Providers are per domain.** Each domain chooses how it receives and how it
  sends, independently, and DNS stays on Cloudflare either way.
- **Optional things degrade quietly.** A feature whose migration has not been
  applied yet behaves as "off" instead of failing the request.

---

## 🔄 How mail flows

### Inbound

A message reaches Mailflare through one of four doors: Cloudflare Email
Routing, the built-in SMTP listener, a signed relay webhook, or a Resend or SES
notification. All of them end in the same intake code.

```mermaid
sequenceDiagram
    autonumber
    participant S as Sender's server
    participant E as Email handler
    participant R as Object storage
    participant Q as Inbound queue
    participant P as Processor
    participant D as Database
    participant W as Webhooks
    participant U as Your browser

    S->>E: SMTP delivery for you@domain
    E->>E: Resolve domain rules (reject, forward, deliver)
    alt Rule says reject
        E-->>S: Reject at the edge
    else Deliver
        E->>R: Write raw MIME
        E->>Q: Enqueue pointer to raw message
        E-->>S: 250 accepted
    end
    Q->>P: Deliver queue message
    P->>R: Read raw MIME
    P->>P: Parse, thread, score spam
    P->>D: Insert message, attachments, contacts
    P->>W: Dispatch message.inbound webhooks
    P->>U: Push realtime notification
    Note over Q,P: Failures retry every 10 seconds.<br/>A missing migration retries every 5 minutes.
```

Key points:

- Reject and forward decisions are made **at the edge**, because only the edge
  can still tell the sender "no".
- The message is stored raw first. Parsing, threading, spam scoring, contact
  upserts, webhooks and push notifications happen from the queue.
- A message whose raw object is already stored is skipped on retry, so a
  redelivery never creates a duplicate.

### Outbound

Sending goes through one function that resolves the provider from the **From
domain**, so a single installation can send some domains through Cloudflare and
others through Resend or SES.

```mermaid
sequenceDiagram
    autonumber
    participant C as Composer or API
    participant S as Send service
    participant D as Database
    participant Q as Outbound queue
    participant X as Provider router
    participant P as Cloudflare, Resend or SES
    participant T as Tracking pixel

    C->>S: Send (to, cc, bcc, body, attachments)
    S->>S: Check suppression list (if enforcing)
    S->>D: Store message and outbound job
    S->>Q: Enqueue with undo-send delay
    opt User presses Undo
        C->>S: Cancel
        S->>D: Remove job, keep draft
    end
    Q->>X: Deliver after the delay
    X->>X: Pick provider from the From domain
    X->>T: Add pixel if read receipts are on
    X->>P: Send MIME
    P-->>X: Provider message id
    X->>D: Save id that replies will carry
```

Details that matter in practice:

- **Undo send** holds the message in the queue for 0, 5, 10, 15 or 30 seconds
  (default 15). Cancelling leaves no tracking token and no follow-up reminder.
- **Cloudflare sending** caps a whole message at 5 MiB. Larger attachments
  become download links valid for 30 days. Resend and SES attach files directly.
- **Read receipts** insert the pixel only into the HTML handed to the provider.
  Your stored Sent copy never contains it.
- **Threading** uses `In-Reply-To` and `References`, matched against the stored
  Message-ID in the same mailbox.

---

## 🧭 Routing rules

Every domain has rules that decide what happens to mail before it reaches a
mailbox. They run in **three phases**, and the phase order is what stops a `*`
catch-all from swallowing real mailboxes.

```mermaid
flowchart TD
    A([Mail arrives for an address]) --> B{Phase 1<br/>Block rule matches?}
    B -- yes --> R1[/Reject at the edge/]
    B -- no --> C{Phase 2<br/>Real mailbox or alias?}
    C -- yes --> D[Deliver to that mailbox]
    C -- no --> E{Phase 3<br/>Forward or catch-all rule?}
    E -- forward --> F[/Forward to verified address<br/>optionally keep a copy/]
    E -- store --> G[Deliver to the chosen mailbox]
    E -- none --> H[/No mailbox matched/]
    D --> I{Mailbox rule<br/>picks a folder?}
    G --> I
    I -- yes --> J[Move to folder, spam or trash]
    I -- no --> K[Stay in Inbox]
```

| Scope | Evaluated | Can do |
| --- | --- | --- |
| **Domain** | While resolving the address | Reject, forward (with optional kept copy), store in a mailbox |
| **Mailbox** | After delivery | Move to a folder, spam or trash |

- Rules run in descending **priority**, then oldest first, inside their phase.
- Forwarding destinations must be **verified** addresses in Cloudflare Email Routing.
- Forwarded mail carries a **signed loop marker**, so two servers forwarding to
  each other cannot loop forever, and a sender cannot forge it to stop forwarding.
- The reserved address `mailflare-reports@<domain>` is never a mailbox and is not
  subject to reject or forward rules when DMARC reports are enabled.

---

## 🔔 Webhooks

Webhooks copy message events out of Mailflare to your own HTTPS endpoint.
Failures retry with backoff, and every attempt is recorded.

```mermaid
stateDiagram-v2
    [*] --> Pending: Event created
    Pending --> InFlight: Delivery attempt starts
    InFlight --> Delivered: 2xx response
    InFlight --> Retrying: Error or non-2xx
    Retrying --> InFlight: Backoff elapsed
    Retrying --> Failed: Attempts exhausted
    Delivered --> [*]
    Failed --> InFlight: Manual retry
    Failed --> [*]
```

| Property | Behavior |
| --- | --- |
| Events | `message.inbound`, `message.outbound` |
| Transport | `https://` on a public host; redirects are not followed |
| Attempts | Configurable per endpoint (the screenshots show 4 and 5) |
| Record | Status, attempts, response code, latency, error snippet, next retry |
| Suppression | Spam and Trash mail does not fire `message.inbound` |
| Sensitive changes | Creating a hook or changing its URL or events asks you to confirm your identity |

Retries ride the outbound queue with a delay, so no extra queue binding is
needed, and the manual **Retry** button shares the same delivery function.

---

## 🔌 Sending and receiving providers

The provider is chosen **per domain** and **separately for receiving and
sending**. DNS stays on Cloudflare in every combination.

| | Cloudflare | Resend | Amazon SES |
| --- | --- | --- | --- |
| **Receiving** | Email Routing (default) | `email.received` webhook | S3 plus SNS notification |
| **Sending** | Cloudflare Email Sending | Resend API | SESv2 API |
| Reject at the edge | Yes | No (message is dropped) | No (message is dropped) |
| Forward at the edge | Yes | No | No |
| Attachments on send | Under 3 MB inline, larger as links | Direct | Direct |

```mermaid
flowchart LR
    subgraph Domain["Example domain: example.com"]
        RP{{"receiving_provider"}}
        SP{{"sending_provider"}}
    end
    RP -->|cloudflare| CFR["Email Routing<br/>Worker email handler"]
    RP -->|resend| RSR["Resend webhook<br/>Svix signature check"]
    RP -->|ses| SER["SES receipt rule<br/>S3 object plus SNS"]
    RP -->|none| NR["No receiving"]
    SP -->|cloudflare| CFS["Cloudflare Email Sending"]
    SP -->|resend| RSS["Resend API"]
    SP -->|ses| SES2["SESv2 API"]
    SP -->|none| NS["Sending disabled"]
    CFR --> INTAKE["Shared intake pipeline"]
    RSR --> INTAKE
    SER --> INTAKE
```

Things to remember:

- **Only one service can own a domain's MX records.** Setup shows the existing
  records and asks you to confirm before replacing them.
- Choosing a provider only records your intent. **Setup** is what changes DNS, so
  you can prepare a new provider while the old one still works.
- Each provider card has **Clean up** to remove the configuration of the one you
  no longer use.
- SES receiving works only in some AWS regions and needs a public HTTPS `APP_URL`.
- Mailflare ships its own small **SigV4 client**, so AWS features run on Workers
  and Node without the AWS SDK.

Guides: [providers](docs/providers.md) ·
[Cloudflare](docs/provider-cloudflare.md) ·
[Resend](docs/provider-resend.md) ·
[Amazon SES](docs/provider-ses.md)

---

## ☁️ Deployment

```mermaid
flowchart TD
    START([Where do you want to run it?]) --> Q1{Already on<br/>Cloudflare DNS?}
    Q1 -- yes --> Q2{Want zero servers<br/>to maintain?}
    Q2 -- yes --> CFW["Cloudflare Workers<br/>docs/deploy-cloudflare.md"]
    Q2 -- no --> DOCKER
    Q1 -- no --> Q3{Have a server<br/>or VPS?}
    Q3 -- yes --> DOCKER["Docker container<br/>docs/deploy-docker.md"]
    Q3 -- no --> Q4{Prefer a managed<br/>platform?}
    Q4 -- yes --> VERCEL["Vercel<br/>docs/deploy-vercel.md"]
    Q4 -- no --> DOCKER
    CFW --> DONE([Open /setup])
    DOCKER --> DONE
    VERCEL --> DONE
```

### Cloudflare Workers

The default and the least to maintain. Email Routing, Queues, a Durable Object
for realtime and a cron trigger for backups are all native.

1. Create `CF_TOKEN` (see [Quick start](#-quick-start)).
2. Use the deploy button, name the app exactly `mailflare`, add `CF_TOKEN`.
3. Open `/setup`, create the admin and add your domain.
4. To deploy from your machine instead:

   ```bash
   npm install
   npm run deploy
   ```

> [!IMPORTANT]
> `CF_EMAIL_WORKER_NAME` (default `mailflare`), the Worker's `name` and the
> `WORKER_SELF_REFERENCE` service binding in `wrangler.jsonc` must all agree.
> Service bindings need a literal name, so do not rename the Worker without
> changing all three.

### Docker

One container with the app, SQLite, file storage, a job queue, realtime and an
SMTP listener. Pick how mail arrives and leaves in `.env.docker`.

```bash
# Receive on port 25 and send through an SMTP relay, behind an HTTPS proxy
APP_URL=https://mail.example.com
TRUST_PROXY=1
SMTP_INBOUND_PORT=25
MAIL_HOSTNAME=mail.example.com
SMTP_URL=smtps://user:pass@smtp.example.com:465
```

| Need | Setting |
| --- | --- |
| Receive directly on port 25 | `SMTP_INBOUND_PORT=25`, `MAIL_HOSTNAME`, and the `25:25` port mapping in `docker-compose.yml` |
| Keep MX on Cloudflare | Deploy [`deploy/cloudflare-email-relay`](deploy/cloudflare-email-relay/README.md), set `SMTP_INBOUND_PORT=0` and a shared `INBOUND_WEBHOOK_SECRET` |
| Send through any SMTP relay | `SMTP_URL=smtps://user:pass@host:465` |
| Send through Cloudflare | `CF_ACCOUNT_ID` and `CF_TOKEN` |
| Behind a reverse proxy | `APP_URL` and `TRUST_PROXY=1` |

A prebuilt-image variant is in `docker-compose.image.yml`.

### Vercel

Possible, but it needs more moving parts than the other two:

| Service | Purpose |
| --- | --- |
| PostgreSQL, MySQL or Turso | Records and rate limits |
| Vercel Blob (private), AWS S3 or Backblaze B2 | Mail, attachments, Drive, backups |
| `CRON_SECRET` | Protects the cron routes |
| Vercel Queues, or QStash | Background processing |

Turn **database branching off**, turn **Deployment Protection** off for the
production domain, and start the five-minute schedule after first setup. Full
steps and limits are in the [Vercel guide](docs/deploy-vercel.md).

---

## ⚙️ Configuration reference

Local development reads `.dev.vars`; Docker reads `.env.docker`; Workers use
variables and secrets (`npx wrangler secret put NAME`). Values saved in the
admin pages take precedence over environment variables where both exist.

### Core

| Variable | Used for |
| --- | --- |
| `CF_TOKEN` | Runtime Cloudflare token for zones, DNS and Email Routing |
| `CF_EMAIL`, `CF_API_KEY` | Legacy Global API Key alternative to `CF_TOKEN` |
| `CF_EMAIL_WORKER_NAME` | Worker that Email Routing rules point at (default `mailflare`) |
| `APP_URL` | Public HTTPS address, used in links, JMAP session and webhooks |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile check on login and first-run setup |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile public key, set at build time |

### Database

| Variable | Used for |
| --- | --- |
| `DATABASE_URL` | Use PostgreSQL, MySQL, libSQL or a SQLite file instead of the default |
| `DATABASE_DRIVER` | Override the driver guessed from the URL |
| `DATABASE_AUTH_TOKEN` | Token for Turso or libSQL |

### Mail providers

| Variable | Used for |
| --- | --- |
| `RESEND_API_KEY` | Resend sending and receiving |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Amazon SES |
| `SMTP_URL` | SMTP relay for sending (Docker) |
| `SMTP_INBOUND_PORT`, `MAIL_HOSTNAME` | Built-in SMTP listener (Docker) |
| `INBOUND_WEBHOOK_SECRET` | Shared secret for the Cloudflare relay Worker |
| `CF_ACCOUNT_ID` | Cloudflare Email Sending from Docker |

### Object storage

| Variable | Used for |
| --- | --- |
| `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET`, `B2_ENDPOINT` | Backblaze B2 (all four required; wins over S3) |
| `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | AWS S3 (keys fall back to `AWS_*`) |

### AI and updates

| Variable | Used for |
| --- | --- |
| `AI_MODEL` | Chat and draft model (Workers AI default can be overridden) |
| `AI_BASE_URL`, `AI_API_KEY` | A private OpenAI-compatible endpoint |
| `GITHUB_UPDATE_TOKEN` | Fine-grained token (Actions: write) for the update button |
| `GITHUB_UPDATE_REPO`, `GITHUB_UPDATE_REF` | Installation repository and branch |

### Optional spam intelligence

| Variable | Used for |
| --- | --- |
| `SPAMHAUS_DQS_KEY` | Spamhaus ZEN and DBL lookups |
| `ABUSECH_AUTH_KEY` | abuse.ch URLhaus lookups |
| `SPAM_DOMAIN_AGE_CHECK` | Domain age through RDAP |

### Mobile push

| Variable | Used for |
| --- | --- |
| `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_PRIVATE_KEY` | Direct native push to Apple devices |
| `APNS_RELAY_URL` | Push through a relay when you hold no Apple keys |
| `npm run push:keys` | Generates VAPID keys for web push |

---

## 🗄 Databases and storage

### Databases

Mailflare uses **Cloudflare D1** by default with nothing to configure. Set
`DATABASE_URL` and the right driver is chosen from the URL.

| Database | `DATABASE_URL` example | Runs on |
| --- | --- | --- |
| Cloudflare D1 | unset | Workers |
| Turso or libSQL | `libsql://my-db.turso.io` plus `DATABASE_AUTH_TOKEN` | Workers, Node |
| SQLite file | `file:./data/mailflare.db` | Node |
| PostgreSQL | `postgres://user:pass@host:5432/db` | Workers, Node, Vercel |
| Supabase | Pooler or direct URL | Workers, Node |
| Neon or Vercel Postgres | `postgres://...neon.tech/db?sslmode=require` | Workers, Node, Vercel |
| MySQL, MariaDB, TiDB | `mysql://user:pass@host:3306/db` | Workers, Node, Vercel |
| PlanetScale | `mysql://user:pass@aws.connect.psdb.cloud/db` | Workers, Node |
| PGlite (embedded) | `pglite://./data/pg` | Node, development |

> [!NOTE]
> The database you point at must be **empty**. Mailflare creates the tables, and
> its setup path refuses to touch a database that already has any.

```mermaid
flowchart LR
    SCHEMA["src/db/schema/index.ts<br/>one schema, written once"] --> KIT["Dialect kit<br/>table, text, integer, bool, timestamp"]
    KIT --> GEN1["drizzle-kit<br/>SQLite"]
    KIT --> GEN2["drizzle-kit<br/>PostgreSQL"]
    KIT --> GEN3["drizzle-kit<br/>MySQL"]
    GEN1 --> M1["drizzle/migrations"]
    GEN2 --> M2["drizzle/migrations-pg"]
    GEN3 --> M3["drizzle/migrations-mysql"]
    M1 --> BUNDLE["db:bundle<br/>JSON bundles for the Worker"]
    M2 --> BUNDLE
    M3 --> BUNDLE
    BUNDLE --> RUNNER["Shared migration runner<br/>setup, admin update, server start"]
    RUNNER --> DBX[("Your database")]
```

How the three dialects stay compatible:

- Timestamps are seconds in a `bigint`, integers are `bigint` and booleans are
  native, so raw SQL stays portable.
- Dialect-specific SQL (case-insensitive `LIKE`, string concatenation, upserts)
  lives in one helper module instead of being scattered through queries.
- SQLite keeps a full-text index (FTS5) maintained by triggers. PostgreSQL and
  MySQL fall back to case-insensitive substring search.
- `npm run db:smoke -- <DATABASE_URL>` exercises migrations and query shapes on
  any database you plan to use.

To move to another database, take a backup, point `DATABASE_URL` at an empty
database, finish setup and restore. See [databases](docs/databases.md).

### Object storage

Every file goes through one bucket: raw mail, attachments, Drive files, avatars,
branding icons, JMAP uploads and backups.

| Provider | How to select it | Notes |
| --- | --- | --- |
| Cloudflare R2 | Default `BUCKET` binding | Nothing to configure |
| Backblaze B2 | Set all four `B2_*` variables | Wins when both B2 and S3 are set |
| AWS S3 | Set `S3_BUCKET`, `S3_REGION` and credentials | Credentials fall back to `AWS_*` |
| Local disk | Docker default | Stored under `/data` |
| Vercel Blob | Vercel only | Used when no bucket is configured |

> [!WARNING]
> **Switching storage does not copy data.** Copy existing objects first, with
> the same keys (for example with `rclone`), or old mail, attachments and Drive
> files will show as missing.

Test your storage with `POST /api/v1/storage` (an admin key with the `storage`
scope) or the `manage_storage` MCP tool.

---

## 🛡 Deliverability and spam

### Spam scoring

Incoming mail is scored from 0 to 100. Several independent analyzers each add
or subtract points, and the total is compared to your **strictness**.

```mermaid
flowchart LR
    MSG([Incoming message]) --> AUTH["Sender checks<br/>SPF, DKIM, DMARC"]
    MSG --> REL["Relationship<br/>contacts and replies"]
    MSG --> REP["Mailbox reputation"]
    MSG --> BAYES["Bayesian classifier<br/>learned from your feedback"]
    MSG --> CONTENT["Links, structure,<br/>attachments, solicitation"]
    MSG --> EXT["Optional lookups<br/>Spamhaus, URLhaus, domain age"]
    AUTH --> SUM(("Sum of<br/>signals"))
    REL --> SUM
    REP --> SUM
    BAYES --> SUM
    CONTENT --> SUM
    EXT --> SUM
    SUM --> T{Score vs<br/>strictness}
    T -- "below 40" --> OK[Inbox]
    T -- "40 to 69" --> SUS[Marked suspicious<br/>stays in its folder]
    T -- "at or above threshold" --> SPAM[Spam folder]
```

| Strictness | Moves to Spam at score |
| --- | --- |
| **Strict** (default) | 55 |
| Normal | 70 |
| Relaxed | 85 |

- A **failed DMARC policy** goes to Spam at every level.
- A passed SPF, DKIM or DMARC check counts in full only for **established
  senders**; a first contact gets a reduced credit, because spammers pass those
  checks too.
- If analysis fails, the mail is delivered normally. Spam never triggers an
  auto-reply or a notification.
- Authentication results are trusted only from the **receiving side**, never from
  headers the sender wrote.
- Optional external lookups are time-limited and cached. A failed lookup adds no
  signal, so a slow third party cannot delay your mail.

Teach it with **Report spam**, **Not spam**, **Block contact** and **Block
sender domain**. Learning is per mailbox, uses only your feedback, and undoes
itself if you change your mind.

### Suppression list

Optionally remember addresses that bounced permanently or reported your mail as
spam, and stop sending to them.

| Mode | Bounces and complaints | Sending |
| --- | --- | --- |
| Off (default) | Verified, not saved | Unchanged |
| Record only | Saved | Unchanged |
| Skip suppressed recipients | Saved | Refused or filtered |

Signed provider events and manual entries are trusted immediately. A bounce
message that anyone could forge stays **unconfirmed** until two authenticated
bounces for different original messages name the same address, or an admin
confirms it.

### DMARC, TLS-RPT and MTA-STS

| Feature | What it does | Default |
| --- | --- | --- |
| **DMARC aggregate reports** | Reads the daily summaries Google, Microsoft and Yahoo send about mail claiming to be you | Off per domain |
| **TLS-RPT** | Reads reports about TLS problems when others deliver to you | Off, needs DMARC reports |
| **MTA-STS** | Publishes a policy that forces encrypted delivery to your domain | Off, starts in testing mode |

Reports arrive at `mailflare-reports@<domain>`, which is not a mailbox. Report
mail is treated as hostile input: size and decompression-ratio caps, no DTD or
entity expansion, one `.xml` entry per zip, and only a **verified reporter**
(whose own mail passed DMARC and whose organisation matches the report's
contact) can write statistics. Details: [DMARC reports](docs/dmarc-reports.md),
[MTA-STS](docs/mta-sts.md), [suppression](docs/deliverability.md).

---

## 🔐 Security

### Signing in

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant A as Auth API
    participant T as Turnstile
    participant D as Database

    B->>A: Email and password (and a Turnstile token if enabled)
    A->>T: Verify challenge
    A->>D: Check password hash and rate limit
    alt Two-step verification is on
        A-->>B: mfaRequired plus short-lived challenge token
        B->>A: TOTP, recovery code or passkey
        A->>D: Claim the time step (a code works once)
    end
    A->>D: Create session
    A-->>B: Session cookie
    Note over B,A: Changing a password or two-step method deletes<br/>every session and every API key of the account.
```

### What is protected, and how

| Area | Protection |
| --- | --- |
| Sign-in | Passkeys, TOTP, one-time recovery codes, optional Cloudflare Turnstile, rate limits |
| Sessions | Cookie sessions, revoked on password or two-step change |
| Keys | Scoped API keys; sensitive ones require a fresh identity check; hashed at rest |
| App passwords | 16 random characters, shown once, stored only as a SHA-256 hash, limited to chosen protocols and mailboxes |
| Mobile devices | Per-device keys listed and revocable under Settings → Security |
| Attachments | Risk checks by name and type, ZIP inspection without unpacking, download blocked until the user acknowledges the risk |
| Webhooks | HTTPS on public hosts only, no redirects, identity check to create or change |
| Forwarding | Signed loop marker bound to the message it was added to |
| Drafts | Private to their author, even in shared mailboxes and after being moved |
| Imports | IMAP import refuses private, reserved and non-canonical hosts |
| Updates | The updater installs published releases rather than a branch head |
| Audit | Permanent deletes and sensitive actions are logged |

> [!IMPORTANT]
> **Mailflare has no antivirus.** It blocks one-click downloads of risky file
> types, but it cannot find malware in a normal-looking PDF or image. Put ClamAV
> or a provider scan in front of the server if you need that.

Found a vulnerability? Read [`.github/SECURITY.md`](.github/SECURITY.md) and
report it privately. More detail: [security notes](docs/security.md).

---

## 🧩 API, JMAP and MCP

Mailflare exposes the same mail in four ways. Pick the one that fits your tool.

| Interface | Endpoint | Auth | Best for |
| --- | --- | --- | --- |
| **REST** | `/api/v1/*` | Bearer API key with scopes | Scripts, services, sending mail |
| **JMAP** | `/.well-known/jmap` | App password or `jmap` key | Mail apps |
| **CalDAV and CardDAV** | `/dav/*` | App password | Phones and desktop calendars and contacts |
| **MCP** | `/mcp` (Streamable HTTP) | Bearer key with MCP access | AI assistants |

### API keys

| Key | Create it in | Scopes |
| --- | --- | --- |
| Personal | **Settings → API keys** | `send`, `read`, `calendar:read`, `calendar:write`, `jmap`, MCP mail access |
| Admin | **Admin → API keys** | `domains`, `accounts`, `mailboxes`, `storage` |

Admin keys cannot read or send mail. All keys are deleted when the password or
two-step sign-in changes.

### Send mail

```bash
curl https://mail.example.com/api/v1/send \
  -H "Authorization: Bearer $MAILFLARE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "mailboxId": "<mailbox id>",
    "from": "support@example.com",
    "to": "user@example.net",
    "subject": "Report",
    "text": "Hello."
  }'
```

<details>
<summary><strong>Copies, names and attachments</strong></summary>

```json
{
  "mailboxId": "<mailbox id>",
  "from": "support@example.com",
  "to": ["user@example.net", "\"Maya Chen\" <maya@example.net>"],
  "cc": "ops@example.com",
  "bcc": ["audit@example.com"],
  "subject": "Report",
  "text": "Attached.",
  "attachments": [
    { "filename": "report.pdf", "type": "application/pdf", "contentBase64": "<base64 data>" }
  ]
}
```

</details>

<details>
<summary><strong>A threaded reply</strong></summary>

```json
{
  "mailboxId": "<mailbox id>",
  "from": "support@example.com",
  "to": "user@example.net",
  "subject": "Re: Report",
  "text": "Thanks, received.",
  "inReplyTo": "<CAF1abc@mail.example.net>",
  "references": ["<CAF0root@mail.example.net>", "<CAF1abc@mail.example.net>"]
}
```

</details>

| Limit | Value |
| --- | --- |
| Recipients per message | 50 in total |
| `/api/v1/send` body | 40 MiB (about 30 MB of files) |
| Composer attachments | 10 files |
| Outgoing attachment size | Admin sets 1 MB to 25 MB (Workers) or 50 MB (Docker); default 25 MB |
| Incoming attachments | 25 MB decoded |

### Search syntax

`GET /api/v1/messages?q=...` with a key that has `read`.

| Syntax | Meaning |
| --- | --- |
| `invoice` | Prefix match |
| `"private window"` | Exact phrase |
| `-word` | Exclude |
| `from:maya`, `to:sam`, `subject:report` | One field |
| `has:attachment` | Has a non-inline attachment |
| `is:unread`, `is:read`, `is:starred` | Flags |
| `after:2026-09-01`, `before:2026-09-30` | Dates, in your time zone |

### Admin API

| Scope | Route | Purpose |
| --- | --- | --- |
| `domains` | `GET`, `POST /api/v1/domains` | List and connect domains |
| `domains` | `GET /api/v1/domains/[id]/dns` | Full DNS check |
| `domains` | `POST /api/v1/domains/[id]/dns/setup` | Create a missing `mx`, `spf`, `dkim` or `dmarc` record |
| `domains` | `DELETE /api/v1/domains/[id]` | Schedule removal in 7 days (cancellable) |
| `accounts` | `GET`, `POST /api/v1/accounts` | List and create accounts |
| `accounts` | `PATCH /api/v1/accounts/[id]` | Role, disabled, forwarding, password |
| `mailboxes` | `GET`, `POST /api/v1/mailboxes` | List and create mailboxes |
| `storage` | `GET`, `POST /api/v1/storage` | Report and test object storage |

### Connect an AI tool through MCP

| Setting | Value |
| --- | --- |
| URL | `https://<your-mailflare-origin>/mcp` |
| Transport | Streamable HTTP |
| Header | `Authorization: Bearer <key>` |

1. **Settings → API keys**, create a key with **Allow MCP access**.
2. Choose which mailboxes and permissions it gets.
3. Copy the key. **It is shown only once.**

The tool can read and draft within the permissions you gave, but it **cannot
send**: `request_send` creates a review that you confirm in Mailflare. Admin
keys with MCP access expose `manage_domains`, `manage_accounts`,
`manage_mailboxes` and `manage_storage`, and no mail tools.

### JMAP details

- Mailbox ids encode the mailbox and role, so one mailbox can expose Inbox,
  Sent, Drafts and user folders.
- States are positions in a change log written by database triggers, so
  `Email/changes`, `Mailbox/changes` and `Thread/changes` return real deltas.
- Anything created through `Email/set` or `Email/import` lands in **Drafts**.
  Delivering mail is the inbound pipeline's job, not a client's.
- A filter Mailflare cannot honor is rejected instead of silently ignored.

Full reference: [API and integrations](docs/api.md) ·
[Email assistant and MCP](docs/email-assistant-and-mcp.md)

---

## 📅 Calendar, booking and Drive

### Calendar

- Day, week and month views; drag to move, resize to change length.
- Repeating events with "this and future" edits.
- Guests get an email invitation, and replies show on the event.
- Reminders from "at time of event" to a week before, delivered as web push.
- **Subscription links** (shown once) put your calendar into Google Calendar,
  Outlook or an iPhone.

### Booking pages

1. **Calendar → Bookings → New event**, or start from a 15 or 30 minute template.
2. Set the name, link slug, duration, location, available days and times.
3. **Create**, **Turn on**, **Copy link**.

Guests pick a date and time, enter a name and email and select **Schedule
Event**. The meeting lands on your calendar and the guest gets a confirmation
email with a calendar file. Only free times are offered, from 1 hour to 60 days
ahead, and Team licenses can add up to 20 hosts.

### Drive

| Action | Result |
| --- | --- |
| Drop files on the page | Uploads, resumable if interrupted |
| **Share → add people** | Can view or can edit, by email |
| **Anyone with the link** | Read-only public link, can be turned off |
| **Move to trash** | Deleted for good after 30 days |
| **Attachments** | Every attachment from your mail in one place |

---

## 📥 Importing your data

| Source | What comes across | Where |
| --- | --- | --- |
| **Google Takeout** | Calendar events, contacts, Drive files | Settings → Import |
| **IMAP** | Mail, folder by folder | Settings → Import |
| **Mail files** | Uploaded message files | Settings → Import |

Imports run as **background jobs**. The request only validates and queues, then
the job works through chunks on its own:

- Chunk size adapts, shrinking when something fails or the queue redelivers and
  growing again after clean runs.
- Finished items are not added twice, so you can pick the same files again to
  resume.
- A failed job can be resumed from its saved cursor; IMAP asks for the password
  again because it is never stored.
- Idle jobs are failed after 30 minutes and finished records are pruned after 7
  days.

See [importing from Google Takeout](docs/import.md).

---

## 🌍 Languages

Mailflare ships with **34 interface languages** and English as the default.
Choose one on the home page, the sign-in page or under **Settings → Account →
General**. The choice is saved in a cookie for a year.

| | | | | | |
| --- | --- | --- | --- | --- | --- |
| `ar` | `bn` | `de` | `en` | `es` | `fa` |
| `fr` | `gu` | `ha` | `hi` | `id` | `it` |
| `ja` | `kn` | `ko` | `ml` | `mr` | `ms` |
| `nl` | `pa` | `pl` | `pt-BR` | `pt-PT` | `ru` |
| `si` | `sw` | `ta` | `te` | `th` | `tr` |
| `uk` | `ur` | `vi` | `zh-CN` | | |

Add a language in three steps:

```bash
cp src/lib/i18n/en.json public/locales/<code>.json   # 1. copy English
# 2. translate the values, keep the keys
# 3. register the code and native name in src/lib/i18n/locales.ts
```

---

## 🧑‍💻 Local development

Requires **Node.js 22 or newer**.

```bash
git clone https://github.com/shahdhairya12/mailflare
cd mailflare
npm install
cp .dev.vars.example .dev.vars      # set CF_TOKEN at minimum
npm run dev                         # http://localhost:3000
```

Open `/setup`. If it asks for migrations on D1, apply them locally with
`npm run db:migrate:local`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server: Vite and vinext in local workerd |
| `npm run build` | Production build, including the Worker |
| `npm run preview` | Build and preview locally |
| `npm run deploy` | Build and `wrangler deploy` |
| `npm run upload` | Build and upload a Worker version without deploying |
| `npm run lint` | Lint with `vp lint` |
| `npm run build:node` | Build the self-hosted server to `dist/server.mjs` |
| `npm run start:node` | Run the self-hosted server |
| `npm run dev:node` | Build and run the self-hosted server for development |
| `npm run build:vercel` | Build for Vercel |
| `npm run db:bundle` | Package migrations and docs for the Worker |
| `npm run db:generate` | New SQLite migration (`:pg` and `:mysql` for the others) |
| `npm run db:migrate:local` | Apply D1 migrations locally |
| `npm run db:migrate:remote` | Apply D1 migrations to the remote database |
| `npm run db:smoke -- <url>` | Check migrations and queries on a database |
| `npm run db:seed` | `POST /api/seed` against localhost |
| `npm run auth:recovery-link` | Generate a passkey recovery link |
| `npm run push:keys` | Generate VAPID keys for web push |
| `npm run cf-typegen` | Regenerate `cloudflare-env.d.ts` (never hand-edit) |
| `npm run test:e2e` | Playwright end-to-end tests |

> [!TIP]
> The build does not catch type errors (`ignoreBuildErrors` is on). Run
> `npx tsc --noEmit` yourself for real type checking.

### Rules that keep the code healthy

- **Schema change?** Write the migration for **all three dialects** (SQLite,
  PostgreSQL, MySQL) and the trigger twin when it touches `messages`,
  `folders`, `mailboxes` or `mailbox_aliases`. A test fails when they drift.
- **Raw SQL** must work on all three: no bare `0` and `1` as booleans, no `||`
  for strings on MySQL, and quote reserved words.
- **Bindings** are reached only through `getEnv()` or `getEnvAsync()`.
- **UI** uses components from `src/design-system`. No raw `<button>`, `<input>`
  or hard-coded colors; use the tokens.
- **Types and helpers** go in sibling `*-types.d.ts` and `*-utils.ts` files.
- Use tabs for indentation; `@/*` maps to `src/*`.
- **Never override a past decision** without explicit approval. Read
  [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) first.

---

## 🗂 Project structure

```text
mailflare/
├── worker.ts                    Workers entrypoint: fetch, email, queue, scheduled
├── worker-utils.ts              Queue message discrimination helpers
├── wrangler.jsonc               Worker, bindings, queues, cron, Durable Object
├── next.config.ts               Next.js configuration and runtime switches
├── vercel.json                  Vercel build, queue consumer and cron
│
├── src/
│   ├── app/                     App Router pages and API routes
│   │   ├── (auth)/              Sign-in, setup, reset
│   │   ├── (dashboard)/         Inbox and mail views
│   │   ├── (calendar)/          Calendar and bookings
│   │   ├── (drive)/             Drive
│   │   ├── (settings)/          User settings
│   │   ├── (admin)/             Admin: domains, mailboxes, routing, webhooks
│   │   ├── api/                 REST routes, v1 public API, inbound endpoints
│   │   ├── jmap/                JMAP routes
│   │   ├── mcp/                 MCP endpoint
│   │   └── book/                Public booking pages
│   ├── lib/                     Business logic
│   │   ├── email/               Intake, routing, threading, send, webhooks
│   │   ├── jmap/                JMAP handler and change log
│   │   ├── dav/                 CalDAV and CardDAV change log
│   │   ├── spam/                Analyzers, weights, settings
│   │   ├── deliverability/      Suppression, DMARC, TLS-RPT, MTA-STS
│   │   ├── auth/                Sessions, TOTP, passkeys, password reset
│   │   ├── aws/                 Hand-rolled SigV4, SES, S3, SNS client
│   │   ├── domains/             Cloudflare domain provisioning
│   │   ├── storage/             R2, B2 and S3 bucket adapters
│   │   └── import/              Background import jobs
│   ├── db/                      Schema, dialect kit, drivers, helpers
│   ├── components/              Feature components
│   └── design-system/           Tokens and UI primitives
│
├── server/                      Self-hosted Node runtime (SMTP, queues, scheduler)
├── deploy/cloudflare-email-relay/  Relay Worker for Docker + Cloudflare receiving
├── drizzle/                     Migrations: SQLite, PostgreSQL, MySQL
├── public/                      Icons, service worker, locales
├── docs/                        Guides and references
├── tests/                       node:test suites (no Workers bindings needed)
├── scripts/                     Build, bundle, smoke and maintenance scripts
└── changelog/                   Release notes per version
```

---

## ✅ Testing and CI

| Check | Command |
| --- | --- |
| Unit and logic tests | `node --test tests/*.test.mjs` |
| Lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Build | `npm run build` |
| End to end | `npm run test:e2e` |
| Database portability | `npm run db:smoke -- <DATABASE_URL>` |

The suites in `tests/` must not need Workers bindings. Anything that touches D1
or R2 belongs in a script under `scripts/` that runs against `npm run dev`.

The upstream GitHub Actions workflow runs these on every pull request:

```mermaid
flowchart LR
    PR([Pull request or push to main]) --> CI["npm ci"]
    CI --> BUNDLE["db:bundle"]
    BUNDLE --> LINT["Lint"]
    LINT --> TSC["Type check"]
    TSC --> TEST["node --test"]
    TEST --> BUILD["Production build"]
    BUILD --> GREEN([Green])
```

---

## 🔁 Keeping it up to date

Updates are driven from the admin dashboard.

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin
    participant M as Mailflare
    participant G as GitHub Action
    participant R as Your repository
    participant C as Cloudflare

    A->>M: Select Update Mailflare
    M->>G: Dispatch deploy-update.yml
    G->>R: Merge the published release and push
    R->>C: Git integration builds and deploys
    C-->>A: New version is live
    A->>M: Open Admin settings
    M-->>A: Pending migrations?
    A->>M: Select Update database
```

> [!WARNING]
> An update replaces the whole tracked file tree of your installation branch.
> Your own code changes and extra committed files are removed. Repository
> variables, secrets and other GitHub or Cloudflare settings stay.

Release notes live in [`changelog/`](changelog/README.md). The latest is
[0.5.7](changelog/0.5.7.md), a security release.

---

## 🩺 Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Cloudflare **9109 Invalid access token** | `CF_TOKEN` missing or wrong | Create a separate runtime token, not the deploy token |
| Cloudflare **10000** on Email Routing | Token lacks permissions | Add the permissions from the table above |
| **2008** or "MX records for another service" | Another provider owns MX | Confirm replacement in setup |
| D1 **7404** database not found | Wrong database id | Use your own id in `wrangler.jsonc` |
| Resend or SES stays "not verified" | DNS not visible yet or wrong | Re-check the records, wait for propagation |
| Resend says the key can only send | Sending-only key | Use a full-access key |
| Mail not arriving | Routing or MX | Run the inbound mail checklist |
| No password-reset email | No recovery email or no sending domain | Add a recovery email, read the Worker logs |
| Scheduled backups never run | Cron not deployed | `npm run deploy` |

Verify your token:

```bash
curl "https://api.cloudflare.com/client/v4/user/tokens/verify" \
  -H "Authorization: Bearer $CF_TOKEN"
```

More fixes: [troubleshooting guide](docs/troubleshooting.md).

---

## ❓ FAQ

<details>
<summary><strong>Do I need to run a mail server?</strong></summary>

No. Cloudflare Email Routing, Resend or Amazon SES carry the mail. On Docker you
can optionally use the built-in SMTP listener on port 25.

</details>

<details>
<summary><strong>Where is my mail stored?</strong></summary>

In your database (parsed messages) and your bucket (raw MIME and attachments).
The mail providers do not keep it for you.

</details>

<details>
<summary><strong>Can I use more than one domain?</strong></summary>

Yes. Each domain has its own receiving and sending provider, DNS checks, routing
rules and optional deliverability features.

</details>

<details>
<summary><strong>Can I send through Gmail or another SMTP service?</strong></summary>

On Docker, set `SMTP_URL` to any SMTP relay. On Workers use Cloudflare Email
Sending, Resend or Amazon SES.

</details>

<details>
<summary><strong>Does it work with Thunderbird, Apple Mail or my phone?</strong></summary>

Mailflare serves **JMAP**, so clients that speak JMAP connect with an app
password at `/.well-known/jmap`. Calendar and contacts sync use CalDAV and
CardDAV. Check [mail apps](docs/usage/mail-apps.md) for what is ready.

</details>

<details>
<summary><strong>What happens if my database migration is behind?</strong></summary>

Features whose tables or columns are missing behave as "off" instead of failing.
After an update, open **Admin settings** and select **Update database**.

</details>

<details>
<summary><strong>Can an AI tool send mail on its own?</strong></summary>

No. MCP tools can read and draft within the permissions you grant, and a send
request creates a review that you confirm in Mailflare.

</details>

<details>
<summary><strong>Can I change the name and logo?</strong></summary>

Yes, under **Admin → Branding**. Custom branding needs an active license;
without one the app uses the default name and icon.

</details>

<details>
<summary><strong>How do I back up?</strong></summary>

Scheduled backups run from a cron trigger and can be restored from **Admin →
Backups**. The same backup is how you move to another database.

</details>

---

## 🤝 Contributing

1. Fork the repository and create a branch.
2. Read [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) and
   [AGENTIC.md](AGENTIC.md).
3. Make the change. Update **all three** migration directories if the schema moves.
4. Run `npm run lint`, `npx tsc --noEmit`, `node --test tests/*.test.mjs`, and
   `npm run build`.
5. Open a pull request using the template in
   [`.github/pull_request_template.md`](.github/pull_request_template.md).

A change that reverses an earlier decision must say so at the top of its
description, with a reference to the commit or pull request that made it.

---

## 📚 Documentation map

| Topic | Guides |
| --- | --- |
| **Deploy** | [Deployment](docs/deployment.md) · [Cloudflare](docs/deploy-cloudflare.md) · [Docker](docs/deploy-docker.md) · [Vercel](docs/deploy-vercel.md) · [Databases](docs/databases.md) · [Troubleshooting](docs/troubleshooting.md) |
| **Providers** | [Overview](docs/providers.md) · [Cloudflare](docs/provider-cloudflare.md) · [Resend](docs/provider-resend.md) · [Amazon SES](docs/provider-ses.md) |
| **Deliverability** | [Spam](docs/spam-protection.md) · [Suppression](docs/deliverability.md) · [DMARC](docs/dmarc-reports.md) · [MTA-STS](docs/mta-sts.md) · [Security](docs/security.md) |
| **Features** | [Assistant and MCP](docs/email-assistant-and-mcp.md) · [Promotions](docs/promotions.md) · [Import](docs/import.md) |
| **Developers** | [API](docs/api.md) · [Languages](docs/localization.md) |
| **Using the app** | [Getting started](docs/usage/getting-started.md) · [Email](docs/usage/email.md) · [Organize](docs/usage/organize.md) · [Contacts](docs/usage/contacts.md) · [Calendar](docs/usage/calendar.md) · [Booking](docs/usage/booking.md) · [Drive](docs/usage/drive.md) · [Mail apps](docs/usage/mail-apps.md) · [Account security](docs/usage/account-security.md) · [Admin users](docs/usage/admin-users.md) · [Backups](docs/usage/admin-backups.md) |

---

## 📜 License

Mailflare is released under the **GNU Affero General Public License v3.0**. See
[LICENSE](LICENSE). In short: you may use, study, modify and share it, and if
you offer a modified version over a network you must make its source available
to the people using it.

<div align="center">

<br />

<img src="public/mail-brand-icon.webp" alt="Mailflare icon" width="72" />

**Mail, on your terms.**

Made with care by [shahdhairyah.in](https://shahdhairyah.in) ·
built on the open-source [Mailflare](https://github.com/hieunc229/mailflare) project

</div>
