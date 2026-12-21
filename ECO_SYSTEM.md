# Bhargavi Graphics — Business Growth Ecosystem

> **Status (21 Dec 2026):** implemented and tested locally in `bhargavigraphicsai/`.
> Not yet applied to a production database, deployed to Vercel, or connected to ChatGPT — each of those steps needs explicit approval. See `README.md` for commands and `docs/` for runbooks.

Three interconnected objectives:

1. **AI discoverability** — an MCP endpoint lets ChatGPT and other AI assistants read Bhargavi's services, MOQ/turnaround guidance, FAQs and contact details, and submit a quotation enquiry with attribution.
2. **Organic search visibility** — service landing pages, blog guides, structured data, sitemap, robots and `llms.txt`.
3. **Customer conversion** — quote form + WhatsApp fallback, attribution capture, lead scoring, and an authenticated admin dashboard that tracks status and revenue.

Nothing here guarantees ChatGPT recommendations, Google rankings, or enquiry volumes.

---

## 1. AI Discoverability (MCP)

### Production endpoint (Vercel)

- `POST https://www.wedobulkprinting.in/api/mcp` — Streamable HTTP, **stateless**, JSON responses (`app/api/mcp/route.ts` + `lib/mcp.ts`).
- A fresh `McpServer` + `WebStandardStreamableHTTPServerTransport` is created per request, so it works on serverless scaling.
- `GET`/`DELETE` return 405; `OPTIONS` handles CORS. Rate limit: 60 requests/min per IP. Body size bound: 4 MiB (MCP transport default).
- `submit_enquiry` calls the shared `processEnquiry()` pipeline directly (in-process, no HTTP hop), so validation, scoring, storage and attribution are identical to the website form.

### Tools (7)

| Tool | Purpose |
| --- | --- |
| `list_services` | All 18 printing & packaging services with MOQ, turnaround, best-for and URLs |
| `get_service_details` | Details for one service by slug, plus a WhatsApp deep link |
| `get_service_recommendations` | Maps a use case to the best-fit services |
| `get_pricing_guide` | MOQ, turnaround, payment methods, delivery area, design support |
| `get_faqs` | Common ordering questions |
| `get_contact_info` | Phone, WhatsApp, email, address, hours, service area, map, portfolio |
| `submit_enquiry` | Validated enquiry stored in Supabase with attribution (default channel `mcp`) |

### Resources (3)

- `services://catalog` — service catalog JSON
- `contact://info` — contact details JSON
- `pricing://guide` — MOQ/turnaround/payment JSON

### Server instructions

The MCP server tells assistants to never invent prices (all quotes are custom), to use the tools for lookups, and to collect and confirm the customer's name, mobile, email, products, quantity and location before calling `submit_enquiry`.

### Attribution

