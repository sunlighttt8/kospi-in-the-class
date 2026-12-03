// Visual QA: captures every screen in solo mode (phone) and demo mode (projector) without a backend.
// Usage: node e2e/visual.mjs [level=M] [outDir=/tmp/qa/vis] [theme=light|dark]
import { startStatic, wire, launch, devices } from './harness.mjs';
const LEVEL = process.argv[2] || 'M', OUT = (process.argv[3] || '/tmp/qa/vis') + '/', THEME = process.argv[4] || 'light';
import fs from 'node:fs'; fs.mkdirSync(OUT, { recursive: true });
const server = await startStatic(8091);
const browser = await launch();
const errors = [];
async function client(opts, name) {
  const ctx = await browser.newContext(opts); await wire(ctx);
  await ctx.addInitScript(([t]) => { try { localStorage.setItem('kitc_theme_student', JSON.stringify(t)); localStorage.setItem('kitc_theme_x', JSON.stringify(t)); } catch (e) {} }, [THEME]);
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(name + ' console: ' + m.text()); });
  return p;
}
const tag = `${LEVEL}-${THEME}-`;
try {
  /* 학생 · 혼자 연습 */
  const p = await client({ ...devices['iPhone 13'] }, 'solo');
  await p.goto('http://127.0.0.1:8091/');
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + tag + 's00-landing.png' });
  await p.click('[data-act="soloStart"]');
  await p.click(`[data-act="soloLevel"][data-arg="${LEVEL}"]`);
  await p.screenshot({ path: OUT + tag + 's01-solo-setup.png' });
  await p.fill('#soloName', '김하늘');
  await p.click('[data-act="soloBegin"]');
  await p.waitForSelector('.nl-modal'); await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + tag + 's01b-newsletter.png' });
  await p.click('.nl-modal [data-act="newsletterRead"]');
  await p.waitForSelector('.scrap'); await p.waitForTimeout(900);
  await p.screenshot({ path: OUT + tag + 's02-news-top.png' });
  if (await p.locator('.np-ind button.cell').count()) {
    await p.click('.np-ind button.cell >> nth=0'); await p.waitForSelector('.ind-sheet'); await p.waitForTimeout(300);
    await p.screenshot({ path: OUT + tag + 's02b-indicator.png' });
    await p.evaluate(() => history.back()); await p.waitForTimeout(300);
  }
  await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + tag + 's03-news-scrolled.png' });
  await p.evaluate(() => window.scrollTo(0, 1800)); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + tag + 's03b-news-more.png' });
  await p.screenshot({ path: OUT + tag + 's03c-news-full.png', fullPage: true });
  await p.click('[data-act="tab"][data-arg="market"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + tag + 's04-market.png' });
  await p.click('.srow[data-arg="tech"]'); await p.waitForSelector('#sheetChart'); await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + tag + 's05-sheet-top.png' });
  await p.hover('#sheetChart', { position: { x: 60, y: 80 } }); await p.waitForTimeout(150);
  await p.screenshot({ path: OUT + tag + 's05b-sheet-tooltip.png' });
  await p.evaluate(() => { const s = document.querySelector('.sheet'); if (s) s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + tag + 's05c-sheet-bottom.png' });
  await p.evaluate(() => { const s = document.querySelector('.sheet'); if (s) s.scrollTop = 0; });
  await p.fill('#opQty', '12'); await p.waitForTimeout(150);
  await p.screenshot({ path: OUT + tag + 's06a-qty.png' });
  await p.click('[data-pct="50"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + tag + 's06-ticket.png' });
  await p.click('#opBtn'); await p.waitForTimeout(500);
  await p.click('.srow[data-arg="hwa"]'); await p.waitForSelector('#opQty'); await p.click('[data-pct="100"]'); await p.click('#opBtn'); await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + tag + 's07-market-ordered.png' });
  await p.click('[data-act="tab"][data-arg="account"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + tag + 's08-account.png' });
  // 주문 마감 → 대기 화면 → (속보가 있으면 1분 동안 고칠 기회) → 장 시작
  async function closeAndOpen(shots) {
    if (!(await p.locator('#obBtn[data-act="finishOrders"]').count())) { await p.click('[data-act="tab"][data-arg="market"]'); await p.waitForTimeout(200); }
    await p.click('#obBtn');
    if (await p.locator('[data-ask]').count()) await p.locator('[data-ask]').last().click();
    await p.waitForSelector('.wait-card'); await p.waitForTimeout(400);
    if (shots) await p.screenshot({ path: OUT + tag + 's08c-wait.png', fullPage: true });
    await p.waitForFunction(() => S.room.stage !== 'round' || (OVERLAY && OVERLAY.kind === 'breaking'), null, { timeout: 10000 });
    if (await p.locator('.breaking-modal').count()) {
      if (shots) await p.screenshot({ path: OUT + tag + 's08b-breaking.png' });
      await p.click('.breaking-modal [data-act="closeOverlay"]'); await p.waitForTimeout(300);
      if (shots) await p.screenshot({ path: OUT + tag + 's08d-wait-after-breaking.png' });
      await p.evaluate(() => ACT.soloOpen(true));   // 시간이 끝난 것처럼 (참여자가 먼저 열 수는 없음)
    }
  }
  await closeAndOpen(true);
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + tag + 's09-closing.png' });
  await p.waitForSelector('#srp', { timeout: 10000 }); await p.waitForTimeout(4200);
  await p.screenshot({ path: OUT + tag + 's10-replay-mid.png' });
  await p.waitForFunction(() => !document.getElementById('srp'), null, { timeout: 20000 }); await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + tag + 's11-result.png' });
  await p.evaluate(() => window.scrollTo(0, 820)); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + tag + 's12-result-table.png' });
  for (let r = 2; r <= 4; r++) {
    await p.click('[data-act="soloNext"]');
    await p.waitForSelector('.nl-modal'); await p.click('.nl-modal [data-act="newsletterRead"]');
    if (r === 2) { await p.click('[data-act="tab"][data-arg="market"]'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + tag + 's12b-market-holdings.png', fullPage: true }); }
    await closeAndOpen(false);
    await p.waitForSelector('#srp', { timeout: 10000 }); await p.click('[data-act="skipReplay"]'); await p.waitForTimeout(400);
  }
  await p.click('[data-act="soloNext"]'); await p.waitForTimeout(900);
  await p.screenshot({ path: OUT + tag + 's13-final.png' });
  await p.screenshot({ path: OUT + tag + 's13b-final-full.png', fullPage: true });

  /* 진행자 · 데모 */
  const h = await client({ viewport: { width: 1440, height: 900 } }, 'demo');
  await h.goto('http://127.0.0.1:8091/');
  await h.click('[data-act="demoFromLanding"]');
  await h.click(`[data-act="pickLevel"][data-arg="${LEVEL}"]`); await h.waitForTimeout(300);
  await h.screenshot({ path: OUT + tag + 'h01-setup.png' });
  await h.click('[data-act="demoStart"]'); await h.waitForTimeout(800);
  await h.screenshot({ path: OUT + tag + 'h02-lobby.png' });
  await h.click('[data-act="hostStartGame"]'); await h.waitForTimeout(1200);
  await h.screenshot({ path: OUT + tag + 'h03-round-paper.png' });
  if (await h.locator('.np-ind button.cell').count()) {
    await h.click('.np-ind button.cell >> nth=1'); await h.waitForSelector('.ind-wrap'); await h.waitForTimeout(300);
    await h.screenshot({ path: OUT + tag + 'h03e-indicator.png' });
    await h.click('.ind-wrap .ind-x');
  }
  await h.screenshot({ path: OUT + tag + 'h03b-round-paper-full.png', fullPage: true });
  await h.click('[data-act="hostQR"]'); await h.waitForTimeout(400);
  await h.screenshot({ path: OUT + tag + 'h03c-qr-modal.png' });
  await h.click('[data-act="closeOverlay"]');
  await h.click('[data-act="hostMenu"]'); await h.waitForTimeout(300);
  await h.screenshot({ path: OUT + tag + 'h03d-menu.png' });
  await h.click('[data-act="closeOverlay"]');
  await h.click('[data-act="hostTab"][data-arg="board"]'); await h.waitForTimeout(500);
  await h.screenshot({ path: OUT + tag + 'h04-round-board.png' });
  await h.waitForTimeout(13000);
  await h.screenshot({ path: OUT + tag + 'h05-round-progress.png' });
  await h.click('#closeBtn'); await h.waitForTimeout(300);
  if (await h.locator('[data-ask]').count()) { const b = h.locator('[data-ask]', { hasText: '속보 없이 마감' }); if (await b.count()) await b.click(); else await h.locator('[data-ask]').last().click(); }
  await h.waitForSelector('#replayPanel', { timeout: 15000 }); await h.waitForTimeout(4000);
  await h.screenshot({ path: OUT + tag + 'h06-replay-mid.png' });
  await h.waitForSelector('#rpResults:not([hidden])', { timeout: 20000 }); await h.waitForTimeout(2200);
  await h.screenshot({ path: OUT + tag + 'h07-results.png' });
  for (let r = 2; r <= 4; r++) {
    await h.click('[data-act="hostNext"]'); await h.waitForTimeout(13000);
    await h.click('#closeBtn'); await h.waitForTimeout(300);
    if (await h.locator('[data-ask]').count()) { const b = h.locator('[data-ask]', { hasText: '속보 없이 마감' }); if (await b.count()) await b.click(); else await h.locator('[data-ask]').last().click(); }
    await h.waitForSelector('#replayPanel', { timeout: 15000 }); await h.click('[data-act="replaySkip"]'); await h.waitForSelector('#rpResults:not([hidden])', { timeout: 20000 });
  }
  await h.click('[data-act="hostNext"]'); await h.waitForTimeout(2500);
  await h.screenshot({ path: OUT + tag + 'h08-final.png' });
  await h.screenshot({ path: OUT + tag + 'h08b-final-full.png', fullPage: true });
} catch (e) { console.error('VISUAL FAILED', e); process.exitCode = 1; }
finally { console.log('errors:', errors.length ? '\n' + errors.join('\n') : 'none'); await browser.close(); server.close(); }
