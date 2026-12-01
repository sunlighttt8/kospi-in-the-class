// End-to-end classroom run: 1 teacher (projector) + 3 students (phones) against the local copy of the
// production schema. Plays all 4 rounds with orders, carry-over holdings, breaking news, an offline
// order that is re-sent, a rejoin code, a rename, and checks every balance in the database.
// Usage: node e2e/classroom.mjs [level=M] [shotsDir]
import assert from 'node:assert/strict';
import { startStatic, wire, launch, devices, resetDb, dump } from './harness.mjs';

const LEVEL = process.argv[2] || 'M';
const OUT = (process.argv[3] || '/tmp/qa/shots') + '/' + LEVEL + '-';
const BASE = 'http://127.0.0.1:8090/';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const errors = [];

await resetDb();
const server = await startStatic(8090);
const browser = await launch();
async function newClient(name, ctxOpts, offlineFlag) {
  const ctx = await browser.newContext(ctxOpts); await wire(ctx, { offline: offlineFlag });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`${name} console: ${m.text()}`); });
  return { ctx, p, name };
}
const shot = (c, n, full = false) => c.p.screenshot({ path: OUT + n + '.png', fullPage: full });
const st = (c, expr) => c.p.evaluate(expr);
async function waitStage(c, stage, round, ms = 20000) {
  await c.p.waitForFunction(([s, r]) => typeof S !== 'undefined' && S.room && S.room.stage === s && (r == null || S.room.round === r), [stage, round], { timeout: ms });
}
async function clickAct(c, act, arg) {
  const sel = arg != null ? `[data-act="${act}"][data-arg="${arg}"]` : `[data-act="${act}"]`;
  await c.p.locator(sel).first().click();
}
async function answer(c, label) { await c.p.locator('[data-ask]', { hasText: label }).first().click(); }

