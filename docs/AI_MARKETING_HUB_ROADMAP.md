# Bhargavi Graphics AI Marketing Hub — Implementation Roadmap

Status: architecture and implementation plan. No production services, databases, social accounts, messaging accounts, or DNS records are changed by this document.

## 1. Existing repository and baseline

The central repository already exists:

- Repository: https://github.com/rakeshuiux-designer/bhargavigraphicsai
- Default branch: main
- Stack: Next.js App Router + TypeScript
- Existing capabilities documented in README.md: 18 service landing pages, 6 SEO guides, sitemap/robots/llms.txt, quote form, enquiry pipeline, admin dashboard, Supabase integration, and stateless MCP endpoint.
- Existing deployment runbook: docs/DEPLOYMENT.md
- Existing database runbook: docs/SUPABASE_SETUP.md

Do not create a duplicate repository. Keep this project separate from TourSet and from the current live website deployment until the preview has been verified.

## 2. Target architecture

### GitHub
Single source of truth for application code, workflow definitions, prompts, configuration examples, tests, and documentation. Never commit credentials, customer exports, private artwork, or API tokens.

### Vercel
Host the Next.js dashboard and request-driven API routes. Use preview deployments for testing. Vercel is not the persistent runtime for GPU inference, a full n8n worker, or a stateful Chatwoot deployment.

### Supabase (free tier, subject to current quotas)
Use a dedicated project for application data, auth where needed, PostgreSQL, and private object storage. Keep service-role credentials server-side only. Confirm current free-plan limits before storing large video files or customer artwork.

### Automation runtime
Use n8n Community Edition only if a suitable always-on host is available. Self-hosting software is free; reliable always-on hosting is not necessarily free. If no free always-on host is available, begin with Vercel Cron for short, bounded jobs and external webhooks, respecting Vercel plan limits.

### Creative generation
Keep the creative workflow provider-agnostic. ComfyUI + Wan 2.2 can run on a suitable GPU host; this laptop's GeForce 940MX 2GB is not a practical Wan 2.2 host. Do not assume always-free GPU compute. Use actual Bhargavi Graphics photos for product-accurate creatives; clearly label illustrative AI-generated factory scenes and never present them as footage of Bhargavi's own facility. Apply only the approved original Bhargavi Graphics logo, unchanged, in final branded overlays.

### Social publishing
Use Meta's official Instagram Graph API / publishing permissions for eligible professional accounts. Postiz may be evaluated as an optional scheduler, but do not assume every feature or API connection is free. Keep a human approval state before publishing until quality and policy checks are proven.

### WhatsApp
Use the official WhatsApp Business Platform / Cloud API. Chatwoot is optional for an inbox, but needs a persistent host. Only message people who have given appropriate opt-in; use approved templates for business-initiated messages. Do not build unsolicited bulk messaging to spreadsheet contacts.

### SEO
Retain existing SEO foundations and add automated audits: crawl health, status codes, canonical/title/description checks, sitemap checks, structured data validation, image alt text, and Search Console reporting. Automatically generate recommendations and drafts; require review before material live-site changes.

### Lead research
Use permitted public sources, official APIs, company websites, and properly licensed datasets. Do not scrape/export Google Maps content in ways prohibited by Google's terms. Store source URL, collection date, and lawful contact basis with each prospect. Do not treat public phone numbers as WhatsApp opt-in.

## 3. Suggested application modules

1. Overview: content queue, publishing status, enquiries, lead pipeline, SEO alerts.
2. Creative Studio: service, audience, language, format, prompt, brand overlay, draft status, asset links.
3. Content Calendar: channel, caption, hashtags, scheduled time, approval, published URL, performance.
4. SEO Monitor: crawl runs, issues, severity, affected URL, recommendation, approval status.
5. Lead Centre: business, industry, location, source, public contact, fit score, contact-permission status, next action.
6. WhatsApp Inbox: inbound conversations, service qualification, quotation handoff, consent and template status.
7. Reports: reach, saves, profile visits, qualified enquiries, quotes, orders, revenue attribution.

## 4. Deployment sequence

