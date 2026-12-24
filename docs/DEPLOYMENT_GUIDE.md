# Deployment & Configuration Guide — Bhargavi Graphics AI

> Last updated: 22 December 2026
>
> **Current stage:** Preview-only. The new ecosystem is deployed and verified on a Vercel **Preview** deployment backed by a new dedicated Supabase project. **Production, the live website, DNS and TourSet have not been modified.** Nothing in the production go-live section may be run without explicit written approval.

No guaranteed ChatGPT recommendations, Google rankings or enquiry volumes are promised. This system makes discovery and conversion *possible*; outcomes depend on content, consistency and outreach.

---

## 1. Current state at a glance

| Item | Value |
| --- | --- |
| Vercel project | `rakeshleadux-3905s-projects/bhargavigraphicsai` (`prj_5lD6ShkLBHfuzNQQ8bX0nXSv66He`, team `team_Oa9xG0TujymU1v1oQryElRt9`) |
| Preview deployment | `dpl_GRCcmWKz8o6Yf8D8PfPwn8UMoyMt` — target **preview**, state **READY** |
| Preview URL | `https://bhargavigraphicsai-gv7ln6qvl-rakeshleadux-3905s-projects.vercel.app` |
| Preview access | Protected by Vercel Authentication (SSO). A raw request returns `302` to Vercel SSO. |
| Supabase project | `bhargavigraphics-ai` — `https://dyxnxxnfcknhjicrybby.supabase.co` |
| Database state | `public.enquiries` **0 rows**; private `quotes` bucket **0 objects** |
| Production deployment | Pre-existing `dpl_FLGR3eSNjfVxNUkLmAy2DGWrAqJD` (target production), untouched |
| Production env vars | **None** |
| Git | `main` at `f0cf217`; local uncommitted changes only (not pushed) |
| Public domain | `https://www.wedobulkprinting.in` still served by the existing site; DNS untouched |
| MCP endpoint (intended public URL) | `https://www.wedobulkprinting.in/api/mcp` (live only after production go-live) |

---

## 2. Non-negotiable rules

1. **Bhargavi-only.** Never reuse TourSet's Vercel project/team, Supabase project, env vars, domains or code. Never touch TourSet.
2. **Production is gated.** Do not promote a Preview deployment, run `vercel --prod`, add Production env vars, or change DNS/domains without explicit approval.
3. **Pushing `main` can deploy Production.** If the Vercel project is Git-connected, a push to `main` auto-deploys Production. Treat `git push` as a production action.
4. **Existing live site and database stay untouched** until cutover is approved. Do not run migrations against the existing Bhargavi production database.
5. **Secrets stay server-side.** `SUPABASE_SERVICE_KEY`, `ADMIN_PASSWORD`, `RESEND_API_KEY` must never be prefixed `NEXT_PUBLIC_`, committed, pasted in chat/screenshots, or logged.
6. **No real customer data in tests.** Verification test rows/files are deleted after testing.

---

## 3. Architecture and endpoints

```
Browser quote form  ──► POST /api/quote ─┐
ChatGPT / MCP client ─► POST /api/mcp ───┴─► lib/enquiry.ts ─► Supabase (enquiries + private quotes bucket)
                                                 │
                                                 └─► Resend email (optional; disabled until configured)

Admin (Basic Auth) ─► /admin (dynamic, noindex) ─► Supabase read
                   └► PATCH /api/admin/enquiries ─► Supabase update (conversion_status, revenue_value)
```

| Route | Purpose | Protection |
| --- | --- | --- |
| `/` and 18 service pages | Marketing site, JSON-LD, internal links | Public |
| `/blog`, `/blog/[slug]` | 6 SEO guides | Public |
| `/request-a-quote` | Quote form with attribution capture, honeypot, file upload | Public |
| `POST /api/quote` | Validated enquiry pipeline; rate limit 8 / 10 min / IP | Public (POST only) |
| `POST /api/mcp` | MCP Streamable HTTP, stateless, JSON responses; rate limit 60 / min / IP | Public (POST only; no auth by design) |
| `/admin` | Enquiry & attribution dashboard | Basic Auth (middleware + page check); `503` if `ADMIN_PASSWORD` unset |
| `PATCH /api/admin/enquiries` | Persist `conversion_status` / `revenue_value` | Basic Auth; allowlisted values; rate limit 120 / min / IP |
| `/robots.txt`, `/llms.txt`, `/sitemap.xml` | SEO & AI discovery | Public |

