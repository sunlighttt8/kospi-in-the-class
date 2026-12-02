/* =============================================================================
   코스피 인 더 클래스 — 상태 · 서버 연결 · 동기화
   · Supabase(방·학생·주문) 구조와 보안 규칙은 v4와 같습니다. ETF·채권 주문만 추가 SQL(v5.2)이 깔린 서버에서 켜집니다.
   · 기기 토큰(x-game-token)으로 진행자/학생 권한을 확인하고, 방 코드(x-room-code)로 방을 읽습니다.
   · 모든 요청은 시간 제한이 있고, 끊기면 자동으로 다시 시도·재동기화합니다.
   ============================================================================= */
const CFG = {
  url: 'https://jfooezuqzskkjyfbthej.supabase.co',
  key: 'sb_publishable_qTUqE7CrZDNN98V6QRSEpg_HCvksNAE',   // 프런트엔드용 공개키 (비밀키 아님)
};
const GAME_TOKEN = (() => {
  const K = 'kitc_game_token'; let t = null;
  try { t = localStorage.getItem(K); } catch (e) {}
  if (!/^[a-f0-9]{64}$/.test(t || '')) { const b = new Uint8Array(32); crypto.getRandomValues(b); t = Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem(K, t); } catch (e) {} }
  return t;
})();
let ROOM_CODE_HDR = '';
/* 서버 시계 보정: 기기 시계가 틀려도 모든 화면의 타이머가 같게 */
const CLOCK = {
  offset: Number(LS.get('kitc_clock_offset')) || 0,
  now() { return Date.now() + this.offset; },
  learn(serverIso, t0, t1) { const s = Date.parse(serverIso); if (!s) return; const off = s - (t0 + t1) / 2; if (Math.abs(off - this.offset) > 1200) { this.offset = off; LS.set('kitc_clock_offset', off); } },
  learnHeader(dateHdr, t0, t1) { const s = Date.parse(dateHdr || ''); if (!s) return; const off = s + 500 - (t0 + t1) / 2; if (Math.abs(off - this.offset) > 2500) { this.offset = off; LS.set('kitc_clock_offset', off); } },
};
const REQ_TIMEOUT = 9000;
function gameFetch(input, init = {}) {
  // 다른 기기에서 넘겨받은 진행자 키가 있으면 진행자 요청에는 그 키를 씀 (학생용 기기 키는 그대로)
  const tok = S.role === 'host' && S.hostKey ? S.hostKey : GAME_TOKEN;
  const h = new Headers(init.headers || {}); h.set('x-game-token', tok); if (ROOM_CODE_HDR) h.set('x-room-code', ROOM_CODE_HDR);
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), REQ_TIMEOUT);
  const t0 = Date.now();
  return fetch(input, { ...init, headers: h, signal: ctl.signal }).then(res => { CLOCK.learnHeader(res.headers.get('date'), t0, Date.now()); return res; }).finally(() => clearTimeout(timer));
}
let sb = null;
try { if (window.supabase && CFG.url && CFG.key) sb = window.supabase.createClient(CFG.url, CFG.key, { global: { fetch: gameFetch }, auth: { persistSession: false, autoRefreshToken: false } }); } catch (e) { console.warn(e); }
const LIVE_OK = !!sb;
async function q(p) { const r = await p; if (r.error) { const e = new Error(r.error.message || '요청 실패'); e.code = r.error.code; throw e; } return r.data; }
const isNetErr = e => !e || !e.code || /fetch|network|abort|timeout|Failed/i.test(e.message || '');
/* 서버 기능 확인: ETF·채권 주문 권한(supabase/2026-12-02-v5.2-products.sql)이 깔렸는지.
   없으면(함수가 없으면) 실제 수업은 주식만으로 진행. 혼자 연습·미리 보기는 서버와 무관하게 상품을 씀 */
const FEATURES = { products: false, progress: false, checked: false, offline: false };
let featuresP = null;
function checkFeatures() {
  if (!LIVE_OK) { FEATURES.checked = true; FEATURES.offline = true; return Promise.resolve(FEATURES); }
  const done = (products, offline) => { Object.assign(FEATURES, { products, offline, checked: true }); if (offline) featuresP = null; return FEATURES; };   // 연결 실패면 다음에 다시 확인
  return featuresP || (featuresP = sb.rpc('kitc_features').then(r => { FEATURES.progress = !r.error && !!(r.data && r.data.progress); return done(!r.error && !!(r.data && r.data.products), !!r.error && r.status !== 404); }, () => done(false, true)));
}

