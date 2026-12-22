export const CAMPAIGN_MAX_ROWS = 10000;
export const CAMPAIGN_MAX_BYTES = 1024 * 1024;
export const CAMPAIGN_DAILY_LIMIT = 1000;
export const CAMPAIGN_FIELDS = ["name", "email", "pass_url", "event_name", "event_date", "event_time", "venue", "organizer_name"] as const;
export type CampaignField = typeof CAMPAIGN_FIELDS[number];
export type CampaignRecipient = Record<CampaignField, string>;
export const SAMPLE_CSV = "name,email,pass_url,event_name,event_date,event_time,venue,organizer_name\nSample Attendee,attendee@example.com,https://example.com/pass/sample,Tech Conference,2027-01-15,10:00 AM,Main Hall,Event Team\n";
export const DEFAULT_SUBJECT = "Your entry pass – {{event_name}}";
export const DEFAULT_BODY = "Dear {{name}},\n\nYou're officially on the list!\n\nWe are delighted to confirm your registration for {{event_name}}. Get ready for an exciting and memorable experience.\n\nREGISTRATION STATUS: CONFIRMED ✓\n\nEvent Details\n- Event: {{event_name}}\n- Date: {{event_date}}\n- Time: {{event_time}}\n- Venue: {{venue}}\n\nYour Personal Digital Entry Pass\nYour gateway to an exceptional experience awaits.\n\nAccess your entry pass:\n{{pass_url}}\n\nImportant Instructions\n- Keep your digital entry pass secure and confidential.\n- Present your pass at the event entrance for verification.\n- Arrive on time to ensure a seamless check-in experience.\n\nWe look forward to welcoming you!\n\nWarm regards,\n{{organizer_name}}\nEvent Organizing Team\n\nEntryGo | Smarter Access. Seamless Experiences.\n\nDigital Pass System powered by entrygo.live\nEvent Technology managed by shahdhairyah.in\n\nThis is an automated registration confirmation email. Please retain it for future reference.";
function csvRecords(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false, closed = false;
  const push = () => { row.push(cell.trim()); cell = ""; closed = false; };
  const finish = () => { push(); if (row.some(Boolean)) rows.push(row); row = []; if (rows.length > CAMPAIGN_MAX_ROWS + 1) throw new Error("CSV exceeds 10,000 recipients"); };
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (quoted) {
      if (ch === '"' && csv[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else cell += ch;
      continue;
    }
    if (ch === '"' && !cell && !closed) { quoted = true; continue; }
    if (ch === ",") { push(); continue; }
    if (ch === "\n" || ch === "\r") { if (ch === "\r" && csv[i + 1] === "\n") i++; finish(); continue; }
    if (ch === '"' || (closed && ch !== " " && ch !== "\t")) throw new Error("Invalid CSV quoting");
    if (!closed) cell += ch;
  }
  if (quoted) throw new Error("CSV has an unclosed quoted field");
  if (row.length || cell || closed) finish();
  return rows;
}
export function parseCampaignCsv(csv: string): { recipients: CampaignRecipient[]; duplicates: number } {
  if (new TextEncoder().encode(csv).byteLength > CAMPAIGN_MAX_BYTES) throw new Error("CSV must be 1 MB or smaller");
  const [header, ...records] = csvRecords(csv.replace(/^\uFEFF/, ""));
  if (!header || !records.length) throw new Error("CSV must contain a header and at least one recipient");
  const columns = header.map(x => x.toLowerCase());
  if (new Set(columns).size !== columns.length) throw new Error("Duplicate CSV column names");
  for (const field of ["name", "email", "pass_url"]) if (!columns.includes(field)) throw new Error("Missing required column: " + field);
  const seen = new Set<string>(), recipients: CampaignRecipient[] = [];
  let duplicates = 0;
  for (const [index, record] of records.entries()) {
    if (record.length !== columns.length) throw new Error("Record " + (index + 2) + ": unexpected number of columns");
    const item = Object.fromEntries(CAMPAIGN_FIELDS.map(field => [field, record[columns.indexOf(field)] ?? ""])) as CampaignRecipient;
    item.email = item.email.toLowerCase();
    if (!item.name || !/^[^\s@<>,;"]+@[^\s@<>,;".]+(?:\.[^\s@<>,;".]+)+$/.test(item.email) || item.email.length > 254) throw new Error("Record " + (index + 2) + ": invalid name or email");
    if (Object.values(item).some(value => /[\x00-\x1F\x7F]/.test(value) || value.length > 2000)) throw new Error("Record " + (index + 2) + ": invalid or oversized field");
    let url: URL;
    try { url = new URL(item.pass_url); } catch { throw new Error("Record " + (index + 2) + ": invalid pass URL"); }
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) throw new Error("Record " + (index + 2) + ": pass_url must be a public HTTPS link");
    if (seen.has(item.email)) { duplicates++; continue; }
    seen.add(item.email); recipients.push(item);
  }
  return { recipients, duplicates };
}
export function renderCampaignTemplate(template: string, item: CampaignRecipient): string {
  return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_, field: string) => {
    if (!CAMPAIGN_FIELDS.includes(field as CampaignField)) throw new Error("Unknown placeholder: " + field);
    return item[field as CampaignField];
  });
}
export function validateCampaignTemplates(subject: string, body: string, recipients: CampaignRecipient[]) {
  if (!subject.trim() || subject.length > 998 || /[\r\n]/.test(subject)) throw new Error("Enter a valid subject");
  if (!body.trim() || body.length > 12000 || !/\{\{\s*pass_url\s*\}\}/.test(body)) throw new Error("Body must include {{pass_url}} and be at most 12,000 characters");
  for (const recipient of recipients) {
    const rendered = renderCampaignTemplate(subject, recipient);
    if (!rendered.trim() || rendered.length > 998 || /[\r\n]/.test(rendered)) throw new Error("Rendered subject is invalid for " + recipient.email);
    renderCampaignTemplate(body, recipient);
  }
}
export const CAMPAIGN_BRAND_FOOTER = "EntryGo | Smarter Access. Seamless Experiences.\nDigital Pass System powered by entrygo.live\nEvent Technology managed by shahdhairyah.in\nThis is an automated registration confirmation email. Please retain it for future reference.";

export function campaignText(body: string, recipient: CampaignRecipient): string {
  const rendered=renderCampaignTemplate(body,recipient).trim();
  // The default event message already includes the full branded footer.
  // Avoid appending it twice while retaining it for older or custom templates.
  return rendered.includes("This is an automated registration confirmation email. Please retain it for future reference.")
    ? rendered
    : rendered+"\n\n────────────────────────\n"+CAMPAIGN_BRAND_FOOTER;
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch] ?? ch));

