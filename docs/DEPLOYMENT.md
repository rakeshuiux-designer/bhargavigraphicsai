# Deployment (new Vercel project, independent of TourSet)

Target: a **new** Vercel project owned by the personal account, deploying from
`https://github.com/rakeshuiux-designer/bhargavigraphicsai`.

- Do **not** reuse the TourSet Vercel project/org, its `.vercel` folder, env vars, or domain.
- Do **not** change DNS for `www.wedobulkprinting.in` until the new deployment is verified on its own URL **and** the switch is explicitly approved.
- Do **not** touch the existing `rakeshuiux-designer/bhargavigraphics` repo or the live site.

## 0. Pre-flight checklist

- [ ] `npm ci` (or `npm install`) at the repo root
- [ ] `npm run typecheck` passes
- [ ] `npm test` passes (enquiry unit tests + MCP stdio tests)
- [ ] `npm run build` passes
- [ ] `npm run test:http` passes (boots the production build against a mock Supabase)
- [ ] Supabase project ready and SQL applied (see `docs/SUPABASE_SETUP.md`)
- [ ] A long random `ADMIN_PASSWORD` generated (see below)

Generate an admin password and Basic Auth header locally:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
# Basic auth header for curl checks:  node -e "console.log(Buffer.from('admin:'+process.argv[1]).toString('base64'))" <password>
```

## 1. Environment variables for the Vercel project

Set these in Vercel → Project → Settings → Environment Variables (Production; Preview optional):

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://www.wedobulkprinting.in` for production. Inlined at build time into canonical URLs, JSON-LD, sitemap. For preview-only builds you may leave it or use the preview URL. |
| `NEXT_PUBLIC_WHATSAPP` | yes | `919441230700` |
| `NEXT_PUBLIC_PHONE` | yes | `+919441230700` |
| `NEXT_PUBLIC_PHONE_DISPLAY` | yes | `+91 94412 30700` |
| `NEXT_PUBLIC_EMAIL` | yes | `bhargavi.designprint@gmail.com` |
| `NEXT_PUBLIC_GA_ID` | no | GA4 measurement ID (`G-...`) |
| `ADMIN_USER` | yes | defaults to `admin` if unset |
| `ADMIN_PASSWORD` | yes | long random secret; `/admin` returns 503 if unset |
| `SUPABASE_URL` | yes | dedicated or approved existing Bhargavi project URL |
| `SUPABASE_SERVICE_KEY` | yes | `service_role` key — secret, server-side only |
| `RESEND_API_KEY` | no | optional email notifications |
| `NOTIFY_EMAIL` | no | recipient for notifications |
| `SITE_URL` | no | standalone `mcp-server/` only; not needed on Vercel |

Security notes:

- Only `NEXT_PUBLIC_*` values are exposed to the browser. Never prefix `SUPABASE_SERVICE_KEY`, `ADMIN_PASSWORD`, or `RESEND_API_KEY` with `NEXT_PUBLIC_`.
- `NEXT_PUBLIC_*` are baked in at **build time** — after changing one, trigger a redeploy.

## 2. Create the new Vercel project

### Option A — Vercel dashboard (recommended)

1. Sign in at <https://vercel.com> with the personal account (not the TourSet team).
2. **Add New… → Project → Import Git Repository** → `rakeshuiux-designer/bhargavigraphicsai`.
3. Project name: `bhargavigraphicsai` (or similar). Framework preset: **Next.js**. Root directory: `./`. Build command `next build`, install command `npm install` (defaults).
4. Add the environment variables above before the first deploy.
5. Deploy.

### Option B — Vercel CLI

```bash
npx vercel login          # choose the personal account, not the TourSet org
npx vercel link           # create a NEW project in the personal scope
npx vercel env add SUPABASE_URL production   # repeat for each variable
npx vercel --prod
```

Check `.vercel/project.json` after linking: the `orgId`/`projectId` must **not** match the TourSet project.

> The nested `mcp-server/` folder is a separate package with its own `package.json` and lockfile. It is used for local stdio/HTTP testing and is not deployed to Vercel; the production MCP endpoint is the Next.js route `app/api/mcp/route.ts`.

## 3. Verify the new deployment (before any DNS change)

Replace `<base>` with `https://<project>.vercel.app`:

| Check | Expected |
| --- | --- |
| `GET <base>/` | 200, Bhargavi site loads, header `x-content-type-options: nosniff`, no `x-powered-by` |
| `GET <base>/robots.txt` | `Disallow: /admin`, `Disallow: /api/` |
| `GET <base>/llms.txt` | 200, lists services + `/api/mcp` |
| `GET <base>/sitemap.xml` | includes 18 services + 6 blog posts |
| `POST <base>/api/mcp` initialize | 200 JSON, `serverInfo.name = "bhargavi-graphics"` (see `docs/CHATGPT_MCP_SETUP.md`) |
| `POST <base>/api/mcp` `tools/list` | 7 tools |
| `GET <base>/admin` (no auth) | 401 with `WWW-Authenticate: Basic` |
| `GET <base>/admin` (valid Basic auth) | 200 dashboard; shows enquiries from Supabase |
| Submit a test enquiry via `<base>/request-a-quote` | Success message; row appears in `/admin` with `channel = direct` |
| Call `submit_enquiry` via `/api/mcp` | Tool returns `received`; row appears in `/admin` with the given channel (e.g. `mcp`) |
| Update status + revenue in `/admin`, click Save | "Saved enquiry #…"; after reload values persist; KPIs update |
| `GET <base>/api/quote` | 405 (POST only) |

Quick MCP smoke check with curl:

```bash
curl -sS -X POST <base>/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

## 4. Domain switch (only after approval)

Current live site: `https://www.wedobulkprinting.in` (existing deployment/repo). Moving the domain is a production cutover.

1. Confirm in writing that:
   - the new deployment passed every check in section 3,
   - the chosen Supabase project is final and receiving enquiries,
   - the admin password works and is stored safely,
   - a rollback plan exists.
2. In the new Vercel project → **Domains**, add `www.wedobulkprinting.in` (and `wedobulkprinting.in` redirecting to `www`).
3. Vercel will show the DNS records to set. Apply them at the domain's DNS provider only when ready. Typical Vercel setup:
   - `www` → CNAME to `cname.vercel-dns.com`
   - apex `wedobulkprinting.in` → A `76.76.21.21` (or the value Vercel shows) / ALIAS
4. If the domain is currently attached to another Vercel project, remove it there only when switching (this changes live traffic).
5. Re-run the section 3 checks against `https://www.wedobulkprinting.in`.
6. **Rollback:** re-point DNS to the previous host / re-attach the domain to the old deployment. Keep the previous project intact until the new one has been stable.

Expected SEO impact: the content, routes, blog posts, redirects, sitemap and robots are preserved from the current site, plus new pages. After cutover, submit `https://www.wedobulkprinting.in/sitemap.xml` in Google Search Console and monitor coverage. No ranking outcome is guaranteed.

## 5. After go-live

- Submit the MCP endpoint to ChatGPT as a custom connector (see `docs/CHATGPT_MCP_SETUP.md`).
- Confirm `NEXT_PUBLIC_SITE_URL` is the production domain and redeploy if it changed.
- Verify a Resend notification arrives (optional); if using `onboarding@resend.dev`, expect deliverability limits until the domain is verified in Resend.
- Update the admin password if it was ever shared in plain text.
- Watch Vercel function logs for `/api/mcp` and `/api/quote` errors during the first days.