/* ---------- 상태 ---------- */
const S = {
  role: null, mode: null, level: 'H',
  roomId: null, roomCode: null, playerId: null, name: null,
  room: null, players: [], subs: [], allSubs: [],
  me: null, mySub: null, hist: [], allPlayers: [],
  target: {}, targetRound: -1, holdings: {}, ledger: null, sending: false, lastSentAt: 0, autoRound: -1,
  tab: 'news', brkSeen: {}, net: true, busy: false, hostTab: 'paper', setupLevel: null, hostKey: null, autoSettleAt: 0,
};
let LV = null, MK = null, EN = null;
function useLevel(code, products) { const g = gameFor(code, products); LV = g.L; MK = g.MK; EN = g.EN; S.level = g.L.code; S.products = g.products; }
const useRoomCode = code => useLevel(levelFromCode(code), productsFromCode(code));
useLevel('H');

const SK_HOST = 'kitc_host_v5', SK_STU = 'kitc_stu_v5';
const fresh = s => (s && s.at && Date.now() - s.at < 12 * 3600 * 1000) ? s : null;
function saveHost() { LS.set(SK_HOST, { roomId: S.roomId, roomCode: S.roomCode, level: S.level, key: S.hostKey || null, at: Date.now() }); }
function saveStu() { LS.set(SK_STU, { roomId: S.roomId, roomCode: S.roomCode, playerId: S.playerId, name: S.name, level: S.level, at: Date.now() }); rememberPlayer(); }
/* 이 기기로 들어간 방과 참가자 기록: 창을 닫거나 '나가기'를 눌러도 같은 폰이면 다시 이어서 들어감 */
const SK_MINE = 'kitc_mine_v5';
function rememberPlayer() {
  if (!S.roomCode || !S.playerId) return;
  const m = LS.get(SK_MINE) || {}; m[S.roomCode] = { roomId: S.roomId, roomCode: S.roomCode, playerId: S.playerId, name: S.name, level: S.level, at: Date.now() };
  Object.keys(m).forEach(k => { if (!fresh(m[k])) delete m[k]; }); LS.set(SK_MINE, m);
}
function minePlayer(code) { const m = LS.get(SK_MINE) || {}; return fresh(m[String(code || '').toUpperCase()]); }
function forgetPlayer(code) { const m = LS.get(SK_MINE) || {}; delete m[String(code || '').toUpperCase()]; LS.set(SK_MINE, m); }
const brkKey = () => 'kitc_brk_' + S.roomId;
function saveBrk() { LS.set(brkKey(), S.brkSeen); }
const editKey = r => 'kitc_edit_' + (S.playerId || 'x') + '_' + r;   // 마감한 주문을 고치는 중
const myBalance = () => Number(S.me && S.me.balance != null ? S.me.balance : START);
const draftKey = r => 'kitc_draft_' + (S.playerId || 'x') + '_' + r;
/* 입장 코드: 휴대폰 숫자 키패드로 바로 칠 수 있게 숫자 6자리 (DB 규칙상 2~9만 씀). 숫자 합 % 3 = 난이도 */
function genCode(level, products) {   // 숫자 6자리(2~9): 숫자 합 % 3 = 난이도, (합 ÷ 3)의 몫이 홀수 = ETF·채권 방
  const want = Math.max(0, LEVEL_ORDER.indexOf(level)), withP = !!(products && LEVELS[level] && LEVELS[level].products);
  for (;;) {
    let s = ''; for (let i = 0; i < 6; i++) s += String(2 + Math.floor(Math.random() * 8));
    const sum = [...s].reduce((a, d) => a + Number(d), 0);
    if (sum % 3 === want && (!LEVELS[level].products || (Math.floor(sum / 3) % 2 === 1) === withP)) return s;
  }
}
/* 이 기기에서 만든 게임 목록 (진행자 첫 화면) */
const SK_GAMES = 'kitc_games_v5', SK_CH = 'kitc_channel_seq';
function gameList() { const g = LS.get(SK_GAMES); return Array.isArray(g) ? g : []; }
function saveGameList(list) { LS.set(SK_GAMES, list.slice(0, 60)); }
function nextChannel() { const n = (Number(LS.get(SK_CH)) || 0) + 1; LS.set(SK_CH, n); return n; }
function recordGame(patch) {
  if (!patch || !patch.roomId) return;
  const list = gameList(); const i = list.findIndex(g => g.roomId === patch.roomId);
  if (i >= 0) list[i] = { ...list[i], ...patch }; else list.unshift({ at: Date.now(), ...patch });
  saveGameList(list);
}
const channelOf = roomId => { const g = gameList().find(x => x.roomId === roomId); return g ? g.ch : null; };