### Phase 0 — Repository safety and baseline
- Confirm this repository is the intended central repository.
- Inspect existing branch, package scripts, and current Vercel project linkage.
- Run npm ci, npm run typecheck, npm test, npm run build, and npm run test:http where the required test environment is available.
- Check dependency advisories and resolve safe, non-breaking updates.
- Verify that no .env, private keys, tokens, customer data, or private artwork are tracked.

### Phase 1 — Vercel preview deployment
- Connect the existing GitHub repository to a NEW Vercel project under the personal account.
- Do not reuse the TourSet Vercel project or environment variables.
- Configure the Next.js framework, root directory, and build settings from docs/DEPLOYMENT.md.
- Add only the environment variables required for the preview. Use a dedicated Supabase project, not the existing live database, for isolated testing.
- Keep the Vercel-provided preview domain. Do not attach or change wedobulkprinting.in or www.wedobulkprinting.in.
- Verify homepage, service pages, quote form, admin authentication, sitemap, robots, llms.txt, API routes, MCP initialization, and enquiry persistence.
- Record deployment URL, commit SHA, logs, test outcomes, and rollback steps.

### Phase 2 — Data and automation foundation
- Confirm the dedicated Supabase schema and private storage bucket.
- Add tables for creative assets, content drafts, publication jobs, SEO audit runs, lead prospects, and consent records only after schema review.
- Add authenticated admin roles and audit logs before adding multi-user access.
- Start with short scheduled jobs; add n8n only when a persistent host is selected.

### Phase 3 — Creative production
- Build a prompt library for offset, binding, foil, spot UV, lamination, screen printing, packaging, labels, flex and corporate stationery.
- Prefer genuine business photographs for product claims.
- Add brand-safe image/video generation, captions, subtitles, CTA and export formats.
- Use a draft/review/approved/published state machine.
- Batch-generate a small pilot (10 creatives), review factual accuracy and visual quality, then expand toward 100+ assets.

### Phase 4 — Publishing and analytics
- Connect the Meta professional account using official permissions.
- Test publishing to a private/test workflow where available.
- Add scheduling, retry handling, published URL capture, and metrics ingestion.
- Optimise for qualified leads, not vanity metrics alone.

### Phase 5 — SEO automation
- Run daily or weekly crawls within resource limits.
- Produce issue reports and suggested content changes.
- Connect Google Search Console through its authorised API/OAuth flow.
- Do not auto-publish page rewrites, redirect changes, schema changes, or technical configuration changes without review.

### Phase 6 — WhatsApp and lead workflows
- Connect WhatsApp Cloud API and approved templates.
- Automate inbound responses, qualification, quote capture, and human handoff.
- Import Excel leads only for source validation, deduplication, suppression and permission tracking; do not send unsolicited WhatsApp messages.
- Enforce opt-in, opt-out, template and rate-limit checks.

## 5. Free-first cost and reliability principles

- GitHub repository and source code: free within the account's current plan limits.
- Vercel: use the available free plan for eligible preview/app workloads; check current limits before scheduling or high-volume usage.
- Supabase: free tier is quota-limited and may pause inactive projects; check current limits and backups.
- n8n, Chatwoot, ComfyUI and Twenty are software projects, not free hosting services.
- GPU video generation is not reliably unlimited-free. Do not promise 100+ high-quality videos per month at zero cost until a real compute source is available.
- External AI APIs, email delivery, WhatsApp messaging, domain registration and some data APIs may incur charges.
- Do not enable paid services, paid advertising, paid plans, or billable usage without explicit approval.

## 6. Production safety gates

- Preview deployment only until all smoke tests pass.
- No production domain/DNS cutover without separate explicit approval.
- No mutation of the existing production Supabase database without backup, read-only inspection, and explicit approval.
- No live social publishing until account connection and content approval rules are confirmed.
- No unsolicited bulk WhatsApp messaging.
- Keep all secrets in Vercel environment variables or a secret manager; never in GitHub.
- Maintain rollback instructions and deployment commit references.

## 7. Immediate next actions

1. Confirm or create a new Vercel project linked to rakeshuiux-designer/bhargavigraphicsai (not TourSet).
2. Use a dedicated Supabase project for preview isolation.
3. Deploy to the Vercel preview URL only.
4. Run the deployment smoke-test checklist in docs/DEPLOYMENT.md.
5. After preview verification, decide which automation service can run on an actually available free host.