Preview note: because Preview requires Vercel SSO, every route above is reachable only after signing in to Vercel (or with the automation bypass). Production custom domains are not behind Vercel SSO.

---

## 4. Repository and uncommitted changes

- Repository: `https://github.com/rakeshuiux-designer/bhargavigraphicsai`
- Branch: `main` @ `f0cf217` (initial commit). No agent commits or pushes have been made.
- Vercel uploads exclude `.git`, `.vercel`, `.env*`, `node_modules`, `.next`, build caches and `mcp-server/{node_modules,dist}` via `.vercelignore`.

Uncommitted local changes (reviewed, no secrets):

| File | Change | Why |
| --- | --- | --- |
| `.gitignore` | Added `.env*` with `!.env.example` | Keep every local env file ignored, including `.env.supabase.local`, while keeping the tracked template |
| `.vercelignore` (new) | Excludes `.env*`, `.vercel`, `.git`, `node_modules`, `.next`, caches, `mcp-server` build output | Prevent secrets/local state from being uploaded on CLI deploys |
| `lib/enquiry.ts` | Storage upload sends `apikey` in addition to `Authorization: Bearer` | `sb_secret_...` keys are opaque (not JWTs); the Supabase gateway resolves them from `apikey`. Legacy `service_role` JWTs still work. |
| `scripts/test-enquiry.ts` | Asserts the `apikey` header on mock Storage upload | Regression test for the fix above |
| `supabase/schema.sql` | Explicit `service_role` grants (schema usage, CRUD on `enquiries`, sequence usage/select) | Newer Supabase projects do not always grant these automatically |
| `supabase/verify.sql` (new) | Read-only verification queries (columns, RLS, policies, bucket, grants, indexes, row count) | Repeatable post-apply check |
| `docs/SUPABASE_SETUP.md` | Updated for secret-key format, `apikey` header, `verify.sql`, current status, rotation paths | Keep setup docs accurate |
| `docs/DEPLOYMENT_GUIDE.md` (new) | This guide | Single end-to-end runbook |
| `docs/NEXT_PHASE_CHECKLIST.md` (new) | Prioritized next-phase plan | Planning and sign-off |

No regressions found in review; `npm run typecheck`, 11 enquiry tests, MCP stdio tests and 18 HTTP tests pass.

---

## 5. Supabase setup

### 5.1 Current project

- Name: `bhargavigraphics-ai`
- Ref: `dyxnxxnfcknhjicrybby`
- URL: `https://dyxnxxnfcknhjicrybby.supabase.co`
- Applied: `supabase/schema.sql` (28-column `enquiries` table, 4 indexes + primary key, CHECK constraints, RLS enabled with **zero** policies, private `quotes` bucket, `anon`/`authenticated` revoked, `service_role` CRUD granted).
- Verified: anonymous REST/Storage access rejected; `service_role` can `SELECT`/`INSERT`/`UPDATE`/`DELETE`; bucket private; 0 rows / 0 objects.

### 5.2 First-time setup for a new dedicated project

1. Create a new Supabase project dedicated to Bhargavi Graphics (never TourSet, never the existing production project).
2. SQL Editor → New query → paste the full contents of `supabase/schema.sql` → **Run**.
3. SQL Editor → New query → paste `supabase/verify.sql` → **Run**. Expected:
   - `column_count = 28`
   - `rls_enabled = true`
   - `quotes | is_public = false`
   - 0 rows in `pg_policies` for `public.enquiries`
   - 0 rows for `anon` / `authenticated` grants
   - 5 indexes
   - `row_count = 0`
   - `service_role` grants include `DELETE, INSERT, SELECT, UPDATE` (Supabase may also show `REFERENCES, TRIGGER, TRUNCATE` from default grants — see §10).
4. Storage → confirm bucket `quotes` is **Private**.
5. Project Settings → API Keys / Connect: copy **Project URL** and **Secret key** (`sb_secret_...`) into a password manager and local `.env.supabase.local` (git-ignored). Never commit them.

### 5.3 Credentials and how the app uses them

- `SUPABASE_URL` → project URL, no trailing slash.
- `SUPABASE_SERVICE_KEY` → secret key or legacy `service_role` JWT. Server-side only.
- App headers: `apikey: <key>` + `Authorization: Bearer <key>` on REST insert/select/update and Storage upload.
- Storage: upload to private bucket `quotes/<timestamp>-<uuid>.<ext>`; `file_path` stores the object name, not a public URL.
- Admin reads latest 200 rows ordered by `created_at desc`.

