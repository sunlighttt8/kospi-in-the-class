// 읽기 전용 점검. 방·학생·주문·DB 설정을 바꾸지 않습니다.
//   node scripts/check.mjs          구문·구성·버전·비밀값 패턴·콘텐츠 무결성
//   node scripts/check.mjs --live   + 배포된 GitHub Pages 파일이 로컬과 같은지
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = p => fs.readFile(new URL(p, root), 'utf8');
const html = await read('index.html');

// 1) index.html이 불러오는 자체 스크립트·스타일
const assets = [...html.matchAll(/(?:src|href)="(assets\/[^"?]+)\?v=([^"]+)"/g)].map(m => ({ path: m[1], v: m[2] }));
assert.ok(assets.length >= 15, 'index.html loads the app assets');
const versions = new Set(assets.map(a => a.v));
assert.equal(versions.size, 1, 'every asset uses the same ?v= version');
const [ver] = versions;

// 2) 스크립트 구문 + 한 컨텍스트에서 순서대로 실행해 전역 이름 충돌·초기화 오류 확인
const scripts = assets.filter(a => a.path.endsWith('.js'));
const ctx = vm.createContext({ console, Math, Date, JSON, window: {}, navigator: {}, performance: { now: () => 0 } });
for (const a of scripts) {
  const code = await read(a.path);
  new vm.Script(code, { filename: a.path });
  if (/assets\/(data|market|engine|brand)\.js$/.test(a.path)) vm.runInContext(code, ctx, { filename: a.path });
}
assert.equal(vm.runInContext('KITC_VERSION', ctx), ver, 'data.js KITC_VERSION matches index.html ?v=');

// 3) 콘텐츠 무결성 (난이도 3개 × 4라운드)
const report = JSON.parse(vm.runInContext(`JSON.stringify(LEVEL_ORDER.map(code => { const g = gameFor(code); const L = g.L; return { code, rounds: [1,2,3,4].map(r => ({ items: L.NEWS[r].items.length, why: Object.keys(L.NEWS[r].why || {}).length, ret: Object.keys(L.RETURNS[r]).length, endOk: COMPANIES.every(c => g.MK.post(c.k, r).at(-1).c === g.MK.sellPrice(c.k, r)) })) }; }))`, ctx));
for (const lv of report) for (const [i, r] of lv.rounds.entries()) {
  assert.ok(r.items >= 5 && r.why === 10 && r.ret === 10 && r.endOk, `${lv.code} round ${i + 1} content`);
}
// 3-1) ETF·채권 (중등·고등): 일봉 끝값 = 정산 가격, 5원 단위, 설명 문장
const prod = JSON.parse(vm.runInContext(`JSON.stringify(LEVEL_ORDER.map(code => { const g = gameFor(code, true); return { code, keys: g.EN.products, ok: g.EN.products.every(k => [1,2,3,4].every(r => g.MK.post(k, r).at(-1).c === g.MK.sellPrice(k, r) && g.MK.pre(k, r).at(-1).c === g.MK.price(k, r) && g.MK.price(k, r) % 5 === 0 && g.MK.why(k, r).length > 10)) }; }))`, ctx));
assert.deepEqual(prod.map(p => p.keys.length), [0, 3, 4], 'products per level (E none, M 3, H 4)');
for (const p of prod) assert.ok(p.ok, `${p.code} product prices and explanations`);
const sqlProducts = await read('supabase/2026-12-02-v5.2-products.sql');
for (const k of ['etf', 'bond', 'lev', 'inv']) assert.ok(sqlProducts.includes(`'${k}'`), 'migration allows ' + k);

// 4) 연결 설정과 비밀값 패턴
const live = await read('assets/live.js');
assert.ok(live.includes('https://jfooezuqzskkjyfbthej.supabase.co'), 'Supabase project URL');
const secret = /gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]+|sb_secret_[A-Za-z0-9_-]+|service_role/;
for (const p of ['index.html', ...assets.map(a => a.path)]) assert.ok(!secret.test(await read(p)), 'no secret credential pattern in ' + p);

// 5) 스키마 스냅샷
const meta = JSON.parse(await read('supabase/snapshots/2026-12-01-schema.json'));
assert.equal(meta.project, 'jfooezuqzskkjyfbthej');
assert.ok(meta.columns.some(c => c.table === 'invest_rooms' && c.column === 'deadline'));

const result = { version: ver, assets: assets.length, levels: report.map(l => l.code).join(','), syntax: 'passed', content: 'passed', products: prod.map(p => p.code + ':' + (p.keys.join('/') || '-')).join(' '), secrets: 'none found',
  scope: 'Static checks only. Gameplay is covered by tests/ (unit + local-backend E2E).' };

if (process.argv.includes('--live')) {
  const base = 'https://sunlighttt8.github.io/kospi-in-the-class/';
  const norm = s => s.replace(/\r\n/g, '\n').trimEnd();
  const files = ['index.html', ...assets.map(a => a.path)];
  const hashes = {};
  for (const f of files) {
    const res = await fetch(base + (f === 'index.html' ? '' : f) + '?check=' + Date.now(), { cache: 'no-store' });
    assert.ok(res.ok, 'published ' + f);
    const remote = norm(await res.text()), local = norm(await read(f));
    assert.equal(remote, local, 'published file matches local: ' + f);
    hashes[f] = createHash('sha256').update(local).digest('hex').slice(0, 12);
  }
  result.liveSite = 'matches'; result.liveHashes = hashes;
}
console.log(JSON.stringify(result, null, 2));
