# Next-Phase Development Checklist — Bhargavi Graphics AI

> Prepared: 22 December 2026
>
> Purpose: take the platform from **verified Preview** to a stable, approved Production launch, then improve operations and growth.
>
> **Assumption:** every Production-affecting action (GitHub `main` push, Production env vars, `vercel --prod`, DNS/domain changes, database privilege/data changes, Resend DNS records) happens **only after explicit written approval**. Effort estimates are ideal engineering/coordination hours unless stated; they exclude approval waiting, DNS propagation and external review time. No ranking, ChatGPT recommendation or enquiry volume is guaranteed by any item below.

## Priority legend

- **P0** — required before production go-live or to protect credentials/data.
- **P1** — high-value operational or growth work immediately after go-live.
- **P2** — technical debt, hardening and nice-to-haves.

---

## Phase 0 — Preview acceptance and sign-off (P0)

| ID | Task | Priority | Depends on | Key risk | Effort | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 0.1 | Owner performs manual Preview acceptance: website pages, quote form + file upload, `/admin` login/status/revenue save, MCP initialize/tools/resources/`submit_enquiry` (see `docs/DEPLOYMENT_GUIDE.md` §9) | P0 | Preview READY (it is) | Test rows/files left in DB; rate limits hit if too many submissions | 1–2 h (owner) | All checklist items pass or issues are logged |
| 0.2 | Clean up manual test rows/files; confirm DB baseline (`0` rows, `0` objects) | P0 | 0.1 | Deleting a genuine enquiry by mistake | 15 min | `verify.sql` row count and storage list show only expected data |
| 0.3 | Decide production scope: confirm final Supabase project, generate Production admin password, decide historical-enquiry handling (keep old dashboard vs export), decide whether Resend/GA4 are in v1 | P0 | 0.1 | Scope creep; unclear data-ownership after cutover | 30–60 min | Written decisions recorded |
| 0.4 | Decide whether to keep or revoke Preview automation bypass and the earlier GitHub PAT after testing | P0 | 0.1, 0.3 | Revoking bypass breaks `vercel curl` until recreated; revoking PAT may break a workflow you still use | 15 min | Decision recorded; see `DEPLOYMENT_GUIDE.md` §10 |

---

## Phase 1 — Release readiness and pre-production hardening (P0)

| ID | Task | Priority | Depends on | Key risk | Effort | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Review final diff, run `typecheck`, `npm test`, `npm run build`, `npm run test:http`; commit local changes to a release branch / PR for review (do **not** push `main` yet if it auto-deploys Production) | P0 | 0.2 | Pushing `main` triggers Production deploy without env vars → unconfigured site; committing secrets by accident | 30–45 min | Clean build/tests; commit contains no `.env*`/secrets; Vercel Git settings verified |
| 1.2 | Optional least-privilege SQL: `revoke references, trigger, truncate on table public.enquiries from service_role;` then run `verify.sql` | P0 (optional) | Written approval; 0.3 | Negligible for app; re-grant is easy if a future migration needs them | 15 min | `service_role` shows only required CRUD grants; Preview still works |
| 1.3 | Credential hygiene: revoke earlier GitHub PAT if still active; remove stale Windows Credential Manager entries when ready to re-auth; consider `vercel logout` on shared machines; rotate Preview keys only if exposure is suspected | P0 | Decision from 0.4 | Losing stored Git credentials interrupts push until re-login; rotating keys requires updating Vercel + local env + redeploy | 20–30 min | Only credentials in active use remain; owner confirms GitHub access still works |
| 1.4 | Prepare Production env var manifest (values in password manager only) and confirm Preview env names/scopes are unchanged | P0 | 0.3 | Wrong URL/key scope; `NEXT_PUBLIC_SITE_URL` baked incorrectly | 30 min | Manifest checked; `vercel env ls` confirms Preview intact and Production empty until approved |
| 1.5 | Decide Supabase backup/export cadence and artwork retention policy (who can access `quotes` bucket, how long files stay) | P0 | 0.3 | Data loss without backups; privacy/retention exposure | 30–60 min | Documented policy; first manual export scheduled or completed |
| 1.6 | Optional: add CI (GitHub Actions) running typecheck, unit tests, build and HTTP tests on pull requests | P1 | 1.1 | CI minutes/secrets misconfiguration; don't add deployment credentials to CI | 1–2 h | Checks run on PRs, no deploy step |
| 1.7 | Optional: prepare Resend domain verification plan (SPF/DKIM records for `wedobulkprinting.in`) so it can be applied at/after DNS cutover | P1 | Access to DNS provider; 0.3 | DNS record conflicts with email hosting | 1–2 h + DNS | Records ready to apply; sender change planned in `lib/enquiry.ts` |