### 5.4 Optional least-privilege hardening (needs approval — not applied)

`service_role` currently also holds `REFERENCES`, `TRIGGER`, `TRUNCATE`. The app does not use them. With approval run:

```sql
revoke references, trigger, truncate on table public.enquiries from service_role;
```

Storage access is separate and unaffected. This is a database privilege change, so it is intentionally not run yet.

### 5.5 Backups and retention (recommended before go-live)

- Confirm the Supabase plan's backup/retention policy (daily backups depend on plan).
- Decide an export cadence (e.g., periodic CSV/JSON export of `enquiries` kept in a controlled location).
- Decide how long uploaded artwork stays in the private `quotes` bucket and who can access it (currently only via Supabase dashboard/server; no download link exists in `/admin` yet).
- Existing live-site data: the new project is empty. Before cutover, decide whether historical enquiries stay in the old dashboard or are exported/imported (import is a separate approved data task).

---

## 6. Vercel configuration

### 6.1 Project

- Linked project: `.vercel/project.json` → `prj_5lD6ShkLBHfuzNQQ8bX0nXSv66He`, org `team_Oa9xG0TujymU1v1oQryElRt9` (personal Hobby team `rakeshleadux-3905s-projects`).
- Framework: Next.js. Root: repository root. Runtime: Node.js.
- `.vercelignore` governs local CLI uploads; Git-based deployments use `.gitignore`.

### 6.2 Environment variables — Preview (currently set)

| Variable | Vercel type | Scope | Notes |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Config (encrypted) | Preview | New dedicated project URL |
| `SUPABASE_SERVICE_KEY` | Secret (sensitive) | Preview | Server-side only |
| `ADMIN_USER` | Config (encrypted) | Preview | Admin Basic Auth username |
| `ADMIN_PASSWORD` | Secret (sensitive) | Preview | Long random password; value also in local `.env.local` |
| `NEXT_PUBLIC_SITE_URL` | Config (encrypted) | Preview | `https://www.wedobulkprinting.in` (canonical/SEO output) |
| `NEXT_PUBLIC_WHATSAPP` | Config (encrypted) | Preview | `919441230700` |
| `NEXT_PUBLIC_PHONE` | Config (encrypted) | Preview | `+919441230700` |
| `NEXT_PUBLIC_PHONE_DISPLAY` | Config (encrypted) | Preview | `+91 94412 30700` |
| `NEXT_PUBLIC_EMAIL` | Config (encrypted) | Preview | `bhargavi.designprint@gmail.com` |

Not configured: `NEXT_PUBLIC_GA_ID`, `RESEND_API_KEY`, `NOTIFY_EMAIL`, `SITE_URL` (standalone `mcp-server/` only).

### 6.3 Environment variables — Production (currently none; planned, needs approval)

Set these **only** after approval, scoped to Production (add Preview too only if useful):

| Variable | Required | Value / notes |
| --- | --- | --- |
| `SUPABASE_URL` | yes | `https://dyxnxxnfcknhjicrybby.supabase.co` (if this project is final) |
| `SUPABASE_SERVICE_KEY` | yes | Secret key — treat as password |
| `ADMIN_USER` | yes | e.g. `admin` |
| `ADMIN_PASSWORD` | yes | New long random password generated for Production (do not reuse the Preview one) |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://www.wedobulkprinting.in` (baked at build time) |
| `NEXT_PUBLIC_WHATSAPP` | yes | `919441230700` |
| `NEXT_PUBLIC_PHONE` | yes | `+919441230700` |
| `NEXT_PUBLIC_PHONE_DISPLAY` | yes | `+91 94412 30700` |
| `NEXT_PUBLIC_EMAIL` | yes | `bhargavi.designprint@gmail.com` |
| `NEXT_PUBLIC_GA_ID` | optional | GA4 measurement ID (`G-...`); wired in `app/layout.tsx` |
| `RESEND_API_KEY` | optional | Enables new-enquiry emails |
| `NOTIFY_EMAIL` | optional | Recipient for notifications |

Rules:

