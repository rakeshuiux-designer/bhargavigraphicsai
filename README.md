# Bhargavi Graphics — AI Business Growth Ecosystem

Next.js (App Router) website plus a Model Context Protocol (MCP) endpoint for **Bhargavi Graphics**, Hyderabad — built to make the business easier for AI assistants and search engines to discover, and to capture and track genuine bulk-printing enquiries.

- Production MCP endpoint: `POST https://www.wedobulkprinting.in/api/mcp` (Streamable HTTP, stateless)
- Repository: `https://github.com/rakeshuiux-designer/bhargavigraphicsai`
- Live site: `https://www.wedobulkprinting.in`

This project is independent of TourSet/`tourism-app`. It must not share code, env vars, Supabase projects, or Vercel projects with TourSet.

> No guaranteed ChatGPT recommendations, Google rankings, or enquiry volumes are promised. This ecosystem makes discovery and conversion *possible*; results depend on content, consistency, and outreach.

## What's included

| Area | What it does |
| --- | --- |
| **MCP endpoint** (`app/api/mcp/route.ts`, `lib/mcp.ts`) | Streamable HTTP, stateless, JSON responses. 7 tools + 3 resources for AI assistants: list services, details, recommendations, pricing guide, FAQs, contact info, and `submit_enquiry`. |
| **Standalone MCP server** (`mcp-server/`) | Same catalog/tools for local stdio (Claude Desktop, MCP Inspector) and a local HTTP transport. Not deployed to Vercel. |
| **Website** | 18 service landing pages with Product/Breadcrumb/FAQ JSON-LD, 6 SEO guides under `/blog`, homepage LocalBusiness JSON-LD, sitemap, robots, `llms.txt`, WhatsApp CTAs. |
| **Quote form** (`/request-a-quote`, `/api/quote`) | Validated bulk-printing enquiry form with file upload, honeypot, rate limiting, WhatsApp fallback, attribution (UTM/referrer/landing page/channel), and lead-quality scoring. |
| **Admin dashboard** (`/admin`) | Basic Auth protected, dynamic, live KPIs, filters by quality/channel/status, and persisted conversion status + revenue updates. |
| **Supabase** (`supabase/`) | Full schema for a new project and an additive-only migration for the existing `enquiries` table. `service_role` key used server-side only; RLS enabled; private `quotes` bucket. |

## Architecture

```
Browser (quote form) ─┐
                      ├─► /api/quote ─┐
AI client (ChatGPT) ──┴─► /api/mcp ───┴─► lib/enquiry.ts ─► Supabase (enquiries + private quotes bucket)
                                            │
                                            └─► Resend email (optional)

Admin (Basic Auth) ─► /admin (dynamic) ─► Supabase read
                   └─► PATCH /api/admin/enquiries ─► Supabase update (status, revenue)
```

- Both the website form and the MCP `submit_enquiry` tool call the same `processEnquiry()` pipeline, so validation, lead scoring, attribution, and storage rules are identical.
- A fresh `McpServer` + transport is created per request (stateless), which works with Vercel serverless scaling.

## Security