---

## Phase 2 — Production deployment and cutover (P0, approval-gated)

| ID | Task | Priority | Depends on | Key risk | Effort | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 2.1 | Add Production-scoped env vars (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `ADMIN_USER`, new `ADMIN_PASSWORD`, all `NEXT_PUBLIC_*`; optional GA4/Resend). Confirm names/scopes only | P0 | Written approval; 1.4 | Mis-scoped var or leaked value; missing admin password → `/admin` 503 | 20–30 min | All required Production keys present; Preview values untouched |
| 2.2 | Create Production deployment from the approved commit (fresh build; prefer `vercel --prod` or approved `main` push over promoting Preview) | P0 | 2.1; 1.1; written approval | Accidental Production deploy from unapproved commit; stale `NEXT_PUBLIC_*` values | 15–20 min | Production deployment READY at the intended commit |
| 2.3 | Verify Production deployment URL end-to-end: pages, quote + upload, admin auth/save, MCP initialize/tools/resources/submit, headers, canonical, robots/llms/sitemap, DB writes land in intended project; clean up test data | P0 | 2.2 | SSO on `.vercel.app` URL; test data in Production DB | 45–60 min | Acceptance checklist passes; DB/storage back to baseline |
| 2.4 | DNS/domain cutover: snapshot current DNS/host records; add custom domain in new Vercel project; apply records; remove from old host only at switch; keep old site intact | P0 | Written approval; 2.3; maintenance window; rollback owner | Downtime, propagation delay, accidental impact on existing email/other services, losing rollback | 30–60 min active + propagation | `https://www.wedobulkprinting.in` serves new site over HTTPS |
| 2.5 | Post-cutover verification: repeat 2.3 against the custom domain; confirm `/api/mcp` is publicly reachable without SSO; submit sitemap in Google Search Console; check Vercel logs | P0 | 2.4 | Cached old pages; canonical/OG URL mistakes; MCP blocked by protection | 45–60 min | All checks pass on custom domain; Search Console submission acknowledged |
| 2.6 | Rollback readiness: confirm previous DNS records and old deployment can be restored; document who executes rollback | P0 | 2.4 | Unclear ownership during incident | 15 min | Rollback steps and owner written down |

---

## Phase 3 — Post-go-live operations and growth (P1)