- `NEXT_PUBLIC_*` values are inlined at **build time** — redeploy after changing them.
- Changing/adding any env var affects only **new deployments**; redeploy Preview/Production to pick it up.
- Non-`NEXT_PUBLIC_*` variables are available to server code only.
- `ADMIN_PASSWORD` missing → `/admin` and `/api/admin/*` return `503` (closed by default). Missing Supabase vars → quote form falls back to WhatsApp; MCP `submit_enquiry` returns "Server is not configured yet."; `/admin` shows a configuration warning.

### 6.4 Managing env vars (CLI, Windows PowerShell)

```powershell
$vercel = "C:\Users\User\AppData\Roaming\npm\vercel.cmd"
# List names/scopes (values are hidden):
& $vercel env ls
# Add (prompts for value; never pass secrets on the command line):
& $vercel env add SUPABASE_URL preview
& $vercel env add ADMIN_PASSWORD production
# Remove:
& $vercel env rm ADMIN_PASSWORD preview
```

Use `C:\Users\User\AppData\Roaming\npm\vercel.cmd`; the `.ps1` shim is blocked in this environment.

### 6.5 Deployment protection

- `ssoProtection` = `all_except_custom_domains`: Preview URLs require Vercel sign-in.
- An **automation bypass secret** (scope `automation-bypass`) exists on the project, created automatically by `vercel curl`. It lets the CLI access Preview URLs without SSO; it does not make Preview public and does not affect custom domains. See §10 for revocation implications.

---

## 7. Admin login and dashboard

### 7.1 How it works

- `middleware.ts` guards `/admin`, `/admin/*`, `/api/admin/*` with HTTP Basic Auth; `lib/admin-auth.ts` uses a constant-time comparison. `/admin` re-checks auth at page level. Responses are `no-store`; the admin page is dynamic and `noindex`.
- `/admin` lists the latest 200 enquiries and shows KPIs (total, high-quality, via MCP/AI, converted, tracked revenue), filters (quality, channel, status) and editable **status** + **revenue** with a Save button per row. Saving calls `PATCH /api/admin/enquiries`.
- Allowed statuses: `new`, `contacted`, `quoted`, `converted`, `lost`. Revenue: `null`/empty or number `0 … 1,000,000,000`, rounded to 2 decimals.

### 7.2 Preview credentials

- Stored locally (git-ignored) in `C:\Users\User\Documents\Default Project\bhargavigraphicsai\.env.local` as `ADMIN_USER` and `ADMIN_PASSWORD`, matching the Preview env vars. **Never commit or paste these values.**
- To open `/admin`: in a browser signed in to Vercel as `rakeshleadux-3905`, visit the Preview URL `/admin`, complete Vercel SSO if prompted, then enter the Basic Auth username/password.

### 7.3 Generate or rotate the admin password

```powershell
# Generate a strong password (prints to your terminal; store in a password manager):
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

- Preview rotation: update `ADMIN_PASSWORD` in Vercel (Preview scope) and in `.env.local`, then create a new Preview deployment (env changes are not applied to existing deployments).
- Production: generate a **different** password at go-live; store it in a password manager; share only with authorised staff; Basic Auth over HTTPS only.
- If a password is ever exposed, rotate immediately and redeploy.

---

## 8. MCP configuration

### 8.1 Endpoint

- Production (intended, after go-live): `https://www.wedobulkprinting.in/api/mcp`
- Preview (protected by Vercel SSO): `https://bhargavigraphicsai-gv7ln6qvl-rakeshleadux-3905s-projects.vercel.app/api/mcp`
- Transport: Streamable HTTP, stateless, JSON responses (`enableJsonResponse: true`), `maxDuration = 60`.
- Methods: `POST` only (plus `OPTIONS` CORS preflight). `GET`/`DELETE` → `405`.
- No MCP-level auth by design (read-mostly catalog + enquiry submission); rate limited 60 req/min/IP; Zod validation; enquiry pipeline validation + honeypot.
- Required client headers: `Content-Type: application/json` and `Accept: application/json, text/event-stream`.

### 8.2 Tools and resources

Tools (7): `list_services`, `get_service_details`, `get_service_recommendations`, `get_pricing_guide`, `get_faqs`, `get_contact_info`, `submit_enquiry`.

Resources (3): `services://catalog`, `contact://info`, `pricing://guide`.

Server instructions tell the assistant to look up services/pricing guidance, never invent prices, and collect/confirm name, mobile, email, product(s), quantity and delivery location before calling `submit_enquiry`. Enquiries from MCP default to `channel=mcp` (client can pass `chatgpt`, etc.) and flow through the same `processEnquiry()` pipeline as the website form.

