// v5.3 종목 묶음 · 시장 지표 설명 · 대기 화면 카드 · 도트 삽화 자르기
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './load.mjs';

const g = loadGame(['assets/data.js', 'assets/learn.js', 'assets/brand.js', 'assets/illust.js']);
const LEARN = () => g.get('LEARN'), ILLUST = () => g.get('ILLUST');

test('stocks, ETFs and bonds are grouped; leverage and inverse are flagged risky', () => {
  assert.equal(g.get("groupOf('tech')"), 'stock');
  for (const k of ['etf', 'lev', 'inv']) assert.equal(g.get(`groupOf('${k}')`), 'etf', k);
  assert.equal(g.get("groupOf('bond')"), 'bond');
  assert.deepEqual(Object.keys(g.get('RISKY')).sort(), ['inv', 'lev']);
});

test('stock names are 3-6 characters and unique', () => {
  const names = g.get('COMPANIES.map(c => c.name)').concat(g.get('Object.values(PRODUCTS).map(p => p.name)'));
  for (const n of names) assert.ok([...n].length >= 3 && [...n].length <= 6, n);
  assert.equal(new Set(names).size, names.length);
});

test('every market indicator shown in the paper has an explanation and a reading', () => {
  let seen = 0;
  for (const lv of ['E', 'M', 'H']) {
    const L = g.get(`LEVELS.${lv}`);
    for (const [r, R] of Object.entries(L.ROUNDS)) {
      for (const [label, value, change] of R.macro || []) {
        const kind = LEARN().kindOf(label);
        assert.ok(kind, `${lv} r${r} ${label} maps to an explanation`);
        const e = LEARN().IND[kind];
        for (const f of ['title', 'short']) assert.ok(e[f] && e[f].length >= 2, `${kind}.${f}`);
        for (const f of ['what', 'who', 'up', 'down', 'remember']) assert.ok(e[f] && e[f].length > 12, `${kind}.${f}`);
        assert.ok(e.effects.length >= 2, `${kind} effects`);
        const read = LEARN().readNow(kind, label, value, change);
        assert.ok(read.includes(value), `${lv} r${r} ${label} reading mentions the value`);
        seen++;
      }
    }
  }
  assert.ok(seen >= 24, 'middle and high papers have three indicators per round');
});

test('wait-screen cards: enough per level, quizzes have an O/X answer and an explanation', () => {
  for (const lv of ['E', 'M', 'H']) {
    const cards = LEARN().cardsFor(lv);
    assert.ok(cards.length >= 15, `${lv} has ${cards.length} cards`);
    const quiz = cards.filter(c => c.ox != null);
    assert.ok(quiz.length >= 5, `${lv} has ${quiz.length} quizzes`);
    // v6.2: 결과 줄이 ‘맞았어요/틀렸어요. 정답은 O/X예요.’를 따로 보여 주므로 풀이는 이유만 (‘맞아요./아니에요.’로 시작하지 않음)
    for (const c of quiz) { assert.equal(typeof c.ox, 'boolean'); assert.ok(c.b.length >= 10, c.t); assert.doesNotMatch(c.b, /^(맞아요|아니에요)/, c.t); }
    for (const c of cards) assert.ok(c.t.length <= 60 && c.b.length <= 140, c.t);
  }
  // 초등 카드에는 고등 용어가 나오지 않음
  for (const c of LEARN().cardsFor('E')) assert.doesNotMatch(c.t + c.b, /PER|레버리지|인버스|채권|컨센서스/, c.t);
});

test('square thumbnails keep the animal inside the crop', () => {
  for (const k of ILLUST().keys) {
    const svg = ILLUST().svg(k, { square: true });
    const [x0, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    assert.equal(w, h, `${k} square`);
    assert.ok(x0 >= 0 && x0 + w <= 320, `${k} crop inside the scene`);
  }
  // 장면은 같은 그림을 다시 그리지 않음(캐시)
  assert.equal(ILLUST().svg('oil'), ILLUST().svg('oil'));
});
