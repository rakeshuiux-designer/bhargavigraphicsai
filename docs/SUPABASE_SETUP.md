# Supabase setup (secure, Bhargavi-only)

This project stores enquiries in a Supabase table `enquiries` and uploaded artwork in a **private** storage bucket `quotes`. All database and storage access happens **server-side only** with the `service_role` key. The browser never receives that key.

> **Current status (December 2026):** the new dedicated project `bhargavigraphics-ai` has `supabase/schema.sql` applied and is used by the **Preview** deployment only. The existing Bhargavi production database has **not** been touched. Applying Option B (or any SQL to the existing production database) needs explicit approval first.
>
> TourSet's Supabase project must not be used or touched.

## 1. Choose the Supabase project

| Option | When to choose | What to run |
| --- | --- | --- |
| **A. New dedicated project** (recommended to start) | You want zero risk to the live site while testing. The new Vercel deployment uses its own database. | `supabase/schema.sql` in the SQL Editor |
| **B. Existing Bhargavi project** (additive only) | You want AI/MCP enquiries to land in the same table the live site already uses. **Needs approval.** | `supabase/migrations/20261221000000_additive_enquiry_enrichment.sql` |

Both options keep GitHub, Vercel, env vars, and code fully separate from the existing website. Option B only shares the database, and only through additive columns.

### Before choosing Option B — check the live database

Run these read-only queries in the existing project's SQL Editor and share the results:

```sql
-- 1. What columns exist today?
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'enquiries'
order by ordinal_position;

-- 2. Is RLS already enabled, and which policies exist?
select relrowsecurity from pg_class where oid = 'public.enquiries'::regclass;
select policyname, cmd, roles from pg_policies where schemaname = 'public' and tablename = 'enquiries';

-- 3. Does the private `quotes` bucket exist and is it private?
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'quotes';

-- 4. Existing row count (to confirm the backfill scope)
select count(*) from public.enquiries;
```

**Important:** if the existing website inserts into `enquiries` using the **anon key** (i.e. from the browser), enabling RLS without a policy will break that form. In that case, either keep the existing policy that allows only `INSERT`, or keep the existing table untouched and choose Option A instead. The summary above tells you which path is safe.

## 2. Get the credentials

In the Supabase dashboard → your project → **Connect** dialog, or **Project Settings → API Keys** (older dashboards: **Settings → API**):

- **Project URL** → `SUPABASE_URL` (e.g. `https://abcdefgh.supabase.co`)
- **Secret key** (`sb_secret_...`) → `SUPABASE_SERVICE_KEY`. This is the current replacement for the legacy `service_role` key: it bypasses RLS, so treat it like a password. If your project still shows a legacy `service_role` JWT (`eyJ...`), that also works; either value goes in the same variable.
- The publishable / `anon` key is **not** used by this app.

The app sends the key on the `apikey` header (and as `Authorization: Bearer`), including on Storage uploads, which is compatible with both new `sb_secret_...` keys and legacy `service_role` JWTs.

Never commit these values. Put them in:

- Local: `.env.supabase.local` (git-ignored) or `.env.local` (git-ignored)
- Preview / Production: Vercel environment variables (`vercel env add` or Project → Settings → Environment Variables)

## 3. Apply the schema

### Option A — new dedicated project

1. Open **SQL Editor → New query**.
2. Paste the full contents of `supabase/schema.sql` and click **Run**.
3. This creates the `enquiries` table, indexes, RLS (enabled, no public policies), and the private `quotes` bucket.
4. Verify: paste `supabase/verify.sql` into a new SQL Editor query and **Run**. Expected:
   - `column_count = 28` (including `id`, `created_at`, `status`, the attribution columns, `lead_quality`, `conversion_status`, `revenue_value`);
   - `rls_enabled = true`;
   - `quotes | false` (private bucket);
   - 0 rows in `pg_policies` for `public.enquiries`;
   - 0 rows for `anon`/`authenticated` table privileges.

Also confirm in **Storage** that the `quotes` bucket exists and is marked **Private**.

### Option B — existing Bhargavi project (after approval)