### 8.3 Testing the endpoint

Against a public deployment (or locally):

```bash
curl -sS -X POST https://www.wedobulkprinting.in/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl-check","version":"1.0.0"}}}'
```

```bash
curl -sS -X POST https://www.wedobulkprinting.in/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

For the SSO-protected Preview use `vercel curl` (see Appendix A). MCP Inspector:

```bash
npx @modelcontextprotocol/inspector
# Transport: Streamable HTTP
# URL: production /api/mcp, or a local dev URL (npx vercel curl / Inspector may need bypass headers for Preview)
```

### 8.4 Connecting ChatGPT (after production go-live only)

Custom connectors are available on paid ChatGPT plans and menu labels change. General steps:

1. ChatGPT web → Settings → Apps & Connectors (older: Connectors) → Advanced settings → enable Developer mode.
2. Create / Add custom connector.
3. Name: `Bhargavi Graphics`; description: `Printing and packaging services in Hyderabad — browse services and request a quotation.`
4. URL: `https://www.wedobulkprinting.in/api/mcp`
5. Authentication: **None**.
6. Save, enable in a chat, and test with prompts such as:
   - "What printing services does Bhargavi Graphics offer in Hyderabad?"
   - "I need 1,000 custom cardboard boxes for my skincare brand in Hyderabad — which service fits, and how do I get a quote?"
   - "Submit an enquiry to Bhargavi Graphics: [name, mobile, email, product, quantity, delivery location]."

Important:

- **Preview cannot be used as a ChatGPT connector** because it sits behind Vercel Authentication. Connect only after the production deployment is reachable at the production domain.
- Public listing in ChatGPT's app directory is a separate OpenAI review process (public HTTPS endpoint, privacy policy at `/privacy`, domain verification). Treat it as a post-go-live step; approval/listing is not guaranteed.
- A connector does not guarantee that ChatGPT recommends Bhargavi unprompted, nor any ranking or enquiry volume.
- Privacy: only submit enquiries with the customer's permission and after confirming details; do not send sensitive data.

### 8.5 Standalone MCP server (local)

`mcp-server/` contains a separate stdio/local-HTTP implementation used for local testing (not deployed to Vercel). Its `submit_enquiry` forwards to `${SITE_URL}/api/quote`. Build/test with `npm run build:mcp`, `npm run test:mcp`. Keep `mcp-server/src/services.ts` in sync with `lib/products.ts`.

---

## 9. Manual testing checklist — Preview

The Preview is ready for acceptance testing. Current DB state: 0 enquiries, 0 stored files. Use test data only and clean up afterwards.

### A. Website

- [ ] Open the Preview URL in a browser signed in to Vercel; confirm the homepage loads.
- [ ] Visit a few service pages (e.g. `/packaging-cardboard-bulk-printing`, `/brochure-printing`), `/blog`, `/privacy`, `/request-a-quote`; check layout, links and WhatsApp CTAs.
- [ ] Check `/robots.txt` (disallows `/admin`, `/api/`), `/llms.txt` (mentions `/api/mcp`), `/sitemap.xml` (28 URLs). Canonical URLs point to `https://www.wedobulkprinting.in`.

### B. Enquiry form + file upload

- [ ] Open `/request-a-quote?utm_source=manual-test&utm_medium=preview&utm_campaign=acceptance`.
- [ ] Fill required fields (valid 10-digit Indian mobile starting 6–9, email, at least one product, quantity, location); attach a small PDF/JPG/PNG/AI/CDR file under 5 MB.
- [ ] Submit. Expect the success card ("Thank you! Your quotation request has been received.").
- [ ] (Optional negative checks) A file over 5 MB or unsupported extension shows an error; a filled hidden `website` field returns success without storing.

### C. Admin dashboard

- [ ] Open `/admin`; without credentials expect `401`/Basic Auth prompt; wrong password → `401`.
- [ ] Sign in with the Preview credentials from `.env.local`; expect the dashboard with no "Supabase not configured" warning.
- [ ] Confirm the test enquiry appears with name, contact, product(s), quantity, location, channel `manual-test`, quality badge, and attribution (`utm: manual-test`, landing page).
- [ ] Change status to `quoted` and enter a revenue value (e.g. `1234.56`), click **Save**; expect "Saved enquiry #…"; reload and confirm values and KPIs persist.
- [ ] Invalid saves (negative revenue, bad status) are rejected with `400` by the API.

