-- 코스피 인 더 클래스 v5.2 — ETF·채권·레버리지·인버스 주문 허용 (선택 적용)
--
-- 왜 필요한가: 학생 기기가 보내는 주문은 DB 규칙(private.guard_submission)이 종목 이름을 검사합니다.
--   지금 규칙은 회사 10곳만 허용하므로, ETF·채권 주문(etf·bond·lev·inv)을 받으려면 이 목록을 넓혀야 합니다.
-- 적용 전: 앱이 스스로 확인해서 실제 수업은 주식 10종목만으로 진행합니다(혼자 연습·미리 보기는 상품 사용 가능).
-- 적용 후: [새 게임 만들기] 화면에서 "ETF·채권도 사고팔기"를 켤 수 있습니다(중등·고등).
--
-- · 기존 방·학생·주문 기록은 건드리지 않습니다. 여러 번 실행해도 결과가 같습니다.
-- · 수업이 진행 중이지 않을 때 Supabase SQL Editor에서 한 번 실행하세요.
-- · 되돌리기는 맨 아래 주석을 참고하세요.

begin;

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

-- 앱이 "이 서버에서 ETF·채권을 받을 수 있나"를 확인하는 함수. 데이터를 읽거나 쓰지 않습니다.
create or replace function public.kitc_features() returns jsonb language sql immutable set search_path='' as $$
 select '{"products": true}'::jsonb
$$;
revoke all on function public.kitc_features() from public;
grant execute on function public.kitc_features() to anon;

commit;
notify pgrst, 'reload schema';

-- 되돌리기 (v5.1 상태로):
--   drop function if exists public.kitc_features();
--   그리고 위 guard_submission 안의 목록에서 'etf','bond','lev','inv' 네 개를 빼고 다시 실행
