/**
 * Safe, standalone print view for a single email.
 * All untrusted email content is inserted with textContent, never innerHTML.
 */
export type PrintableEmail = {
  subject?: string | null;
  from: string;
  to?: string | null;
  cc?: string | null;
  bcc?: string | null;
  date?: string | Date | null;
  text?: string | null;
  html?: string | null;
  attachments?: string[];
};

function plainText(message: PrintableEmail): string {
  if (message.text?.trim()) return message.text;
  if (!message.html) return "";
  // Parse only for text extraction. Never mount the untrusted HTML document.
  const parsed = new DOMParser().parseFromString(message.html, "text/html");
  parsed.querySelectorAll("script, style, template, noscript, svg, iframe, object").forEach((node) => node.remove());
  parsed.querySelectorAll("br").forEach((node) => node.replaceWith("\n"));
  parsed.querySelectorAll("p, div, li, tr, h1, h2, h3").forEach((node) => node.append("\n"));
  return (parsed.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

/** Opens a print-ready document from a user-initiated click. */
export function printEmail(message: PrintableEmail): boolean {
  const popup = window.open("", "_blank");
  if (!popup) return false;
  popup.opener = null;
  const doc = popup.document;
  doc.title = message.subject?.trim() || "Email";
  const style = doc.createElement("style");
  style.textContent = `@page { size: auto; margin: 18mm; }
    body { color: #17212f; font: 12pt/1.55 Arial, Helvetica, sans-serif; margin: 0; }
    h1 { font-size: 20pt; line-height: 1.3; margin: 0 0 18px; overflow-wrap: anywhere; }
    .headers { border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 12px 0; margin-bottom: 25px; }
    .line { display: grid; grid-template-columns: 68px 1fr; gap: 12px; padding: 3px 0; overflow-wrap: anywhere; }
    .key { color: #64748b; font-weight: bold; }
    .body { white-space: pre-wrap; overflow-wrap: anywhere; }
    @media print { .body { orphans: 3; widows: 3; } }`;
  const heading = doc.createElement("h1");
  heading.textContent = message.subject?.trim() || "(No subject)";
  const header = doc.createElement("div");
  header.className = "headers";
  const addRow = (key: string, value: string | null | undefined) => {
    if (!value?.trim()) return;
    const line = doc.createElement("div");
    line.className = "line";
    const label = doc.createElement("span");
    label.className = "key";
    label.textContent = key;
    const val = doc.createElement("span");
    val.textContent = value;
    line.append(label, val);
    header.append(line);
  };
  addRow("From", message.from);
  addRow("To", message.to);
  addRow("Cc", message.cc);
  addRow("Bcc", message.bcc);
  if (message.date) {
    const date = new Date(message.date);
    if (!Number.isNaN(date.getTime())) addRow("Date", date.toLocaleString());
  }
  if (message.attachments?.length) addRow("Files", message.attachments.join(", "));
  const body = doc.createElement("div");
  body.className = "body";
  body.textContent = plainText(message);
  doc.head.append(style);
  doc.body.replaceChildren(heading, header, body);
  popup.focus();
  popup.print();
  return true;
}
