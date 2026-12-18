export const CAMPAIGN_MAX_ROWS = 10000;
export const CAMPAIGN_MAX_BYTES = 1024 * 1024;
export const CAMPAIGN_DAILY_LIMIT = 1000;
export const CAMPAIGN_FIELDS = ["name", "email", "pass_url", "event_name", "event_date", "event_time", "venue", "organizer_name"] as const;
export type CampaignField = typeof CAMPAIGN_FIELDS[number];
export type CampaignRecipient = Record<CampaignField, string>;
export const SAMPLE_CSV = "name,email,pass_url,event_name,event_date,event_time,venue,organizer_name\nSample Attendee,attendee@example.com,https://example.com/pass/sample,Tech Conference,2027-01-15,10:00 AM,Main Hall,Event Team\n";
export const DEFAULT_SUBJECT = "Your entry pass – {{event_name}}";
export const DEFAULT_BODY = "Hi {{name}},\n\nYour registration for {{event_name}} is confirmed.\n\nDate: {{event_date}}\nTime: {{event_time}}\nVenue: {{venue}}\n\nYour personal entry pass:\n{{pass_url}}\n\nPlease keep this link private and present your pass at the entrance.\n\nThank you,\n{{organizer_name}}";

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
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch] ?? ch));
export function campaignHtml(body: string, recipient: CampaignRecipient): string {
  const rendered = renderCampaignTemplate(body, recipient);
  const safe = rendered.split(recipient.pass_url).map(escapeHtml).join('<a href="' + escapeHtml(recipient.pass_url) + '" style="color:#2455bc;font-weight:600;overflow-wrap:anywhere">Open your entry pass</a>').replace(/\n/g, "<br>");
  return '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#182230;line-height:1.65"><div style="border-bottom:2px solid #2455bc;padding-bottom:16px;margin-bottom:24px;font-size:18px;font-weight:700">Event registration</div>' + safe + '<div style="border-top:1px solid #e4e7ec;margin-top:28px;padding-top:12px;font-size:12px;color:#667085">This message contains your personal event pass. Do not forward it.</div></div>';
}
