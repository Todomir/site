# Replacing the public email link on abn.ooo

**Recommendation: a short contact form.** Post it to a Pages Function at `/api/contact`, check it with Turnstile and deliver it through Cloudflare Email Service to one verified inbox. It is the only option here that publishes no address, and it fits the free plans. The cost is a small endpoint, a few secrets and a beta sending product. If that is too much upkeep, use the alias.

Neither option hides the inbox when the owner replies from it. The current address is also already in this public repository, so a form only stops further exposure.

Sources were read on 2027-01-01. Statements marked *inference* are not stated by a source.

| Option | Address exposure | Spam control | Upkeep |
| --- | --- | --- | --- |
| `mailto:` | Private address in HTML | Inbox filter only | None |
| [Cloudflare obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/) | Hidden from simple bots, revealed on click | Inbox filter only | Its decoder script conflicts with `ClientRouter` here |
| [Email Routing alias](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/) | Alias public, inbox private until a reply | Alias can be disabled | DNS and one rule |
| Form | None on the page | Turnstile, rate limit, validation | Function, secrets, DNS |

## Hosting

- A root `functions/` directory [creates routes by file path](https://developers.cloudflare.com/pages/functions/get-started/), so `functions/api/contact.ts` needs no Astro adapter (*inference*: Pages compiles it separately from `dist/`). It deploys through Git or Wrangler, but not dashboard Direct Upload.
- Only requests that invoke a Function count, against the [100,000 daily requests](https://developers.cloudflare.com/pages/functions/pricing/) on Workers Free. Static requests stay free. Pages generates `_routes.json` from `functions/`. [Check that it includes only `/api/contact`](https://developers.cloudflare.com/pages/functions/routing/#functions-invocation-routes).
- `public/_headers` [does not apply to Function responses](https://developers.cloudflare.com/pages/configuration/headers/). Set `Cache-Control: no-store` in code.
- Pages still works, but Cloudflare [directs new sites to Workers](https://developers.cloudflare.com/pages/). A form alone does not justify migrating.

## Delivery

- Pages Functions [do not support the `send_email` binding](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/). Call the [REST API](https://developers.cloudflare.com/email-service/api/send-emails/rest-api/) with a token limited to sending, or bind to a separate Worker. REST avoids a second deployment.
- Workers Free sends [only to verified destination addresses](https://developers.cloudflare.com/email-service/platform/pricing/), at no charge. That suits this form and limits what a leaked token can do. These sends [skip the daily quota](https://developers.cloudflare.com/email-service/platform/limits/), though burst limits apply. Email Sending is [in beta](https://developers.cloudflare.com/email-service/).
- Onboarding adds [MX and SPF on `cf-bounce`, a DKIM record and DMARC `p=reject`](https://developers.cloudflare.com/email-service/configuration/domains/) if no DMARC record exists. That policy affects any other service that later sends as the domain.
- **Alternative:** Resend Free allows [100 emails a day and 3,000 a month](https://resend.com/docs/knowledge-base/account-quotas-and-limits) and retains email data for 30 days. It adds a second vendor for no gain at this volume.

## Alias

- Forwarding needs a verified destination plus [root MX, SPF and DKIM records](https://developers.cloudflare.com/email-service/configuration/domains/). Senders write to the alias. Forwarding [rewrites the envelope sender and keeps `From`](https://developers.cloudflare.com/email-service/reference/postmaster/#sender-rewriting).
- A direct reply from Gmail [comes from the Gmail address](https://developers.cloudflare.com/email-service/reference/postmaster/#replies-from-forwarded-destination-mailboxes). This also applies to replies to form messages.
- Gmail can [send as another address](https://support.google.com/mail/answer/22370?hl=en), but some recipients may still see the original. Cloudflare SMTP on Workers Free [rejects unverified recipients](https://developers.cloudflare.com/email-service/api/send-emails/smtp/), so private replies need Workers Paid or another SMTP provider.

## Turnstile

- [Server validation is mandatory](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Tokens last 300 seconds and are single use, although reuse detection is eventually consistent. Check `success`, `hostname` and `action`.
- Use [Managed mode](https://developers.cloudflare.com/turnstile/concepts/widget/), which shows a checkbox only when needed. Invisible mode requires a link to Cloudflare's privacy addendum.
- Free includes [20 widgets, 10 hostnames each and unlimited challenges](https://developers.cloudflare.com/turnstile/plans/).
- Load `api.js?render=explicit` [directly from Cloudflare](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/). Render on `astro:page-load`, call `turnstile.remove()` on `astro:before-swap` and `reset()` after a failed submission. Bundled Astro scripts [run only once](https://docs.astro.build/en/guides/view-transitions/#script-re-execution), so bind through those events. `ClientRouter` also [handles form submissions](https://docs.astro.build/en/guides/view-transitions/#transitions-with-forms), so intercept the submit or add `data-astro-reload`.
- Set the widget language from the page locale. Skip [pre-clearance](https://developers.cloudflare.com/cloudflare-challenges/concepts/clearance/), which is for WAF challenges.

## Abuse controls

1. Accept only `POST`, and require [`Origin`](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) to equal the production origin. Scripts can forge it, so it supplements Turnstile.
2. Add the one free [rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/) on the path: per IP, with a 10-second window and 10-second block. Counts are approximate. The Workers rate limit binding is [unavailable in Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/). *Inference:* zone rules miss the `pages.dev` hostname, so the Function must reject it.
3. Cap the body at 16 KB, name at 100 characters, email at 254 and message at 5,000 (suggested values). Add a honeypot hidden from assistive technology and the tab order.
4. Fix `to`, `from` and `subject` on the server. Put a validated visitor address only in [`reply_to`](https://developers.cloudflare.com/email-service/reference/headers/). Reject CR and LF, which [header fields must not contain](https://www.rfc-editor.org/rfc/rfc5322#section-2.2). Send plain text, which avoids HTML escaping.
5. Store the sending token, Turnstile secret and destination address as [encrypted Pages secrets](https://developers.cloudflare.com/pages/functions/bindings/#secrets), never in Wrangler configuration. Omit them from previews.

## Privacy

The form handles a name, email address, message and IP address. Turnstile also processes [the TLS fingerprint and user agent](https://www.cloudflare.com/turnstile-privacy-policy/), with the site owner as controller for bot protection.

Keep no database and log only error codes. Turn off [Email preview](https://developers.cloudflare.com/email-service/configuration/domains/#email-preview): it is on by default for new sending domains and stores messages for about seven days. Add a short notice in both languages and delete old messages from the inbox.

## Not verified

- No form, token scope or delivery was tested, including inbox placement.
- Turnstile's accessibility level: the [plans page](https://developers.cloudflare.com/turnstile/plans/) says WCAG 2.2 AAA, while the [overview](https://developers.cloudflare.com/turnstile/) says AA.
- How long activity-log metadata is kept, and whether LGPD or GDPR requires more than the notice above.