/* ---------- 로컬 저장소 (데모·혼자 플레이) ---------- */
const LOCAL = { room: null, players: [], subs: [] };
let localSeq = 0;
const localId = p => p + (++localSeq) + '_' + Math.random().toString(36).slice(2, 7);

/* ---------- 데이터 접근 (실시간/로컬 공통) ---------- */
const API = {
  live: () => S.mode === 'live',
  async updateRoom(patch) {
    if (API.live()) {
      // 권한이 없으면 오류 없이 0건이 바뀌므로, 바뀐 행을 돌려받아 확인
      const rows = await q(sb.from('invest_rooms').update(patch).eq('id', S.roomId).select('id'));
      if (!rows || !rows.length) { const e = new Error('이 기기에는 이 방의 진행 권한이 없어요. 방을 만든 기기에서 [다른 기기에서 이어서 진행]으로 넘겨받아 주세요.'); e.code = 'NOHOST'; throw e; }
    } else Object.assign(LOCAL.room, patch);
    S.room = { ...S.room, ...patch };
  },
  async players() { return API.live() ? q(sb.from('invest_players').select('*').eq('room_id', S.roomId).order('created_at')) : LOCAL.players.map(p => ({ ...p })); },
  async allSubs() { return API.live() ? q(sb.from('invest_submissions').select('*').eq('room_id', S.roomId)) : LOCAL.subs.map(s => ({ ...s })); },
  async upsertSubs(rows) {
    if (API.live()) { for (let i = 0; i < rows.length; i += 100) await q(sb.from('invest_submissions').upsert(rows.slice(i, i + 100), { onConflict: 'player_id,round' })); return; }
    rows.forEach(row => { const i = LOCAL.subs.findIndex(s => s.player_id === row.player_id && s.round === row.round); if (i >= 0) LOCAL.subs[i] = { ...LOCAL.subs[i], ...row }; else LOCAL.subs.push({ id: localId('s'), ...row }); });
  },
  async setBalances(pairs) {
    if (API.live()) { await runPool(pairs, 8, ([id, bal]) => q(sb.from('invest_players').update({ balance: bal }).eq('id', id))); return; }
    pairs.forEach(([id, bal]) => { const p = LOCAL.players.find(x => x.id === id); if (p) p.balance = bal; });
  },
  async resetGame() {
    if (API.live()) {
      await q(sb.from('invest_submissions').delete().eq('room_id', S.roomId));
      await q(sb.from('invest_players').update({ balance: START }).eq('room_id', S.roomId));
    } else { LOCAL.subs = []; LOCAL.players.forEach(p => { p.balance = START; }); }
  },
  async rename(id, name) {
    if (API.live()) await q(sb.from('invest_players').update({ name }).eq('id', id));
    else { const p = LOCAL.players.find(x => x.id === id); if (p) p.name = name; }
  },
};
async function runPool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const it = items[i++]; await fn(it); } })); }

/* ---------- 폴링 ---------- */
let pollTimer = null, ticking = false, failCount = 0, tickN = 0, lastRoomSig = '', lastHostSig = '', lastSig = '';
function startPolling() { stopPolling(); schedulePoll(0); startClock(); }
function stopPolling() { clearTimeout(pollTimer); pollTimer = null; }
function schedulePoll(ms) { clearTimeout(pollTimer); pollTimer = setTimeout(pollOnce, ms); }
async function pollOnce() {
  if (S.mode !== 'live') return;
  await (S.role === 'host' ? tickHost() : tickStudent());
  if (S.mode !== 'live') return;
  const base = S.role === 'host' ? (S.room && S.room.stage === 'lobby' ? 1200 : 2000) : 2300 + Math.random() * 900;
  const wait = failCount ? Math.min(9000, base * (1 + failCount * 0.8)) : base;
  schedulePoll(document.hidden && S.role === 'student' ? Math.max(wait, 6000) : wait);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode === 'live') schedulePoll(0); });
