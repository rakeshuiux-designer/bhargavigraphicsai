-- ============================================================================
-- Bhargavi Graphics — ADDITIVE-ONLY enrichment of an EXISTING public.enquiries
-- table (the existing Bhargavi Supabase project).
--
-- Safety properties:
--   * Only ADD COLUMN IF NOT EXISTS, CREATE INDEX IF NOT EXISTS, backfill of
--     NEW columns, and RLS enable (idempotent).
--   * Never drops, renames or alters existing columns or data.
--   * The legacy `status` column is preserved untouched.
--   * Existing rows are backfilled once into the new `conversion_status`.
--
-- DO NOT RUN until the change has been reviewed and explicitly approved.
-- Requires: public.enquiries already exists (created by the existing website).
-- ============================================================================

begin;

-- 1. New columns (all nullable or defaulted, so existing inserts keep working)
alter table public.enquiries
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_term text,
  add column if not exists utm_content text,
  add column if not exists referrer text,
  add column if not exists landing_page text,
  add column if not exists channel text not null default 'direct',
  add column if not exists lead_quality text not null default 'low',
  add column if not exists conversion_status text not null default 'new',
  add column if not exists revenue_value numeric(12, 2);

comment on column public.enquiries.channel is
  'Discovery channel: direct, google, referral, whatsapp, mcp, chatgpt, or a utm_source value.';
comment on column public.enquiries.lead_quality is
  'Heuristic score: high / medium / low. Computed server-side when the enquiry is stored.';
comment on column public.enquiries.conversion_status is
  'Sales pipeline state managed from /admin: new, contacted, quoted, converted, lost.';
comment on column public.enquiries.revenue_value is
  'Actual order value in INR, recorded from /admin when an enquiry converts.';

-- 2. One-time backfill of conversion_status from the legacy status column.
--    Existing rows that already have a non-default conversion_status are left alone.
update public.enquiries
set conversion_status = case
  when lower(coalesce(status, '')) in ('converted', 'won', 'closed_won', 'closed-won') then 'converted'
  when lower(coalesce(status, '')) in ('lost', 'closed_lost', 'closed-lost') then 'lost'
  when lower(coalesce(status, '')) in ('quoted', 'quote_sent', 'quote-sent') then 'quoted'
  when lower(coalesce(status, '')) in ('contacted', 'in_progress', 'in-progress') then 'contacted'
  else 'new'
end
where conversion_status = 'new'
  and status is not null
  and lower(status) <> 'new';

-- 3. Indexes for the admin dashboard and attribution reports
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_lead_quality_idx on public.enquiries (lead_quality);
create index if not exists enquiries_conversion_status_idx on public.enquiries (conversion_status);
create index if not exists enquiries_channel_idx on public.enquiries (channel);

-- 4. Lock the table down for public API keys.
--    RLS enabled + no anon/authenticated policies => anon key cannot read PII.
--    NOTE: if the existing website inserts enquiries with the anon key, it must
--    keep only a narrowly scoped INSERT policy (see docs/SUPABASE_SETUP.md).
--    Read docs/SUPABASE_SETUP.md before running this block.
alter table public.enquiries enable row level security;

commit;

-- 5. Verify (run separately after commit):
--   select column_name, data_type, column_default
--     from information_schema.columns
--    where table_schema = 'public' and table_name = 'enquiries'
--    order by ordinal_position;
--   select relrowsecurity from pg_class where oid = 'public.enquiries'::regclass;
--   select policyname, cmd from pg_policies where tablename = 'enquiries';
--   select id, public from storage.buckets where id = 'quotes';
