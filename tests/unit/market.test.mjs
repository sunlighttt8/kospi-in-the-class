import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './load.mjs';

const g = loadGame();
const plain = x => JSON.parse(JSON.stringify(x));
const COMPANIES = g.get('COMPANIES'), NROUNDS = g.get('NROUNDS'), LEVELS = g.get('LEVELS');
const LEVEL_CODES = ['E', 'M', 'H'];
const forLevels = fn => LEVEL_CODES.forEach(code => { const G = g.get(`gameFor('${code}')`); fn(G.MK, G.L, code); });

test('round prices sit on real KRX tick sizes and follow RETURNS within rounding', () => forLevels((MARKET, L) => {
  const RETURNS = L.RETURNS;
  for (const c of COMPANIES) {
    assert.equal(MARKET.price(c.k, 1), c.price);
    for (let r = 1; r <= NROUNDS + 1; r++) {
      const p = MARKET.price(c.k, r);
      assert.ok(Number.isInteger(p) && p > 0, `${c.k} r${r} integer`);
      assert.equal(p % MARKET.tickSize(p), 0, `${c.k} r${r} ${p} on tick`);
    }
    for (let r = 1; r <= NROUNDS; r++) {
      const diff = Math.abs(MARKET.retPct(c.k, r) - RETURNS[r][c.k]);
      assert.ok(diff < 0.25, `${L.code} ${c.k} r${r} return ${MARKET.retPct(c.k, r)} vs ${RETURNS[r][c.k]}`);
    }
  }
}));

test('charts end exactly on the settlement prices and every candle is valid', () => forLevels((MARKET, L) => {
  for (const c of COMPANIES) for (let r = 1; r <= NROUNDS; r++) {
    const pre = MARKET.pre(c.k, r), post = MARKET.post(c.k, r);
    assert.equal(pre.length, MARKET.PRE_DAYS);
    assert.equal(post.length, MARKET.POST_DAYS);
    assert.equal(pre.at(-1).c, MARKET.price(c.k, r), `${c.k} r${r} pre close = buy price`);
    assert.equal(post.at(-1).c, MARKET.sellPrice(c.k, r), `${c.k} r${r} post close = sell price`);
    for (const x of [...pre, ...post]) {
      assert.ok(x.h >= Math.max(x.o, x.c) && x.l <= Math.min(x.o, x.c) && x.l > 0, `${c.k} r${r} ${x.d} OHLC`);
      for (const v of [x.o, x.h, x.l, x.c]) assert.equal(v % MARKET.tickSize(v), 0, `${c.k} r${r} ${x.d} tick ${v}`);
      assert.ok(x.v > 0);
      const w = new Date(x.d + 'T00:00:00Z').getUTCDay();
      assert.ok(w !== 0 && w !== 6, 'weekday ' + x.d);
    }
    assert.ok(pre.at(-1).d < post[0].d, 'post window starts after pre window');
  }
}));

test('charts match the numbers quoted in the news', () => {
  const MARKET = g.get("gameFor('H')").MK, MM = g.get("gameFor('M')").MK;
  const threeMonth = (k, r) => { const pre = MARKET.pre(k, r); return (pre.at(-1).c / pre[pre.length - 61].c - 1) * 100; };
  assert.ok(threeMonth('pharm', 1) >= 70, 'R1 새싹제약 "최근 3개월간 70% 넘게"');
  const t2 = threeMonth('telecom', 2); assert.ok(t2 >= 85 && t2 <= 110, 'R2 픽셀게임즈 "3개월 동안 2배 가까이" ' + t2);
  const pharm3 = MARKET.pre('pharm', 3); assert.ok(pharm3.at(-1).c / pharm3[0].o > 2.4, 'R3 새싹제약 "3배" 랠리');
  const tm = p => (p.at(-1).c / p[p.length - 61].c - 1) * 100;
  const m1 = tm(MM.pre('telecom', 1)); assert.ok(m1 >= 36 && m1 <= 46, '중등 R1 픽셀게임즈 "석 달 새 40%" ' + m1);
  const m4 = tm(MM.pre('hwa', 4)); assert.ok(m4 >= 45 && m4 <= 56, '중등 R4 톡톡케미칼 "석 달 새 50%" ' + m4);
});

test('market data is deterministic', () => forLevels((MARKET, L, code) => {
  const again = loadGame().get(`gameFor('${code}')`).MK;
  for (const c of COMPANIES) for (let r = 1; r <= NROUNDS; r++) {
    assert.deepEqual(plain(again.post(c.k, r)), plain(MARKET.post(c.k, r)));
    assert.deepEqual(plain(again.pre(c.k, r)), plain(MARKET.pre(c.k, r)));
  }
}));

test('composite index is continuous across rounds', () => forLevels(MARKET => {
  for (let r = 1; r < NROUNDS; r++) {
    const endPost = MARKET.index.post(r).at(-1).c, nextPre = MARKET.index.pre(r + 1).at(-1).c;
    assert.ok(Math.abs(endPost - nextPre) < 1e-6, `index r${r}`);
  }
  assert.ok(Math.abs(MARKET.index.at(1) - 2000) < 1e-9);
}));

test('shocks dip the chart mid-month but leave the settlement price untouched', () => forLevels((MARKET, L) => {
  for (let r = 1; r <= NROUNDS; r++) for (const s of MARKET.shocks(r)) {
    assert.ok(s.day + s.rec < MARKET.POST_DAYS, 'shock recovers inside the window');
    for (const k of s.keys) {
      const post = MARKET.post(k, r);
      assert.equal(post.at(-1).c, MARKET.sellPrice(k, r));
      assert.ok(post[s.day - 1].c < post[s.day - 2].c * 1.01, `${L.code} r${r} ${k} drops on shock day`);
    }
  }
}));

test('every level has complete content for four rounds', () => {
  for (const code of LEVEL_CODES) {
    const L = LEVELS[code];
    for (let r = 1; r <= NROUNDS; r++) {
      assert.ok(L.NEWS[r].items.length >= 5, code + r + ' news');
      assert.ok(L.NEWS[r].lesson.length > 40, code + r + ' lesson');
      assert.equal(Object.keys(L.RETURNS[r]).length, COMPANIES.length);
      assert.ok(L.ROUNDS[r].day && L.STORY[r] && L.TAGS[r] && L.HEADLINE_TONE[r], code + r + ' meta');
      if (L.BREAKING && L.BREAKING[r]) assert.ok(COMPANIES.some(c => c.k === L.BREAKING[r].k));
    }
  }
  assert.equal(g.get("levelFromCode('M7K2QP')"), 'M');
  assert.equal(g.get("levelFromCode('ABCDE')"), 'H');
  assert.equal(g.get("levelFromCode('E23456')"), 'E');
});