window.addEventListener('online', () => { if (S.mode === 'live') schedulePoll(0); });
function setNet(ok) {
  if (ok) failCount = 0; else { failCount++; if (failCount < 2) return; }
  if (S.net === ok) return; S.net = ok;
  let b = $('netBanner'); if (!b) { b = document.createElement('div'); b.id = 'netBanner'; b.setAttribute('role', 'status'); b.textContent = '연결이 끊겼어요. 다시 연결하는 중'; document.body.appendChild(b); }
  b.classList.toggle('show', !ok);
  if (ok && S.role) toast('다시 연결됐어요');
}

async function tickHost() {
  if (ticking) return; ticking = true;
  try {
    const rm = await q(sb.from('invest_rooms').select('*').eq('id', S.roomId).limit(1));
    if (!rm.length) return hostGone();
    const prevCount = S.players.length;
    S.room = rm[0];
    S.players = await q(sb.from('invest_players').select('*').eq('room_id', S.roomId).order('created_at'));
    const sig = S.room.stage + '|' + S.room.round;
    if (S.room.round > 0) {
      if (S.room.stage === 'reveal' || S.room.stage === 'final') {
        if (sig !== lastHostSig || tickN++ % 6 === 0) S.allSubs = await q(sb.from('invest_submissions').select('*').eq('room_id', S.roomId));
        S.subs = S.allSubs.filter(s => s.round === S.room.round);
      } else { S.subs = await q(sb.from('invest_submissions').select('*').eq('room_id', S.roomId).eq('round', S.room.round)); }
    } else { S.subs = []; S.allSubs = []; }
    const changed = sig !== lastHostSig || S.players.length !== prevCount;
    lastHostSig = sig;
    if (S.players.length > prevCount && prevCount >= 0 && S.room.stage === 'lobby') { SOUND.pop(); S.newIds = new Set(S.players.slice(prevCount).map(p => p.id)); }
    if (changed) { const top = [...S.players].sort((a, b) => Number(b.balance) - Number(a.balance))[0]; recordGame({ roomId: S.roomId, code: S.roomCode, level: S.level, stage: S.room.stage, round: S.room.round, players: S.players.length, faces: S.players.slice(0, 6).map(p => p.id), top: top && S.room.stage === 'final' ? { name: top.name, balance: Number(top.balance) } : null }); }
    setNet(true); paint();
    // 정산 도중 진행자 화면이 꺼졌다가 돌아오면 이어서 정산 (여러 번 해도 결과가 같음)
    if (S.room.stage === 'closing' && !S.busy && Date.now() - S.autoSettleAt > 15000) { S.autoSettleAt = Date.now(); setTimeout(() => { if (S.room && S.room.stage === 'closing' && !S.busy) ACT.hostClose(); }, 400); }
    if (S.room.stage === 'round' && typeof hostAutoAdvance === 'function') hostAutoAdvance();
  } catch (e) { console.warn('host tick', e); setNet(false); }
  finally { ticking = false; }
}
async function tickStudent() {
  if (ticking) return; ticking = true;
  try {
    const rm = await q(sb.from('invest_rooms').select('*').eq('id', S.roomId).limit(1));
    if (!rm.length) return studentGone('방이 닫혔거나 찾을 수 없어요.');
    S.room = rm[0]; tickN++;
    const sig = S.room.stage + '|' + S.room.round;
    if (sig !== lastRoomSig || !S.me || tickN % 8 === 0) {
      const me = await q(sb.from('invest_players').select('*').eq('id', S.playerId).limit(1));
      if (!me.length) return studentGone('참가자 정보를 찾을 수 없어요. 다시 입장해 주세요.');
      S.me = me[0]; S.name = S.me.name;
      S.hist = await q(sb.from('invest_submissions').select('*').eq('player_id', S.playerId).order('round'));
      const cur = S.hist.find(h => h.round === S.room.round) || null;
      if (S.room.round > 0) { if (cur || !(S.mySub && S.mySub.round === S.room.round && Date.now() - S.lastSentAt < 8000)) S.mySub = cur; }
      else S.mySub = null;
      if (S.room.stage === 'reveal' || S.room.stage === 'final') S.allPlayers = await q(sb.from('invest_players').select('id,name,balance').eq('room_id', S.roomId));
      if (sig !== lastRoomSig) studentStageChanged(lastRoomSig, sig);
      lastRoomSig = sig; saveStu();
    }
    // 주문을 마감하고 기다리는 동안: 같은 방 친구 중 누가 마감했는지 (서버에 v5.3 SQL이 있을 때)
    if (S.room.stage === 'round' && typeof isDone === 'function' && isDone()) {
      if (!S.roundPlayers || tickN % 4 === 0) S.roundPlayers = await q(sb.from('invest_players').select('id,name').eq('room_id', S.roomId).order('created_at'));
      if (FEATURES.progress) { const r = await sb.rpc('kitc_round_progress', { p_room: S.roomId }); if (!r.error) S.progress = (r.data || []).map(x => typeof x === 'string' ? x : x.kitc_round_progress || x.player_id); }
    }
    setNet(true); paint();
  } catch (e) { console.warn('student tick', e); setNet(false); }
  finally { ticking = false; }
}
function studentStageChanged(prev, sig) {
  S.targetRound = -1; S.autoRound = -1;
  if (OVERLAY && OVERLAY.kind !== 'ask') closeOverlay(true);
  const [stage, rs] = sig.split('|'), round = +rs || 0;
  // 진행자가 '같은 학생들과 다시 하기'를 누르면 라운드가 되돌아감: 지난 판에서 본 속보 기록을 지워야 새 판에서 다시 뜸
  const seen = S.brkSeen, last = seen._r || 0;
  if (stage === 'lobby' || round < last) {
    Object.keys(seen).forEach(k => { if (k !== '_r' && +k >= Math.max(1, round)) delete seen[k]; });
    for (let k = Math.max(1, round); k <= NROUNDS; k++) { SS.del(`kitc_rp_${S.roomId}_${k}_${S.playerId}`); LS.del(editKey(k)); LS.del(`kitc_nl_${S.roomId}_${k}_${S.playerId}`); }
  }
  seen._r = round; saveBrk();
  // 마감된 라운드의 보내지 못한 주문은 더 이상 쓸 수 없음 (다음 판 같은 라운드에 섞이지 않게)
  for (let k = 1; k <= NROUNDS; k++) if (!(stage === 'round' && k === round)) LS.del(draftKey(k));
  if (stage === 'round' && round !== S.progressRound) { S.progress = null; S.progressRound = round; S.tab = 'news'; S.tipI = Math.floor(Math.random() * 50); S.tipAns = null; }
  if (prev && stage === 'round') { SOUND.whoosh(); vibrate(60); }
  if (prev && stage === 'closing') { SOUND.bell(true); vibrate([80, 60, 80]); }
}

