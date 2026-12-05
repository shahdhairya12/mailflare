/** Build a portable hosted signature photo, without fetching or trusting arbitrary markup. */
export const SIGNATURE_MAX_LENGTH = 10_000;

function escapeMarkup(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildSignaturePhoto(url: string, alt: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || !parsed.hostname) return null;
    // Preserve encoded paths, query strings and the original public HTTPS URL.
    return `<img src="${escapeMarkup(parsed.href)}" alt="${escapeMarkup(alt.trim())}" width="96" style="display:block;width:96px;height:auto;border:0;">`;
  } catch { return null; }
}

export function appendSignaturePhoto(signature: string, image: string, html: boolean): string {
  const body = html ? signature : escapeMarkup(signature).replace(/\r\n?/g, "\n").replace(/\n/g, "<br>");
  const fragment = `<div>${image}</div>`;
  const end = /<\/body\s*>/i.exec(body);
  return end ? body.slice(0, end.index) + fragment + body.slice(end.index) : body + fragment;
}
