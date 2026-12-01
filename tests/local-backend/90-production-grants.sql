-- Local test database only.
-- Mirrors the table-level grants observed in production on 2026-12-01
-- (supabase/snapshots/2026-12-01-schema.json: table_grants / column_grants for anon).
-- Production is broader than the two SQL files: anon can UPDATE every invest_rooms column,
-- which is why the v3 `deadline` timer works there. Row-level security still decides who may write.
grant select, insert, update on public.invest_rooms to anon;
grant select, insert, update on public.invest_players to anon;
grant select, insert, update, delete on public.invest_submissions to anon;
