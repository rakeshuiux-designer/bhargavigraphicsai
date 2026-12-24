# Production launch configuration (internal)

> Status: **prepared, not applied.** Production is untouched. No environment variables, Supabase settings or deployments were changed. Production deployment is not approved yet.

## 1. Environment variables for Production

Public values are shown; secrets are never printed here. Reuse the existing valid values from the Preview environment wherever possible.

| Name | Value / source | Who enters |
| --- | --- | --- |
| `SUPABASE_URL` | reuse existing Preview value | Copy securely (dashboard or CLI) |
| `SUPABASE_SERVICE_KEY` | reuse existing Preview Secret | Copy securely - never paste in chat |
| `ADMIN_USER` | **new** - choose a username | Owner |
| `ADMIN_PASSWORD` | **new** - strong password | Owner |
| `NEXT_PUBLIC_SITE_URL` | `https://www.wedobulkprinting.in` | Can be set from this doc |
| `NEXT_PUBLIC_WHATSAPP` | `919441230700` | Can be set from this doc |
| `NEXT_PUBLIC_PHONE` | `+919441230700` | Can be set from this doc |
| `NEXT_PUBLIC_PHONE_DISPLAY` | `+91 94412 30700` | Can be set from this doc |
| `NEXT_PUBLIC_EMAIL` | `bhargavi.designprint@gmail.com` (unchanged) | Can be set from this doc |
| `NOTIFY_EMAIL` | `bhargavi.design.print@gmail.com` | Can be set from this doc |
| `RESEND_API_KEY` | already present in Production (Secret, 19h ago) | Keep |

Notes:
- The code sends a notification email only when **both** `RESEND_API_KEY` and `NOTIFY_EMAIL` are set. The sender is currently `onboarding@resend.dev`; reliable delivery to a Gmail address needs a verified Resend domain. **[TO CONFIRM]**
- The Preview `NOTIFY_EMAIL` currently holds the old address; it should be corrected when the owner approves.
- Other Preview-only variables (SMTP_*, WHATSAPP_*, BG_DIAGNOSTIC_TOKEN) belong to other work; do not copy them.

Example commands (run by the owner, values entered at the prompt - never on the command line):

```
vercel env add ADMIN_USER --environment production
vercel env add ADMIN_PASSWORD --environment production
vercel env add NOTIFY_EMAIL --environment production
```

## 2. Supabase test enquiry (after Production config is ready and approved)

Existing project `bhargavigraphics-ai` (ref `dyxnxxnfcknhjicrybby`), `enquiries` table and private `quotes` bucket. **No schema or permission changes.**

1. Submit one clearly marked test enquiry through the deployed form: name `PRODUCTION TEST - delete me`, test mobile/email, a product, quantity 1, location Hyderabad.
2. Verify: the row exists in `enquiries`, it appears in `/admin`, and - if email notification is enabled - the alert reaches `bhargavi.design.print@gmail.com`.
3. Delete the test row and any uploaded test file from the `quotes` bucket (Supabase dashboard), then confirm the count is back to baseline.
4. Do not use a real customer's details for the test.

## 3. One-pass verification after configuration

- `vercel env ls --environment production` shows the expected names (no values).
- Production deployment (only with owner approval) serves all 38 routes, the four legal pages, 18 services, mobile layout and security headers.
- One test enquiry completes the end-to-end check above.
- Rollback: the current Production deployment stays available to promote back if needed.

## 4. Open items before launch

- Owner must choose `ADMIN_USER` and `ADMIN_PASSWORD` (enter directly in Vercel).
- Go-ahead to apply the reusable environment values.
- Resend sender domain decision.
- Production deployment approval.
- Git commit/push decision (work remains local).
