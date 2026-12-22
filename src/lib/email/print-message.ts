import QRCode from "qrcode";
import { sanitizeEmailHtml } from "@/lib/email/html";

/** Only a stored, authorized server snapshot can be printed with a verification seal. */
export type PrintableEmail = {
  messageId: string;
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

type PrintResponse = {
  url: string;
  issuedAt: string;
  print: Omit<PrintableEmail, "messageId">;
};

const styles = String.raw`
  @page { size: A4; margin: 16mm 16mm 15mm; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; color: #202124; background: #fff; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; line-height: 1.58; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { width: 100%; min-height: 252mm; display: flex; flex-direction: column; }
  .masthead { display:flex; align-items:center; gap: 13px; border-bottom: 1px solid #e5e9f0; padding-bottom: 17px; margin-bottom: 25px; }
  .brand-icon { width: 37px; height: 37px; object-fit: contain; }
  .brand-name { display: block; font-size: 13pt; font-weight: 700; line-height: 1.15; letter-spacing: -.25px; }
  .brand-subtitle { display:block; font-size: 8pt; letter-spacing: .11em; text-transform: uppercase; color: #64748b; margin-top: 3px; }
  .masthead-right { margin-left: auto; font-size: 8pt; color: #64748b; letter-spacing: .07em; text-transform: uppercase; }
  h1 { font-size: 20pt; line-height: 1.27; letter-spacing: -.65px; font-weight: 650; margin: 0 0 19px; overflow-wrap: anywhere; }
  .meta { padding: 15px 0; border-top: 1px solid #e5e9f0; border-bottom: 1px solid #e5e9f0; margin-bottom: 24px; }
  .meta-row { display: grid; grid-template-columns: 62px minmax(0,1fr); gap: 13px; padding: 3px 0; break-inside: avoid; font-size: 9.6pt; }
  .meta-label { color: #64748b; font-weight: 600; }
  .meta-value { color: #1e293b; overflow-wrap: anywhere; }
  .message-body { overflow-wrap: anywhere; font-size: 10.5pt; line-height: 1.68; }
  .message-body a { color: #155eef; text-decoration: underline; }
  .message-body img { max-width: 100% !important; height: auto !important; }
  .message-body table { max-width: 100% !important; border-collapse: collapse; }
  .message-body pre { white-space: pre-wrap; overflow-wrap: anywhere; }
  .plain-text { white-space: pre-wrap; overflow-wrap: anywhere; }
  .files { margin-top: 25px; padding: 14px 0; border-top: 1px solid #e5e9f0; color: #475569; font-size: 9pt; overflow-wrap:anywhere; }
  .files b { display: block; color: #1e293b; margin-bottom: 5px; }
  .seal { margin-top: auto; padding-top: 28px; break-inside: avoid; page-break-inside: avoid; }
  .seal-divider { height: 2px; background: #1f62db; margin-bottom: 16px; }
  .seal-content { display: grid; grid-template-columns: 102px minmax(0,1fr); gap: 17px; align-items: center; }
  .qr { display: block; width: 102px; height: 102px; object-fit: contain; }
  .seal-eyebrow { margin: 0 0 3px; color: #2563eb; font-size: 7.7pt; font-weight: bold; letter-spacing: .12em; text-transform: uppercase; }
  .seal-title { margin: 0; font-weight: 700; font-size: 12.4pt; color: #0f172a; }
  .seal-desc { margin: 5px 0; color: #475569; font-size: 8.2pt; line-height: 1.5; }
  .seal-link { margin: 6px 0 0; font-size: 7.6pt; line-height: 1.35; color: #1d4ed8; overflow-wrap: anywhere; }
  .footer { border-top: 1px solid #e5e9f0; padding-top: 10px; margin-top: 16px; display:flex; justify-content:space-between; gap: 14px; font-size: 7.3pt; color: #64748b; }
  .disclaimer { margin-top: 9px; font-size: 7.1pt; color: #64748b; line-height: 1.45; }
  @media screen {
    body { background:#f1f5f9; padding: 28px 15px; }
    .sheet { max-width: 210mm; margin: 0 auto; background: white; padding: 21mm 17mm; box-shadow: 0 15px 60px #0f172a18; }
  }
  @media print {
    .sheet { min-height: 252mm; }
    .masthead, .meta, .seal, .footer { break-inside: avoid; }
    a { text-decoration-skip-ink: auto; }
  }
`;

function node(doc: Document, tag: string, className: string, text?: string): HTMLElement {
  const item = doc.createElement(tag);
  item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}
// Workers' HTMLRewriter also declares attach(Element, ...); use the native
// Node.appendChild API so browser DOM typing and CI typechecks stay unambiguous.
function attach(parent: Node, ...children: Node[]): void {
  for (const child of children) parent.appendChild(child);
}
function row(doc: Document, parent: HTMLElement, label: string, value: string | null | undefined) {
  if (!value?.trim()) return;
  const entry = node(doc, "div", "meta-row");
  attach(entry, node(doc, "span", "meta-label", label), node(doc, "span", "meta-value", value));
  attach(parent, entry);
}
function makeBody(doc: Document, record: PrintResponse["print"]): HTMLElement {
  const article = node(doc, "article", "message-body");
  if (record.html?.trim()) {
    // Reuse the application's existing email sanitizer. Scripts, forms, remote
    // resources and unsafe attributes are not admitted to the print document.
    const sanitized = sanitizeEmailHtml(record.html);
    if (sanitized) {
      const template = document.createElement("template");
      template.innerHTML = sanitized;
      attach(article, doc.importNode(template.content, true));
      return article;
    }
  }
  attach(article, node(doc, "div", "plain-text", record.text || ""));
  return article;
}
function parseSafeVerificationUrl(value: string): string {
  const url = new URL(value);
  const current = window.location.hostname;
  const allowedHosts = new Set([current, "verify.mail.shahdhairyah.in"]);
  if (url.protocol !== "https:" && url.origin !== window.location.origin) throw new Error("Invalid verification URL");
  if (!allowedHosts.has(url.hostname) || !url.pathname.startsWith("/verify/")) throw new Error("Unexpected verification host");
  return url.href;
}
function waitForImage(img: HTMLImageElement): Promise<void> {
  if (img.complete && img.naturalWidth) return Promise.resolve();
  return new Promise((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Printable image could not load"));
  });
}
/**
 * Open immediately to avoid popup blockers; request the canonical server record,
 * generate the QR, wait for print assets, then invoke the native browser dialog.
 * The footer occupies the END of the LAST content page, not a mostly empty extra page.
 */
export async function printEmail(message: PrintableEmail): Promise<boolean> {
  const popup = window.open("", "_blank");
  if (!popup) return false;
  popup.opener = null;
  const doc = popup.document;
  doc.title = message.subject || "Mail print";
  doc.body.textContent = "Preparing your print document…";
  try {
    const response = await fetch(
      "/api/messages/" + encodeURIComponent(message.messageId) + "/print-verification",
      { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" } },
    );
    if (!response.ok) throw new Error("Print verification could not be issued. Please try again.");
    const payload = await response.json() as PrintResponse;
    if (!payload.print || typeof payload.url !== "string") throw new Error("Missing print document data");
    const verifyUrl = parseSafeVerificationUrl(payload.url);
    const qrUrl = await QRCode.toDataURL(verifyUrl, {
      width: 360, margin: 1, errorCorrectionLevel: "M",
      color: { dark: "#12223f", light: "#ffffff" },
    });
    const style = doc.createElement("style");
    style.textContent = styles;
    attach(doc.head, style);
    const sheet = node(doc, "main", "sheet");
    const masthead = node(doc, "header", "masthead");
    const logo = doc.createElement("img");
    logo.src = window.location.origin + "/mail-brand-icon.webp";
    logo.className = "brand-icon";
    logo.alt = "Mail";
    const identity = node(doc, "div", "");
    attach(identity, node(doc, "strong", "brand-name", "Mail by Shah Dhairya"), node(doc, "span", "brand-subtitle", "Correspondence record"));
    attach(masthead, logo, identity, node(doc, "span", "masthead-right", "Email print"));
    attach(sheet, masthead, node(doc, "h1", "subject", payload.print.subject?.trim() || "(No subject)"));
    const metadata = node(doc, "section", "meta");
    row(doc, metadata, "From", payload.print.from);
    row(doc, metadata, "To", payload.print.to);
    row(doc, metadata, "Cc", payload.print.cc);
    row(doc, metadata, "Bcc", payload.print.bcc);
    if (payload.print.date) {
      const date = new Date(payload.print.date);
      if (!Number.isNaN(date.getTime())) row(doc, metadata, "Date", date.toLocaleString());
    }
    attach(sheet, metadata, makeBody(doc, payload.print));
    if (payload.print.attachments?.length) {
      const files = node(doc, "section", "files");
      attach(files, node(doc, "b", "", "Attachments (" + payload.print.attachments.length + ")"),
        node(doc, "div", "", payload.print.attachments.join(" · ")));
      attach(sheet, files);
    }
    const seal = node(doc, "section", "seal");
    attach(seal, node(doc, "div", "seal-divider"));
    const sealContent = node(doc, "div", "seal-content");
    const qr = doc.createElement("img");
    qr.className = "qr";
    qr.alt = "QR code to verify this printed email";
    const text = node(doc, "div", "");
    attach(text, node(doc, "p", "seal-eyebrow", "Document verification"),
      node(doc, "h2", "seal-title", "Scan to verify this email"),
      node(doc, "p", "seal-desc", "This secure QR checks the signed record against the message stored in Mail."),
      node(doc, "p", "seal-link", verifyUrl));
    attach(sealContent, qr, text);
    attach(seal, sealContent);
    const footer = node(doc, "footer", "footer");
    attach(footer, node(doc, "span", "", "Mail by Shah Dhairya · shahdhairyah.in"),
      node(doc, "span", "", "Issued " + (payload.issuedAt ? new Date(payload.issuedAt).toLocaleString() : "")));
    attach(seal, footer,
      node(doc, "p", "disclaimer", "Verification confirms an installation-issued record, not independent proof of sender identity, delivery or the authenticity of a physical copy."));
    attach(sheet, seal);
    doc.body.replaceChildren(sheet);
    qr.src = qrUrl;
    await Promise.all([waitForImage(qr), waitForImage(logo).catch(() => { logo.remove(); })]);
    // Give the browser a frame to complete layout before invoking print.
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (popup.closed) return false;
    popup.focus();
    popup.print();
    return true;
  } catch (error) {
    if (!popup.closed) doc.body.textContent = error instanceof Error ? error.message : "Could not prepare print";
    return false;
  }
}