1. Take a backup / confirm a recent backup exists (Supabase → Database → Backups).
2. Run the read-only checks in section 1 and confirm whether the existing site writes with the anon key.
3. Open `supabase/migrations/20261221000000_additive_enquiry_enrichment.sql`, confirm it matches the approved change, and run it in the SQL Editor.
4. Verify with the queries at the bottom of the migration file:
   - the 11 new columns exist (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `referrer`, `landing_page`, `channel`, `lead_quality`, `conversion_status`, `revenue_value`);
   - `status` and all pre-existing columns/data are untouched;
   - `relrowsecurity = true` and no public read policies exist.
5. If the existing website uses the anon key for inserts and RLS breaks it, add a narrow INSERT-only policy or roll back the RLS block; see the note in the migration file.

## 4. How this app uses the database

- **Insert:** `POST {SUPABASE_URL}/rest/v1/enquiries` with the server secret key (from `lib/enquiry.ts`; used by the website form and MCP `submit_enquiry`).
- **Upload:** `POST {SUPABASE_URL}/storage/v1/object/quotes/<path>` with `apikey` + `Authorization: Bearer` (private bucket; the stored `file_path` is the object name, not a public URL).
- **Admin read:** `GET {SUPABASE_URL}/rest/v1/enquiries?order=created_at.desc&limit=200` (only behind `/admin` Basic Auth).
- **Admin update:** `PATCH {SUPABASE_URL}/rest/v1/enquiries?id=eq.<id>` with `conversion_status` and/or `revenue_value` (only behind `/admin` Basic Auth).
- Resend notification email is optional (`RESEND_API_KEY`, `NOTIFY_EMAIL`).

### What gets stored per enquiry

| Group | Columns |
| --- | --- |
| Customer | `name`, `company`, `mobile`, `whatsapp`, `email` |
| Requirement | `products`, `quantity`, `size`, `material`, `colour`, `finishing`, `location`, `notes`, `file_path` |
| Attribution | `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `referrer`, `landing_page`, `channel` |
| Tracking | `lead_quality` (high / medium / low), `conversion_status` (new / contacted / quoted / converted / lost), `revenue_value` |
| Legacy | `status` (always written as `new`; kept for compatibility) |

**Lead quality heuristic:** quantity ≥ 1000 (+30) or ≥ 500 (+15); design file attached (+20); size specified (+10); material specified (+10); company name given (+10); packaging/cardboard/carton/banner/flex product (+15); UTM source present (+5). Score ≥ 70 = high, ≥ 40 = medium, otherwise low.

**Channel:** the website form records `direct`, `google`, `referral`, or the `utm_source`; MCP submissions default to `mcp` and can pass `chatgpt`, etc. Only `[a-z0-9_-]` values are kept, everything else falls back to `direct`.

## 5. Key hygiene

- Keep `SUPABASE_SERVICE_KEY` server-side only. It is only read in server code (`lib/enquiry.ts`, `app/admin/page.tsx`, `app/api/admin/enquiries/route.ts`). Do not prefix it with `NEXT_PUBLIC_`.
- If the key is ever pasted into a chat, screenshot, or commit, rotate it in Supabase (Project Settings → API Keys for `sb_secret_...` keys, or Settings → API → reset `service_role` for legacy JWT keys), then update Vercel and `.env.supabase.local` / `.env.local` and redeploy.
- Least-privilege option: `service_role` may also hold `REFERENCES`, `TRIGGER` and `TRUNCATE` from Supabase defaults. The app does not need them; with approval you can run `revoke references, trigger, truncate on table public.enquiries from service_role;` (see `supabase/verify.sql`, step 8).
- The `quotes` bucket must stay private. To let the team view an attached design later, use the Supabase dashboard or a server-side signed URL — never make the bucket public.
- RLS stays enabled with no public policies. The admin dashboard and all writes go through server routes that use the `service_role` key.

## 6. Resend (optional email notifications)

- Set `RESEND_API_KEY` and `NOTIFY_EMAIL` to enable an email per enquiry. Failures never block the customer's submission.
- The sender is currently `onboarding@resend.dev` (Resend's test sender). For reliable delivery to your inbox, verify `wedobulkprinting.in` in Resend and change the `from` address in `lib/enquiry.ts` in a follow-up.
