-- 코스피 인 더 클래스 v5.3 — 수업 흐름 보강 (선택 적용 · v5.2 SQL 내용을 모두 포함)
--
-- 이 파일 하나로 아래 두 가지가 켜집니다. v5.2 SQL을 먼저 실행하지 않아도 됩니다.
--   1) ETF·채권 주문 허용 (v5.2와 같음)
--      학생 기기가 보내는 주문은 DB 규칙(private.guard_submission)이 종목 이름을 검사합니다.
--      회사 10곳에 더해 etf·bond·lev·inv 네 상품을 허용합니다.
--   2) 학생 대기 화면의 "주문 마감한 친구" 실시간 목록
--      학생은 원래 다른 학생의 주문을 읽을 수 없습니다(행 단위 보안). 그대로 둡니다.
--      대신 같은 방 학생·진행자에게 "이번 라운드에 주문을 마감한 학생 id 목록"만 알려 주는 함수를 더합니다.
--      주문 내용·금액·잔고는 알려 주지 않습니다.
--
-- 적용 전: 앱이 스스로 확인해서, 실제 수업은 주식 10종목만으로 진행하고
--          대기 화면에는 "누가 마감했는지는 선생님 화면에서 볼 수 있어요"라고 안내합니다.
-- 적용 후: [새 게임 만들기]에서 "ETF·채권도 사고팔기"를 켤 수 있고(중등·고등),
--          학생 대기 화면에 마감한 친구가 실시간으로 보입니다.
--
-- · 기존 방·학생·주문 기록은 건드리지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- · 수업이 진행 중이지 않을 때 Supabase SQL Editor에서 한 번 실행하세요.
-- · 되돌리기는 맨 아래 주석을 참고하세요.

begin;

-- 1) 주문 검사: 회사 10곳 + ETF·채권 4개
create or replace function private.guard_submission() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_OP='UPDATE' and (new.room_id,new.player_id,new.round) is distinct from (old.room_id,old.player_id,old.round) then
 raise exception 'Submission identity cannot be changed'; end if;
 if not private.is_host(new.room_id) then
  if exists(select 1 from jsonb_each(new.alloc) e where e.key not in ('hwa','life','bank','car','pharm','steel','elec','net','tech','telecom','etf','bond','lev','inv') or e.value::text !~ '^[0-9]{1,9}$') then
   raise exception 'Invalid allocation'; end if;
 end if;
 return new;
end $$;

-- 2) 이번 라운드에 주문을 마감한 학생 id 목록
--    부를 수 있는 사람: 그 방의 진행자, 또는 그 방에 참가한 학생 본인 기기(게임 토큰으로 확인).
--    그 밖의 사람에게는 빈 목록을 돌려줍니다.
create or replace function public.kitc_round_progress(p_room uuid) returns setof uuid
language sql stable security definer set search_path='' as $$
 select s.player_id
 from public.invest_submissions s
 join public.invest_rooms r on r.id = s.room_id and s.round = r.round
 where s.room_id = p_room
   and (private.is_host(p_room)
        or exists(select 1 from public.invest_players p where p.room_id = p_room and private.is_player(p.id)))
$$;
revoke all on function public.kitc_round_progress(uuid) from public;
grant execute on function public.kitc_round_progress(uuid) to anon;

-- 앱이 "이 서버에서 켤 수 있는 기능"을 확인하는 함수. 데이터를 읽거나 쓰지 않습니다.
create or replace function public.kitc_features() returns jsonb language sql immutable set search_path='' as $$
 select '{"products": true, "progress": true}'::jsonb
$$;
revoke all on function public.kitc_features() from public;
grant execute on function public.kitc_features() to anon;

commit;
notify pgrst, 'reload schema';

-- 되돌리기 (v5.1 상태로):
--   drop function if exists public.kitc_round_progress(uuid);
--   drop function if exists public.kitc_features();
--   그리고 위 guard_submission 안의 목록에서 'etf','bond','lev','inv' 네 개를 빼고 다시 실행
-- v5.2 상태로만 되돌리려면: kitc_round_progress 만 지우고, kitc_features 를 '{"products": true}' 로 다시 만드세요.