try {
  /* ---------- 진행자: 방 만들기 ---------- */
  const host = await newClient('host', { viewport: { width: 1440, height: 900 } });
  await host.p.goto(BASE);
  await clickAct(host, 'hostStart');
  await host.p.waitForSelector('.level-cards');
  await clickAct(host, 'pickLevel', LEVEL);
  await shot(host, '01-host-setup');
  await clickAct(host, 'createRoom');
  await waitStage(host, 'lobby');
  const code = await st(host, () => S.roomCode);
  assert.equal(code.length, 6); assert.equal(code[0], LEVEL);
  log('room', code);

  /* ---------- 학생 3명 입장 ---------- */
  let aOffline = false;
  const phone = devices['iPhone 13'];
  const A = await newClient('A', { ...phone }, () => aOffline);
  const B = await newClient('B', { ...devices['Pixel 7'] });
  const C = await newClient('C', { ...phone });
  for (const [c, nm] of [[A, '김하늘'], [B, '이도윤'], [C, '박서준']]) {
    await c.p.goto(BASE + '#/play?code=' + code);
    await c.p.fill('#joinName', nm);
    await c.p.click('#joinBtn');
    await waitStage(c, 'lobby');
  }
  // 이름 중복 + 부적절한 이름
  const D = await newClient('D', { ...phone });
  await D.p.goto(BASE + '#/play?code=' + code); await D.p.fill('#joinName', '김하늘'); await D.p.click('#joinBtn');
  await D.p.waitForSelector('#joinErr:not([style*="none"])'); assert.match(await D.p.textContent('#joinErr'), /이미 있어요/);
  await D.p.fill('#joinName', '시발 ㅋㅋ'); await D.p.click('#joinBtn'); assert.match(await D.p.textContent('#joinErr'), /어울리는 이름/);
  await D.ctx.close();
  await shot(A, '02-student-lobby', true);
  await host.p.waitForFunction(() => S.players.length === 3, null, { timeout: 15000 });
  await host.p.waitForTimeout(600);
  await shot(host, '03-host-lobby');

  /* ---------- 진행자: 이름 바꾸기 ---------- */
  const cId = await st(host, () => S.players.find(p => p.name === '박서준').id);
  await clickAct(host, 'hostPlayer', cId);
  await host.p.fill('#rnName', '박서준(3반)');
  await clickAct(host, 'hostRename', cId);
  await host.p.waitForFunction(() => S.players.some(p => p.name === '박서준(3반)'), null, { timeout: 10000 });

  /* ---------- 1라운드 ---------- */
  await clickAct(host, 'hostStartGame');
  await waitStage(host, 'round', 1);
  await host.p.waitForTimeout(1500);
  await shot(host, '04-host-round1-paper');
  await clickAct(host, 'hostTab', 'board'); await host.p.waitForTimeout(500);
  await shot(host, '05-host-round1-board');
  await clickAct(host, 'hostTab', 'paper');
  for (const c of [A, B, C]) await waitStage(c, 'round', 1);
  await A.p.waitForTimeout(1200);
  await shot(A, '06-student-news', true);
  await clickAct(A, 'tab', 'market'); await A.p.waitForTimeout(400);
  await shot(A, '07-student-market', true);

  async function order(c, k, side, pctBtn) {
    if (await c.p.locator('.overlay').count()) await clickAct(c, 'closeOverlay').catch(() => {});
    if (!(await c.p.locator(`.srow[data-act="stock"][data-arg="${k}"]`).count())) { await clickAct(c, 'tab', 'market'); await c.p.waitForTimeout(300); }
    await c.p.locator(`.srow[data-act="stock"][data-arg="${k}"]`).click();
    await c.p.waitForSelector('#ticket');
    if (side === 'sell') await c.p.locator('[data-side="sell"]').click();
    await c.p.locator(`[data-pct="${pctBtn}"]`).click();
    await c.p.locator('#tkBtn').click();
  }
  await clickAct(A, 'stock', 'tech'); await A.p.waitForSelector('#sheetChart'); await A.p.waitForTimeout(500);
  await A.p.locator('[data-sheet-mode="candle"]').click(); await A.p.waitForTimeout(300);
  await A.p.hover('#sheetChart', { position: { x: 200, y: 120 } }); await A.p.waitForTimeout(200);
  await shot(A, '08-student-stock-sheet', true);
  await clickAct(A, 'closeOverlay');
  await order(A, 'tech', 'buy', 50);
  await A.p.waitForFunction(() => S.mySub && S.mySub.alloc.tech > 0, null, { timeout: 10000 });
  await order(A, 'elec', 'buy', 50);
  await A.p.waitForFunction(() => S.mySub && S.mySub.alloc.elec > 0, null, { timeout: 10000 });
  await order(B, 'pharm', 'buy', 100);
  await B.p.waitForFunction(() => S.mySub && S.mySub.alloc.pharm > 0, null, { timeout: 10000 });
  await clickAct(A, 'tab', 'account'); await A.p.waitForTimeout(400);
  await shot(A, '09-student-account', true);
  await host.p.waitForFunction(() => S.subs.length === 2, null, { timeout: 15000 });
  await shot(host, '10-host-round1-progress');

  /* 마감 → 리플레이 */
  async function closeRound(round, expectAsk = true) {
    await host.p.locator('#closeBtn').click();
    if (expectAsk) { await host.p.waitForSelector('[data-ask]'); await answer(host, '마감하고 장 시작'); }
    await waitStage(host, 'reveal', round, 40000);
  }
  await closeRound(1);
  log('round 1 revealed');
  await host.p.waitForTimeout(3500);
  await shot(host, '11-host-replay-mid');
  await A.p.waitForFunction(() => S.room.stage === 'reveal', null, { timeout: 15000 });
  await A.p.waitForTimeout(3000);
  await shot(A, '12-student-replay-mid', true);
  await host.p.waitForSelector('#rpResults:not([hidden])', { timeout: 20000 });
  await host.p.waitForTimeout(2000);
  await host.p.evaluate(() => window.scrollTo(0, 0)); await host.p.waitForTimeout(300);
  await shot(host, '13-host-replay-end');
  await host.p.evaluate(() => document.getElementById('rpResults').scrollIntoView()); await host.p.waitForTimeout(500);
  await shot(host, '14-host-results');
  await A.p.waitForSelector('.big-result .v', { timeout: 20000 }); await A.p.waitForFunction(() => !document.getElementById('srp'), null, { timeout: 20000 });
  await shot(A, '15-student-result', true);

  /* ---------- 2라운드: 보유 이어짐 + 속보 ---------- */
  await clickAct(host, 'hostNext');
  await waitStage(host, 'round', 2);
  for (const c of [A, B, C]) await waitStage(c, 'round', 2);
  await A.p.waitForTimeout(800);
  const aHold = await st(A, () => ({ ...S.holdings }));
  assert.ok(aHold.tech > 0 && aHold.elec > 0, 'A carries tech+elec into round 2');
  const hasBrk2 = await st(host, () => !!(LV.BREAKING && LV.BREAKING[2]));
  if (hasBrk2) {
    await host.p.locator('[data-act="hostBreaking"]').first().click();
    await A.p.waitForSelector('.breaking-modal', { timeout: 15000 });
    await host.p.waitForSelector('.breaking-modal', { timeout: 10000 });
    await shot(host, '16-host-breaking');
    await shot(A, '17-student-breaking');
    await A.p.locator('.breaking-modal [data-act="closeOverlay"]').click();
    await host.p.locator('.breaking-modal [data-act="closeOverlay"]').click();
  }
  await order(A, 'tech', 'sell', 50);
  await A.p.waitForFunction(() => S.mySub && S.mySub.round === 2, null, { timeout: 10000 });
  assert.ok((await st(B, () => S.holdings.pharm)) > 0, 'B carries pharm');
  assert.ok((await st(B, () => cashAfter())) < 60000, 'B has almost no cash before selling');
  await order(B, 'pharm', 'sell', 100);
  await B.p.waitForFunction(() => S.mySub && S.mySub.round === 2 && !S.mySub.alloc.pharm, null, { timeout: 10000 });
  await order(B, 'bank', 'buy', 100);
  await B.p.waitForFunction(() => S.mySub && S.mySub.round === 2 && S.mySub.alloc.bank > 0, null, { timeout: 10000 });
  await host.p.waitForFunction(() => S.subs.length === 2, null, { timeout: 15000 });
  await closeRound(2);
  await host.p.waitForSelector('#rpResults:not([hidden])', { timeout: 25000 });

  /* ---------- 3라운드: 연결 끊긴 상태에서 주문 → 자동 재전송 ---------- */
  await clickAct(host, 'hostNext');
  await waitStage(host, 'round', 3);
  for (const c of [A, B, C]) await waitStage(c, 'round', 3);
  await A.p.waitForTimeout(600);
  aOffline = true;
  await order(A, 'hwa', 'buy', 100);
  await A.p.waitForTimeout(2500);
  assert.equal(await st(A, () => pendingOrders()), true, 'A has an unsent order while offline');
  aOffline = false;
  // 진행자가 10초 타이머를 걸면 마감 직전에 자동 재전송
  await host.p.evaluate(() => API.updateRoom({ deadline: new Date(CLOCK.now() + 9000).toISOString() }));
  await A.p.waitForFunction(() => !pendingOrders() && S.mySub && S.mySub.round === 3 && S.mySub.alloc.hwa > 0, null, { timeout: 25000 });
  log('offline order re-sent');
  await host.p.waitForFunction(() => { const ms = remainMs(); return ms != null && ms <= 0; }, null, { timeout: 15000 });
  // 이 라운드에 속보가 있으면 남은 1분 안에 저절로 떴어야 함
  if (await st(host, () => !!(LV.BREAKING && LV.BREAKING[3]))) {
    assert.ok(await st(host, () => !!S.brkSeen[3]), 'breaking news fired automatically in the last minute');
    for (const c of [host, A, C]) if (await c.p.locator('.breaking-modal').count()) await c.p.locator('.breaking-modal [data-act="closeOverlay"]').click();
  }
  await host.p.locator('#closeBtn').click();
  const brk3 = await st(host, () => !!(LV.BREAKING && LV.BREAKING[3]) && !S.brkSeen[3]);
  if (brk3) { await host.p.waitForSelector('[data-ask]'); await answer(host, '속보 없이 마감'); }
  await waitStage(host, 'reveal', 3, 40000);

  /* ---------- 재입장 코드: B가 다른 폰으로 ---------- */
  await host.p.waitForSelector('#rpResults:not([hidden])', { timeout: 25000 });
  const bId = await st(B, () => S.playerId);
  await clickAct(host, 'hostPlayer', bId);
  await clickAct(host, 'hostIssueRejoin', bId);
  await host.p.waitForSelector('#rjOut .big-code', { timeout: 10000 });
  const pin = (await host.p.textContent('#rjOut .big-code')).trim();
  await clickAct(host, 'closeOverlay');
  const B2 = await newClient('B2', { ...phone });
  await B2.p.goto(BASE + '#/play?code=' + code);
  await B2.p.fill('#joinName', '이도윤');
  await B2.p.locator('details summary').click();
  await B2.p.fill('#rjCode', pin);
  await clickAct(B2, 'rejoin');
  await B2.p.waitForFunction(id => S.playerId === id && S.room && S.room.stage === 'reveal', bId, { timeout: 15000 });
  log('rejoin ok');

  /* ---------- 4라운드 → 최종 ---------- */
  await clickAct(host, 'hostNext');
  await waitStage(host, 'round', 4);
  await waitStage(B2, 'round', 4); await B2.p.waitForTimeout(500);
  await order(B2, 'bank', 'sell', 100);
  await B2.p.waitForFunction(() => S.mySub && S.mySub.round === 4 && !S.mySub.alloc.bank, null, { timeout: 10000 });
  await order(B2, 'tech', 'buy', 50);
  await B2.p.waitForFunction(() => S.mySub && S.mySub.round === 4 && S.mySub.alloc.tech > 0, null, { timeout: 10000 });
  await host.p.waitForFunction(() => S.subs.length >= 1, null, { timeout: 15000 });
  await host.p.locator('#closeBtn').click();
  const brk4 = await st(host, () => !!(LV.BREAKING && LV.BREAKING[4]) && !S.brkSeen[4]);
  if (brk4) { await host.p.waitForSelector('[data-ask]'); await answer(host, '속보 없이 마감'); }
  await host.p.waitForSelector('[data-ask]', { timeout: 5000 }).then(() => answer(host, '마감하고 장 시작')).catch(() => {});
  await waitStage(host, 'reveal', 4, 40000);
  await host.p.waitForSelector('#rpResults:not([hidden])', { timeout: 25000 });
  await clickAct(host, 'hostNext');
  await waitStage(host, 'final');
  await host.p.waitForTimeout(2500);
  await shot(host, '18-host-final');
  await shot(host, '19-host-final-full', true);
  for (const c of [A, B2, C]) await waitStage(c, 'final', null, 20000);
  await A.p.waitForTimeout(1500);
  await shot(A, '20-student-final', true);

  /* ---------- DB 검증 ---------- */
  const db = await dump();
  const room = db.rooms.find(r => r.code === code);
  const players = db.players.filter(p => p.room_id === room.id);
  const subs = db.subs.filter(s => s.room_id === room.id);
  assert.equal(room.stage, 'final');
  for (const p of players) {
    const mine = subs.filter(s => s.player_id === p.id).sort((a, b) => a.round - b.round);
    assert.equal(mine.length, 4, p.name + ' has 4 settled rounds');
    const total = mine.reduce((s, x) => s + Number(x.gain), 0);
    assert.equal(Number(p.balance), 2000000 + total, p.name + ' balance = start + gains');
    let bal = 2000000;
    for (const s of mine) { assert.equal(Number(s.end_balance), bal + Number(s.gain)); bal = Number(s.end_balance); }
  }
  const cRows = subs.filter(s => s.player_id === cId);
  assert.ok(cRows.every(s => Object.keys(s.alloc).length === 0), 'C never ordered -> cash');
  const aId = await st(A, () => S.playerId);
  const a2 = subs.find(s => s.player_id === aId && s.round === 2), a1 = subs.find(s => s.player_id === aId && s.round === 1);
  assert.equal(a2.alloc.elec, a1.alloc.elec, 'A kept elec untouched in round 2 (carry-over)');
  assert.ok(a2.alloc.tech < a1.alloc.tech, 'A sold some tech in round 2');
  const a4 = subs.find(s => s.player_id === aId && s.round === 4), a3 = subs.find(s => s.player_id === aId && s.round === 3);
  assert.deepEqual(a4.alloc, a3.alloc, 'A sent nothing in round 4 -> holdings carried');
  log('DB checks passed', players.map(p => `${p.name}:${p.balance}`).join(' '));

  /* ---------- 같은 학생들과 다시 하기 ---------- */
  await clickAct(host, 'hostRestart');
  await answer(host, '확인');
  await waitStage(host, 'lobby', 0, 20000);
  for (const c of [A, B2, C]) await waitStage(c, 'lobby', 0, 20000);
  // 지난 판에서 본 속보 기록이 지워져야 새 판에서 속보가 다시 뜸 (방 상태를 받은 뒤 같은 갱신 주기 안에 처리됨)
  for (const c of [A, B2, C]) await c.p.waitForFunction(() => Object.keys(S.brkSeen).filter(k => k !== '_r').length === 0, null, { timeout: 10000 });
  // 장 마감 리플레이와 최종 축하도 새 판에서 다시 나와야 함
  await host.p.waitForFunction(() => [1, 2, 3, 4].every(r => SS.get(`kitc_hrp_${S.roomId}_${r}`) == null && SS.get('kitc_conf_' + S.roomId + r) == null), null, { timeout: 10000 });
  await A.p.waitForFunction(() => [1, 2, 3, 4].every(r => SS.get(`kitc_rp_${S.roomId}_${r}_${S.playerId}`) == null), null, { timeout: 10000 });
  const db2 = await dump();
  const room2 = db2.rooms.find(r => r.code === code);
  assert.equal(room2.round, 0); assert.equal(room2.deadline, null);
  assert.equal(db2.subs.filter(s => s.room_id === room2.id).length, 0, 'restart clears submissions');
  assert.ok(db2.players.filter(p => p.room_id === room2.id).every(p => Number(p.balance) === 2000000), 'restart resets balances');
  await clickAct(host, 'hostStartGame');
  await waitStage(host, 'round', 1);
  await waitStage(A, 'round', 1);
  // A는 지난 판 보유 주식 없이 200만원 현금으로 새 판을 시작해야 함
  await A.p.waitForFunction(() => S.targetRound === 1 && Object.keys(S.holdings).length === 0 && myBalance() === 2000000, null, { timeout: 10000 });
  log('restart ok');
} catch (e) {
  console.error('E2E FAILED:', e);
  process.exitCode = 1;
} finally {
  console.log('page errors:', errors.length ? '\n' + errors.join('\n') : 'none');
  if (errors.length) process.exitCode = 1;
  await browser.close(); server.close();
}