| ID | Task | Priority | Depends on | Key risk | Effort | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 3.1 | Register ChatGPT custom connector against `https://www.wedobulkprinting.in/api/mcp`; run test prompts; optionally prepare app-directory submission (privacy policy URL, domain verification) | P1 | 2.5 | Cannot connect to protected Preview; OpenAI review is not guaranteed and may take time; avoid promising recommendations | 30–60 min + review wait | Connector works for test prompts; enquiry rows appear with `channel` attribution |
| 3.2 | Resend: verify `wedobulkprinting.in`, update sender from `onboarding@resend.dev` in `lib/enquiry.ts`, set `RESEND_API_KEY` + `NOTIFY_EMAIL`, redeploy, send test notification | P1 | DNS access; 1.7 | Deliverability/domain-reputation issues; email failures must never block submissions | 1–2 h + DNS | Notification arrives; failed Resend call still returns success to customer |
| 3.3 | GA4: set `NEXT_PUBLIC_GA_ID`, rebuild/redeploy, confirm data collection; optionally add conversion events for successful quote submission | P1 | 2.5; privacy page consistency | Consent/privacy expectations; ad blockers limit data | 1–3 h (events add code) | Realtime GA shows page views (and events if implemented) |
| 3.4 | Monitoring and alerting: uptime check for `/` and `/api/mcp`, Vercel function error alerts/log drain or error tracking (e.g. Sentry), alert recipient list | P1 | 2.5 | Alert noise; missing failures (quote 500s, Supabase outages) | 1–2 h | Alerts reach owner; a test error is observed in logs |
| 3.5 | Admin operational enhancements: attachment download via short-lived signed URL (server route), CSV export, pagination/search beyond 200 rows | P1 | 2.5 | Signed-URL generation must stay server-side; never expose service key; validate IDs | 0.5–1.5 days | Owner can open an attachment and export enquiries safely; tests added |
| 3.6 | Abuse protection: distributed rate limiting (Upstash/Vercel KV) or Vercel Firewall rules for `/api/quote`, `/api/mcp`, `/admin` | P1 | Optional provider/marketplace setup | Added cost/config; don't block legitimate customers or ChatGPT requests | 0.5–1 day | Limits enforced across instances; load/spam test verified |
| 3.7 | SEO/content cadence: Search Console monitoring, Google Business Profile consistency, real photos replacing SVG mockups, periodic blog/service updates, internal links | P1 | 2.5 | Effort without guaranteed ranking; keep claims accurate | Ongoing (2–4 h/month) | Monthly review; no unverifiable promises in copy |

---

## Phase 4 — Hardening and technical debt (P2)

| ID | Task | Priority | Depends on | Key risk | Effort | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 4.1 | Upgrade Next.js 15 → 16 to clear `postcss` advisory; run full test suite and Preview verification before Production | P2 | 2.5; Preview env available | Breaking changes in App Router/middleware/build; must not bypass Preview verification | 0.5–1 day | `npm audit` clean for production deps; all tests + Preview + Production pass |
| 4.2 | Stronger admin protection: MFA/session auth (e.g. Auth provider) or edge access restriction in front of `/admin` | P2 | 2.5 | Login UX change; lockout risk; must keep `/admin` noindex and closed by default | 0.5–1.5 days | Unauthorised access impossible with Basic Auth alone; owner can sign in reliably |
| 4.3 | Backup/DR drill and retention automation: periodic export, scheduled cleanup of old artwork, documented restore test | P2 | 1.5 | Accidental deletion; secrets in backup files | 0.5–1 day | Restore tested from backup; retention job dry-run verified |
| 4.4 | Accessibility and performance audit: Lighthouse, Core Web Vitals, image/font optimization, mobile checks | P2 | 2.5 | Visual regressions from optimizations | 0.5–1 day | Agreed score/performance targets met; no a11y blockers |
| 4.5 | Single source of truth for service catalog: generate/remove duplicate `mcp-server/src/services.ts` drift risk | P2 | None | Breaking standalone MCP build if refactor rushed | 0.5–1 day | Catalog defined once and both entry points consume it; tests pass |
| 4.6 | Structured observability for quote/MCP outcomes: log counts, error rates, latency (no PII/secrets in logs) | P2 | 3.4 | Logging PII/secrets accidentally | 0.5 day | Dashboards/alerts show outcome metrics without sensitive fields |
| 4.7 | Spam/quality tuning: review lead-quality heuristic and honeypot effectiveness after real traffic; add server-side content checks if needed | P2 | 2.5 + real traffic | Over-filtering genuine leads | 0.5 day | Scored sample reviewed; false positives/negatives handled |

---

## Recommended sequence

1. **Phase 0** (owner acceptance + decisions + cleanup) → **1.1, 1.3, 1.4, 1.5** → approval for go-live.
2. **Phase 2** (env vars → Production deploy → production-URL verification → DNS cutover → post-cutover checks/rollback readiness).
3. **Phase 3** first week: 3.1 ChatGPT connector, 3.4 monitoring, 3.2 Resend, 3.3 GA4, 3.5 admin attachments; then 3.6/3.7.
4. **Phase 4** planned sprints: 4.1 Next 16, 4.2 admin auth, 4.3 backups, others as capacity allows.

## Key dependencies

