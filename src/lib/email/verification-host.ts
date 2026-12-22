/**
 * Restricts the dedicated verification hostname to public print-proof checking.
 * The full Mail application remains available only from its regular hostname.
 *
 * This guard runs before DAV, websocket, application routes and static assets.
 */
export const MAIL_VERIFICATION_HOST = "verify.mail.shahdhairyah.in";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
};

function verificationLanding(): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mail print verification</title><meta name="robots" content="noindex,nofollow">
<style>*{box-sizing:border-box}body{font:16px/1.65 system-ui,-apple-system,Segoe UI,sans-serif;background:#f4f7fb;color:#172236;min-height:100vh;margin:0;display:grid;place-items:center;padding:24px}main{max-width:570px;background:white;border:1px solid #e2e8f0;border-radius:22px;padding:44px;box-shadow:0 15px 50px #0f172a0a}h1{font-size:27px;line-height:1.25;margin:12px 0}p{color:#526173}strong{color:#1d4ed8}a{color:#1d4ed8}</style></head><body><main><strong>MAIL BY SHAH DHAIRYA</strong><h1>Printed email verification</h1><p>Scan the QR code on a Mail-generated printed email to check its signed record. This website is reserved for verification only.</p><p>To read or print your messages, visit <a href="https://mail.shahdhairyah.in">mail.shahdhairyah.in</a>.</p></main></body></html>`;
  return new Response(html, { status: 200, headers: { ...NO_STORE, "Content-Type": "text/html; charset=utf-8" } });
}

export function guardPrintVerificationHost(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.hostname.toLowerCase() !== MAIL_VERIFICATION_HOST) return null;
  // Assets for the public verification page are not a Mail app navigation surface.
  const staticAsset = /^\/_next\/static\/[a-zA-Z0-9_./-]+$/.test(url.pathname) ||
    /^\/assets\/[a-zA-Z0-9_./-]+$/.test(url.pathname);
  const verificationPath = /^\/verify\/[A-Za-z0-9_.-]{12,1800}\/?$/.test(url.pathname);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { ...NO_STORE, Allow: "GET, HEAD" } });
  }
  if (url.pathname === "/" && !url.search) return verificationLanding();
  if (verificationPath || staticAsset) return null;
  return new Response("Not found", { status: 404, headers: { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" } });
}

export function hardenPrintVerificationResponse(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.delete("Set-Cookie");
  headers.set("Cache-Control", "no-store");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  headers.set("X-Content-Type-Options", "nosniff");
  const emptyBody = response.status === 204 || response.status === 205 || response.status === 304;
  return new Response(emptyBody ? null : response.body, { status: response.status, statusText: response.statusText, headers });
}
