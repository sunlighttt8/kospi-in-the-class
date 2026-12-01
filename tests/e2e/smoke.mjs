import { startStatic, wire, launch, devices } from './harness.mjs';
const server = await startStatic(8090);
const browser = await launch();
const out = '/tmp/qa/shots/';
const errors = [];
async function page(ctxOpts, name, fn) {
  const ctx = await browser.newContext(ctxOpts); await wire(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(name + ': ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(name + ' console: ' + m.text()); });
  await fn(p); await ctx.close();
}
await page({ viewport: { width: 1440, height: 900 } }, 'landing-desktop', async p => {
  await p.goto('http://127.0.0.1:8090/'); await p.waitForTimeout(3500);
  await p.screenshot({ path: out + 'landing-desktop.png' });
});
await page({ ...devices['iPhone 13'] }, 'landing-mobile', async p => {
  await p.goto('http://127.0.0.1:8090/'); await p.waitForTimeout(2500);
  await p.screenshot({ path: out + 'landing-mobile.png', fullPage: true });
});
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await browser.close(); server.close();
