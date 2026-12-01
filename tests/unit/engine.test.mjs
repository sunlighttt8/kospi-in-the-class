import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './load.mjs';

const g = loadGame();
const plain = x => JSON.parse(JSON.stringify(x));
const G = g.get("gameFor('H')");
const ENGINE = G.EN, MARKET = G.MK, START = g.get('START'), NROUNDS = g.get('NROUNDS');

test('fitAlloc never exceeds the budget', () => {
  const a = ENGINE.fitAlloc({ elec: 100, tech: 100, bogus: 5, net: -3 }, 1, START);
  assert.ok(ENGINE.costOf(a, 1) <= START);
  assert.equal(a.bogus, undefined); assert.equal(a.net, undefined);
});

test('settle is idempotent and carries holdings when a student sends no order', () => {
  const players = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  let subs = [
    { player_id: 'a', round: 1, alloc: { tech: 10, elec: 5 }, gain: 0, end_balance: 0 },
    { player_id: 'b', round: 1, alloc: {}, gain: 0, end_balance: 0 },
  ];
  const s1 = ENGINE.settle(players, subs, 1, 'room');
  const s1b = ENGINE.settle(players, s1.rows, 1, 'room');
  assert.deepEqual(plain(s1b.rows), plain(s1.rows), 'second settlement identical');
  assert.equal(s1.newBal.c, START, 'no order in round 1 = cash');
  const a1 = s1.rows.find(r => r.player_id === 'a');
  assert.equal(a1.gain, 10 * (MARKET.sellPrice('tech', 1) - MARKET.price('tech', 1)) + 5 * (MARKET.sellPrice('elec', 1) - MARKET.price('elec', 1)));
  // round 2: nobody sends orders -> a keeps tech 10 / elec 5
  subs = [...s1.rows];
  const s2 = ENGINE.settle(players, subs, 2, 'room');
  const a2 = s2.rows.find(r => r.player_id === 'a');
  assert.deepEqual(plain(a2.alloc), { elec: 5, tech: 10 });
  assert.equal(a2.end_balance, a1.end_balance + a2.gain);
  // held value at round-2 prices equals round-1 closing value, so nothing is trimmed
  assert.equal(ENGINE.costOf(a2.alloc, 2), ENGINE.valueAtClose(a1.alloc, 1));
  assert.deepEqual(plain(ENGINE.settle(players, [...s1.rows, ...s2.rows], 2, 'room').rows), plain(s2.rows));
});

test('ledger reconstructs quantity, average cost and realized P&L', () => {
  const hist = [
    { round: 1, alloc: { tech: 10 } },
    { round: 2, alloc: { tech: 15 } },
    { round: 3, alloc: { tech: 5 } },
  ];
  const L = ENGINE.ledger(hist, 4);
  const p1 = MARKET.price('tech', 1), p2 = MARKET.price('tech', 2), p3 = MARKET.price('tech', 3);
  const avg = (10 * p1 + 5 * p2) / 15;
  assert.equal(L.pos.tech.qty, 5);
  assert.ok(Math.abs(L.pos.tech.avg - avg) < 1e-6);
  assert.ok(Math.abs(L.realized - 10 * (p3 - avg)) < 1e-6);
  // realized + unrealized == total gains of the rounds
  const total = hist.reduce((s, h) => s + ENGINE.computeGain(h.alloc, h.round).gain, 0);
  const unreal = 5 * (MARKET.price('tech', 4) - L.pos.tech.avg);
  assert.ok(Math.abs(L.realized + unreal - total) < 1e-6);
});

test('orders lists buys and sells between holdings and target', () => {
  const o = ENGINE.orders({ tech: 5, elec: 3 }, { tech: 8, net: 4 }, 2);
  assert.deepEqual(plain(o.map(x => [x.k, x.side, x.qty])), [['elec', 'sell', 3], ['net', 'buy', 4], ['tech', 'buy', 3]]);
});

test('bots always stay within budget and use valid keys on every level', () => {
  for (const code of ['E', 'M', 'H']) {
    const EN = g.get(`gameFor('${code}')`).EN;
    for (const style of Object.keys(EN.BOT_STYLES)) for (let r = 1; r <= NROUNDS; r++) {
      const a = EN.botAlloc(style, r, START);
      assert.ok(EN.costOf(a, r) <= START, code + style + r);
      Object.keys(a).forEach(k => assert.ok(EN.KEYS.includes(k)));
    }
  }
});

test('awards and review summarize a full game', () => {
  const players = [{ id: 'a', name: 'A', balance: 0 }, { id: 'b', name: 'B', balance: 0 }];
  let subs = [];
  for (let r = 1; r <= NROUNDS; r++) {
    subs.push({ player_id: 'a', round: r, alloc: ENGINE.botAlloc('analyst', r, START), gain: 0, end_balance: 0 });
    subs = ENGINE.settle(players, subs, r, 'room').rows.concat(subs.filter(s => s.round !== r && !(s.round === r)));
    subs = dedupe(subs);
  }
  const bal = {}; subs.forEach(s => { if (s.round === NROUNDS) bal[s.player_id] = s.end_balance; });
  players.forEach(p => { p.balance = bal[p.id]; });
  const aw = ENGINE.awards(players, subs);
  assert.ok(aw.find(x => x.id === 'top'));
  assert.equal(ENGINE.review(subs.filter(s => s.player_id === 'a')).length, NROUNDS);
  function dedupe(list) { const m = new Map(); list.forEach(s => m.set(s.player_id + '|' + s.round, s)); return [...m.values()]; }
});

test('a student who only held cash wins no skill awards', () => {
  const players = [{ id: 'a', name: 'A', balance: 0 }, { id: 'c', name: 'C', balance: 0 }];
  let subs = [];
  for (let r = 1; r <= NROUNDS; r++) {
    if (r === 1) subs.push({ player_id: 'a', round: 1, alloc: ENGINE.botAlloc('analyst', 1, START), gain: 0, end_balance: 0 });
    const m = new Map(); subs.concat(ENGINE.settle(players, subs, r, 'room').rows).forEach(s => m.set(s.player_id + '|' + s.round, s)); subs = [...m.values()];
  }
  players.forEach(p => { p.balance = subs.find(s => s.player_id === p.id && s.round === NROUNDS).end_balance; });
  const aw = ENGINE.awards(players, subs);
  for (const id of ['round', 'trap', 'steady', 'diverse', 'contra']) {
    const x = aw.find(w => w.id === id);
    if (x) assert.notEqual(x.who.id, 'c', `cash-only student must not win "${x.title}"`);
  }
});