/**
 * Email-client compatible event pass. Table-based layout and inline styles work in
 * Gmail, Outlook and mobile mail apps; no remote assets or JavaScript required.
 * Every recipient field remains HTML-escaped, including link attributes.
 */
export function campaignHtml(body: string, recipient: CampaignRecipient): string {
  const safe = escapeHtml;
  const event = recipient.event_name || "Your event";
  const organizer = recipient.organizer_name || "Event team";
  const link = safe(recipient.pass_url);
  const heading = safe(event);
  const identity = safe(recipient.name);
  const organizerName = safe(organizer);
  const metadata = [
    { label: "DATE", value: recipient.event_date },
    { label: "TIME", value: recipient.event_time },
    { label: "VENUE", value: recipient.venue },
  ].filter(item => !!item.value.trim());

  const metadataHtml = metadata.length
    ? '<tr><td style="padding:0 32px 24px"><table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e5eaf1;border-radius:14px;background:#f8fafc"><tr><td style="padding:5px 20px">' +
      metadata.map(({label,value},index) =>
        '<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td width="75" valign="top" style="padding:12px 0;font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.2px;color:#64748b">' +
        label + '</td><td valign="top" style="padding:11px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:600;line-height:1.55;color:#0f172a;overflow-wrap:anywhere">' +
        safe(value) + '</td></tr></table>' +
        (index < metadata.length - 1 ? '<div style="height:1px;background:#e5eaf1"></div>' : '')
      ).join("") +
      '</td></tr></table></td></tr>'
    : "";

  // The default text already describes date/time/venue; show those once, in the ticket.
  // Custom copy is retained and escaped. The private URL lives in one dedicated CTA only.
  const isDefault = body === DEFAULT_BODY;
  const rendered = renderCampaignTemplate(body, recipient);
  const narrative = isDefault
    ? 'Hi ' + identity + ',<br><br>Your registration is confirmed. We are looking forward to welcoming you. Your personal entry pass is ready below.'
    : safe(rendered.split(recipient.pass_url).join("").trim()).replace(/\r\n?|\n/g, "<br>");
  const message = narrative || 'Your personal entry pass is ready.';

  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' +
    '<title>' + heading + ' — Entry pass</title></head>' +
    '<body style="margin:0;padding:0;background:#f1f5f9;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">' +
    '<div style="display:none;font-size:1px;line-height:1px;color:#f1f5f9;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">' +
    'Your personal entry pass for ' + heading + ' is ready. Keep it private and bring it to the event.</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f1f5f9"><tr><td align="center" style="padding:34px 12px">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;max-width:600px">' +
    '<tr><td style="padding:0 4px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
    '<td style="font:800 20px Arial,Helvetica,sans-serif;color:#172554;letter-spacing:-0.8px"><a href="https://entrygo.live" target="_blank" style="color:#172554;text-decoration:none">ENTRY<span style="color:#2563eb">GO</span></a><span style="display:inline-block;vertical-align:middle;width:6px;height:6px;margin-left:4px;border-radius:50%;background:#2563eb"></span></td>' +
    '<td align="right" style="font:700 10px Arial,Helvetica,sans-serif;letter-spacing:1.8px;color:#64748b">DIGITAL EVENT ACCESS</td>' +
    '</tr></table></td></tr>' +
    '<tr><td style="border:1px solid #dde5f0;border-radius:22px;background:#ffffff;overflow:hidden">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    '<tr><td style="background:#142452;padding:29px 32px 33px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>' +
    '<span style="display:inline-block;padding:7px 12px;border:1px solid #6479b4;border-radius:30px;font:700 10px Arial,Helvetica,sans-serif;letter-spacing:1.5px;color:#dbeafe">REGISTRATION CONFIRMED</span>' +
    '</td><td align="right" style="font:700 12px Arial,Helvetica,sans-serif;color:#a5b4fc">● CONFIRMED</td></tr></table>' +
    '<div style="padding-top:24px;font:700 12px Arial,Helvetica,sans-serif;letter-spacing:2px;color:#a5b4fc">ACCESS GRANTED · ENTRYGO</div>' +
    '<h1 style="margin:9px 0 0;font:800 30px/1.2 Arial,Helvetica,sans-serif;letter-spacing:-0.7px;color:#ffffff;overflow-wrap:anywhere">' + heading + '</h1>' +
    '<p style="margin:14px 0 0;font:400 14px/1.65 Arial,Helvetica,sans-serif;color:#dbeafe">Smarter Access. Seamless Experiences. Your event pass is ready.</p>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:26px;border-top:1px solid #344779"><tr>' +
    '<td width="33%" style="padding-top:16px;font:700 10px/1.7 Arial,Helvetica,sans-serif;color:#dbeafe"><span style="color:#93c5fd">01</span> REGISTERED</td>' +
    '<td width="33%" align="center" style="padding-top:16px;font:700 10px/1.7 Arial,Helvetica,sans-serif;color:#dbeafe"><span style="color:#93c5fd">02</span> PASS READY</td>' +
    '<td width="34%" align="right" style="padding-top:16px;font:700 10px/1.7 Arial,Helvetica,sans-serif;color:#dbeafe"><span style="color:#93c5fd">03</span> CHECK IN</td>' +
    '</tr></table>' +
    '</td></tr>' +
    '<tr><td style="padding:28px 32px 23px"><p style="margin:0;font:400 14px/1.8 Arial,Helvetica,sans-serif;color:#334155;overflow-wrap:anywhere">' + message + '</p></td></tr>' +
    metadataHtml +
    '<tr><td style="padding:0 32px 30px">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px dashed #b8c8e8;border-radius:16px;background:#f4f7ff"><tr><td align="center" style="padding:23px 18px 25px">' +
    '<p style="margin:0 0 7px;font:700 10px Arial,Helvetica,sans-serif;letter-spacing:2px;color:#4f62a2">ENTRYGO · YOUR DIGITAL PASS</p>' +
    '<p style="margin:0 0 20px;font:700 19px/1.3 Arial,Helvetica,sans-serif;color:#1e293b;overflow-wrap:anywhere">' + identity + '</p>' +
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#2563eb" style="border-radius:10px;background:#2563eb">' +
    '<a href="' + link + '" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:15px 30px;border-radius:10px;font:700 14px Arial,Helvetica,sans-serif;text-decoration:none;color:#ffffff;background:#2563eb">View my entry pass &nbsp;→</a>' +
    '</td></tr></table>' +
    '<p style="margin:16px 0 0;font:400 11px/1.6 Arial,Helvetica,sans-serif;color:#64748b">Open the link at the venue and present your pass at check-in.<br>Private access — issued exclusively for you.</p>' +
    '</td></tr></table></td></tr>' +
    '<tr><td style="padding:19px 32px;border-top:1px solid #e5eaf1;background:#f8fafc">' +
    '<p style="margin:0;font:600 12px/1.6 Arial,Helvetica,sans-serif;color:#334155">Organized by ' + organizerName + '</p>' +
    '<p style="margin:6px 0 0;font:400 11px/1.65 Arial,Helvetica,sans-serif;color:#64748b">Keep this pass link private. If you did not register, please contact the organizer.</p>' +
    '</td></tr></table></td></tr>' +
    '<tr><td style="padding:24px 22px 0">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#172554;border-radius:16px"><tr><td align="center" style="padding:25px 16px 23px">' +
    '<p style="margin:0;font:800 19px/1.35 Arial,Helvetica,sans-serif;letter-spacing:-0.35px;color:#ffffff">EntryGo <span style="color:#93c5fd">|</span> Smarter Access. Seamless Experiences.</p>' +
    '<div style="height:2px;width:46px;background:#60a5fa;margin:18px auto"></div>' +
    '<p style="margin:0;font:500 12px/1.8 Arial,Helvetica,sans-serif;color:#dbeafe">Digital Pass System powered by <a href="https://entrygo.live" style="color:#ffffff;font-weight:700;text-decoration:none">entrygo.live</a></p>' +
    '<p style="margin:3px 0 0;font:500 12px/1.8 Arial,Helvetica,sans-serif;color:#dbeafe">Event Technology managed by <a href="https://shahdhairyah.in" style="color:#ffffff;font-weight:700;text-decoration:none">shahdhairyah.in</a></p>' +
    '</td></tr></table></td></tr>' +
    '<tr><td align="center" style="padding:17px 22px 0">' +
    '<p style="margin:0;max-width:500px;font:400 11px/1.7 Arial,Helvetica,sans-serif;color:#64748b">This is an automated registration confirmation email. Please retain it for future reference.</p>' +
    '<p style="margin:8px 0 0;font:400 10px/1.5 Arial,Helvetica,sans-serif;color:#94a3b8">Your entry pass is personal and should not be shared.</p>' +
    '</td></tr></table></td></tr></table></body></html>';
}