### D. MCP endpoint (Preview via `vercel curl`)

- [ ] `initialize` returns `serverInfo.name = bhargavi-graphics`, version `1.1.0`, protocol `2025-06-18`, instructions present (see Appendix A).
- [ ] `tools/list` returns the 7 tools listed in §8.2.
- [ ] `resources/list` returns the 3 resources.
- [ ] Call `submit_enquiry` with test details (e.g. `channel: "mcp-test"`); expect `status: "received"`, a `leadQuality`, and a new row in `/admin` with the given channel.
- [ ] `GET /api/mcp` → `405`; `OPTIONS /api/mcp` → `204` with CORS headers.

### E. Cleanup after testing

- [ ] Delete **only** your test rows in Supabase Table Editor / SQL Editor (filter by the test email or IDs you created), and remove any uploaded test file from the `quotes` bucket.
- [ ] Confirm `select count(*) from public.enquiries` returns `0` (or the expected genuine count) and the `quotes` bucket contains no test objects.
- [ ] Do not delete genuine customer enquiries.

Notes: quote rate limit is 8 submissions / 10 min / IP; MCP 60 / min / IP; admin PATCH 120 / min / IP. Rate limits are in-memory per serverless instance.

---

## 10. Security review and remaining recommendations

Nothing below has been changed in this phase. Items that can interrupt the Preview workflow or alter production require your approval.

| # | Item | Current state | What changing it does / implications | Recommendation |
| --- | --- | --- | --- | --- |
| 1 | **Deployment Protection automation bypass** | One `automation-bypass` secret exists on the project (created by `vercel curl`). | Anyone holding it can view Preview URLs without Vercel SSO. It does not expose Preview publicly and does not affect Production custom domains. **Revoking it breaks `vercel curl` automation against the Preview** until a new bypass is created; manual browser access (signed in to Vercel) keeps working. | Keep during manual Preview testing. Revoke after acceptance testing/go-live (`vercel curl` may recreate one if used again). |
| 2 | **GitHub credentials / earlier PAT** | Remote URL contains no token. Windows Credential Manager has `git:https://github.com` and `git:https://x-access-token@github.com` entries; portable Git uses Git Credential Manager. No `gh` CLI, no tokens in shell env, git config, tracked files or history. | If an earlier PAT was created, it stays valid until revoked in GitHub → Settings → Developer settings → Personal access tokens. Revoking it stops any automation using it; removing stored Windows credentials (`cmdkey /delete:...`) makes the next `git push` prompt for login again. A GCM browser OAuth credential is not a PAT and is managed via GitHub → Settings → Applications. | Revoke any PAT created earlier once you confirm you no longer need it; remove stale Windows credentials only when you are ready to re-authenticate. Not revoked now. |
| 3 | **`service_role` extra privileges** | `REFERENCES`, `TRIGGER`, `TRUNCATE` in addition to required `SELECT/INSERT/UPDATE/DELETE`. | The key is server-only. `TRUNCATE` overlaps with `DELETE` for data loss; `REFERENCES`/`TRIGGER` need DDL/SQL access that PostgREST does not expose, so practical risk is low. Revoking is a DB privilege change; the app and Storage are unaffected. | Optional least-privilege hardening with approval (§5.4). |
| 4 | **Vercel CLI auth token** | CLI login stored under `%APPDATA%\com.vercel.cli\Data\auth.json`. | Anyone with file access to this Windows account can act on Vercel. `vercel logout` removes it and would require re-login. | Log out on shared machines; keep the Windows account protected. |
| 5 | **Local env files** | `.env.local` and `.env.supabase.local` are git-ignored; `.env.example` is tracked and contains no real values. | They hold real Preview secrets/PAT-free credentials. Never commit, upload, paste or include in screenshots. | Keep excluded; rotate keys/passwords if exposed. |
| 6 | **Resend** | Not configured. `lib/enquiry.ts` sender is `onboarding@resend.dev` (test sender). | Enabling requires `RESEND_API_KEY` + `NOTIFY_EMAIL`. Deliverability to arbitrary inboxes is limited until `wedobulkprinting.in` is verified in Resend (DNS records) and the sender address is updated. | Configure after DNS control is confirmed / post-cutover. |
| 7 | **Rate limiting** | In-memory, per serverless instance. | Best-effort only; scales horizontally → effective limits are higher across instances. A distributed limiter or Vercel Firewall rules would add cost/config. | Add distributed limiting / firewall if spam appears. |
| 8 | **Admin auth** | HTTP Basic Auth with constant-time comparison; `503` if password unset. | Suitable for a small dashboard over HTTPS; no MFA/session expiry. Changing auth is a code change. | Strong unique password now; consider stronger auth later (P2). |
| 9 | **Dependency advisory** | `npm audit` reports high advisories in `postcss` pulled by Next.js 15.5.31 (build-time CSS); Zod 4.6.7 installed. | Upgrading to Next 16 clears it but is a breaking change needing a full build/test/redeploy. | Plan upgrade in P2 with full verification. |
| 10 | **Preview admin password location** | Stored in local `.env.local` matching Preview env. | Fine locally; Production must use a different, password-manager-stored password. | Generate a separate Production password at go-live. |

