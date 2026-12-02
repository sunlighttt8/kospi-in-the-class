# 테스트

운영 Supabase 프로젝트에는 아무것도 보내지 않습니다.

## 단위 테스트

```sh
cd tests
npm install
npm run unit
```

## 로컬 복제 DB + 브라우저 통합 테스트

1. Postgres 16을 로컬에서 띄웁니다(127.0.0.1:54329, 사용자 `postgres`, 비밀번호 파일 `/var/tmp/kitc-pg.pw` 또는 `KITC_PG_PASSWORD`).
2. 테스트 DB를 만들고 운영 SQL을 순서대로 적용합니다.

   ```sh
   psql -c "create database kitc_test"
   for f in tests/local-backend/00-supabase-roles.sql supabase/2026-11-24-initial.sql supabase/2026-11-24-v3.sql tests/local-backend/90-production-grants.sql; do psql -d kitc_test -f "$f"; done
   psql -d kitc_test -c "alter database kitc_test set timezone to 'UTC'"
   ```

   `90-production-grants.sql`은 2026-12-01 스냅샷에서 확인한 운영 권한을 재현합니다. 권장 권한안을 시험하려면 그 뒤에 `supabase/2026-12-02-v5-grants-recommended.sql`을 적용하세요.
3. 로컬 API를 띄웁니다: `npm run backend` (127.0.0.1:54321). 요청마다 `anon` 역할과 `request.headers`를 설정해 RLS·트리거·RPC가 운영처럼 동작합니다.
4. 통합 테스트: `node e2e/classroom.mjs M` (난이도 E·M·H). 화면 점검용 스크린샷: `node e2e/visual.mjs M /tmp/shots light`.
5. v5.3 SQL 시험: 테스트 DB에 `supabase/2026-12-02-v5.3-classroom.sql`을 적용한 뒤 `KITC_PRODUCTS=1 node e2e/classroom.mjs M` (또는 H). 적용 전에는 상품 스위치가 꺼져 있고 대기 화면이 '선생님 화면에서 볼 수 있어요'로 안내하는지를, 적용 후에는 상품 주문·정산과 대기 화면의 마감한 친구 목록(3명 중 2명)을 확인합니다. 로컬 API는 운영 PostgREST처럼 없는 함수에 404(PGRST202)를 돌려주고, 여러 줄을 돌려주는 함수(`kitc_round_progress`)는 JSON 배열로 돌려줍니다.
6. 통합 테스트가 확인하는 v5.3 흐름: 주문은 **주문 마감** 전까지 폰에만 있음, 지표 설명·종목 상세가 휴대폰 뒤로 가기로 닫힘, 모두 마감하면 진행자가 누르지 않아도 장이 열림(1라운드), 마감 뒤 속보 창에서 주문 고치기(2라운드), 마감하지 않은 학생의 담아 둔 주문이 진행자 마감 때 자동 접수(2라운드), 연결이 끊긴 채 누른 주문 마감이 시간 끝나기 전에 자동 재전송되고 시간이 끝나면 저절로 장이 열림(3라운드).

브라우저는 Playwright(Chromium)를 씁니다. jsDelivr 요청은 `tests/node_modules`의 같은 버전 파일로, Supabase 요청은 로컬 API로 돌려보냅니다.
