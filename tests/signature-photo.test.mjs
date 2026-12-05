import assert from "node:assert/strict";
import test from "node:test";
import { appendSignaturePhoto, buildSignaturePhoto, SIGNATURE_MAX_LENGTH } from "../src/lib/email/signature-photo.ts";

test("hosted photo keeps escaped HTTPS path and query, without HTML injection", () => {
  const image = buildSignaturePhoto("https://assets.example.com/passport%20(1).png?a=1&b=2", 'A" <photo>');
  assert.match(image, /src="https:\/\/assets\.example\.com\/passport%20\(1\)\.png\?a=1&amp;b=2"/);
  assert.match(image, /alt="A&quot; &lt;photo&gt;"/);
  assert.equal(SIGNATURE_MAX_LENGTH, 10000);
});
test("reject non-HTTPS URLs and URLs containing credentials", () => {
  for (const url of ["javascript:alert(1)", "http://example.com/a.png", "https://a:b@example.com/photo", "data:image/png;base64,AA", "/photo.png"]) {
    assert.equal(buildSignaturePhoto(url, ""), null);
  }
});
test("plain text stays escaped and full HTML receives image inside body", () => {
  const image = buildSignaturePhoto("https://example.com/photo.png", "");
  assert.equal(appendSignaturePhoto("A & B\n<name>", image, false), "A &amp; B<br>&lt;name&gt;<div>" + image + "</div>");
  assert.equal(appendSignaturePhoto("<html><body>Hi</body></html>", image, true), "<html><body>Hi<div>" + image + "</div></body></html>");
});
