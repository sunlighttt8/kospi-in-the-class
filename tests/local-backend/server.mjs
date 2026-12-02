// Local-only PostgREST-compatible API for testing 코스피 인 더 클래스.
//
// It runs the production SQL (supabase/*.sql) on a throwaway local Postgres and executes
// every request as the `anon` role with `request.headers` set — the same way Supabase's
// PostgREST does — so row-level security, triggers and RPCs behave like production.
// Only the subset of the PostgREST API that index.html uses is implemented.
//
// Never point this at the production project. It listens on 127.0.0.1 only.
import http from 'node:http';
import fs from 'node:fs';
import pg from 'pg';

const PORT = Number(process.env.KITC_API_PORT || 54321);
const pool = new pg.Pool({
  host: process.env.KITC_PG_HOST || '127.0.0.1',
  port: Number(process.env.KITC_PG_PORT || 54329),
  user: process.env.KITC_PG_USER || 'postgres',
  password: process.env.KITC_PG_PASSWORD || fs.readFileSync(process.env.KITC_PG_PWFILE || '/var/tmp/kitc-pg.pw', 'utf8').trim(),
  database: process.env.KITC_PG_DB || 'kitc_test',
  max: 24,
});

const TABLES = new Set(['invest_rooms', 'invest_players', 'invest_submissions']);
const RPCS = new Set(['issue_rejoin_code', 'claim_player', 'kitc_features', 'kitc_round_progress']);
const SETOF = new Set(['kitc_round_progress']);   // 여러 줄을 돌려주는 함수: 운영 PostgREST처럼 JSON 배열로
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
const IDENT = /^[a-z_][a-z0-9_]*$/;
const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' };

const stats = { requests: 0, errors: 0, byKey: {} };