/* ---------- 화면 갱신 ---------- */
function viewSig() {
  const R = S.room;
  if (!R) return 'none|' + S.role + '|' + S.mode;
  if (S.role === 'host') return `H|${S.mode}|${R.stage}|${R.round}|${R.deadline || ''}|${S.players.map(p => p.id + p.name + p.balance).join(',')}|${S.subs.length}|${S.subs.reduce((s, x) => s + Number(x.gain || 0), 0)}|${S.allSubs.length}`;
  if (S.role === 'student') return `S|${S.mode}|${R.stage}|${R.round}|${S.mySub ? JSON.stringify(EN.sanitizeAlloc(S.mySub.alloc)) + S.mySub.gain : '-'}|${myBalance()}|${S.allPlayers.length}|${S.hist.length}|${S.name}|${(S.progress || []).length}|${(S.roundPlayers || []).length}`;
  return 'L';
}
function paint(force) {
  // 진행자의 '이번 라운드는 자동으로 열었음' 표시는 라운드가 끝나면 지움 (다시 하기·새 게임에서 같은 라운드 번호가 다시 나오므로)
  if (S.role === 'host' && S.room && S.room.stage !== 'round') { S.autoCloseRound = null; S.autoBrkRound = null; }
  const s = viewSig(); if (!force && s === lastSig) return; lastSig = s; render();
}

