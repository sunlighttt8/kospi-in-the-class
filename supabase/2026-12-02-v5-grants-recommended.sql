-- =============================================================================
-- v5 권장 권한 정리 — 운영 DB에는 아직 적용하지 않았습니다.
-- -----------------------------------------------------------------------------
-- 배경: 2026-12-01 스냅샷(snapshots/2026-12-01-schema.json)을 보면 anon 역할이
--       invest_rooms / invest_players 의 모든 컬럼을 UPDATE·INSERT 할 수 있습니다.
--       행 단위 보안(RLS) 때문에 남의 방은 못 바꾸지만, 진행자가 자기 방의 id·code·created_at
--       같은 컬럼까지 바꿀 수 있는 상태입니다. v5 앱이 실제로 쓰는 컬럼만 남깁니다.
--
-- v5 앱이 쓰는 쓰기 작업
--   invest_rooms       insert(code, stage, round)      update(stage, round, deadline)
--   invest_players     insert(room_id, name, balance)  update(balance, name)   ← name: 진행자 '이름 바꾸기'
--   invest_submissions insert/update(room_id, player_id, round, alloc, invested, gain, end_balance), delete
--
-- 검증: tests/local-backend 의 로컬 복제 DB(초기 SQL + v3 SQL + 운영 권한)에 이 파일을 적용한 뒤
--       tests/e2e/classroom.mjs 전체 흐름(4라운드·속보·재입장·이름 바꾸기·정산 검증·다시 하기)이 통과했고,
--       anon 으로 code·created_at·room_id 를 바꾸려 하면 permission denied 가 나는 것을 확인했습니다.
--
-- 적용 방법: Supabase 대시보드 → SQL Editor에 붙여 넣고 실행. 수업 중에는 적용하지 마세요.
-- 되돌리기:  grant insert, update on public.invest_rooms, public.invest_players, public.invest_submissions to anon;
--            (2026-12-01 운영 상태: rooms·players 테이블 전체 select/insert/update, submissions 전체 select/insert/update/delete)
-- =============================================================================
begin;

revoke insert, update on public.invest_rooms from anon;
grant insert (code, stage, round) on public.invest_rooms to anon;
grant update (stage, round, deadline) on public.invest_rooms to anon;

revoke insert, update on public.invest_players from anon;
grant insert (room_id, name, balance) on public.invest_players to anon;
grant update (balance, name) on public.invest_players to anon;

-- invest_submissions 는 PostgREST upsert 때문에 7개 컬럼 insert/update 가 모두 필요합니다(초기 SQL과 동일).
revoke insert, update on public.invest_submissions from anon;
grant insert (room_id, player_id, round, alloc, invested, gain, end_balance) on public.invest_submissions to anon;
grant update (room_id, player_id, round, alloc, invested, gain, end_balance) on public.invest_submissions to anon;

commit;
notify pgrst, 'reload schema';
