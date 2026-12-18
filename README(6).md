<div align="center">

  <img src="public/mail-brand-artwork.webp" alt="Shah Dhairya Mail" width="224" />

  # SHAH DHAIRYA MAIL

  ### Your identity. Your communication. Your workspace.

  **A unified digital workspace for communication, collaboration and productivity.**

  **Personal Edition — 1.0.0 · December 2026**

  [![Open workspace](https://img.shields.io/badge/OPEN_WORKSPACE-2563EB?style=for-the-badge&logo=maildotru&logoColor=white)](https://mail.shahdhairyah.in)
  [![Developer](https://img.shields.io/badge/SHAH_DHAIRYA-111827?style=for-the-badge&logo=github&logoColor=white)](https://github.com/shahdhairyah)
  [![Portfolio](https://img.shields.io/badge/PORTFOLIO-0F766E?style=for-the-badge)](https://shahdhairyah.in)

  [![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](#technology-stack)
  [![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](#technology-stack)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](#technology-stack)
  [![AGPL](https://img.shields.io/badge/License-AGPL--3.0-2563EB?style=flat-square)](LICENSE)

  **MAIL · DRIVE · CALENDAR · CONTACTS · BOOKING · AI · ADMINISTRATION**

  [Overview](#overview) · [Workspace](#workspace-at-a-glance) · [Architecture](#system-architecture) · [Security](#security-and-privacy) · [Roadmap](#development-roadmap) · [Developer](#developer-and-credits)

  <img src="screenshots/1.png" alt="Email workspace preview" width="900" />

  <sub>Designed, customized and maintained by Shah Dhairya Hardikbhai.</sub>

</div>

---

## Table of contents

- [Overview](#overview)
- [Product identity](#product-identity)
- [Workspace at a glance](#workspace-at-a-glance)
- [System architecture](#system-architecture)
- [Mail](#01--mail)
- [Drive](#02--drive)
- [Calendar](#03--calendar)
- [Contacts](#04--contacts)
- [Booking](#05--booking)
- [AI and automation](#06--ai-and-automation)
- [Administration](#07--administration)
- [Security and privacy](#security-and-privacy)
- [Technology stack](#technology-stack)
- [Data architecture](#data-architecture)
- [Developer integrations](#developer-integrations)
- [User experience and accessibility](#user-experience-and-accessibility)
- [Project organization](#project-organization)
- [Quality assurance](#quality-assurance)
- [Product gallery](#product-gallery)
- [Development roadmap](#development-roadmap)
- [Documentation](#documentation)
- [Developer and credits](#developer-and-credits)
- [License](#license)

---

## Overview

**Shah Dhairya Mail** brings everyday digital communication and personal productivity into a single, coherent workspace. It connects an email inbox, digital file space, calendar, address book, appointment booking and optional intelligent assistance.

The personal edition emphasizes ownership of digital identity, carefully considered interface design, permission-aware collaboration and reliable engineering. Its application foundation is open-source; its branding and ongoing custom improvements are maintained by Shah Dhairya Hardikbhai.

> One place to communicate, manage information, coordinate time and connect with people.

### Vision

Create a purposeful digital environment that makes professional communication more organized without adding unnecessary complexity.

### Mission

- Bring core productivity workflows into a cohesive experience.
- Make personal domain-based communication practical and approachable.
- Improve workspace navigation and responsive interactions.
- Respect user privacy and enforce meaningful access boundaries.
- Support collaboration with people outside the workspace.
- Keep the application understandable and extensible for developers.
- Maintain transparent documentation of capabilities and limitations.

### Intended audience

| Audience | Representative workflow |
| --- | --- |
| Individuals | Organize personal mail, documents and appointments |
| Students | Manage academic communication, files and meetings |
| Developers | Connect scoped APIs and automation tools |
| Professionals | Communicate with clients and manage appointments |
| Small teams | Coordinate shared mailboxes and information |
| Administrators | Manage users, domains, access and operational health |

### Documentation status

Personal Edition **1.0.0** is the branding and documentation edition introduced by this README. It is not a claim that a new software release has been published. The inspected application manifest declares version **0.5.7**. Feature availability depends on configuration, permissions and applied database migrations. The diagrams describe logical flows rather than a measured production topology. No live workflow or security certification is implied by this document.

---

## Product identity

| Field | Value |
| --- | --- |
| Product | Shah Dhairya Mail |
| Edition | Personal Edition 1.0.0 |
| Application baseline | 0.5.7 |
| Primary domain | `shahdhairyah.in` |
| Workspace | [mail.shahdhairyah.in](https://mail.shahdhairyah.in) |
| Administrator contact | [admin@shahdhairyah.in](mailto:admin@shahdhairyah.in) |
| Developer | Shah Dhairya Hardikbhai |
| Portfolio | [shahdhairyah.in](https://shahdhairyah.in) |
| Source repository | [GitHub](https://github.com/shahdhairya12/mailflare) |
| License | GNU Affero General Public License v3.0 |
| Development focus | Communication, productivity and collaboration |

### Brand principles

- **Identity:** communicate under a recognizable personal domain.
- **Clarity:** make the next action obvious within each module.
- **Control:** communicate access rights and consequences clearly.
- **Continuity:** keep related tasks connected across modules.
- **Trust:** describe limitations instead of making absolute security claims.

### Brand assets

| Asset | Repository path | Usage |
| --- | --- | --- |
| Artwork | `public/mail-brand-artwork.webp` | Product introduction |
| Icon | `public/mail-brand-icon.webp` | Compact identity |
| Screenshots | `screenshots/` | Product illustrations |

---

## Workspace at a glance

| Module | Primary responsibility | Typical outcome |
| --- | --- | --- |
| Mail | Message composition and organization | A managed inbox |
| Drive | File storage and permission-based sharing | Organized documents |
| Calendar | Events, reminders and invitations | Coordinated schedules |
| Contacts | Address book and suggestions | Easier communication |
| Booking | Public appointment pages | Reserved meeting slots |
| AI assistant | Optional assistance and draft generation | Reviewed communication |
| Administration | Accounts, mailboxes, domains and policies | Controlled workspace |
| Integrations | APIs, protocols and event delivery | Connected workflows |

### Cross-module relationships

```mermaid
flowchart LR
    MAIL[Mail] --> CONTACTS[Contacts]
    CONTACTS --> COMPOSE[Composer]
    COMPOSE --> MAIL
    MAIL --> DRIVE[Drive attachments]
    CAL[Calendar] --> MAIL
    BOOK[Booking] --> CAL
    AI[AI assistant] --> COMPOSE
    ADMIN[Administration] --> AUTH[Identity and permissions]
    AUTH --> MAIL
    AUTH --> DRIVE
    AUTH --> CAL
```

### Capability boundaries

The application combines separate services; it is not a universal office-document editor or an unrestricted AI agent. External file guests receive scoped file access rather than a full user account. Calendar subscriptions are read-only. Some integrations require separate credentials and compatible clients.

---

## System architecture

### Logical application architecture

```mermaid
flowchart TB
    U[Workspace user] --> WEB[Responsive web application]
    X[Authorized external guest] --> SHARE[Scoped file access]
    C[Compatible clients] --> PROTO[Protocol interfaces]
    WEB --> ROUTES[Application routes]
    SHARE --> ROUTES
    PROTO --> AUTH[Identity and authorization]
    ROUTES --> AUTH
    AUTH --> CORE[Domain services]
    CORE --> MAIL[Mail service]
    CORE --> DRIVE[File service]
    CORE --> CAL[Calendar service]
    CORE --> CONTACT[Contact service]
    CORE --> DB[(Relational data)]
    CORE --> OBJ[(Object storage)]
    CORE --> QUEUE[Background queue]
    QUEUE --> NOTIFY[Notifications and events]
    MAIL --> PROVIDER[Mail transport]
    NOTIFY --> WEB
```

### Separation of responsibilities

| Layer | Responsibility | Boundary |
| --- | --- | --- |
| Presentation | Views, controls, interaction states | Does not grant authority by itself |
| Routing | Requests and response handling | Validates request shape |
| Identity | Sessions, keys and credentials | Establishes the actor |
| Authorization | Mailbox, resource and guest permissions | Restricts permitted actions |
| Domain logic | Message, file and calendar behavior | Enforces business rules |
| Persistence | Structured application state | Stores durable records |
| Object storage | Binary files and raw messages | Separates objects from metadata |
| Background processing | Asynchronous tasks and retries | Handles deferred work |
| Integration | Protocols and provider adapters | Limits external coupling |

### Request lifecycle

```mermaid
sequenceDiagram
    actor U as User
    participant V as Workspace UI
    participant R as Application route
    participant A as Authorization
    participant S as Domain service
    participant D as Data layer
    U->>V: Select an action
    V->>R: Submit request
    R->>A: Validate identity and scope
    alt Authorized and valid
        A->>S: Continue
        S->>D: Read or modify permitted data
        D-->>S: Result
        S-->>V: Return outcome
        V-->>U: Present feedback
    else Denied or invalid
        A-->>V: Error response
        V-->>U: Explain corrective action
    end
```

### Engineering objectives

- Keep the interface separate from business logic.
- Validate requests at the authoritative service boundary.
- Preserve relationships between messages and their metadata.
- Isolate provider-specific communication details.
- Support predictable retries for background processing.
- Avoid leaking private information through error messages.
- Keep documentation consistent with implemented behavior.

---

## 01 — Mail

Professional communication built around domain-based mailboxes, conversation management and a rich composer.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Compose a message

Create a professional email from a permitted sending mailbox.

**Workflow**

1. Select Compose.
2. Choose the sender and recipients.
3. Write a subject and message.
4. Review attachments and send.

**Verification:** Check the sender identity and address spelling.

**Boundary:** Sending requires an available outbound mail service.

#### Conversation threads

Read related replies together using message reference headers.

**Workflow**

1. Open a conversation.
2. Expand earlier replies as needed.
3. Reply within the thread.

**Verification:** Confirm the reply belongs to the intended conversation.

**Boundary:** Threading depends on message identifiers and mailbox context.

#### Drafts

Preserve unfinished correspondence before it is ready to send.

**Workflow**

1. Start a message.
2. Save or leave it as a draft.
3. Reopen it from Drafts.

**Verification:** Confirm the latest edits and recipient list.

**Boundary:** Shared-mailbox drafts may be private to their author.

#### Rich-text formatting

Present structured, readable messages with a rich-text composer.

**Workflow**

1. Enter content.
2. Apply appropriate formatting.
3. Review the message before sending.

**Verification:** Check readability and links.

**Boundary:** Recipient email clients may render formatting differently.

#### Reply and forward

Continue a conversation or share a message with a new recipient.

**Workflow**

1. Open the message.
2. Select Reply, Reply all or Forward.
3. Review quoted content and recipients.

**Verification:** Remove confidential quoted text when unnecessary.

**Boundary:** Forwarding may expose information from earlier messages.

#### CC and BCC

Control which people are visibly copied on a message.

**Workflow**

1. Expand recipient fields.
2. Add visible CC or private BCC recipients.
3. Review all addresses.

**Verification:** Use BCC when recipients should not see each other's addresses.

**Boundary:** BCC does not make the content confidential from its recipients.

#### Attachments

Send relevant documents alongside a message.

**Workflow**

1. Add files in the composer.
2. Check names and sizes.
3. Confirm the files before sending.

**Verification:** Open or preview a known file before attaching it.

**Boundary:** Size limits depend on transport and request constraints.

#### Scheduled sending

Prepare correspondence for delivery at a selected time.

**Workflow**

1. Compose the message.
2. Choose a scheduled time.
3. Review the selected date and time zone.

**Verification:** Check the scheduled item before the delivery time.

**Boundary:** Actual delivery can depend on queue and provider availability.

#### Undo send

Cancel a queued message during the configured delay.

**Workflow**

1. Enable the preferred delay.
2. Send a message.
3. Choose Undo before the window closes.

**Verification:** Verify that the message returns to drafts.

**Boundary:** This is not a recall mechanism after delivery.

#### Follow-up reminders

Remember conversations that may need another response.

**Workflow**

1. Choose a follow-up reminder.
2. Set the timing.
3. Review the conversation when reminded.

**Verification:** Check whether a reply has arrived before following up.

**Boundary:** A reminder does not guarantee a recipient response.

#### Snooze

Temporarily remove a message from immediate attention.

**Workflow**

1. Select a message.
2. Choose a snooze time.
3. Return when the message resurfaces.

**Verification:** Use a time that matches the actual deadline.

**Boundary:** Snoozing is not deletion or scheduled sending.

#### Search

Find messages by text, sender, date or attachment properties.

**Workflow**

1. Open search.
2. Enter keywords or supported operators.
3. Inspect matching conversations.

**Verification:** Narrow ambiguous results using sender and date.

**Boundary:** Search indexing behavior can vary by database.

#### Folders and stars

Organize important or recurring correspondence.

**Workflow**

1. Create or select a folder.
2. Move messages as appropriate.
3. Star items needing quick access.

**Verification:** Check the destination folder.

**Boundary:** A star is an organizational marker, not an access restriction.

#### Promotions

Separate marketing and newsletter traffic from core correspondence.

**Workflow**

1. Review promotion settings for the mailbox.
2. Inspect categorized messages.
3. Correct unsuitable classifications.

**Verification:** Check important subscriptions periodically.

**Boundary:** Classification can produce false positives or false negatives.

#### Archive and trash

Distinguish retained correspondence from messages intended for removal.

**Workflow**

1. Archive messages to retain them.
2. Move unwanted messages to trash.
3. Restore when still available.

**Verification:** Review retention preferences before permanent removal.

**Boundary:** Permanently removed messages may not be recoverable.

#### Signatures

Maintain a consistent professional email identity.

**Workflow**

1. Open mailbox or account signature settings.
2. Enter approved signature content.
3. Review the resulting composer output.

**Verification:** Verify names, links and any signature images.

**Boundary:** Remote images can be blocked by recipient clients.

#### Read receipts

Optionally request a signal that a message was opened.

**Workflow**

1. Review receipt settings.
2. Enable for suitable correspondence.
3. Interpret received signals cautiously.

**Verification:** Respect recipient privacy and expectations.

**Boundary:** Image blocking, proxies and caching make open signals imperfect.

#### Aliases and auto-replies

Manage additional addresses and expected automatic responses.

**Workflow**

1. Choose an authorized mailbox.
2. Review alias or auto-reply settings.
3. Test with a non-sensitive message.

**Verification:** Check the configured From identity and response text.

**Boundary:** An alias does not necessarily create a separate inbox.

<div align="center">
  <img src="screenshots/1.png" alt="Mail workspace illustration" width="850" />
</div>

### Incoming message processing

```mermaid
sequenceDiagram
    participant P as Mail transport
    participant I as Intake service
    participant O as Object storage
    participant Q as Queue
    participant W as Message processor
    participant D as Database
    P->>I: Incoming message
    I->>I: Resolve routing rules
    I->>O: Persist raw message
    I->>Q: Enqueue accepted item
    Q->>W: Process item
    W->>O: Retrieve raw message
    W->>W: Parse, classify and thread
    W->>D: Persist message metadata
    W-->>Q: Complete or retry
```

### Outbound message processing

```mermaid
flowchart LR
    D[Draft] --> V[Validate sender and recipients]
    V --> Q[Outbound queue]
    Q --> H{Undo or scheduled delay}
    H -->|Cancelled| D
    H -->|Ready| P[Selected mail transport]
    P --> R[Delivery result]
    R --> S[Message status]
```

### Search examples

| Search expression | Intended meaning |
| --- | --- |
| `from:admin@shahdhairyah.in` | Messages from the administrator address |
| `to:admin@shahdhairyah.in` | Messages addressed to the administrator |
| `subject:meeting` | Subject includes meeting |
| `has:attachment` | Messages with attachments |
| `is:unread` | Unread messages |
| `after:2026-12-01` | Messages after the specified date |
| `before:2027-01-01` | Messages before the specified date |

Multiple supported conditions can be combined to narrow results.

---

## 02 — Drive

A file workspace for storing, finding and sharing documents with local users or invited external recipients.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Upload files

Add documents and other supported files to your workspace.

**Workflow**

1. Open Drive.
2. Select upload or drag files into the workspace.
3. Wait for completion.

**Verification:** Confirm the displayed filename and size.

**Boundary:** Storage quotas and file limits still apply.

#### Resume an interrupted upload

Continue an upload when supported instead of restarting the entire transfer.

**Workflow**

1. Return to the upload interface.
2. Select the same file again.
3. Allow the transfer to complete.

**Verification:** Compare the final file with the original.

**Boundary:** A changed local file may not match the interrupted upload.

#### Folders

Organize related content into a clear hierarchy.

**Workflow**

1. Choose New folder.
2. Enter a descriptive name.
3. Place related files inside it.

**Verification:** Confirm the target folder before moving files.

**Boundary:** Folder access may affect the visibility of its contents.

#### Find files

Locate stored items by search and available type filters.

**Workflow**

1. Open Drive search.
2. Enter a filename or use a filter.
3. Inspect the matching items.

**Verification:** Confirm that the match is the intended version.

**Boundary:** Search cannot restore deleted items automatically.

#### Attachment library

Find files received through email without manually searching every message.

**Workflow**

1. Open Attachments.
2. Locate the desired file.
3. Follow the associated message when necessary.

**Verification:** Review the original email for context.

**Boundary:** Attachment access depends on the source mailbox and retention rules.

#### Share with an internal user

Grant an existing workspace account access to a specific item.

**Workflow**

1. Open More actions and Share.
2. Enter an account email.
3. Choose Can view or Can edit.

**Verification:** Review the resulting access list.

**Boundary:** Local shares remain tied to the authorized account.

#### Invite an external recipient

Share with a valid email address outside the primary domain.

**Workflow**

1. Open the sharing dialog.
2. Enter the recipient address.
3. Select the permission and send the invitation.

**Verification:** Check invitation delivery status and verify the intended recipient.

**Boundary:** A functioning outbound mailbox is required; an invitation is not proof of delivery.

#### Guest viewer

Provide an invited person read access without giving them a full account.

**Workflow**

1. Choose Can view.
2. Send the private invitation.
3. Ask the recipient to open the supplied link.

**Verification:** Verify that preview and download are available as appropriate.

**Boundary:** The external link is a bearer credential and should not be forwarded.

#### Guest editor

Allow limited file collaboration inside the shared scope.

**Workflow**

1. Choose Can edit.
2. Send the private link.
3. Review supported actions with the recipient.

**Verification:** Check that folder creation, rename and upload remain inside the shared scope.

**Boundary:** External editor uploads are limited to 10 MB; guests cannot delete files or manage sharing.

#### Resend an invitation

Recover from an invitation problem or replace an earlier guest link.

**Workflow**

1. Open sharing.
2. Review the failed or existing invitation.
3. Use the resend action.

**Verification:** Verify the new delivery status.

**Boundary:** Resending rotates the external link, so the prior link is no longer the intended credential.

#### Change access

Adjust an existing share when collaboration requirements change.

**Workflow**

1. Open the access list.
2. Select the recipient.
3. Change the assigned permission.

**Verification:** Review the new permission and communicate it to the recipient.

**Boundary:** External permission changes rotate the guest link.

#### Revoke access

Remove access when a recipient no longer needs the item.

**Workflow**

1. Open sharing.
2. Select the relevant access entry.
3. Remove access.

**Verification:** Check that the entry is removed and the old link is rejected.

**Boundary:** Previously downloaded copies cannot be recalled.

#### Public link sharing

Make a file viewable by anyone holding the generated public link.

**Workflow**

1. Open Share.
2. Choose the anyone-with-link option.
3. Copy the link only when appropriate.

**Verification:** Turn off link access when no longer needed.

**Boundary:** Do not use public links for confidential content.

#### Trash and restoration

Recover a file that was removed recently.

**Workflow**

1. Open Trash.
2. Select the item.
3. Choose Restore.

**Verification:** Confirm its restored location.

**Boundary:** Drive trash is documented as 30 days; permanent removal cannot be undone.

#### Storage visibility

Understand available space before adding large items.

**Workflow**

1. Review storage usage.
2. Identify obsolete files.
3. Remove only items no longer needed.

**Verification:** Check whether trash contributes to space usage.

**Boundary:** Quota increases depend on administrative policy.

<div align="center">
  <img src="screenshots/6.png" alt="Drive workspace illustration" width="850" />
</div>

### External sharing decision flow

```mermaid
flowchart TD
    A[Owner selects a file] --> B[Enter recipient email]
    B --> C{Existing workspace account?}
    C -->|Yes| D[Account-based share]
    C -->|No| E[Create scoped guest invitation]
    E --> F[Send private invitation email]
    F --> G{Valid unexpired link?}
    G -->|No| H[Reject access]
    G -->|Yes| I{Assigned permission}
    I -->|Viewer| J[Preview and download]
    I -->|Editor| K[Limited scoped editing]
    D --> L[Check account and permission]
```

### Guest permissions matrix

| Operation | External viewer | External editor |
| --- | --- | --- |
| Preview supported files | Yes | Yes |
| Download | Yes | Yes |
| Rename supported shared items | No | Yes |
| Create folders within scope | No | Yes |
| Upload within scope, up to 10 MB | No | Yes |
| Delete files | No | No |
| Change sharing settings | No | No |
| Sign into the workspace | No | No |

External guest links are documented as valid for 30 days. This is distinct from public link sharing and Drive trash retention.

### Guest access lifecycle

```mermaid
stateDiagram-v2
    [*] --> Invited
    Invited --> Accessible: Valid credential
    Invited --> DeliveryFailed: Send failure
    DeliveryFailed --> Invited: Resend
    Accessible --> Invited: Rotate invitation
    Accessible --> Expired: Validity ends
    Accessible --> Revoked: Owner removes access
    Expired --> [*]
    Revoked --> [*]
```

The state diagram represents the documented access lifecycle, not database status names.

---

## 03 — Calendar

A scheduling workspace with date navigation, agenda views, event editing and invitations.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Create an event

Record an appointment with a meaningful title and time.

**Workflow**

1. Choose New event.
2. Enter title, start and end.
3. Save the event.

**Verification:** Confirm the date and time zone.

**Boundary:** An event may be private unless guests are added.

#### Day view

Inspect the schedule for one selected date.

**Workflow**

1. Switch to Day.
2. Navigate to the required date.
3. Review timed events.

**Verification:** Check for overlapping commitments.

**Boundary:** The selected calendar and filters affect visible events.

#### Week view

Coordinate commitments across several days.

**Workflow**

1. Switch to Week.
2. Navigate to the target week.
3. Inspect gaps and overlaps.

**Verification:** Review the current-time indicator where applicable.

**Boundary:** The calendar shows recorded events, not unrecorded commitments.

#### Month view

Review longer-range appointments and deadlines.

**Workflow**

1. Switch to Month.
2. Select the relevant month.
3. Open a day for detail.

**Verification:** Confirm events that span dates.

**Boundary:** Dense days may need a more detailed view.

#### Edit event timing

Correct an appointment without creating a duplicate.

**Workflow**

1. Open the event.
2. Change timing or use supported drag and resize controls.
3. Save.

**Verification:** Check the revised start and end.

**Boundary:** Review guest implications before changing a shared event.

#### Recurring events

Represent repeating meetings or regular tasks.

**Workflow**

1. Create or edit an event.
2. Select Repeat.
3. Confirm the recurrence pattern.

**Verification:** Inspect future occurrences.

**Boundary:** Changing a recurring series may affect multiple future events.

#### Guest invitations

Notify other people about a scheduled meeting.

**Workflow**

1. Add guest email addresses.
2. Select a sending mailbox.
3. Save the event.

**Verification:** Review invitation warnings and guest responses.

**Boundary:** The event may be saved even if some invitations fail to send.

#### Reminders

Receive a prompt before a scheduled event.

**Workflow**

1. Choose a reminder interval.
2. Enable applicable notifications in settings.
3. Review the event.

**Verification:** Check that browser or device notification permission is available.

**Boundary:** Notifications are not guaranteed when devices or permissions prevent delivery.

#### Calendar subscriptions

View calendar information in a compatible external application.

**Workflow**

1. Open Calendar options.
2. Create a subscription link.
3. Add it to the external calendar.

**Verification:** Keep the link private and verify synchronization.

**Boundary:** Subscriptions are read-only; revoke the subscription key to end access.

#### Remove an event

Clear an appointment that is no longer relevant.

**Workflow**

1. Open the event.
2. Choose Delete.
3. Review the applicable recurrence scope.

**Verification:** Verify the calendar no longer shows the selected occurrence.

**Boundary:** Deletion may affect guests and future occurrences.

<div align="center">
  <img src="screenshots/4.png" alt="Calendar workspace illustration" width="850" />
</div>

### Calendar invitation workflow

```mermaid
sequenceDiagram
    actor O as Organizer
    participant C as Calendar
    participant M as Mail service
    actor G as Guest
    O->>C: Save event and guests
    C->>C: Store event
    C->>M: Request invitations
    alt Invitation accepted for sending
        M-->>G: Invitation email
        G-->>C: Supported response
    else Invitation failure
        M-->>C: Report failure
        C-->>O: Show warning
    end
```

The invitation outcome is separate from whether the event itself was saved.

---

## 04 — Contacts

A responsive address book with contact search, summaries and message integration.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Add a contact

Save a known communication identity for future use.

**Workflow**

1. Open Contacts.
2. Choose Add contact.
3. Enter the name and email and save.

**Verification:** Check address spelling.

**Boundary:** Contacts are associated with the relevant mailbox context.

#### Edit a contact

Update a person's saved information when it changes.

**Workflow**

1. Find the contact.
2. Open its details.
3. Make corrections and save.

**Verification:** Check the preferred email address.

**Boundary:** Changing a contact does not rewrite historical message addresses.

#### Search and filter

Find a specific person among existing records.

**Workflow**

1. Enter a name or email.
2. Apply available filters.
3. Open the matching record.

**Verification:** Distinguish people with similar names.

**Boundary:** A filtered result is not necessarily the complete address book.

#### Compose from a contact

Start correspondence without copying an address manually.

**Workflow**

1. Open the contact.
2. Select Send email.
3. Review the populated recipient.

**Verification:** Confirm the correct recipient and mailbox.

**Boundary:** A contact entry does not establish trust in received messages.

#### Automatic contact collection

Reuse addresses learned from ordinary correspondence.

**Workflow**

1. Send or receive a message.
2. Review the resulting contact suggestions.
3. Edit details as needed.

**Verification:** Remove inaccurate records if appropriate.

**Boundary:** Automatic collection can include unwanted or outdated addresses.

#### Import contacts

Bring address book information from a supported source.

**Workflow**

1. Review the documented import format.
2. Choose the intended mailbox.
3. Inspect imported contacts.

**Verification:** Look for duplicates and outdated entries.

**Boundary:** Import support does not guarantee every source field is preserved.

#### Delete or block

Separate removing an address book entry from stopping unwanted mail.

**Workflow**

1. Choose Delete contact for cleanup.
2. Use Block contact on a message when needed.
3. Verify the chosen result.

**Verification:** Confirm that the appropriate operation was selected.

**Boundary:** Deleting a contact does not delete their messages.

---

## 05 — Booking

Public appointment pages integrated with availability and calendar scheduling.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Create an appointment type

Define a reusable booking option for a particular meeting purpose.

**Workflow**

1. Open Booking.
2. Set the event name, duration and availability.
3. Review the public page.

**Verification:** Confirm the intended time zone and meeting details.

**Boundary:** A disabled event type is not intended to accept bookings.

#### Publish booking availability

Make selected time slots available to guests.

**Workflow**

1. Review working days and time ranges.
2. Enable the intended booking type.
3. Share its public page.

**Verification:** Verify that a representative guest can see suitable slots.

**Boundary:** Availability is only as accurate as the recorded schedule and rules.

#### Guest appointment

Allow a person to choose a slot without a workspace account.

**Workflow**

1. Open the public booking page.
2. Choose a date and time.
3. Submit the required details.

**Verification:** Review the resulting confirmation and calendar entry.

**Boundary:** Do not share sensitive meeting details on a public page.

#### Update booking rules

Adapt appointment length or availability when circumstances change.

**Workflow**

1. Open the existing booking type.
2. Adjust the relevant rules.
3. Review the public view.

**Verification:** Check upcoming commitments separately.

**Boundary:** Changes should not be assumed to reschedule previously confirmed appointments.

<div align="center">
  <img src="screenshots/5.png" alt="Booking workspace illustration" width="850" />
</div>

### Booking interaction

```mermaid
flowchart TD
    A[Organizer defines availability] --> B[Public booking page]
    B --> C[Guest selects slot]
    C --> D{Slot available?}
    D -->|No| E[Choose another slot]
    E --> C
    D -->|Yes| F[Record booking]
    F --> G[Calendar event]
    F --> H[Booking communication]
```

The availability check and confirmation are distinct steps.

---

## 06 — AI and automation

Optional model-assisted communication with scoped access and user approval for sensitive actions.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Draft assistance

Use a model to prepare a starting point for a message.

**Workflow**

1. Open the assistant or supported draft workflow.
2. Describe the desired message.
3. Review and edit the generated text.

**Verification:** Check names, factual claims and commitments.

**Boundary:** Generated text can be inaccurate and should not be sent blindly.

#### Context-aware assistance

Use authorized message context to improve relevance.

**Workflow**

1. Open the relevant email.
2. Choose the supported assistant action.
3. Review its response.

**Verification:** Verify that the response refers to the correct message.

**Boundary:** Provider processing and privacy depend on configuration.

#### Connect an MCP client

Allow a compatible tool to access narrowly scoped workspace functions.

**Workflow**

1. Create a permitted API key with MCP access.
2. Select the intended mailboxes and permissions.
3. Connect the approved client.

**Verification:** Test with a non-sensitive read operation.

**Boundary:** The key is displayed once and must be protected.

#### Review AI actions

Retain control over actions suggested by an intelligent assistant.

**Workflow**

1. Inspect the proposed action.
2. Check recipients, content and scope.
3. Approve only when correct.

**Verification:** Verify the actual action result.

**Boundary:** MCP send requests require a user review; this is not unrestricted autonomous sending.

#### Revoke automation credentials

End access for an unused or untrusted integration.

**Workflow**

1. Open API key settings.
2. Identify the credential.
3. Revoke it and remove it from clients.

**Verification:** Check that subsequent requests using it are rejected.

**Boundary:** Revocation does not erase information already retrieved by an external client.

### Permission-aware AI interaction

```mermaid
sequenceDiagram
    actor U as User
    participant AI as Assistant or MCP client
    participant API as Scoped tools
    participant M as Mail service
    U->>AI: Request assistance
    AI->>API: Authorized read or draft operation
    API->>API: Check key and resource scope
    API-->>AI: Permitted result
    AI-->>U: Draft or proposed action
    opt User approves a supported send request
        U->>M: Confirm reviewed action
        M-->>U: Return outcome
    end
```

Review generated content as carefully as any other externally supplied information.

---

## 07 — Administration

Centralized management of workspace identity, mailboxes, domain records and security settings.

### Workflow reference

The following workflows describe documented capabilities and representative user actions. Interface labels may vary by language or revision.

#### Manage domains

Review communication domains and their status.

**Workflow**

1. Open the domain administration view.
2. Select the relevant domain.
3. Inspect its DNS and mail status.

**Verification:** Confirm the domain is the one intended.

**Boundary:** Domain settings can affect every associated mailbox.

#### Create or manage mailboxes

Maintain the identities authorized to send and receive messages.

**Workflow**

1. Open Mailboxes.
2. Choose an appropriate mailbox configuration.
3. Review permitted users.

**Verification:** Confirm access roles and sender addresses.

**Boundary:** Mailbox rights should be granted only as needed.

#### Shared mailboxes

Provide controlled access to a common communication identity.

**Workflow**

1. Select a shared mailbox.
2. Review membership and access levels.
3. Assign appropriate rights.

**Verification:** Test from a permitted member account.

**Boundary:** Shared access does not make every account action administrative.

#### Routing rules

Determine how inbound messages are rejected, delivered or forwarded.

**Workflow**

1. Review existing block, mailbox and catch-all rules.
2. Choose the intended match.
3. Test a representative address.

**Verification:** Check that real mailboxes are not shadowed by catch-all behavior.

**Boundary:** Rule mistakes can interrupt message delivery.

#### Domain removal

Remove an unused domain through the guarded administrative workflow.

**Workflow**

1. Review dependent mailboxes.
2. Select any supported migration choice.
3. Confirm the exact domain name.

**Verification:** Check affected identities and records before confirming.

**Boundary:** Deletion can be irreversible and should not be performed casually.

#### Workspace branding

Maintain a consistent identity across supported interface elements.

**Workflow**

1. Open branding settings.
2. Review supported name and artwork controls.
3. Check the visible result.

**Verification:** Confirm the branding does not obscure legal notices.

**Boundary:** Availability can depend on the installed edition and applicable settings.

#### Audit review

Investigate recorded administrative and security-related activities.

**Workflow**

1. Open the available audit view.
2. Filter by relevant period or actor.
3. Review associated events.

**Verification:** Escalate unexplained changes to the administrator.

**Boundary:** Audit coverage and retention depend on the recorded event types.

#### Backups and recovery

Preserve the ability to recover important workspace information.

**Workflow**

1. Review backup settings and available copies.
2. Check the backup scope.
3. Test restoration in an isolated environment.

**Verification:** Document recovery results and access restrictions.

**Boundary:** A backup is useful only if it is readable and recoverable.

<div align="center">
  <img src="screenshots/2.png" alt="Administration workspace illustration" width="850" />
</div>

---

## Security and privacy

Security is a continuous engineering responsibility. This section describes the available controls and the practices expected of workspace users, administrators and developers.

### Identity controls

| Control | Purpose | Operational consideration |
| --- | --- | --- |
| Password authentication | Establish account identity | Use a unique password |
| Passkeys | Support WebAuthn-based authentication | Retain a recovery option |
| TOTP | Add a time-based second factor | Protect the enrollment secret |
| Recovery codes | Provide an emergency sign-in mechanism | Store outside the workspace |
| App passwords | Limit compatible client authentication | Revoke unused credentials |
| API keys | Authorize scoped programmable access | Avoid broad unnecessary scopes |
| Sensitive-action confirmation | Reconfirm identity for important changes | Review the action before approving |
| Session management | Maintain authenticated access | Review suspicious activity |

### Identity and permission flow

```mermaid
flowchart TD
    A[Request] --> B{Credential valid?}
    B -->|No| C[Deny]
    B -->|Yes| D{Resource scope allowed?}
    D -->|No| C
    D -->|Yes| E{Sensitive action?}
    E -->|Yes| F[Require appropriate confirmation]
    F --> G{Confirmation valid?}
    G -->|No| C
    G -->|Yes| H[Perform authorized action]
    E -->|No| H
```

### Credential lifecycle

- Create credentials only for an identified purpose.
- Select the minimum required scope and mailbox access.
- Copy newly issued credentials into appropriate secure storage.
- Never place keys in public source files, screenshots or issue reports.
- Revoke credentials when a client is no longer used.
- Recreate necessary keys after account security changes revoke them.
- Investigate unexpected use before creating replacement credentials.

The documented application baseline revokes account keys after certain password and two-step sign-in changes. This includes API and MCP keys and calendar subscription links.

### Email safety controls

| Control | Role in the message lifecycle |
| --- | --- |
| Spam scoring | Helps classify potentially unwanted messages |
| Bayesian learning | Supports adaptive spam classification |
| Sender reputation | Provides additional classification signals |
| Attachment risk checks | Restricts convenient downloads of risky file types |
| SPF | Evaluates sender authorization information |
| DKIM | Checks message signature information |
| DMARC | Relates authentication results to domain policy |
| Suppression lists | Help prevent repeated problematic delivery attempts |
| MTA-STS | Supports published transport security policy |
| TLS reporting | Helps identify transport security failures |
| Loop protection | Reduces repeated forwarding loops |
| Webhook signatures | Help authenticate supported event notifications |

> [!WARNING]
> Attachment risk checks are not a full antivirus scanner. No spam filter, attachment policy or sender-authentication result establishes that a message is safe. Verify unexpected requests independently.

### Privacy boundaries

- Email contents can contain personal or confidential information.
- Shared links can expose information to anyone who obtains the credential.
- Read receipts are optional signals rather than reliable proof of reading.
- External AI processing can involve sending selected context to a configured provider.
- Revoking a share cannot delete information already downloaded by a recipient.
- Calendar subscription links expose the events available through that credential.
- Shared mailbox access must be reviewed when responsibilities change.

### Security reporting

Report suspected vulnerabilities privately to [admin@shahdhairyah.in](mailto:admin@shahdhairyah.in).

Include the affected module, a concise impact description, the conditions needed to reproduce the behavior and sanitized evidence. Do not include real credentials, guest invitation links or private messages. Avoid destructive or unauthorized testing.

### Threat and control matrix

| Risk | Relevant control | Residual consideration |
| --- | --- | --- |
| Stolen account password | Passkeys and second factor | Recovery channels still matter |
| Overprivileged automation | Scoped API credentials | Retrieved data may remain outside the workspace |
| Leaked guest invitation | Link rotation and revocation | Prior downloads cannot be recalled |
| Malicious attachment | Type and name risk checks | Risk checks do not replace malware analysis |
| Spoofed message | SPF, DKIM and DMARC signals | Legitimate accounts can be compromised |
| Unwanted forwarding | Routing controls and loop protection | Incorrect rules may still disrupt delivery |
| Accidental deletion | Trash, recovery and backups | Permanent deletion may be irreversible |
| Sensitive logs | Redaction and access restriction practices | Log handling must be reviewed |
| Incorrect AI-generated text | Human review | Reviewers can still miss errors |

---

## Technology stack

The repository manifest identifies the following principal engineering technologies. Versions are baseline major versions, not promises about future upgrades.

### Interface technologies

| Technology | Role |
| --- | --- |
| Next.js 16 | Application framework and routing |
| React 19 | Component-based interface |
| TypeScript 5 | Typed application development |
| Tailwind CSS 4 | Utility-based styling |
| Sass | Stylesheet tooling |
| Radix UI | Accessible component primitives |
| TanStack Query 5 | Asynchronous data and query state |
| Day.js | Date and time operations |
| Hugeicons | Interface iconography |
| React Hot Toast | Feedback notifications |

### Services and engineering

| Technology | Role |
| --- | --- |
| Node.js | JavaScript service runtime |
| Drizzle ORM | Relational schema and queries |
| Zod | Runtime data validation |
| Postal MIME | Incoming MIME parsing |
| Nodemailer | Mail processing and transport utilities |
| Mailauth | Mail authentication utilities |
| SimpleWebAuthn | Passkey and WebAuthn functionality |
| bcryptjs | Password hashing utilities |
| DOMPurify | HTML sanitization |
| AI SDK | Model-assisted application features |
| MCP SDK | Model Context Protocol integration |
| WebSockets | Realtime communication support |
| Playwright | Browser workflow testing |
| ESLint | Static code checks |

### Supported relational data technologies

- SQLite and compatible SQLite-backed services.
- PostgreSQL and compatible PostgreSQL services.
- MySQL and compatible MySQL services.
- libSQL.
- Cloudflare D1.

### Engineering rationale

TypeScript helps express the shapes of application data. Runtime validation remains necessary because network input is not trusted simply because the application uses a typed language. The relational schema helps separate account, message, file and event state. Dedicated object storage supports binary content without requiring every byte to live inside relational records.

---

## Data architecture

### Conceptual entity relationships

The following diagram is a conceptual model. Entity labels are descriptive and are not a claim about exact database table or column names.

```mermaid
erDiagram
    ACCOUNT ||--o{ SESSION : authenticates
    ACCOUNT ||--o{ MAILBOX_ACCESS : holds
    MAILBOX ||--o{ MAILBOX_ACCESS : grants
    DOMAIN ||--o{ MAILBOX : contains
    MAILBOX ||--o{ MESSAGE : stores
    MESSAGE ||--o{ ATTACHMENT : includes
    MAILBOX ||--o{ CONTACT : associates
    ACCOUNT ||--o{ FILE_ITEM : manages
    FILE_ITEM ||--o{ SHARE_GRANT : permits
    ACCOUNT ||--o{ CALENDAR_EVENT : organizes
    CALENDAR_EVENT ||--o{ EVENT_GUEST : invites
    ACCOUNT ||--o{ BOOKING_TYPE : defines
    BOOKING_TYPE ||--o{ BOOKING : accepts
    ACCOUNT ||--o{ API_KEY : authorizes
```

### Data domains

| Information domain | Representative records | Key concern |
| --- | --- | --- |
| Account | Identity and preference information | Access isolation |
| Authentication | Sessions and credential metadata | Secret protection |
| Domain | Communication domain configuration | Administrative boundaries |
| Mailbox | Address and membership relationships | Correct sender and reader rights |
| Message | Subject, participants and parsed content | Confidentiality and search |
| Attachment | Metadata and stored content references | Safe access and size limits |
| Contact | Names and email addresses | Accuracy and mailbox context |
| Calendar | Times, recurrence and participants | Time zone consistency |
| Booking | Event type and reservation information | Availability correctness |
| Drive | File metadata and folder relationships | Scoped object access |
| Sharing | Permission and invitation state | Revocation and expiration |
| Automation | API key scope and event information | Least privilege |
| Audit | Recorded administrative activity | Restricted inspection |

### Object and metadata lifecycle

```mermaid
flowchart LR
    U[Authorized upload or message intake] --> O[(Stored object)]
    U --> M[(Metadata record)]
    M --> P[Permission-aware lookup]
    P --> V{Authorized?}
    V -->|Yes| R[Read permitted object]
    R --> O
    V -->|No| D[Deny]
```

### Schema maintenance principles

- Keep migration changes compatible with their intended database dialects.
- Review new constraints against existing records.
- Preserve account and mailbox ownership relationships.
- Test authorization behavior alongside schema changes.
- Validate both empty and existing database cases when appropriate.
- Treat backup restoration as a separate verification activity.
- Document changes that affect feature availability.

### Reliability considerations

Background processing can fail because of transient transport errors, unavailable resources or invalid data. Retries should be distinguishable from successful completion. Idempotency is especially important for inbound message intake and repeated events so a retry does not create an unintended duplicate.

---

## Developer integrations

### Integration catalog

| Interface | Use case | Access model |
| --- | --- | --- |
| REST API | Programmatic workspace actions | Scoped credentials |
| JMAP | Compatible modern mail clients | Supported authentication |
| Calendar subscriptions | Read calendar events externally | Private subscription link |
| CalDAV | Compatible calendar interoperability | App credentials where supported |
| CardDAV | Compatible contact interoperability | App credentials where supported |
| MCP | Model-assisted tool interaction | Scoped keys and action review |
| Webhooks | Receive supported event notifications | Endpoint and signature controls |
| Realtime events | Update connected interfaces | Authorized session or client |

### Selected documented endpoints

| Method or interface | Path | Description |
| --- | --- | --- |
| POST | `/api/v1/send` | Request an authorized email send |
| GET / POST | `/api/booking` | List or create booking event types |
| PATCH / DELETE | `/api/booking/[eventId]` | Update or delete an event type |
| GET / PATCH | `/api/v1/mailboxes/[id]` | Inspect or update a mailbox |
| GET / POST | `/api/domains` | Administrative domain operations |
| GET | `/api/domains/[id]/dns` | Inspect domain DNS information |
| JMAP discovery | `/.well-known/jmap` | Locate JMAP session information |
| MCP transport | `/mcp` | Connect a compatible authorized tool |
| Public page | `/book/<username>` | View published booking options |
| Public page | `/book/<username>/<event>` | View a specific appointment type |

These are selected interfaces from repository documentation. Consult the API reference for exact methods, schemas, authorization and response details. Do not assume every internal application route is a stable public API.

### Scope design

| Scope example | Intended use |
| --- | --- |
| `send` | Authorized message submission |
| `read` | Permitted mail reading |
| `calendar:read` | Calendar retrieval |
| `calendar:write` | Authorized calendar changes |
| `jmap` | JMAP-compatible client access |
| `domains` | Domain administration |
| `accounts` | Account administration |
| `mailboxes` | Mailbox administration |
| `storage` | Administrative storage operations |

Administrative scope does not automatically grant personal message access. Select permitted mailboxes and operations independently wherever the interface supports it.

### Webhook lifecycle

```mermaid
sequenceDiagram
    participant E as Workspace event
    participant W as Webhook service
    participant Q as Delivery tracking
    participant R as Recipient endpoint
    E->>W: Supported event
    W->>Q: Record delivery attempt
    W->>R: Signed notification
    alt Accepted
        R-->>W: Successful response
        W->>Q: Record success
    else Delivery fails
        R-->>W: Error or timeout
        W->>Q: Record failure and retry state
    end
```

### Integration checklist

- Define the exact workflow and required permissions.
- Prefer a dedicated key over sharing an account password.
- Confirm client protocol compatibility.
- Validate error handling and rate-sensitive behavior.
- Keep private keys and subscription URLs out of logs.
- Handle duplicate notifications where retries are possible.
- Verify that revoking a key terminates subsequent access.
- Record the owner and reason for each long-lived integration.

---

## User experience and accessibility

### Design goals

The design system prioritizes clear information hierarchy, responsive layouts and understandable state transitions. These are engineering goals rather than a claim of formal accessibility conformance.

| Principle | Application to the workspace |
| --- | --- |
| Clarity | Use descriptive titles and direct action labels |
| Consistency | Reuse familiar controls across modules |
| Feedback | Show progress, errors and confirmed outcomes |
| Responsiveness | Adapt navigation and content to available space |
| Accessibility | Support keyboard interaction and readable contrast |
| Privacy | Make sharing and permission consequences explicit |
| Efficiency | Reduce repeated navigation and unnecessary actions |
| Internationalization | Allow text to adapt across supported languages |

### UI states to account for

- Initial loading while workspace information is retrieved.
- Empty inbox, folder, calendar or address book.
- Search with no matching results.
- Form validation before an invalid submission proceeds.
- Network or service failure during an operation.
- Permission-denied response for a restricted resource.
- Partial failure such as an event saved with invitation errors.
- Successful completion confirmed by the application.
- Revoked or expired guest link.
- Storage quota or upload size restriction.

### Responsive design review

| Workspace | Desktop review | Compact-screen review |
| --- | --- | --- |
| Mail | Conversation list and reading pane | Clear navigation between views |
| Drive | File grid, list and contextual controls | Reachable upload and sharing actions |
| Calendar | Week layout and agenda | Readable event cards and date navigation |
| Contacts | Search, cards and details | Accessible search and editing controls |
| Booking | Availability configuration | Usable date and time selection |
| Administration | Structured lists and status information | Safe confirmation and form interaction |

### Localization

The existing documentation describes 34 interface languages. Translation coverage can vary by module and revision. Recent repository history includes synchronization of locale catalogs with current English keys.

Review dates, numbers, long labels, error messages and right-to-left layouts as applicable. Avoid assuming that every language has identical text length or formatting conventions.

---

## Project organization

The following repository map is intentionally focused on application and documentation files.

```text
mailflare/
├── src/
│   ├── app/
│   │   ├── (admin)/
│   │   ├── (auth)/
│   │   ├── (calendar)/
│   │   ├── (dashboard)/
│   │   ├── (drive)/
│   │   ├── (settings)/
│   │   ├── .well-known/
│   │   ├── about/
│   │   ├── api/
│   │   ├── book/
│   │   ├── c/
│   │   ├── d/
│   │   ├── design/
│   │   ├── jmap/
│   │   ├── legal/
│   │   ├── mcp/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── manifest.ts
│   │   └── page.tsx
│   ├── components/
│   ├── db/
│   ├── design-system/
│   ├── hooks/
│   └── lib/
├── public/
├── screenshots/
├── docs/
├── drizzle/
├── server/
├── scripts/
├── tests/
├── changelog/
├── .github/
├── package.json
├── package-lock.json
├── tsconfig.json
├── LICENSE
└── README.md
```

### Directory responsibilities

| Location | Responsibility |
| --- | --- |
| `src/app/` | Application routes and interface entry points |
| `src/components/` | Reusable feature-oriented components |
| `src/design-system/` | Shared design primitives and tokens |
| `src/hooks/` | Reusable interface logic |
| `src/lib/` | Application services and helpers |
| `src/db/` | Data models and database abstraction |
| `drizzle/` | Database migration assets |
| `public/` | Brand assets and public resources |
| `screenshots/` | Product illustrations |
| `docs/` | Technical and user documentation |
| `tests/` | Automated verification suites |
| `scripts/` | Supporting engineering tasks |
| `changelog/` | Version-specific notes |

---

## Quality assurance

The repository provides automated logic tests, static checks and browser-based end-to-end testing. The following matrix is a recommended verification plan; it does not assert that the checks have been run against the live workspace.

### Functional regression checklist

#### Mail

- [ ] Send a message from an authorized mailbox and inspect the sent state.
- [ ] Receive a reply and verify thread association.
- [ ] Save and reopen a draft without losing content.
- [ ] Cancel a message within the configured undo window.
- [ ] Check a scheduled message against its selected time.
- [ ] Confirm an attachment can be retrieved by an authorized reader.
- [ ] Verify a search using sender and unread operators.
- [ ] Check that another user cannot access an unassigned mailbox.

#### Drive

- [ ] Upload and download a known test file.
- [ ] Resume a deliberately interrupted non-sensitive upload.
- [ ] Create a folder and move a test item into it.
- [ ] Invite an external viewer using a valid non-workspace address.
- [ ] Verify an external editor can upload within the allowed folder.
- [ ] Reject an external editor upload larger than the documented 10 MB limit.
- [ ] Reject guest attempts to delete an item or change sharing.
- [ ] Rotate a guest link by resending an invitation.
- [ ] Reject the revoked guest credential.
- [ ] Check the failed invitation state when outbound delivery fails.
- [ ] Restore a non-sensitive item from trash.
- [ ] Disable a public link and verify that it no longer grants access.

#### Calendar

- [ ] Create an event and confirm its time zone.
- [ ] Edit a recurring event with the intended occurrence scope.
- [ ] Check overlapping event layout in week view.
- [ ] Invite a test guest and inspect the invitation outcome.
- [ ] Review a reminder with notifications enabled.
- [ ] Verify a revoked subscription link no longer grants access.

#### Contacts

- [ ] Create a contact with a test email address.
- [ ] Edit the saved contact without changing old message addresses.
- [ ] Search by a distinguishing name or address.
- [ ] Open the email composer from a contact.
- [ ] Delete the contact and verify historical messages remain.

#### Booking

- [ ] Publish a non-sensitive appointment type.
- [ ] Select a valid available slot as a guest.
- [ ] Verify that an unavailable slot cannot be accepted.
- [ ] Review the resulting calendar record and confirmation.

#### Security and integrations

- [ ] Verify incorrect credentials cannot authenticate.
- [ ] Confirm a scoped key cannot perform an unrelated privileged operation.
- [ ] Check step-up confirmation for sensitive key issuance.
- [ ] Verify key revocation invalidates subsequent requests.
- [ ] Review a supported MCP send request before approval.
- [ ] Reject invalid webhook signature input.
- [ ] Inspect audit information without exposing private message content.

#### Interface

- [ ] Review keyboard navigation through key controls.
- [ ] Check compact-screen navigation and dialog overflow.
- [ ] Check error and empty states across the core modules.
- [ ] Review long translated labels and date formatting.
- [ ] Confirm action feedback is consistent with the actual result.

### Verification workflow

```mermaid
flowchart LR
    A[Proposed change] --> B[Static checks]
    B --> C[Logic tests]
    C --> D[Browser workflow tests]
    D --> E[Permission boundary review]
    E --> F{Acceptance criteria met?}
    F -->|No| G[Fix and retest]
    G --> B
    F -->|Yes| H[Document verified outcome]
```

### Evidence requirements

| Evidence | Why it matters |
| --- | --- |
| Commit identifier | Ties observations to a specific code revision |
| Test result | Shows which checks ran and their outcomes |
| Browser or client version | Makes interaction issues reproducible |
| Sanitized error | Helps identify the actual failure |
| Permission context | Distinguishes access restrictions from defects |
| Expected and actual result | Defines the regression clearly |
| Known limitations | Prevents a partial test from being presented as complete |

---

## Product gallery

The existing repository screenshots are illustrative and may show an earlier interface revision. They are not newly captured proof of the current live interface.

### Mail workspace

<div align="center">
  <img src="screenshots/1.png" width="850" alt="Email workspace with message and composer" />
</div>

### Domain management

<div align="center">
  <img src="screenshots/2.png" width="850" alt="Domain records and status" />
</div>

### Mailbox management

<div align="center">
  <img src="screenshots/3.png" width="850" alt="Mailbox management interface" />
</div>

### Calendar workspace

<div align="center">
  <img src="screenshots/4.png" width="850" alt="Calendar interface" />
</div>

### Booking pages

<div align="center">
  <img src="screenshots/5.png" width="850" alt="Appointment booking interface" />
</div>

### Drive workspace

<div align="center">
  <img src="screenshots/6.png" width="850" alt="Drive file management" />
</div>

---

## Development roadmap

### Recent custom work

Repository history records custom changes credited to Shah Dhairya, including the redesigned Calendar, Drive and Contacts interfaces, external guest file-sharing invitations, viewer and editor access, invitation regression coverage, responsive controls and localization maintenance.

The following roadmap is a proposal for further development. Its checklist items are not claims that those capabilities have already been delivered.

### Phase 01 — Unified workspace

- [ ] Evaluate cross-module search with permission filtering.
- [ ] Introduce a discoverable command palette for authorized actions.
- [ ] Review consistent notification and empty-state patterns.
- [ ] Improve compact navigation and accessible focus order.

### Phase 02 — Communication intelligence

- [ ] Evaluate message summarization with user review.
- [ ] Design explainable priority indicators.
- [ ] Improve draft assistance and factual review controls.
- [ ] Explore natural-language search without broadening data access.

### Phase 03 — Drive collaboration

- [ ] Evaluate file revision history and storage trade-offs.
- [ ] Explore more supported preview formats.
- [ ] Design optional sharing policy controls.
- [ ] Expand guest-access and revocation regression coverage.

### Phase 04 — Scheduling intelligence

- [ ] Explore conflict-aware event suggestions.
- [ ] Improve recurring-event review workflows.
- [ ] Evaluate availability analysis across permitted calendars.
- [ ] Expand time zone and daylight-saving regression tests.

### Phase 05 — Contact productivity

- [ ] Evaluate duplicate detection and merge review.
- [ ] Explore contact grouping and segmentation.
- [ ] Improve import validation and field mapping.
- [ ] Review contact data portability and privacy.

### Phase 06 — Administrative insight

- [ ] Design permission-aware operational dashboards.
- [ ] Evaluate audit search and export requirements.
- [ ] Review access-change reporting and account lifecycle policies.
- [ ] Improve configuration feedback for dependent features.

### Phase 07 — Reliability and security

- [ ] Expand cross-database regression coverage.
- [ ] Review guest credential and key lifecycle threats.
- [ ] Improve error and retry visibility.
- [ ] Measure representative workload performance before optimizing.

### Phase 08 — Product documentation

- [ ] Update screenshots after interface revisions.
- [ ] Maintain a module-level capability matrix.
- [ ] Review accessibility using representative workflows.
- [ ] Publish clear version notes distinguishing changes and limitations.

### Roadmap dependency model

```mermaid
flowchart LR
    U[Workspace consistency] --> C[Communication improvements]
    U --> D[Drive improvements]
    U --> S[Scheduling improvements]
    U --> A[Contact improvements]
    R[Security and reliability] --> C
    R --> D
    R --> S
    R --> A
    R --> M[Administrative insight]
    C --> DOC[Documentation and release evidence]
    D --> DOC
    S --> DOC
    A --> DOC
    M --> DOC
```

---

## Documentation

The repository contains detailed references for the existing product capabilities.

| Resource | Contents |
| --- | --- |
| [Email guide](docs/usage/email.md) | Composition and correspondence |
| [Organization guide](docs/usage/organize.md) | Inbox and message organization |
| [Drive guide](docs/usage/drive.md) | Files and sharing |
| [Calendar guide](docs/usage/calendar.md) | Events, reminders and subscriptions |
| [Contacts guide](docs/usage/contacts.md) | Address book management |
| [Booking guide](docs/usage/booking.md) | Appointment workflows |
| [Mail apps](docs/usage/mail-apps.md) | Client interoperability |
| [Account security](docs/usage/account-security.md) | Authentication settings |
| [Security notes](docs/security.md) | Security-specific behavior |
| [API reference](docs/api.md) | Programmatic interfaces |
| [Assistant and MCP](docs/email-assistant-and-mcp.md) | AI and scoped tool access |
| [Localization](docs/localization.md) | Multilingual support |
| [Import reference](docs/import.md) | Supported data import |
| [Changelog](changelog/) | Baseline version history |
| [License](LICENSE) | Complete license terms |

### Issue reporting

Use the repository's [issue tracker](https://github.com/shahdhairya12/mailflare/issues) for non-sensitive issues. Describe the affected module, expected behavior, actual behavior, reproducible steps and any relevant sanitized information. Report security vulnerabilities privately to the administrator address.

### Documentation conventions

- A documented capability describes available application behavior subject to applicable configuration.
- A proposed improvement describes an intended direction, not completed development.
- A verification checklist describes tests to perform, not already-passing results.
- An architecture diagram is a conceptual representation unless explicitly identified otherwise.
- A screenshot is illustrative and can predate the current interface.

---

## Developer and credits

<div align="center">

### Shah Dhairya Hardikbhai

**Computer Engineering Student · Software Developer · Digital Product Innovator**

[![Portfolio](https://img.shields.io/badge/Portfolio-shahdhairyah.in-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://shahdhairyah.in)
[![GitHub](https://img.shields.io/badge/GitHub-shahdhairyah-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/shahdhairyah)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Shah_Dhairya-0A66C2?style=for-the-badge)](https://www.linkedin.com/in/shahdhairyah)
[![Email](https://img.shields.io/badge/Email-Contact_Administrator-DC2626?style=for-the-badge)](mailto:admin@shahdhairyah.in)

**Primary domain:** [shahdhairyah.in](https://shahdhairyah.in)

**Administrator:** [admin@shahdhairyah.in](mailto:admin@shahdhairyah.in)

</div>

### Personalized edition contributions

Shah Dhairya is credited for the personal edition branding, custom development and maintenance. Recent changes include workspace redesign, external recipient sharing, responsive controls, testing enhancements and localization work.

The project reflects an interest in full-stack engineering, intelligent automation and user-centered digital products.

### Original software foundation

This personalized edition is based on the Mailflare open-source project. The original authors, maintainers and contributors retain their respective copyrights and applicable attribution. This README does not claim sole authorship of the underlying software or remove existing source-code notices.

### Open-source acknowledgements

The project benefits from the work of the communities behind Next.js, React, TypeScript, Tailwind CSS, Radix UI, Drizzle ORM, Playwright, the AI SDK, the Model Context Protocol and its other software dependencies.

Respect for the original work is part of responsible software engineering. Existing notices and license obligations remain applicable to this personalized edition.

---

## License

The software is licensed under the **GNU Affero General Public License version 3 (AGPL-3.0)**. See the repository's [LICENSE](LICENSE) for the complete terms.

The license permits use, study, modification and redistribution subject to its conditions. A modified version that users interact with remotely over a computer network must offer those users the corresponding source as required by section 13 of the license.

All original copyright and license notices must be preserved where required. The personalized brand and its original contributions do not replace the copyright of the software foundation.

**Copyright © 2026 Shah Dhairya Hardikbhai — original contributions and customization.**

Original software copyrights remain with their respective owners.

---

<div align="center">

  <img src="public/mail-brand-icon.webp" width="84" alt="Shah Dhairya Mail icon" />

  ## One workspace. A clearer digital experience.

  **Communicate with purpose. Organize with confidence. Collaborate with control.**

  [Open workspace](https://mail.shahdhairyah.in) · [Portfolio](https://shahdhairyah.in) · [Contact administrator](mailto:admin@shahdhairyah.in)

  <sub>Personal Edition 1.0.0 · Customized and maintained in India.</sub>

</div>