---

## 11. Production go-live runbook (only after explicit written approval)

**Do not start until the owner approves each gate.** Production currently has no env vars and the existing production deployment/site must remain untouched until cutover.

### Gate 0 — Decisions and approvals

- [ ] Written approval to commit/push local changes to GitHub `main` (pushing `main` may auto-deploy Production).
- [ ] Written approval to add Production env vars and create a Production deployment.
- [ ] Confirm final Supabase project (`bhargavigraphics-ai` or another approved one) and decide historical enquiry handling (old dashboard vs export; no migration without approval).
- [ ] Decide optional extras: Resend email (and domain verification), GA4 measurement ID, least-privilege revoke SQL.
- [ ] Generate a new Production `ADMIN_PASSWORD`; store in password manager; confirm who has access.
- [ ] Written approval for DNS/domain cutover at the chosen maintenance window; confirm rollback owner and previous hosting details.

### Step 1 — Finalize code (after approval)

1. Review `git diff` and untracked docs/scripts; run `npm run typecheck`, `npm test`, `npm run build`, `npm run test:http`.
2. Commit locally with a clear message; push to `main` only when ready for Production impact (or coordinate: push to a branch first if Git integration is branch-based — verify Vercel Git settings first).
3. If the push auto-deploys Production without Production env vars, expect an unconfigured deployment (admin `503`, quote falls back to WhatsApp, MCP `submit_enquiry` error). Set env vars **before** pushing if this is the chosen path.

### Step 2 — Configure Production env vars (after approval)

Add Production-scoped variables from §6.3 via `vercel env add` or the dashboard. Confirm with `vercel env ls` (names/scopes only) that Production has all required variables and Preview is unchanged. Do not print values.

### Step 3 — Create Production deployment (after approval)

- Preferred controlled option: `vercel --prod` from the clean, committed working tree (or let the approved `main` push deploy), then confirm deployment target = production and state = READY.
- Do **not** promote the Preview deployment unless intentionally approved; a fresh build with Production env vars (and any `NEXT_PUBLIC_*`) is safer.

### Step 4 — Verify the Production deployment before DNS changes

Use the production `.vercel.app` URL (check whether it is SSO-protected; if so use `vercel curl` or an approved temporary bypass) and re-run the full checklist:

- Homepage, service pages, blog, quote form, file upload, admin auth (401/200), admin save/persist, MCP initialize/tools/list/resources/submit, robots/llms/sitemap, canonical URLs, security headers.
- Confirm rows/files go to the intended Supabase project; clean up test rows/objects afterwards.

### Step 5 — DNS / domain cutover (after approval only)

1. Snapshot current DNS records and the existing site's Vercel/host settings for rollback.
2. Add `www.wedobulkprinting.in` (and apex redirect) to the new Vercel project → Domains; apply the DNS records Vercel shows at the domain's DNS provider (typical: `www` CNAME to Vercel; apex A/ALIAS as shown).
3. If the domain is attached to the old project/host, remove it there only when performing the switch.
4. Re-verify everything against `https://www.wedobulkprinting.in` (no SSO now): quote, upload, admin, `/api/mcp`, headers, canonical, sitemap, robots, `llms.txt`.
5. Update `NEXT_PUBLIC_SITE_URL` if it changed (it is already `https://www.wedobulkprinting.in`), redeploy if needed.
6. Keep the old site/deployment intact until the new site has been stable; monitor Vercel function logs for `/api/quote` and `/api/mcp` errors.
7. Submit `https://www.wedobulkprinting.in/sitemap.xml` in Google Search Console; monitor coverage. No ranking outcome is guaranteed.

