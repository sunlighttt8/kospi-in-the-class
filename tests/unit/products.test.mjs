// v5.2 ETF·채권·레버리지·인버스와 숫자 입장 코드
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './load.mjs';

const g = loadGame();
const NROUNDS = g.get('NROUNDS'), START = g.get('START');

test('products exist only for 중등(3) and 고등(4), and only when the room turns them on', () => {
  assert.deepEqual([...g.get("gameFor('E', true).EN.products")], []);
  assert.deepEqual([...g.get("gameFor('M', true).EN.products")], ['etf', 'bond', 'lev']);
  assert.deepEqual([...g.get("gameFor('H', true).EN.products")], ['etf', 'bond', 'lev', 'inv']);
  assert.deepEqual([...g.get("gameFor('H', false).EN.products")], []);
  assert.equal(g.get("gameFor('H', false).EN.KEYS.length"), 10);
  // 상품을 끈 방은 상품 주문을 정산에서 무시
  const a = g.get("gameFor('H', false).EN.sanitizeAlloc({ tech: 2, etf: 5, lev: 1 })");
  assert.deepEqual(JSON.parse(JSON.stringify(a)), { tech: 2 });
});

test('index ETF tracks the composite index and prices sit on 5-won ticks', () => {
  for (const lv of ['M', 'H']) {
    const MK = g.get(`gameFor('${lv}', true).MK`);
    for (let r = 1; r <= NROUNDS + 1; r++) {
      const etf = MK.price('etf', r), idx = MK.index.at(r);
      assert.ok(Math.abs(etf - idx * 10) <= 2.5, `${lv} r${r} ETF ${etf} vs index ${idx}`);
      for (const k of MK.products) assert.equal(MK.price(k, r) % 5, 0, `${lv} ${k} r${r} tick`);
    }
  }
});

test('leverage and inverse compound the daily index moves (not the monthly move)', () => {
  const MK = g.get("gameFor('H', true).MK");
  for (let r = 1; r <= NROUNDS; r++) {
    const path = [MK.index.at(r), ...MK.index.post(r).map(x => x.c)];
    for (const [k, m] of [['lev', 2], ['inv', -1]]) {
      let v = MK.price(k, r); for (let t = 1; t < path.length; t++) v *= 1 + m * (path[t] / path[t - 1] - 1);
      assert.ok(Math.abs(MK.sellPrice(k, r) - v) <= 2.5, `${k} r${r}`);
    }
  }
  // 한 달 결과는 딱 2배가 아님 (적어도 한 라운드에서 차이가 0.3%p 이상)
  const gaps = [1, 2, 3, 4].map(r => Math.abs(MK.retPct('lev', r) - 2 * (MK.index.at(r + 1) / MK.index.at(r) - 1) * 100));
  assert.ok(gaps.some(x => x >= 0.3), 'volatility drag or compounding shows up');
});

test('bond moves with the rate news: down when rates rise, up when they fall', () => {
  const L = g.get('LEVELS.M'), MK = g.get("gameFor('M', true).MK");
  for (let r = 1; r <= NROUNDS; r++) {
    const rate = L.ROUNDS[r].macro.find(m => m[0] === '기준금리');
    const ret = MK.retPct('bond', r);
    if (/▲/.test(rate[2])) assert.ok(ret < 0, `M r${r} rate hike -> bond down`);
    if (/▼/.test(rate[2])) assert.ok(ret > 0, `M r${r} rate cut -> bond up`);
    assert.ok(Math.abs(ret) < 3, 'bond stays calm');
  }
});

test('charts end on settlement prices and every product candle is valid', () => {
  for (const lv of ['M', 'H']) {
    const MK = g.get(`gameFor('${lv}', true).MK`);
    for (const k of MK.products) for (let r = 1; r <= NROUNDS; r++) {
      const pre = MK.pre(k, r), post = MK.post(k, r);
      assert.equal(pre.length, MK.PRE_DAYS); assert.equal(post.length, MK.POST_DAYS);
      assert.equal(pre.at(-1).c, MK.price(k, r)); assert.equal(post.at(-1).c, MK.sellPrice(k, r));
      for (const c of [...pre, ...post]) assert.ok(c.l <= Math.min(c.o, c.c) && c.h >= Math.max(c.o, c.c) && c.l > 0 && c.v > 0, `${lv} ${k} r${r} ${c.d}`);
      assert.ok(MK.why(k, r).length > 10);
    }
  }
});

test('settlement with products is idempotent and stays within budget', () => {
  const EN = g.get("gameFor('H', true).EN");
  const players = [{ id: 'a' }, { id: 'b' }];
  let subs = [{ player_id: 'a', round: 1, alloc: { etf: 30, bond: 4, lev: 50 }, gain: 0, end_balance: 0 }, { player_id: 'b', round: 1, alloc: { inv: 9999 }, gain: 0, end_balance: 0 }];
  const once = JSON.parse(JSON.stringify(EN.settle(players, subs, 1, 'room')));
  const twice = JSON.parse(JSON.stringify(EN.settle(players, subs, 1, 'room')));
  assert.deepEqual(once, twice);
  for (const row of once.rows) assert.ok(row.invested <= START && row.end_balance === START + row.gain);
  const a = once.rows.find(x => x.player_id === 'a');
  const expect = 30 * (EN.sellAt('etf', 1) - EN.priceAt('etf', 1)) + 4 * (EN.sellAt('bond', 1) - EN.priceAt('bond', 1)) + 50 * (EN.sellAt('lev', 1) - EN.priceAt('lev', 1));
  assert.equal(a.gain, expect);
});

test('entry codes: 6 digits from 2-9 carry the level and the products flag', () => {
  const sum = s => [...s].reduce((a, d) => a + Number(d), 0);
  for (let i = 0; i < 400; i++) {
    let s = ''; for (let j = 0; j < 6; j++) s += String(2 + Math.floor(Math.random() * 8));
    const lv = g.get(`levelFromCode('${s}')`), p = g.get(`productsFromCode('${s}')`);
    assert.equal(lv, ['E', 'M', 'H'][sum(s) % 3]);
    assert.equal(p, lv !== 'E' && Math.floor(sum(s) / 3) % 2 === 1);
  }
  // 예전 영문 코드: 난이도는 첫 글자, 상품은 없음
  assert.equal(g.get("levelFromCode('M7K2QP')"), 'M'); assert.equal(g.get("productsFromCode('M7K2QP')"), false);
  assert.equal(g.get("fmtCode('379459')"), '379 459'); assert.equal(g.get("fmtCode('M7K2QP')"), 'M7K2QP');
});