/* ---------- 시계 (타이머·속보·자동 주문) ---------- */
let clockTimer = null, lastTickSec = -1;
function startClock() { if (!clockTimer) clockTimer = setInterval(updClock, 250); }
function remainMs() { const R = S.room; if (!R || !R.deadline || R.stage !== 'round') return null; return Date.parse(R.deadline) - CLOCK.now(); }
function fmtClock(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function updClock() {
  const ms = remainMs();
  document.querySelectorAll('[data-clock]').forEach(e => {
    if (ms == null) { e.style.display = 'none'; return; }
    e.style.display = ''; e.textContent = ms > 0 ? fmtClock(ms) : '마감';
    e.classList.toggle('warn', ms <= 30000 && ms > 10000); e.classList.toggle('crit', ms <= 10000);
  });
  const cb = $('closeBtn'); if (cb && !S.busy) cb.classList.toggle('glow', ms != null && ms <= 0);
  if (ms != null && S.room) {
    const sec = Math.ceil(ms / 1000);
    if (S.role === 'host' && sec <= 10 && sec >= 1 && sec !== lastTickSec) { lastTickSec = sec; SOUND.tick(sec <= 3); }
    const r = S.room.round;
    // 속보: 마감 1분 전 모든 화면에
    if (LV.BREAKING && LV.BREAKING[r] && ms <= 60000 && ms > 0 && !S.brkSeen[r] && !S.busy) { S.brkSeen[r] = true; if (S.mode === 'solo') soloSave(); else if (S.mode === 'live') saveBrk(); showBreaking(r); }
    // 학생: 시간이 끝나면 아직 보내지 않은 주문을 자동 전송
    if (S.role === 'student' && S.mode === 'live' && ms <= 2500 && S.autoRound !== r && typeof pendingOrders === 'function' && pendingOrders()) { S.autoRound = r; sendOrders(true); }
    // 진행자: 시간이 끝나면 자동으로 마감하고 장을 엶
    if (S.role === 'host' && ms <= 0 && S.room.stage === 'round' && !S.busy && S.autoCloseRound !== r && typeof ACT.hostClose === 'function') { S.autoCloseRound = r; ACT.hostClose('auto'); }
  }
  if (typeof soloClock === 'function') soloClock();
}
function showBreaking(r) {
  SOUND.alarm(); vibrate([200, 100, 200, 100, 300]);
  if (S.role === 'host') {
    openOverlay(`<div class="breaking-modal lg" role="alertdialog" aria-labelledby="brk-hd-h"><div class="bh"><span class="siren"></span>속보</div>
      <div class="bb np paper"><div class="np-meta"><span>코스피일보 호외</span><span>${PAPER.dateText(LV, r)}</span></div><h3 class="np-hd" id="brk-hd-h">${esc(LV.BREAKING[r].hd)}</h3><div class="np-bd"><p>${PAPER.linkify(LV.BREAKING[r].bd, false)}</p></div>
      <button class="btn primary lg block mt-l" data-act="closeOverlay">닫기</button></div></div>`, { raw: true, center: true, kind: 'breaking' });
  } else {
    openOverlay(PAPER.breakingModal(LV, r, { done: typeof isDone === 'function' && isDone() }), { center: true, kind: 'breaking', raw: true });
  }
  lastSig = ''; paint(true);
}

/* ---------- 방에서 나갔을 때 ---------- */
function hostGone() { stopPolling(); LS.del(SK_HOST); S.role = null; S.mode = null; S.room = null; location.hash = '#/'; render(); notifyBox('방을 찾을 수 없어요', '처음 화면으로 돌아왔어요. 새 방을 만들어 주세요.'); }
function studentGone(msg) {
  stopPolling(); LS.del(SK_STU); forgetPlayer(S.roomCode);
  const code = S.roomCode, name = S.name;
  S.playerId = null; S.mode = null; S.room = null; S.me = null;
  renderJoin($('app'), { code, name, msg });
}
