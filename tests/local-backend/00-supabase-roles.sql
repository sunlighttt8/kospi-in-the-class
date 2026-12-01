-- Local test database only. Recreates the Supabase roles the production SQL expects,
-- so supabase/2026-11-24-initial.sql and supabase/2026-11-24-v3.sql run unchanged.
-- Never run this against the production project.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