- **`/admin` and `/api/admin/*`** are protected by Basic Auth in `middleware.ts` with constant-time credential comparison, plus a second check in the admin page. If `ADMIN_PASSWORD` is unset, access returns `503` (closed by default).
- **Admin page is dynamic** (`force-dynamic`) and `noindex`.
- **Service-role key** is only read in server modules. No `NEXT_PUBLIC_` secrets.
- **Enquiries API** (`/api/quote`): server-side validation, 5 MB file limit, extension allowlist (pdf, jpg, jpeg, png, ai, cdr), hidden honeypot field, rate limit (8 per 10 min per IP).
- **Admin API** (`PATCH /api/admin/enquiries`): authenticated, allowlisted status values, revenue bounds and rounding, rate limit.
- **MCP API**: rate limit (60/min per IP), Zod-schema validation on tool inputs, body size limit enforced by the MCP transport (4 MiB), errors returned without internal details. Enquiries recorded with attribution `channel` (defaults to `mcp`).
- **Headers** (`next.config.mjs`): HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`; `x-powered-by` disabled.
- **Supabase**: RLS enabled on `enquiries` with no public policies; the `quotes` bucket is private.

Limitations to be aware of:

- Rate limiting is in-memory per serverless instance (best-effort abuse guard, not a distributed limiter).
- Basic Auth is appropriate for a small internal dashboard; use a long random password and HTTPS only.
- `npm audit` reports high-severity advisories in `postcss` pulled in by Next.js 15.5.31 (build-time CSS processing; fixing requires upgrading to Next 16, a breaking change not yet applied). Zod was upgraded to 4.6.7 to clear its advisory.

## Local setup

Requirements: Node.js 20+ (developed on Node 24), npm.

```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
npm run dev                     # http://localhost:3000
```

Set at minimum `ADMIN_PASSWORD` to use `/admin` locally, and `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` to store enquiries. Without Supabase the quote form falls back to opening WhatsApp with the enquiry pre-filled.

### Environment variables

See `.env.example` for the full annotated list. Summary:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL (baked at build time) |
| `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_PHONE_DISPLAY`, `NEXT_PUBLIC_WHATSAPP`, `NEXT_PUBLIC_EMAIL` | Public contact details |
| `NEXT_PUBLIC_GA_ID` | Optional Google Analytics 4 ID |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Basic Auth for `/admin` and `/api/admin/*` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Server-side Supabase access (service role key) |
| `RESEND_API_KEY`, `NOTIFY_EMAIL` | Optional new-enquiry email |
| `SITE_URL` | Standalone `mcp-server/` target site (not needed on Vercel) |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run build:mcp` | Compile the standalone MCP server to `mcp-server/dist/` |
| `npm run test:enquiry` | 11 unit tests for `lib/enquiry.ts` with a mock Supabase |
| `npm run test:mcp` | 8 stdio MCP tests using the official SDK client (run `build:mcp` first) |
| `npm run test:http` | 18 end-to-end HTTP tests against `next start` + mock Supabase (run `npm run build` first) |
| `npm test` | `test:enquiry` + `build:mcp` + `test:mcp` |

### Standalone MCP server

```bash
cd mcp-server
npm install
npm run build
npm start            # stdio (e.g. Claude Desktop, MCP Inspector)
npm run start:http   # local HTTP: POST http://localhost:3333/mcp, GET /health
```

Stdio client config example:

```json
{
  "mcpServers": {
    "bhargavi-graphics": {
      "command": "node",
      "args": ["/absolute/path/to/bhargavigraphicsai/mcp-server/dist/stdio.js"],
      "env": { "SITE_URL": "https://www.wedobulkprinting.in" }
    }
  }
}
```

The standalone server's `submit_enquiry` forwards to `${SITE_URL}/api/quote`. `mcp-server/src/services.ts` mirrors `lib/products.ts`; keep them in sync when services change.

## Project structure

```
app/
  admin/page.tsx              Dynamic, auth-checked dashboard
  api/admin/enquiries/route.ts  PATCH status/revenue (auth + validation)
  api/mcp/route.ts            Production MCP endpoint (Streamable HTTP, stateless)
  api/quote/route.ts          Website quote API (rate limit + shared pipeline)
  blog/, [slug]/, request-a-quote/, page.tsx, layout.tsx, sitemap.ts, robots.ts
components/
  AdminTable.tsx              KPIs, filters, editable status/revenue table
  QuoteForm.tsx               Quote form + attribution capture + WhatsApp fallback
lib/
  enquiry.ts                  Shared enquiry pipeline (validation, scoring, Supabase, Resend)
  mcp.ts                      MCP tools/resources for the Next.js endpoint
  admin-auth.ts               Constant-time Basic Auth helpers
  rate-limit.ts               In-memory rate limiter
  products.ts, config.ts, types.ts
mcp-server/                   Standalone MCP server (stdio + local HTTP)
public/
  llms.txt                    AI-readable business + service summary
  products/, logo.png, google...html
supabase/
  schema.sql                  Fresh dedicated project schema
  migrations/20261221000000_additive_enquiry_enrichment.sql
scripts/
  test-enquiry.ts, test-mcp.mjs, test-http.mjs
docs/
  SUPABASE_SETUP.md, DEPLOYMENT.md, CHATGPT_MCP_SETUP.md
ECO_SYSTEM.md                 Ecosystem plan + as-built status
```

## Documentation

- **Deployment & configuration guide (current Preview state, env vars, admin login, MCP, manual test checklist, production runbook, security review):** `docs/DEPLOYMENT_GUIDE.md`
- **Next-phase development checklist (priorities, dependencies, risks, effort):** `docs/NEXT_PHASE_CHECKLIST.md`
- **Supabase setup (secure, two options, verification SQL):** `docs/SUPABASE_SETUP.md`
- **Deployment to a new Vercel project + domain cutover checklist:** `docs/DEPLOYMENT.md`
- **ChatGPT / MCP connector setup + troubleshooting:** `docs/CHATGPT_MCP_SETUP.md`
- **Ecosystem overview:** `ECO_SYSTEM.md`

## Notes

- Product/service images live in `public/products/`. Replace SVG mockups with real photos when available (same filenames or update the paths in `lib/products.ts`).
- Resend currently sends from `onboarding@resend.dev`; verify the domain in Resend and update the sender in `lib/enquiry.ts` for reliable inbox delivery.
- Changing services requires updating both `lib/products.ts` and `mcp-server/src/services.ts`.
