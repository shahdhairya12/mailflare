import QRCode from "qrcode";

/** Print one message with a signed verification QR on its final sheet. */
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
function plainText(message: PrintableEmail): string {
  if (message.text?.trim()) return message.text;
  if (!message.html) return "";
  const parsed = new DOMParser().parseFromString(message.html, "text/html");
  parsed.querySelectorAll("script, style, template, noscript, svg, iframe, object, form, input").forEach(node => node.remove());
  parsed.querySelectorAll("br").forEach(node => node.replaceWith("\n"));
  parsed.querySelectorAll("p, div, li, tr, h1, h2, h3").forEach(node => node.append("\n"));
  return (parsed.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

const stylesheet = `
  @page { size: A4; margin: 17mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #202124; background: white; font: 11pt/1.65 Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .brand { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #dadce0; padding-bottom: 18px; margin-bottom: 28px; }
  .logo { font-size: 15pt; letter-spacing: -.6px; font-weight: 700; color: #1a73e8; }
  .mark { font-size: 8pt; text-transform: uppercase; letter-spacing: 1.5px; color: #5f6368; }
  h1 { font-size: 22pt; font-weight: 600; letter-spacing: -.9px; line-height: 1.3; overflow-wrap: anywhere; margin: 0 0 25px; }
  .headers { border-bottom: 1px solid #e8eaed; padding-bottom: 21px; margin-bottom: 26px; }
  .line { display: grid; grid-template-columns: 72px minmax(0,1fr); padding: 4px 0; gap: 10px; overflow-wrap: anywhere; font-size: 10pt; }
  .key { color: #5f6368; }
  .value { color: #202124; }
  .body { min-height: 160px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 11pt; line-height: 1.75; }
  .attachments { border-top: 1px solid #e8eaed; margin-top: 28px; padding-top: 16px; font-size: 9pt; color: #5f6368; overflow-wrap: anywhere; }
  .certificate { break-before: page; page-break-before: always; min-height: 245mm; display: flex; flex-direction: column; justify-content: flex-end; }
  .verify { border-top: 2px solid #1a73e8; padding: 20px 0 0; display: flex; align-items: center; gap: 20px; }
  .qr { width: 116px; height: 116px; display: block; flex-shrink: 0; }
  .verify-title { font-size: 13pt; font-weight: 700; margin: 0; }
  .verify-desc { margin: 6px 0 0; font-size: 9pt; color: #5f6368; line-height: 1.55; }
  .verify-url { font-size: 8pt; overflow-wrap: anywhere; color: #1a73e8; margin: 8px 0 0; }
  .disclaimer { margin-top: 16px; color: #80868b; font-size: 8pt; line-height: 1.55; }
  @media screen { body { max-width: 820px; margin: 28px auto; padding: 30px; box-shadow: 0 12px 50px #0001; } .certificate { min-height: 750px; } }
`;

function element(doc: Document, tag: string, cls: string, text?: string): HTMLElement {
  const el = doc.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function addRow(doc: Document, container: HTMLElement, name: string, value: string | null | undefined) {
  if (!value?.trim()) return;
  const line = element(doc, "div", "line");
  line.append(element(doc, "span", "key", name), element(doc, "span", "value", value));
  container.append(line);
}

/**
 * The popup opens synchronously (avoids popup blockers); only authenticated
 * users can issue proofs. Do not print a false "verified" QR when issuance fails.
 */
export async function printEmail(message: PrintableEmail): Promise<boolean> {
  const popup = window.open("", "_blank");
  if (!popup) return false;
  popup.opener = null;
  const doc = popup.document;
  doc.title = message.subject?.trim() || "Email";
  doc.body.textContent = "Preparing secure print…";
  try {
    const response = await fetch(`/api/messages/${encodeURIComponent(message.messageId)}/print-verification`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" } });
    if (!response.ok) throw new Error("Unable to create email verification record");
    const data = await response.json() as { url?: string; issuedAt?: string };
    if (!data.url || !data.url.startsWith("https://") && !data.url.startsWith(window.location.origin)) throw new Error("Invalid verification URL");
    const qrData = await QRCode.toDataURL(data.url, { width: 300, margin: 1, errorCorrectionLevel: "M", color: { dark: "#172b4d", light: "#ffffff" } });
    const style = doc.createElement("style");
    style.textContent = stylesheet;
    doc.head.append(style);
    const root = doc.createElement("main");
    const brand = element(doc, "header", "brand");
    brand.append(element(doc, "span", "logo", "Mail"), element(doc, "span", "mark", "Printed correspondence"));
    root.append(brand, element(doc, "h1", "", message.subject?.trim() || "(No subject)"));
    const headers = element(doc, "section", "headers");
    addRow(doc, headers, "From", message.from);
    addRow(doc, headers, "To", message.to);
    addRow(doc, headers, "Cc", message.cc);
    addRow(doc, headers, "Bcc", message.bcc);
    if (message.date) {
      const date = new Date(message.date);
      if (!Number.isNaN(date.getTime())) addRow(doc, headers, "Date", date.toLocaleString());
    }
    root.append(headers, element(doc, "article", "body", plainText(message)));
    if (message.attachments?.length) root.append(element(doc, "div", "attachments", "Attachments: " + message.attachments.join(" · ")));
    const certificate = element(doc, "section", "certificate");
    const verification = element(doc, "div", "verify");
    const qr = doc.createElement("img");
    qr.className = "qr";
    qr.alt = "Scan to validate this print record";
    const details = element(doc, "div", "verify-details");
    details.append(
      element(doc, "h2", "verify-title", "Verify this printed email"),
      element(doc, "p", "verify-desc", "Scan the QR code to check whether this Mail-issued print record still matches the stored message."),
      element(doc, "p", "verify-url", data.url),
    );
    verification.append(qr, details);
    certificate.append(verification, element(doc, "p", "disclaimer", "Verification confirms a record issued by this Mail installation. It does not independently prove the sender’s identity, external delivery, or that a physical page has not been altered."));
    root.append(certificate);
    doc.body.replaceChildren(root);
    await new Promise<void>((resolve, reject) => {
      qr.onload = () => resolve();
      qr.onerror = () => reject(new Error("QR image unavailable"));
      qr.src = qrData;
    });
    popup.focus();
    popup.print();
    return true;
  } catch (error) {
    doc.body.textContent = error instanceof Error ? error.message : "Could not prepare print document";
    return false;
  }
}