function ident(name) {
  if (!IDENT.test(name)) throw apiError(400, 'PGRST100', `Invalid identifier: ${name}`);
  return `"${name}"`;
}
function apiError(status, code, message, details = null, hint = null) {
  const e = new Error(message);
  e.api = { status, body: { code, details, hint, message } };
  return e;
}
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS,HEAD');
  res.setHeader('Access-Control-Allow-Headers', 'authorization,apikey,content-type,prefer,x-client-info,x-game-token,x-room-code,accept,accept-profile,content-profile,range,range-unit');
  res.setHeader('Access-Control-Expose-Headers', 'content-range');
  res.setHeader('Access-Control-Max-Age', '600');
}
function send(res, status, body, headers = {}) {
  cors(res);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  if (body === undefined || body === null) { res.writeHead(status); res.end(); return; }
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(text);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve(null);
      try { resolve(JSON.parse(raw)); } catch (e) { reject(apiError(400, 'PGRST102', 'Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}
function prefer(req) {
  const p = {};
  String(req.headers.prefer || '').split(',').map(s => s.trim()).filter(Boolean).forEach(s => {
    const [k, v] = s.split('='); p[k.trim()] = (v || '').trim();
  });
  return p;
}
function parseValue(v) {
  if (v === 'null') return null;
  return v;
}
// Builds a WHERE clause from PostgREST-style filters (col=op.value).
function buildWhere(params, args) {
  const parts = [];
  for (const [key, raw] of params) {
    if (RESERVED.has(key)) continue;
    const col = ident(key);
    let neg = false, expr = raw;
    if (expr.startsWith('not.')) { neg = true; expr = expr.slice(4); }
    const dot = expr.indexOf('.');
    if (dot < 0) throw apiError(400, 'PGRST100', `Bad filter ${key}=${raw}`);
    const op = expr.slice(0, dot), val = expr.slice(dot + 1);
    let sql;
    if (OPS[op]) { args.push(parseValue(val)); sql = `${col} ${OPS[op]} $${args.length}`; }
    else if (op === 'is') {
      const v = val.toLowerCase();
      if (!['null', 'true', 'false'].includes(v)) throw apiError(400, 'PGRST100', 'Bad is filter');
      sql = `${col} is ${v}`;
    } else if (op === 'in') {
      const inner = val.replace(/^\(/, '').replace(/\)$/, '');
      const items = inner.length ? inner.split(',').map(s => s.replace(/^"|"$/g, '')) : [];
      if (!items.length) sql = 'false';
      else sql = `${col} in (${items.map(it => { args.push(it); return '$' + args.length; }).join(',')})`;
    } else throw apiError(400, 'PGRST100', `Unsupported operator ${op}`);
    parts.push(neg ? `not (${sql})` : sql);
  }
  return parts.length ? ' where ' + parts.join(' and ') : '';
}
function buildSelect(params) {
  const sel = params.get('select');
  if (!sel || sel === '*') return '*';
  return sel.split(',').map(s => s.trim()).filter(Boolean).map(ident).join(',');
}
function buildOrder(params) {
  const o = params.get('order');
  if (!o) return '';
  return ' order by ' + o.split(',').map(term => {
    const [col, ...mods] = term.split('.');
    let s = ident(col);
    if (mods.includes('desc')) s += ' desc'; else s += ' asc';
    if (mods.includes('nullsfirst')) s += ' nulls first';
    if (mods.includes('nullslast')) s += ' nulls last';
    return s;
  }).join(',');
}
function buildLimit(params) {
  let s = '';
  const lim = params.get('limit'), off = params.get('offset');
  if (lim != null) { if (!/^\d+$/.test(lim)) throw apiError(400, 'PGRST100', 'Bad limit'); s += ' limit ' + lim; }
  if (off != null) { if (!/^\d+$/.test(off)) throw apiError(400, 'PGRST100', 'Bad offset'); s += ' offset ' + off; }
  return s;
}
function jsonParam(v) {
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
}

async function withAnon(req, fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query('set local role anon');
    const headers = {};
    for (const [k, v] of Object.entries(req.headers)) headers[k.toLowerCase()] = Array.isArray(v) ? v.join(',') : String(v);
    await client.query("select set_config('request.headers', $1, true), set_config('request.method', $2, true)", [JSON.stringify(headers), req.method]);
    const out = await fn(client);
    await client.query('commit');
    return out;
  } catch (e) {
    try { await client.query('rollback'); } catch (_) {}
    throw e;
  } finally {
    client.release();
  }
}

function pgToApi(e) {
  if (e.api) return e.api;
  const code = e.code || 'XX000';
  let status = 400;
  if (code === '42501') status = 403;
  else if (code === '23505') status = 409;
  else if (code === '23503') status = 409;
  else if (code.startsWith('08') || code.startsWith('53') || code === 'XX000') status = 500;
  return { status, body: { code, details: e.detail || null, hint: e.hint || null, message: e.message } };
}

async function handleTable(req, res, table, params) {
  const pref = prefer(req);
  const wantsObject = String(req.headers.accept || '').includes('application/vnd.pgrst.object+json');
  const rep = pref.return === 'representation';
  const t = 'public.' + ident(table);
  const args = [];
  let sql;
  if (req.method === 'GET' || req.method === 'HEAD') {
    sql = `select coalesce(json_agg(_t), '[]'::json) as body from (select ${buildSelect(params)} from ${t}${buildWhere(params, args)}${buildOrder(params)}${buildLimit(params)}) _t`;
  } else if (req.method === 'POST') {
    const body = await readBody(req);
    const rows = Array.isArray(body) ? body : [body];
    if (!rows.length || rows.some(r => !r || typeof r !== 'object')) throw apiError(400, 'PGRST102', 'Empty or invalid body');
    const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
    cols.forEach(ident);
    const values = rows.map(r => '(' + cols.map(c => {
      if (!(c in r)) return 'default';
      args.push(jsonParam(r[c])); return '$' + args.length;
    }).join(',') + ')').join(',');
    let conflict = '';
    if (params.get('on_conflict')) {
      const oc = params.get('on_conflict').split(',').map(s => ident(s.trim()));
      if (pref.resolution === 'ignore-duplicates') conflict = ` on conflict (${oc.join(',')}) do nothing`;
      else if (pref.resolution === 'merge-duplicates') conflict = ` on conflict (${oc.join(',')}) do update set ${cols.map(c => `${ident(c)} = excluded.${ident(c)}`).join(',')}`;
    } else if (pref.resolution === 'merge-duplicates') {
      conflict = ` on conflict (id) do update set ${cols.map(c => `${ident(c)} = excluded.${ident(c)}`).join(',')}`;
    }
    sql = `with _w as (insert into ${t} (${cols.map(ident).join(',')}) values ${values}${conflict} returning *) select coalesce(json_agg(_t), '[]'::json) as body from (select ${buildSelect(params)} from _w) _t`;
  } else if (req.method === 'PATCH') {
    const body = await readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw apiError(400, 'PGRST102', 'Invalid body');
    const sets = Object.entries(body).map(([c, v]) => { args.push(jsonParam(v)); return `${ident(c)} = $${args.length}`; });
    if (!sets.length) throw apiError(400, 'PGRST102', 'Empty update');
    sql = `with _w as (update ${t} set ${sets.join(',')}${buildWhere(params, args)} returning *) select coalesce(json_agg(_t), '[]'::json) as body from (select ${buildSelect(params)} from _w) _t`;
  } else if (req.method === 'DELETE') {
    sql = `with _w as (delete from ${t}${buildWhere(params, args)} returning *) select coalesce(json_agg(_t), '[]'::json) as body from (select ${buildSelect(params)} from _w) _t`;
  } else {
    throw apiError(405, 'PGRST000', 'Method not allowed');
  }
  const rows = await withAnon(req, async c => (await c.query(sql, args)).rows[0].body);
  const isRead = req.method === 'GET' || req.method === 'HEAD';
  if (wantsObject) {
    if (rows.length !== 1) throw apiError(406, 'PGRST116', 'JSON object requested, multiple (or no) rows returned', `The result contains ${rows.length} rows`);
    return send(res, isRead ? 200 : (req.method === 'POST' ? 201 : 200), rows[0]);
  }
  if (isRead) return send(res, 200, rows, { 'Content-Range': rows.length ? `0-${rows.length - 1}/*` : '*/*' });
  if (rep) return send(res, req.method === 'POST' ? 201 : 200, rows);
  return send(res, req.method === 'POST' ? 201 : 204, null);
}

async function handleRpc(req, res, fn) {
  const body = (await readBody(req)) || {};
  const args = [];
  const named = Object.entries(body).map(([k, v]) => { args.push(jsonParam(v)); return `${ident(k)} := $${args.length}`; });
  const call = `public.${ident(fn)}(${named.join(', ')})`;
  const sql = SETOF.has(fn) ? `select coalesce(json_agg(x), '[]'::json) as body from ${call} x` : `select to_json(${call}) as body`;
  let out;
  try { out = await withAnon(req, async c => (await c.query(sql, args)).rows[0].body); }
  catch (e) { if (e.code === '42883') throw apiError(404, 'PGRST202', 'Could not find the function public.' + fn + ' in the schema cache'); throw e; }   // 운영 PostgREST처럼: 없는 함수는 404
  return send(res, 200, out === undefined ? null : JSON.stringify(out));
}

async function admin(req, res, path) {
  if (path === '/__admin/reset') {
    await pool.query('truncate public.invest_submissions, public.invest_players, public.invest_rooms, private.room_owners, private.player_owners, private.rejoin_codes cascade');
    stats.requests = 0; stats.errors = 0; stats.byKey = {};
    return send(res, 200, { ok: true });
  }
  if (path === '/__admin/counts') {
    const q = async t => Number((await pool.query(`select count(*) from ${t}`)).rows[0].count);
    return send(res, 200, {
      rooms: await q('public.invest_rooms'), players: await q('public.invest_players'),
      submissions: await q('public.invest_submissions'), stats,
    });
  }
  if (path === '/__admin/dump') {
    const rooms = (await pool.query('select * from public.invest_rooms order by created_at')).rows;
    const players = (await pool.query('select * from public.invest_players order by created_at')).rows;
    const subs = (await pool.query('select * from public.invest_submissions order by room_id, round, created_at')).rows;
    return send(res, 200, { rooms, players, subs });
  }
  if (path === '/__admin/expire-rejoin') {
    await pool.query("update private.rejoin_codes set created_at = now() - interval '31 minutes'");
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { message: 'unknown admin path' });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'OPTIONS') return send(res, 204, null);
  try {
    if (url.pathname.startsWith('/__admin/')) return await admin(req, res, url.pathname);
    const m = url.pathname.match(/^\/rest\/v1\/(rpc\/)?([a-z_]+)\/?$/);
    if (!m) throw apiError(404, 'PGRST125', 'Invalid path ' + url.pathname);
    stats.requests++;
    const key = `${req.method} ${m[1] ? 'rpc/' : ''}${m[2]}`;
    stats.byKey[key] = (stats.byKey[key] || 0) + 1;
    if (m[1]) {
      if (!RPCS.has(m[2])) throw apiError(404, 'PGRST202', 'Unknown function ' + m[2]);
      return await handleRpc(req, res, m[2]);
    }
    if (!TABLES.has(m[2])) throw apiError(404, 'PGRST205', 'Unknown table ' + m[2]);
    return await handleTable(req, res, m[2], url.searchParams);
  } catch (e) {
    stats.errors++;
    const { status, body } = pgToApi(e);
    if (process.env.KITC_API_LOG) console.error(req.method, req.url, status, body.code, body.message);
    return send(res, status, body);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[kitc-local-api] listening on http://127.0.0.1:${PORT}/rest/v1 (database ${pool.options.database})`);
});
