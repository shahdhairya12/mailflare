<div align="center">

<img src="public/mail-brand-artwork.webp" alt="Mail by Shah Dhairya — official brand artwork" width="245" />

# Mail — By Shah Dhairya

**Your inbox. Your files. Your calendar. One connected workspace.**

A customizable email and productivity platform built on an open-source foundation,\
personally extended, branded and maintained by **Shah Dhairya Hardikbhai**.

[![Launch Mail](https://img.shields.io/badge/Launch-Mail-2563EB?style=for-the-badge&logo=icloud&logoColor=white)](https://mail.shahdhairyah.in)
[![View Portfolio](https://img.shields.io/badge/Developer-Portfolio-111827?style=for-the-badge&logo=googlechrome&logoColor=white)](https://shahdhairyah.in)
[![Report an Issue](https://img.shields.io/badge/Report-an_Issue-334155?style=for-the-badge&logo=github&logoColor=white)](https://github.com/shahdhairya12/mailflare/issues)

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![License](https://img.shields.io/badge/License-AGPL--3.0-64748B?style=flat-square)
![Project](https://img.shields.io/badge/Project-Active_Development-16A34A?style=flat-square)

**MAIL • DRIVE • CALENDAR • CONTACTS • BOOKING • AUTOMATION**

[Overview](#overview) · [Features](#core-features) · [Latest Enhancements](#recent-platform-enhancements) · [Architecture](#system-architecture) · [Security](#security-and-privacy) · [Screenshots](#product-screenshots) · [Docs](#documentation) · [Developer](#developer)

<img src="screenshots/1.png" alt="Mail workspace preview" width="900" />

<sub>Screenshot may show an earlier revision of the interface.</sub>

</div>

---

## Overview

**Mail by Shah Dhairya** is a personalized digital communication and productivity workspace that brings email, file management, scheduling, contact management and intelligent automation into one unified experience.

The platform is designed around a simple philosophy:

> Communication should be seamless. Productivity should be effortless. Digital identity should remain under your control.

Instead of switching between multiple applications, users can manage their digital activities through a centralized and carefully designed workspace.

The project combines modern web technologies, flexible architecture, intelligent communication tools and an enterprise-oriented user experience.

It builds upon an existing open-source foundation, with custom development, branding, interface improvements and functional enhancements maintained by Shah Dhairya.

### Official Workspace

| Resource | Information |
| :--- | :--- |
| Platform | Mail by Shah Dhairya |
| Official Website | [mail.shahdhairyah.in](https://mail.shahdhairyah.in) |
| Developer | Shah Dhairya Hardikbhai |
| Portfolio | [shahdhairyah.in](https://shahdhairyah.in) |
| Repository | [Source Code](https://github.com/shahdhairya12/mailflare) |
| Open-source foundation | Mailflare (package version 0.5.7) |
| Category | Communication & Productivity |
| License | GNU AGPL v3.0 |
| Project Status | Active Development |

---

## Recent Platform Enhancements

The following enhancements are implemented in the repository. Availability on a particular installation depends on its deployed revision and configuration.

| Enhancement | What it provides |
| :--- | :--- |
| **Direct internal mail delivery** | Routes messages between active mailboxes hosted by this installation without calling an external outbound email provider. |
| **Email printing** | A cleaner, A4-oriented print layout with sender, recipients, subject, message content and attachment names. |
| **Print-record QR verification** | Adds a signed QR verification link to the final print sheet, backed by a server-side snapshot comparison. |
| **Bulk email campaigns** | Campaign, template and provider tooling for mailing workflows; provider quotas and eligibility still apply. |
| **Provider flexibility** | Supports Cloudflare Email Sending, Resend, Amazon SES and Zoho integration paths for configured sender domains. |
| **Administration and deliverability** | Domain setup, routing controls, mailbox administration, security features and delivery diagnostics. |

### Print & verify

1. Open a stored email and choose **More actions → Print email**.
2. Use the browser dialog to print or **Save as PDF**.
3. Scan the QR code on the last sheet or open its verification link.
4. The verification page checks that the signed print record still corresponds to a stored message snapshot.

**Verification address:** [verify.mail.shahdhairyah.in](https://verify.mail.shahdhairyah.in)

> [!NOTE]
> The QR confirms that this Mail installation issued a matching print snapshot. It does **not** independently prove the sender's identity, successful external delivery, legal validity or that a physical paper copy has not been altered. Verification depends on the server signing key and the stored record remaining available.

### Internal versus external mail delivery

```mermaid
flowchart LR
  A[Compose message] --> B[Validate sender and recipients]
  B --> C{All recipients local?}
  C -->|Yes| D[Deliver to hosted inboxes]
  C -->|No| E[Configured outbound provider]
  D --> F[Mailbox storage and notifications]
  E --> G[External delivery attempt]
```

Messages sent entirely between hosted mailboxes can use local delivery. Mixed local/external sends use the configured outbound provider. Sending to Gmail, Outlook and other externally hosted mailboxes is subject to the chosen provider's account limits, domain verification and deliverability requirements.

---

## Vision

To create a modern, intelligent and unified digital workspace that combines professional communication, personal productivity, secure information management and automation.

### Mission

- Simplify everyday digital communication.
- Deliver a professional and intuitive user experience.
- Integrate essential productivity applications.
- Enable greater control over digital identity.
- Provide flexible and secure collaboration.
- Encourage intelligent workflow automation.
- Continuously improve accessibility and performance.

---

## The Digital Workspace

<div align="center">

| Module | Purpose |
| :---: | :--- |
| **MAIL** | Professional email communication |
| **DRIVE** | File management and collaboration |
| **CALENDAR** | Scheduling and event management |
| **CONTACTS** | Digital address book |
| **BOOKING** | Appointment scheduling |
| **AI ASSISTANT** | Intelligent communication assistance |
| **ADMIN** | Centralized workspace management |
| **DEVELOPER API** | Integrations and automation |

</div>

---

## Core Features

### 01 — Mail

A comprehensive email experience designed for personal and professional communication.

#### Communication

- Send and receive email messages.
- Multiple email domains.
- Personal and shared mailboxes.
- Rich-text email composer.
- Conversation-based message organization.
- Email replies and forwarding.
- Multiple recipients with CC and BCC.
- File attachments.
- Email drafts and templates.
- Custom email signatures.
- Email aliases.
- Direct delivery between mailboxes hosted within the same installation.
- Catch-all mailbox support.
- Automatic replies.

#### Intelligent Email Management

- Scheduled email delivery.
- Undo send.
- Follow-up reminders.
- Optional email read receipts.
- Email snoozing.
- Gmail-inspired printing and optional QR print-record verification.
- Advanced email search.
- Inbox categorization.
- Promotions classification.
- Custom folders.
- Starred messages.
- Archive management.
- Spam and trash management.
- Sender reputation analysis.

#### Professional Experience

- Modern three-pane workspace.
- Responsive email interface.
- Keyboard shortcuts.
- Integrated contact suggestions.
- Customizable account preferences.
- Personalized workspace branding.

<div align="center">
<img src="screenshots/1.png" alt="Professional Email Workspace" width="850"/>
</div>

---

### 02 — Drive

A centralized digital file management system for organizing, storing and sharing information.

#### File Management

- File and document uploads.
- Resumable uploads.
- Folder creation and organization.
- File renaming.
- File downloading.
- File movement and deletion.
- File previews for supported formats.
- Storage usage information.
- Email attachment integration.
- Shared file management.
- Trash and recovery.
- Responsive file workspace.
- File cards and list-based organization.

#### Sharing and Collaboration

- Share files using email addresses.
- Share files using generated links.
- Invite recipients from external email domains.
- Guest access for supported sharing workflows.
- Viewer and editor permissions.
- Permission modification.
- Access revocation.
- Invitation email delivery.
- Sharing management interface.

External sharing is designed to support collaboration beyond the workspace's own email domain.

#### Access Model

| Permission | Description |
| :--- | :--- |
| Owner | Manages the file and its permissions |
| Editor | Performs supported file editing operations |
| Viewer | Accesses files with viewing permissions |
| Guest | Receives scoped access through an invitation |

Actual capabilities depend on the assigned permissions and supported file operations.

<div align="center">
<img src="screenshots/6.png" alt="Digital Drive Workspace" width="850"/>
</div>

---

### 03 — Calendar

A professional scheduling workspace that helps users manage their time, meetings and important events.

#### Scheduling Features

- Day view.
- Week view.
- Month view.
- Event creation and modification.
- Event deletion.
- Recurring events.
- Event descriptions.
- Guest invitations.
- Email notifications.
- Event reminders.
- Time zone support.
- Color-based event organization.
- Date navigation.
- Agenda overview.
- Overlapping event visualization.
- Responsive calendar interface.
- Current-time indicator.

#### Collaboration

Calendar integrates communication and scheduling to help users organize meetings, appointments and personal commitments.

<div align="center">
<img src="screenshots/4.png" alt="Calendar Workspace" width="850"/>
</div>

---

### 04 — Contacts

A redesigned digital address book that brings personal and professional relationships together.

#### Contact Management

- Create new contacts.
- Edit existing contacts.
- Delete contacts.
- Search contact records.
- Contact information management.
- Email address management.
- Contact import support.
- Automatic contact collection from communication.
- Responsive contact cards.
- Contact filters.
- Contact summaries.
- Email composer integration.

The Contacts module is designed to reduce repetitive data entry and improve communication efficiency.

---

### 05 — Booking

An integrated appointment scheduling experience that allows guests to reserve available time slots.

#### Capabilities

- Public booking pages.
- Availability management.
- Appointment scheduling.
- Guest booking without a workspace account.
- Time zone conversion.
- Calendar integration.
- Email-based booking communication.

#### Use Cases

- Professional consultations.
- Project discussions.
- Client meetings.
- Academic meetings.
- Personal appointments.

<div align="center">
<img src="screenshots/5.png" alt="Appointment Booking Experience" width="850"/>
</div>

---

### 06 — Artificial Intelligence

Optional AI-powered communication assistance helps reduce repetitive work and improve productivity.

#### Intelligence Capabilities

- AI-assisted email drafting.
- Natural language interaction.
- Email-related assistance.
- Context-aware communication workflows.
- Model Context Protocol integration.
- Permission-based AI tool access.
- AI-generated draft review.
- Support for compatible AI providers.

#### Human-Controlled Automation

The AI integration is designed to assist users rather than independently perform unrestricted actions.

Sensitive operations, including MCP-initiated email sending, require appropriate user review and confirmation.

---

### 07 — Administration

A centralized administrative workspace provides control over accounts, domains, mailboxes and platform preferences.

#### Administrative Features

- User management.
- Account administration.
- Domain management.
- Multiple mailbox management.
- Shared mailbox permissions.
- Workspace branding.
- Email routing rules.
- Domain verification information.
- DNS health monitoring.
- Email deliverability management.
- Audit logs.
- Security settings.
- Backup management.
- Account recovery configuration.
- Platform configuration management.

<div align="center">
<img src="screenshots/2.png" alt="Domain Administration" width="850"/>

<br/><br/>

<img src="screenshots/3.png" alt="Mailbox Administration" width="850"/>
</div>

---

## User Interface and Experience

The workspace follows a modern productivity-oriented design philosophy focused on clarity, usability and consistency.

| Design Principle | Objective |
| :--- | :--- |
| Visual Clarity | Reduce unnecessary interface complexity |
| Responsive Design | Support desktop, tablet and mobile devices |
| Consistency | Unified components across workspace modules |
| Accessibility | Improve interaction and readability |
| Performance | Reduce unnecessary loading and processing |
| Productivity | Minimize repetitive actions |
| Personalization | Support individual workspace preferences |
| Information Hierarchy | Present important information clearly |

### Interface Highlights

- Modern navigation patterns.
- Responsive layouts.
- Reusable interface components.
- Professional typography.
- Organized dashboard views.
- Interactive cards and tables.
- Contextual action menus.
- Loading and empty states.
- Feedback notifications.
- Light and dark appearance support.
- Module-specific workspace experiences.

---

## System Architecture

The application follows a modular architecture that separates user interfaces, application services, security, business logic and data management.

```mermaid
flowchart TD

    U["Workspace Users"] --> UI["Unified Web Interface"]

    UI --> MAIL["Mail"]
    UI --> DRIVE["Drive"]
    UI --> CAL["Calendar"]
    UI --> CON["Contacts"]
    UI --> BOOK["Booking"]
    UI --> ADMIN["Administration"]
    UI --> AI["AI Assistant"]

    MAIL --> API["Application API"]
    DRIVE --> API
    CAL --> API
    CON --> API
    BOOK --> API
    ADMIN --> API
    AI --> API

    API --> AUTH["Authentication and Authorization"]
    AUTH --> CORE["Core Application Services"]

    CORE --> DB[("Database")]
    CORE --> STORAGE[("File Storage")]
    CORE --> QUEUE["Background Processing"]
    CORE --> EVENTS["Realtime Events"]
    CORE --> MAILSERVICE["Email Services"]

    QUEUE --> NOTIFY["Notifications"]
    EVENTS --> UI
```

### Architecture Layers

| Layer | Responsibility |
| :--- | :--- |
| Presentation | User interfaces and interaction |
| Application | Request handling and workflows |
| Authentication | Identity and session management |
| Authorization | Permission and access enforcement |
| Business Logic | Workspace functionality |
| Data | Persistent application information |
| Storage | Attachments and uploaded files |
| Integration | APIs, protocols and external services |
| Automation | Background processing and notifications |

---

## Technology Stack

### Frontend

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

### Backend and Data

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

</div>

### Engineering Technologies

| Category | Technology |
| :--- | :--- |
| Application Framework | Next.js 16 |
| Interface Library | React 19 |
| Programming Language | TypeScript 5 |
| Styling | Tailwind CSS, Sass |
| UI Components | Radix UI |
| State and Data Queries | TanStack Query |
| Validation | Zod |
| Database ORM | Drizzle ORM |
| Date Management | Day.js |
| Authentication | WebAuthn, Passkeys, TOTP |
| Email Processing | Postal MIME, Nodemailer |
| AI Integration | AI SDK, MCP |
| Realtime Communication | WebSockets |
| Browser Testing | Playwright |
| Code Quality | ESLint, TypeScript |

---

## Data Management

The application supports multiple database and storage technologies through its internal service abstractions.

### Supported Database Technologies

- SQLite.
- PostgreSQL.
- MySQL.
- libSQL.
- Cloudflare D1.

### Information Categories

- User accounts.
- Authentication sessions.
- Mailboxes.
- Email messages.
- Conversation threads.
- Contact records.
- Calendar events.
- Booking information.
- Files and folders.
- File-sharing permissions.
- Notifications.
- Audit records.
- Application preferences.

### Data Management Principles

- Structured information management.
- Controlled access to user data.
- Consistent database relationships.
- Database schema migration support.
- Backup and recovery capabilities.
- Separation of file objects and application records.

---

## Security and Privacy

Security is an essential component of the workspace architecture.

### Identity and Authentication

- Passkey authentication.
- WebAuthn support.
- Two-step verification.
- Time-based one-time passwords.
- Recovery codes.
- App-specific passwords.
- Account recovery workflows.
- Session management.
- Device authentication support.

### Access Control

- Permission-based mailbox access.
- Administrative access separation.
- File-specific sharing permissions.
- Guest sharing access.
- Scoped API credentials.
- Access revocation.
- Administrative audit records.

### Email Protection

- Spam classification.
- Bayesian spam learning.
- Sender reputation analysis.
- Suspicious attachment checks.
- Email suppression lists.
- Bounce and complaint handling.
- SPF validation information.
- DKIM validation information.
- DMARC reporting.
- MTA-STS support.
- TLS reporting support.
- Forwarding-loop protection.

### Application Protection

- Input validation.
- HTML sanitization.
- Permission checks.
- Controlled API access.
- Signed webhook verification.
- Dependency security maintenance.
- Security-oriented development practices.

> [!IMPORTANT]
> Security features reduce risk but do not guarantee complete protection. Users should enable strong authentication and carefully manage account credentials and sharing permissions.

---

## Email Processing Architecture

### Incoming Communication

```mermaid
flowchart LR

    A["Incoming Email"] --> B["Routing Rules"]
    B --> C["Message Storage"]
    C --> D["Background Processing"]
    D --> E["Spam Analysis"]
    E --> F["Conversation Processing"]
    F --> G["User Mailbox"]
    G --> H["Notification"]
```

### Outgoing Communication

```mermaid
flowchart LR

    A["Email Composer"] --> B["Message Validation"]
    B --> C["Outbound Processing"]
    C --> D{"All recipients hosted locally?"}
    D -->|Yes| E["Internal Mailbox Delivery"]
    D -->|No| F["Configured Email Provider"]
    E --> G["Hosted Inbox"]
    F --> H["External Recipient"]
```

The communication architecture is designed to support message processing, delivery workflows, retry handling and organized mailbox experiences.

---

## Developer Ecosystem

The platform includes programmable interfaces that enable integration with compatible applications and automation tools.

| Integration | Purpose |
| :--- | :--- |
| REST API | Application integration |
| JMAP | Modern email client communication |
| CalDAV | Calendar-related interoperability |
| CardDAV | Contact-related interoperability |
| MCP | AI tool integration |
| Webhooks | Event-driven automation |
| Scoped API Keys | Controlled programmatic access |
| WebSockets | Realtime communication |

### Automation Opportunities

- Email workflow integration.
- Notification systems.
- Automated message categorization.
- Professional productivity tools.
- Calendar-based workflows.
- Customer communication systems.
- AI-assisted correspondence.
- External application integrations.

Available operations are governed by authentication, permissions and feature configuration.

---

## Project Structure

```text
mailflare/
│
├── src/
│   ├── app/
│   │   ├── (admin)/
│   │   ├── (auth)/
│   │   ├── (calendar)/
│   │   ├── (dashboard)/
│   │   ├── (drive)/
│   │   ├── (settings)/
│   │   ├── api/
│   │   ├── book/
│   │   ├── d/
│   │   ├── jmap/
│   │   ├── mcp/
│   │   └── legal/
│   │
│   ├── components/
│   ├── design-system/
│   ├── hooks/
│   ├── lib/
│   └── db/
│
├── public/
├── screenshots/
├── server/
├── drizzle/
├── docs/
├── tests/
├── scripts/
├── changelog/
├── .github/
├── package.json
├── LICENSE
└── README.md
```

The modular structure separates interface components, application logic, database definitions, integrations, testing and supporting resources.

---

## Engineering Standards

The project emphasizes maintainability, reliability and continuous technical improvement.

### Development Principles

- Modular application architecture.
- Reusable components.
- Strongly typed application logic.
- Consistent interface patterns.
- Separation of responsibilities.
- Permission-aware functionality.
- Backward-compatible changes where practical.
- Database migration consistency.
- Dependency maintenance.
- Clear technical documentation.

### Quality Assurance

| Quality Area | Approach |
| :--- | :--- |
| Code Quality | Linting and static analysis |
| Type Safety | TypeScript validation |
| Functional Reliability | Automated logic tests |
| User Workflows | End-to-end testing |
| Database Compatibility | Migration and database checks |
| Security | Dependency and vulnerability reviews |
| Interface Quality | Responsive design validation |
| Regression Prevention | Continuous integration checks |

Passing checks should be verified against the relevant repository commit. The existence of a test suite does not imply that every workflow has passed.

---

## Custom Development and Enhancements

The personalized edition includes development work focused on improving the overall workspace experience.

### Recent Development Focus

- Personal workspace identity and branding, including repository logo assets.
- Internal hosted-mailbox delivery without external sender charges for local-only messages.
- Premium print layout with signed QR print-record verification.
- Custom verification hostname routing on Cloudflare.
- Configurable outbound provider integrations and bulk email tooling.
- Professional homepage experience.
- Calendar interface modernization.
- Improved date navigation.
- Responsive event editing.
- Drive workspace modernization.
- Improved file cards and upload controls.
- External email sharing invitations.
- Guest viewer and editor permissions.
- File-sharing permission management.
- Sharing invitation regression tests.
- Contacts workspace redesign.
- Responsive contact cards and filters.
- Workspace summary improvements.
- Localization consistency.
- Security and dependency maintenance.
- Build and type-check corrections.

These enhancements reflect ongoing work to improve functionality, usability and maintainability.

---

## Internationalization

The application includes support for approximately 34 interface languages, allowing users from different linguistic backgrounds to interact with the workspace.

The localization architecture is designed to support:

- Translated interface content.
- Language preferences.
- Regional formatting.
- Localized notifications.
- Consistent translation catalogs.
- Accessible multilingual experiences.

Translation completeness may vary between features and languages.

---

## Product Screenshots

<div align="center">

### Email Workspace

<img src="screenshots/1.png" width="850" alt="Email Dashboard"/>

### Domain Management

<img src="screenshots/2.png" width="850" alt="Domain Management"/>

### Mailbox Administration

<img src="screenshots/3.png" width="850" alt="Mailbox Management"/>

### Calendar

<img src="screenshots/4.png" width="850" alt="Calendar Interface"/>

### Appointment Booking

<img src="screenshots/5.png" width="850" alt="Booking Interface"/>

### Digital Drive

<img src="screenshots/6.png" width="850" alt="File Management Interface"/>

</div>

> Screenshots are illustrative and may represent earlier interface revisions.

---

## Development Roadmap

The following roadmap represents proposed future improvements, not a guarantee of currently available functionality.

### Phase 01 — Workspace Experience

- [ ] Unified command palette.
- [ ] Cross-module global search.
- [ ] Advanced dashboard personalization.
- [ ] Improved notification center.
- [ ] Additional accessibility improvements.

### Phase 02 — Intelligent Communication

- [ ] AI-powered inbox summaries.
- [ ] Intelligent reply recommendations.
- [ ] Priority-based message classification.
- [ ] Natural language email search.
- [ ] Advanced workflow automation.

### Phase 03 — Advanced Drive

- [ ] Expanded file preview support.
- [ ] File version history.
- [ ] Advanced sharing analytics.
- [ ] Improved collaborative file workflows.
- [ ] Granular sharing restrictions.
- [ ] Optional link expiration controls.

### Phase 04 — Calendar Intelligence

- [ ] Intelligent meeting suggestions.
- [ ] Advanced availability analysis.
- [ ] Calendar productivity insights.
- [ ] AI-assisted event scheduling.
- [ ] Improved recurring event management.

### Phase 05 — Professional Contacts

- [ ] Duplicate contact detection.
- [ ] Contact relationship insights.
- [ ] Advanced contact segmentation.
- [ ] Improved import and export workflows.
- [ ] Unified communication history.

### Phase 06 — Enterprise Management

- [ ] Expanded administrative analytics.
- [ ] Advanced organizational policies.
- [ ] Granular administrative permissions.
- [ ] Enhanced audit reporting.
- [ ] Improved account activity monitoring.

### Phase 07 — Security and Reliability

- [ ] Advanced session visibility.
- [ ] Additional security alerts.
- [ ] Expanded automated security testing.
- [ ] Improved anomaly detection.
- [ ] Extended regression test coverage.
- [ ] Continuous performance optimization.

---

## Documentation

| Resource | Description |
| :--- | :--- |
| [Email](docs/usage/email.md) | Email functionality |
| [Deployment](docs/deployment.md) | Deployment and environment setup |
| [Drive](docs/usage/drive.md) | File management |
| [Calendar](docs/usage/calendar.md) | Scheduling |
| [Contacts](docs/usage/contacts.md) | Contact management |
| [Booking](docs/usage/booking.md) | Appointment management |
| [Security](docs/security.md) | Security architecture |
| [API](docs/api.md) | Developer integrations |
| [AI and MCP](docs/email-assistant-and-mcp.md) | Intelligent assistance |
| [Localization](docs/localization.md) | Language support |
| [Changelog](changelog/) | Version history |
| [License](LICENSE) | Software licensing |

---

## Developer

<div align="center">

# Shah Dhairya Hardikbhai

**Computer Engineering Student | Software Developer**

**Full-Stack Development • AI Automation • Digital Innovation**

<br/>

[![Website](https://img.shields.io/badge/Website-shahdhairyah.in-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://shahdhairyah.in)

[![GitHub](https://img.shields.io/badge/GitHub-shahdhairyah-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/shahdhairyah)

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Shah_Dhairya-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/shahdhairyah)

[![Instagram](https://img.shields.io/badge/Instagram-aidhairya-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/aidhairya/)

[![Email](https://img.shields.io/badge/Email-Contact_Developer-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:admin@shahdhairyah.in)

</div>

### About the Developer

Shah Dhairya is a Computer Engineering student and software developer with interests in full-stack application development, artificial intelligence, intelligent automation and digital product innovation.

This workspace reflects his interest in creating personalized, functional and modern digital experiences.

### Development Responsibilities

- Personal product identity.
- Workspace customization.
- User interface enhancements.
- User experience improvements.
- Feature development.
- System integration.
- Code maintenance.
- Functional improvements.
- Quality assurance.
- Technical documentation.

---

## Credits and Acknowledgements

### Personalized Edition

**Customization, development and maintenance:**

**Shah Dhairya Hardikbhai**

### Open-Source Foundation

This project builds upon the Mailflare open-source project.

Acknowledgement and appreciation are extended to the original authors, maintainers, contributors and open-source communities whose work forms the foundation of this software.

Existing copyright notices, contributor credits and applicable licensing requirements remain respected.

### Open-Source Ecosystem

Special appreciation to the communities behind:

- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- Drizzle ORM.
- Radix UI.
- Node.js.
- Playwright.
- AI SDK.
- Model Context Protocol.
- All supporting open-source libraries.

---

## Contributing

Suggestions, issue reports and improvements are welcome through the repository.

When reporting a problem, include:

- A clear description of the issue.
- The affected workspace module.
- Steps to reproduce the problem.
- Expected and actual behavior.
- Relevant screenshots or logs.
- Browser and device information.

Please avoid including passwords, API credentials, private email messages or other sensitive information in public issue reports.

[Report an Issue](https://github.com/shahdhairya12/mailflare/issues)

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.

The personalized edition and its applicable modifications remain subject to the terms of the original license.

Users may study, modify and redistribute the software in accordance with those terms. Modified versions offered for interaction over a network must provide access to their corresponding source code as required by the license.

See the [LICENSE](LICENSE) file for complete legal information.

---

<div align="center">

<img src="public/mail-brand-icon.webp" alt="Mail by Shah Dhairya" width="85"/>

# One Workspace. Endless Possibilities.

**Communicate Better. Organize Smarter. Work Seamlessly.**

<br/>

### MAIL BY SHAH DHAIRYA

Personalized with purpose.  
Engineered for productivity.  
Continuously evolving.

<br/>

[Open Workspace](https://mail.shahdhairyah.in) •
[Developer Portfolio](https://shahdhairyah.in) •
[Source Code](https://github.com/shahdhairya12/mailflare)

<br/>

Copyright © 2026 Shah Dhairya — original contributions and customization.

Original software copyrights remain with their respective owners.

**Designed, customized and maintained in India.**

</div>
