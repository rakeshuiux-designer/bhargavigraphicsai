-- ============================================================================
-- Read-only verification for supabase/schema.sql on a NEW dedicated project.
-- Paste into Supabase SQL Editor -> New query -> Run after running schema.sql.
-- Expect: 28 columns, rls_enabled = true, no policies, private quotes bucket,
--         no anon/authenticated table privileges.
-- ============================================================================

-- 1. Column count (expect 28) and full column list
select count(*) as column_count
from information_schema.columns
where table_schema = 'public' and table_name = 'enquiries';

select ordinal_position, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'enquiries'
order by ordinal_position;

-- 2. Row Level Security enabled (expect rls_enabled = true)
select relrowsecurity as rls_enabled
from pg_class
where oid = 'public.enquiries'::regclass;

-- 3. No policies on public.enquiries (expect 0 rows)
select policyname, cmd, roles
from pg_policies
where schemaname = 'public' and tablename = 'enquiries';

-- 4. Private quotes bucket (expect: quotes | false)
select id, public as is_public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'quotes';

-- 5. anon / authenticated have no table privileges (expect 0 rows)
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'enquiries'
  and grantee in ('anon', 'authenticated');

-- 6. Indexes created (expect 5: pkey + 4 named enquiry indexes)
select indexname
from pg_indexes
where schemaname = 'public' and tablename = 'enquiries'
order by indexname;

-- 7. Table is empty on a brand-new project (expect 0)
select count(*) as row_count from public.enquiries;

-- 8. service_role (server-side key) has CRUD privileges
--    Required: DELETE, INSERT, SELECT, UPDATE (4 rows).
--    Supabase may also show REFERENCES, TRIGGER and TRUNCATE from default
--    grants (7 rows total); the app does not need those three. Optional
--    least-privilege hardening (run only with approval):
--      revoke references, trigger, truncate on table public.enquiries from service_role;
select privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'enquiries'
  and grantee = 'service_role'
order by privilege_type;