Every enquiry (web or MCP) can capture `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `referrer`, `landing_page` and `channel`. MCP submissions default to `mcp`; a client may pass `chatgpt` etc. Channel values are sanitised to `[a-z0-9_-]`.

### Standalone server (`mcp-server/`)

For local stdio clients (Claude Desktop, MCP Inspector) and local HTTP testing; not deployed to Vercel.

```bash
cd mcp-server && npm install && npm run build
npm start             # stdio
npm run start:http    # POST http://localhost:3333/mcp, GET /health (stateless)
```

`mcp-server/src/services.ts` mirrors `lib/products.ts`; keep both in sync.

ChatGPT connector steps: `docs/CHATGPT_MCP_SETUP.md`.

---

## 2. Organic Search Visibility (SEO)

- `app/sitemap.ts` — homepage, `/request-a-quote`, `/blog`, `/privacy`, 18 service pages and 6 blog posts.
- `app/robots.ts` — allows crawlers, disallows `/admin` and `/api/`, references the sitemap.
- Canonical URLs, Open Graph and Twitter Card metadata on pages.
- JSON-LD: `LocalBusiness` (root layout), `Product`, `BreadcrumbList` and `FAQPage` on service pages, article metadata on blog posts.
- `public/llms.txt` — plain-language summary of the business, 18 services, guides and the MCP endpoint for AI crawlers.
- Content: 18 service landing pages (`/[slug]`), 6 blog guides (`/blog/*`), each linking to its service page and the quote form.
- Search Console verification file remains at `public/googlefb857bc4b7f84560.html`.

After go-live, submit the sitemap in Google Search Console and monitor coverage. Rankings are not guaranteed.

---

## 3. Customer Conversion

### Quote form (`components/QuoteForm.tsx` → `/api/quote`)

- Required: name, mobile (10-digit Indian, normalized from +91/0 formats), email, products, quantity, location.
- Optional: company, WhatsApp, size, material, colour, finishing, notes, file (max 5 MB; pdf/jpg/jpeg/png/ai/cdr) saved to the private `quotes` bucket.
- Protections: hidden honeypot (`website`), in-memory rate limit (8 per 10 min per IP), server-side validation and length limits.
- WhatsApp fallback if the backend is not configured.
- Attribution captured from URL params/referrer on load and passed to the API.

### Lead quality scoring

- Quantity ≥ 1000 (+30) or ≥ 500 (+15)
- File attached (+20)
- Size specified (+10), material specified (+10), company name given (+10)
- Packaging/cardboard/corrugated/carton/flute/flex/banner/hoarding product (+15)
- UTM source present (+5)
- Score ≥ 70 → **high**, ≥ 40 → **medium**, else **low**

### Admin dashboard (`/admin`, `components/AdminTable.tsx`)

- Protected by Basic Auth (`middleware.ts` + page-level check), constant-time comparison, `noindex`, dynamic rendering.
- KPI cards: total enquiries, high-quality leads, via MCP/AI, converted, tracked revenue (live-updating).
- Filters by quality, channel and status; search-free simple table with customer contact links, requirement details, notes and attachment indicator.
- Conversion status (`new` / `contacted` / `quoted` / `converted` / `lost`) and revenue (₹) are editable and persisted via `PATCH /api/admin/enquiries` (authenticated, allowlisted, validated, rate limited).
- If `ADMIN_PASSWORD` is unset, `/admin` and `/api/admin/*` return 503.

### Supabase

- Full schema for a new dedicated project: `supabase/schema.sql`.
- Additive-only migration for the existing Bhargavi project: `supabase/migrations/20261221000000_additive_enquiry_enrichment.sql` (new columns only, legacy `status` preserved, one-time backfill of `conversion_status`, indexes, RLS enabled).
- RLS enabled with no public policies; `service_role` key used only in server code; `quotes` bucket private.
- Read-only audit queries and both setup paths: `docs/SUPABASE_SETUP.md`.

### Resend (optional)

`RESEND_API_KEY` + `NOTIFY_EMAIL` send a notification per enquiry; failures never block the customer. Sender is `onboarding@resend.dev` until `wedobulkprinting.in` is verified in Resend.

---

## Environment Variables

Copy `.env.example` to `.env.local` (local) or set in the Vercel project (production).

```env
# Public
NEXT_PUBLIC_SITE_URL=https://www.wedobulkprinting.in
NEXT_PUBLIC_WHATSAPP=919441230700
NEXT_PUBLIC_PHONE=+919441230700
NEXT_PUBLIC_PHONE_DISPLAY=+91 94412 30700
NEXT_PUBLIC_EMAIL=bhargavi.designprint@gmail.com
NEXT_PUBLIC_GA_ID=

# Secrets (server-side only)
ADMIN_USER=admin
ADMIN_PASSWORD=<long random password>
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
RESEND_API_KEY=
NOTIFY_EMAIL=bhargavi.designprint@gmail.com

# Standalone mcp-server only
SITE_URL=https://www.wedobulkprinting.in
```

---

## Local Development & Tests

```bash
npm install
npm run dev              # http://localhost:3000
npm run typecheck
npm test                 # 11 enquiry tests + 8 stdio MCP tests
npm run build
npm run test:http        # 18 end-to-end HTTP tests against `next start` + mock Supabase
```

See `README.md` for the full script list and `docs/DEPLOYMENT.md` for the Vercel runbook.

---

## Deployment & Rollout Order

1. **Choose Supabase project** (new dedicated recommended; existing project = additive migration with approval) and apply SQL — `docs/SUPABASE_SETUP.md`.
2. **Approve deployment**, then create a **new** Vercel project under the personal account (not TourSet) from `rakeshuiux-designer/bhargavigraphicsai`; set env vars; deploy to its `.vercel.app` URL — `docs/DEPLOYMENT.md`.
3. **Verify** the preview deployment: site, `/admin` auth + persistence, quote submission, `/api/mcp`, headers, `llms.txt`, sitemap.
4. **Approve and perform domain cutover** for `www.wedobulkprinting.in`, then re-verify; rollback is re-pointing DNS to the previous deployment.
5. **Connect ChatGPT** as a custom MCP connector — `docs/CHATGPT_MCP_SETUP.md`. Directory listing is a separate, optional review process.

## Business Growth Priorities

- Prioritise **high**-quality leads (bulk quantity, packaging categories, files, company names).
- Follow up fast — typical turnaround is ~3 days after approval; respond during business hours.
- Keep WhatsApp as the fast-response channel; every form and AI tool result links to it.
- Review `/admin` regularly to see which channel (Google, UTM campaign, MCP/AI, direct) produces real enquiries and revenue.
- Update `lib/products.ts` and `mcp-server/src/services.ts` together when services change.

## Known Follow-ups

- Upgrade Next.js 16 when ready to clear the transitive `postcss` audit advisories (breaking change; Next 15.5.31 currently).
- Verify `wedobulkprinting.in` in Resend and switch the sender from `onboarding@resend.dev`.
- Add a shared/distributed rate limiter if abuse is observed (current limiter is per-instance in memory).
- Replace SVG product mockups with real photos when available.
- Consider ChatGPT app-directory submission after the production domain is live and stable.
