# Zoho CPaaS / ZeptoMail outbound sending

Zoho CPaaS is offered on **Domains → Sending** alongside Cloudflare, Resend and Amazon SES. It is for transactional messages such as account confirmation and event registration passes, **not promotional campaigns or unsolicited bulk mail**. Incoming routing is independent and is not changed when selecting Zoho.

## Configure in the app

1. In your Zoho CPaaS account, verify the domain and required SPF/DKIM DNS records. Make sure an active Mail Agent permits sending from the desired address and the account has sufficient credits.
2. Open **Admin → Domains**, expand the domain, and choose **Zoho CPaaS (ZeptoMail)** under **Sending**.
3. In the Zoho setup panel, choose a sender mailbox address already authorized in Mail.
4. Select the Zoho region used by your Zoho account (IN, US, EU, AU, JP, CN).
5. Paste the **Agent Send Mail token**, not an unrelated Zoho OAuth or account API key. Click **Validate & connect**. This explicitly submits **one real transactional test email** to that sender address. If Zoho accepts it, the token is encrypted and stored.
6. Repeat for any other sender aliases that need Zoho delivery. Different sender addresses need their own configuration.
7. Try a single normal message before a larger transactional campaign. Provider acceptance does not guarantee final inbox delivery.

The encryption secret `ZOHO_CAMPAIGN_ENCRYPTION_KEY` must be set to at least 32 characters in the Cloudflare Worker environment. Never commit the token or encryption key to GitHub. Existing Cloudflare, Resend and Amazon SES configurations remain selectable.

## Design and limitations

- Zoho's regional HTTPS endpoint and `Zoho-enczapikey` Send Mail token are used by the server, never the browser.
- Only the primary Mail admin can add or remove encrypted Zoho credentials.
- Mailboxes and From addresses are authorized using existing account permissions.
- Ordinary outbound messages pass through Mail's existing send queue, suppression checks and audit trail.
- Recipient lists (To, CC and BCC) are submitted as one Zoho request. If delivery response is ambiguous, check Zoho's processed mail history before trying again.
- Attachments are delivered via Mail's expiring shared-file links; the Zoho adapter does not send raw attachment bytes.
- The separate CSV event confirmation module still enforces its own application-level daily safety budget and suppression rules.
- Zoho API credits and sender/domain verification are enforced by Zoho; configuring a token is not an approval for unrestricted or promotional sending.
- Zoho currently requires Cloudflare Workers and D1 in this implementation; other runtimes are not supported.

Documentation: https://www.zoho.com/cpaas/help/api/email-sending.html