### Step 6 — Post-go-live

- [ ] Connect ChatGPT custom connector to `https://www.wedobulkprinting.in/api/mcp` and test (see §8.4).
- [ ] Optional: Resend domain verification + sender change + notification test; GA4 ID + rebuild; Search Console and analytics monitoring.
- [ ] Revoke the Preview automation bypass if no longer needed; revoke the earlier GitHub PAT if still active.
- [ ] Consider optional least-privilege SQL for `service_role` (with approval).
- [ ] Confirm no test data remains in Production DB/storage.

---

## 12. Rollback plan

| Failure | Rollback |
| --- | --- |
| Broken Production deployment before DNS cutover | Keep DNS unchanged; fix/redeploy or roll back to the previous deployment in Vercel; Production env vars remain isolated from Preview. |
| Problems after DNS cutover | Re-point DNS to the previous host / re-attach the domain to the old Vercel project or deployment; old site and database were not modified, so traffic and forms return to their previous path. |
| Supabase issue | New project is independent; the existing production database is untouched. Restore/backup per Supabase plan or pause cutover. |
| Secret exposure | Rotate the affected key/password in the provider, update Vercel env vars (Preview/Production as appropriate), update local env files, redeploy. |
| GitHub PAT/credential issue | Revoke token in GitHub; remove Windows Credential Manager entries; re-authenticate. |

---

## 13. Known limitations and non-promises

- No guaranteed ChatGPT recommendations, directory listing approval, search rankings or enquiry volumes.
- Preview is not publicly reachable (Vercel Authentication) and cannot be used as a ChatGPT connector.
- Rate limiting is per-instance in-memory.
- Email notifications are not configured; default Resend sender is a test sender until domain verification.
- `/admin` shows the latest 200 enquiries; no pagination, search, CSV export, or in-dashboard attachment download yet (attachments are visible only in Supabase Storage).
- Uploaded files: extension allowlist + 5 MB limit + private bucket; content-type/type sniffing is not enforced beyond the extension and stored MIME.
- `postcss` advisory via Next.js 15 remains until a Next 16 upgrade.
- Standalone `mcp-server/` duplicates service data and must be kept in sync with `lib/products.ts`.
- The earlier wrong Supabase project (`npctnphboztolfvbercc`) was never used for data; its key was removed from local credentials and the project was not modified.

---

## Appendix A — Windows command reference

```powershell
# Work in the project directory
Set-Location "C:\Users\User\Documents\Default Project\bhargavigraphicsai"

# Vercel CLI
$vercel = "C:\Users\User\AppData\Roaming\npm\vercel.cmd"
& $vercel whoami
& $vercel env ls
& $vercel list --format json

# Preview deployment status
& $vercel inspect dpl_GRCcmWKz8o6Yf8D8PfPwn8UMoyMt

# Query the protected Preview (curl options go after --)
$base = "https://bhargavigraphicsai-gv7ln6qvl-rakeshleadux-3905s-projects.vercel.app"
& $vercel curl "$base/robots.txt" -- --silent

# MCP initialize against Preview (write JSON payload to a temp file to avoid PowerShell quoting issues)
$tmp = "C:\Users\User\AppData\Local\Temp\opencode\smoke-mcp"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
[System.IO.File]::WriteAllText("$tmp\init.json", '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"manual-check","version":"1.0.0"}}}')
& $vercel curl "$base/api/mcp" -- --silent --request POST --header "Content-Type: application/json" --header "Accept: application/json, text/event-stream" --data "@$tmp\init.json"
Remove-Item -Recurse -Force $tmp

# Git (portable Git used during verification)
$git = "C:\Users\User\AppData\Local\Temp\opencode\PortableGit\cmd\git.exe"
& $git status --short
& $git diff --stat

# Local verification
npm run typecheck
npm test
npm run build
npm run test:http
```

## Appendix B — Related docs

- `docs/SUPABASE_SETUP.md` — schema, credentials, verification, migration options.
- `docs/CHATGPT_MCP_SETUP.md` — MCP endpoint details, Inspector, ChatGPT connector and troubleshooting.
- `docs/DEPLOYMENT.md` — original deployment checklist (preview/production/domain cutover).
- `docs/NEXT_PHASE_CHECKLIST.md` — prioritized next-phase development checklist.
- `README.md`, `ECO_SYSTEM.md` — project overview and ecosystem plan.