```
Preview acceptance (0.1, 0.2)
        │
        ├─► decisions & approvals (0.3, 0.4, 1.2, 1.4, 1.5)
        │           │
        │           ▼
        │   commit/release review (1.1) ──► Production env vars (2.1)
        │                                          │
        │                                          ▼
        │                              Production deployment (2.2) ──► verify (2.3)
        │                                                                  │
        │                                                                  ▼
        │                                                        DNS cutover (2.4) ──► post-cutover (2.5)
        │                                                                                  │
        │                                     ┌────────────────────────────────────────────┼──────────────────┐
        │                                     ▼                                            ▼                  ▼
        │                            ChatGPT connector (3.1)                     Resend/GA4 (3.2, 3.3)   Monitoring (3.4)
        │                                                                                  │
        └──────────────────► Resend DNS prep (1.7) ───────────────────────────────────────┘
```

External dependencies: OpenAI connector review (not guaranteed), DNS provider access, Resend domain/DNS verification, Supabase plan/backup features, Google Search Console access.

## Risk register

| Risk | Likelihood / impact | Mitigation | Timing |
| --- | --- | --- | --- |
| Pushing `main` auto-deploys Production before env vars exist | Medium / High | Keep commit local or on branch until Production env vars are set; verify Git integration settings; treat push as production action | 1.1, 2.1, 2.2 |
| Test data mistaken for genuine enquiries or deleted wrongly | Medium / Medium | Use unique test email/UTM; delete by exact ID/email; verify counts; never bulk-delete | 0.1, 0.2, 2.3 |
| DNS cutover downtime or breaks email/other records | Low–Medium / High | Snapshot records; change only web records shown by Vercel; schedule low-traffic window; documented rollback | 2.4, 2.6 |
| Historical enquiries not visible in new dashboard after cutover | Medium / Medium | Decide old-dashboard/export plan in 0.3 before cutover; no migration without approval | 0.3 |
| Secret exposure (Supabase key, admin password, PAT, bypass) | Low–Medium / High | Server-only vars, gitignored env, no values in chat/logs, revoke unused credentials, rotation runbook | 0.4, 1.3, 10 |
| Spam/abuse through public quote or MCP endpoints | Medium / Medium | Rate limits, validation, honeypot, monitor, add distributed limiter/firewall if needed | 3.6 |
| Dependency advisory (postcss/Next 15) | Medium / Medium | Build-time only advisory; plan tested Next 16 upgrade | 4.1 |
| Resend emails not delivered | Medium / Medium | Verify domain, monitor, notifications are non-blocking; form still stores enquiries | 3.2 |
| ChatGPT connector rejected/not listed or no recommendations | Medium / Medium (expectation) | Treat as optional distribution; no guarantees; continue SEO/content | 3.1, 3.7 |
| Local Windows credentials/PAT linger | Medium / Medium | Review Credential Manager, revoke PAT, logout CLI on shared machines | 1.3 |

## Effort summary (estimates)

| Phase | Focus | Approx. effort |
| --- | --- | --- |
| 0 | Preview acceptance + decisions | 2–3.5 h (mostly owner) |
| 1 | Release readiness + prep | 2–4 h (excluding optional CI/Resend prep) |
| 2 | Production deploy + cutover | 2.5–4 h + DNS propagation |
| 3 | First 2–4 weeks post-go-live | 2–4 days spread over time |
| 4 | Hardening/technical debt | 3–5 days |

## Definition of done for Production launch

- [ ] Owner signed off Preview acceptance and cleaned test data.
- [ ] Release commit reviewed; tests/build pass; no secrets in repo/history.
- [ ] Written approval recorded for Production env vars, Production deploy and DNS cutover.
- [ ] Production env vars present in Production scope only as intended; new admin password stored safely.
- [ ] Production deployment verified on its `.vercel.app` URL and then on `https://www.wedobulkprinting.in`.
- [ ] Enquiries and uploaded files verified in the final Supabase project; `/admin` works; MCP is publicly reachable.
- [ ] Rollback steps, owner and old site intact.
- [ ] Unused credentials (bypass secret if no longer needed, earlier PAT) revoked or explicitly accepted as still needed.
- [ ] Post-go-live items scheduled (ChatGPT connector, Resend, GA4, monitoring).
