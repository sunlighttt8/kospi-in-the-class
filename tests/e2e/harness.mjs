// Test harness: serves the repo locally and routes every external dependency to local copies.
// - jsDelivr (supabase-js, fonts)  -> tests/node_modules
// - Supabase project URL           -> local PostgREST-compatible API on 127.0.0.1:54321 (local Postgres)
// Nothing here talks to the production Supabase project.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
export const { chromium, devices } = pw;

const ROOT = new URL('../../', import.meta.url).pathname;
const NM = new URL('../node_modules/', import.meta.url).pathname;
const API = process.env.KITC_API || 'http://127.0.0.1:54321';
const PROD = 'https://jfooezuqzskkjyfbthej.supabase.co';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };

export function startStatic(port = 8090) {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r(server)));
}
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'access-control-expose-headers': 'content-range' };
export async function wire(context, opts = {}) {
  await context.route('https://cdn.jsdelivr.net/**', async route => {
    const u = new URL(route.request().url());
    const m = u.pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/);
    if (!m) return route.fulfill({ status: 404, body: 'unmapped' });
    let file = path.join(NM, m[1], m[2]);
    if (!fs.existsSync(file)) file = file.replace(/\.min\.(js|css)$/, '.$1');
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: 'missing ' + file });
    return route.fulfill({ status: 200, headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'access-control-allow-origin': '*' }, body: fs.readFileSync(file) });
  });
  await context.route(PROD + '/**', async route => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (opts.offline && opts.offline()) return route.abort('internetdisconnected');
    const target = API + req.url().slice(PROD.length);
    const headers = { ...req.headers() }; delete headers.host; delete headers.origin;
    try {
      const res = await fetch(target, { method: req.method(), headers, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer() });
      const body = Buffer.from(await res.arrayBuffer());
      const h = { ...CORS, 'content-type': res.headers.get('content-type') || 'application/json' };
      if (res.headers.get('content-range')) h['content-range'] = res.headers.get('content-range');
      return route.fulfill({ status: res.status, headers: h, body });
    } catch (e) { return route.abort('failed'); }
  });
  await context.route('https://api.qrserver.com/**', r => r.abort());
}
export async function resetDb() { await fetch(API + '/__admin/reset'); }
export async function dump() { return (await fetch(API + '/__admin/dump')).json(); }
export async function launch() { return chromium.launch({ args: ['--no-sandbox', '--font-render-hinting=none'] }); }
