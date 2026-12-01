// Loads the browser game scripts into a Node VM, the same way the page loads them (shared globals).
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../', import.meta.url);
export function loadGame(files = ['assets/data.js', 'assets/market.js', 'assets/engine.js']) {
  const ctx = vm.createContext({ console, Math, Date, JSON });
  for (const f of files) vm.runInContext(fs.readFileSync(new URL(f, root), 'utf8'), ctx, { filename: f });
  return {
    ctx,
    get: expr => vm.runInContext(expr, ctx),
  };
}
