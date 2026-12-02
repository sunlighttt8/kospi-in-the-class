/* =============================================================================
   코스피 인 더 클래스 — 혼자 연습(AI 투자자 11명과 대결) · 진행자 데모
   서버 없이 이 기기 안에서만 돌아가며, 정산 규칙(ENGINE.settle)은 실제 수업과 똑같습니다.
   ============================================================================= */
const BOT_ROSTER = [
  ['민준', 'analyst'], ['서연', 'headline'], ['도윤', 'diversify'], ['하은', 'safe'], ['지호', 'allin'], ['수아', 'random'],
  ['예준', 'headline'], ['유나', 'analyst'], ['시우', 'diversify'], ['채원', 'headline'], ['건우', 'safe'], ['지민', 'random'],
];
const SOLO_KEY = 'kitc_solo_v5';

/* ---------- 혼자 연습 ---------- */
ACT.soloStart = () => {
  const saved = LS.get(SOLO_KEY);
  S.role = null; S.mode = 'solo-setup'; S.setupLevel = (saved && saved.level) || S.setupLevel || 'M'; location.hash = '#/solo'; applyTheme('student'); render();
};
function renderSoloSetup(app) {
  const saved = LS.get(SOLO_KEY);
  document.body.classList.remove('paper-bg');
  const cards = LEVEL_ORDER.map(code => { const L = LEVELS[code]; return `<button class="lcard ${S.setupLevel === code ? 'on' : ''}" data-act="soloLevel" data-arg="${code}" aria-pressed="${S.setupLevel === code}"><div class="lt"><b>${L.label}</b><span class="chk">${BRAND.ICON.check(16)}</span></div><p>${esc(L.pitch)}</p></button>`; }).join('');
  app.innerHTML = topbar('', { narrow: true, home: 'home' }) + `<main class="page free">
    <div class="form-head"><h1>혼자 연습</h1><p>AI 투자자 11명과 ${NROUNDS}라운드 수익률을 겨뤄요. 제목만 보고 사는 AI, 기사 속 숫자까지 읽는 AI, 한 종목에 다 거는 AI가 섞여 있어요.</p></div>
    ${saved && saved.room && saved.room.stage !== 'final' ? `<button class="resume-card" style="margin:0 0 14px" data-act="soloResume"><span class="ic">${BRAND.ICON.play(20)}</span><span><b>하던 게임 이어서 하기</b><span>${esc((LEVELS[saved.level] || LEVELS.H).label)} · ${saved.room.round}라운드</span></span><span class="go">이어하기</span></button>` : ''}
    <label class="lbl">난이도</label><div class="col">${cards}</div>
    <div class="mt-m">${productsOption(false)}</div>
    <label class="lbl mt-l" for="soloName">이름 (선택)</label><input class="field" id="soloName" maxlength="14" placeholder="나" value="${esc((saved && saved.name) || '')}">
    <button class="btn primary lg block mt-m" data-act="soloBegin">게임 시작</button>
    <div class="card-h mt-l"><h3>이번 상대 AI 투자자</h3><span class="faint t13">옆으로 넘겨 보기</span></div>
    <div class="bot-cards" role="list">${BOT_ROSTER.slice(0, 11).map(([n, st], i) => botCard('bot' + i, n, st)).join('')}</div>
    <div class="center mt-m"><button class="link" data-act="home">처음 화면으로</button></div></main>`;
}
ACT.soloLevel = code => { S.setupLevel = code; render(); };
ACT.soloBegin = () => {
  const raw = (($('soloName') || {}).value || '').trim() || '나';
  const bad = nameProblem(raw); if (bad) return toast(bad);
  soloInit(S.setupLevel || 'M', raw);
};
function soloInit(level, name, products = S.setupProducts !== false) {
  useLevel(level, products);
  LOCAL.room = { id: 'solo', code: level + 'SOLO1', stage: 'round', round: 1, deadline: new Date(CLOCK.now() + LV.timer * 1000).toISOString() };
  LOCAL.players = [{ id: 'me', name, balance: START, created_at: new Date().toISOString() }, ...BOT_ROSTER.slice(0, 11).map(([n, st], i) => ({ id: 'bot' + i, name: n, style: st, balance: START }))];
  LOCAL.subs = [];
  Object.assign(S, { role: 'student', mode: 'solo', roomId: 'solo-' + Date.now().toString(36), roomCode: LOCAL.room.code, playerId: 'me', name, targetRound: -1, autoRound: -1, tab: 'news', brkSeen: {} });
  soloSave(); SOUND.setRole('student'); applyTheme('student'); location.hash = '#/solo'; soloSync(); lastSig = ''; startClock(); paint(true);
}
function soloSave() { LS.set(SOLO_KEY, { level: S.level, products: S.products, name: S.name, roomId: S.roomId, room: LOCAL.room, players: LOCAL.players, subs: LOCAL.subs, brkSeen: S.brkSeen, at: Date.now() }); }
ACT.soloResume = () => soloResume();
function soloResume() {
  const s = LS.get(SOLO_KEY); if (!s || !s.room) return ACT.soloStart();
  useLevel(s.level, !!s.products); LOCAL.room = s.room; LOCAL.players = s.players; LOCAL.subs = s.subs || [];
  if (LOCAL.room.stage === 'closing') LOCAL.room.stage = 'round';
  Object.assign(S, { role: 'student', mode: 'solo', roomId: s.roomId || 'solo', roomCode: LOCAL.room.code, playerId: 'me', name: s.name, targetRound: -1, autoRound: -1, tab: 'news', brkSeen: s.brkSeen || {} });
  SOUND.setRole('student'); applyTheme('student'); location.hash = '#/solo'; soloSync(); lastSig = ''; startClock(); paint(true);
}
function soloSync() {
  S.room = { ...LOCAL.room };
  const me = LOCAL.players.find(p => p.id === 'me'); S.me = { ...me }; S.name = me.name;
  S.hist = LOCAL.subs.filter(s => s.player_id === 'me').map(s => ({ ...s })).sort((a, b) => a.round - b.round);
  S.mySub = S.hist.find(h => h.round === S.room.round) || null;
  S.allPlayers = LOCAL.players.map(p => ({ id: p.id, name: p.name, balance: p.balance }));
}
function soloSubmit(alloc, spent) {
  const r = LOCAL.room.round, i = LOCAL.subs.findIndex(s => s.player_id === 'me' && s.round === r);
  const row = { room_id: 'solo', player_id: 'me', round: r, alloc, invested: spent, gain: 0, end_balance: 0 };
  if (i >= 0) LOCAL.subs[i] = row; else LOCAL.subs.push(row);
  soloSave(); S.mySub = { ...row }; return true;
}
/* 주문 마감 뒤: AI 투자자는 바로 마감 → 잠깐 보여 주고 장을 엶 (속보가 남았으면 속보부터) */
let soloWaitT = null;
function soloAfterClose() {
  clearTimeout(soloWaitT);
  soloWaitT = setTimeout(() => { if (S.mode === 'solo' && S.room && S.room.stage === 'round' && isDone()) ACT.soloOpen(); }, reduceMotion() ? 300 : 2600);
}
function soloClock() {
  if (S.mode !== 'solo' || !S.room || S.room.stage !== 'round') return;
  const ms = remainMs(); if (ms != null && ms <= 0 && !soloOpening) ACT.soloOpen(true);
}
let soloOpening = false;
ACT.soloOpen = async auto => {
  if (soloOpening || !S.room || S.room.stage !== 'round') return;
  const r = S.room.round;
  if (LV.BREAKING && LV.BREAKING[r] && !S.brkSeen[r]) {          // 장 시작 직전 속보 → 주문을 고칠 기회 (1분)
    S.brkSeen[r] = true; soloSave(); LOCAL.room.deadline = new Date(CLOCK.now() + 60000).toISOString(); soloSync(); lastSig = ''; paint(true); showBreaking(r); return;
  }
  if (pendingOrders()) await sendOrders(false, true);
  soloOpening = true;
  // AI 투자자 주문
  const bots = LOCAL.players.filter(p => p.id !== 'me');
  bots.forEach(b => { const a = EN.botAlloc(b.style, r, Number(b.balance)); const i = LOCAL.subs.findIndex(s => s.player_id === b.id && s.round === r); const row = { room_id: 'solo', player_id: b.id, round: r, alloc: a, invested: EN.costOf(a, r), gain: 0, end_balance: 0 }; if (i >= 0) LOCAL.subs[i] = row; else LOCAL.subs.push(row); });
  LOCAL.room.stage = 'closing'; LOCAL.room.deadline = null; soloSync(); lastSig = ''; paint(true); SOUND.bell(true); vibrate([80, 60, 80]);
  await sleep(reduceMotion() ? 200 : 2200);
  const { rows, newBal } = EN.settle(LOCAL.players, LOCAL.subs, r, 'solo');
  rows.forEach(row => { const i = LOCAL.subs.findIndex(s => s.player_id === row.player_id && s.round === r); if (i >= 0) LOCAL.subs[i] = row; else LOCAL.subs.push(row); });
  LOCAL.players.forEach(p => { p.balance = newBal[p.id]; });
  LOCAL.room.stage = 'reveal'; soloSave(); soloSync(); soloOpening = false; S.targetRound = -1; lastSig = ''; paint(true);
};
function soloNextButton() { return `<button class="btn primary lg block mt-m" data-act="soloNext">${S.room.round >= NROUNDS ? '최종 순위 보기' : `${S.room.round + 1}라운드로`}</button>`; }
ACT.soloNext = () => {
  if (LOCAL.room.round >= NROUNDS) { LOCAL.room.stage = 'final'; SOUND.fanfare(); }
  else { LOCAL.room.round++; LOCAL.room.stage = 'round'; LOCAL.room.deadline = new Date(CLOCK.now() + LV.timer * 1000).toISOString(); S.tab = 'news'; SOUND.whoosh(); }
  S.targetRound = -1; soloSave(); soloSync(); lastSig = ''; paint(true); window.scrollTo(0, 0);
};
/* AI 투자자 캐릭터 카드: 동물 초상 + 투자 성향 + 별 스탯 */
function botCard(id, name, style) {
  const B = gameFor(S.setupLevel || 'M').EN.BOT_STYLES[style], av = BRAND.avatarOf(id);
  const star = n => [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  return `<article class="bot-card st-${style}" role="listitem"><div class="bc-top"><span class="bc-type">${esc(B.label)}</span></div>
    <div class="bc-face" style="background:${av.bg}">${BRAND.animal(av.a, 64, av.a.name)}</div>
    <b class="bc-name">${esc(name)}</b><p class="bc-desc">${esc(B.desc)}</p>
    <dl class="bc-stats"><div><dt>숫자 읽기</dt><dd>${star(B.stats[0])}</dd></div><div><dt>과감함</dt><dd>${star(B.stats[1])}</dd></div><div><dt>나눠 담기</dt><dd>${star(B.stats[2])}</dd></div></dl></article>`;
}
function soloFinalButtons() {
  const ranked = [...LOCAL.players].sort((a, b) => Number(b.balance) - Number(a.balance));
  const rows = ranked.map((p, i) => `<div class="lbrow ${p.id === 'me' ? 'me' : ''} ${i < 3 ? 'top' : ''}"><span class="rk">${i + 1}</span>${BRAND.avatar(p.id, 32)}<span class="nm">${esc(p.name)}${p.style ? ` <span class="faint t12">AI ${EN.BOT_STYLES[p.style].label}</span>` : ''}</span><span class="rt"><span class="bal">${won(p.balance)}</span><br><span class="sub ${cls(p.balance - START)}">${pct((p.balance / START - 1) * 100, 1)}</span></span></div>`).join('');
  return `<section class="card mt-m"><div class="card-h"><h3>AI 투자자와의 순위</h3></div><div class="lb">${rows}</div>
    <p class="hint">헤드라인파는 제목만 보고, 분석파는 기사 속 숫자까지 읽고 투자했어요.</p></section>
    <div class="row mt-m"><button class="btn primary lg grow" data-act="soloAgain">같은 난이도로 다시</button><button class="btn line lg" data-act="soloStart">난이도 바꾸기</button></div>`;
}
ACT.soloAgain = () => soloInit(S.level, S.name || '나', S.products);
function soloQuit() { S.role = null; S.mode = null; S.room = null; location.hash = '#/'; applyTheme(null); render(); }

/* ---------- 진행자 데모 (AI 학생 12명) ---------- */
let demoTimer = null, demoPlan = {};
ACT.demoStart = () => {
  const level = S.setupLevel || 'M'; useLevel(level, S.setupProducts !== false);
  const demoId = 'demo-' + Date.now().toString(36);
  LOCAL.room = { id: demoId, code: level + 'DEMO1', stage: 'lobby', round: 0, deadline: null, created_at: new Date().toISOString() };
  LOCAL.players = BOT_ROSTER.map(([n, st], i) => ({ id: 'd' + i, name: n, style: st, balance: START, created_at: new Date().toISOString() }));
  LOCAL.subs = []; demoPlan = {};
  stopPolling();
  Object.assign(S, { role: 'host', mode: 'demo', roomId: demoId, roomCode: LOCAL.room.code, brkSeen: {}, hostTab: 'paper' });
  SOUND.setRole('host'); applyTheme('host'); location.hash = '#/host'; demoSync(); startClock();
  clearInterval(demoTimer); demoTimer = setInterval(demoTick, 700);
  lastSig = ''; paint(true);
};
function demoSync() {
  if (S.mode !== 'demo') return;
  S.room = { ...LOCAL.room }; S.players = LOCAL.players.map(p => ({ ...p })); S.allSubs = LOCAL.subs.map(s => ({ ...s }));
  S.subs = S.allSubs.filter(s => s.round === S.room.round);
}
function demoRoundStart(r) {
  const now = Date.now(); demoPlan = {};
  LOCAL.players.forEach(p => { if (Math.random() < 0.92) demoPlan[p.id] = now + 2500 + Math.random() * 35000; });   // 모두 마감하면 자동으로 장이 열리니, 미리 보기도 실제 수업처럼 천천히
}
function demoTick() {
  if (S.mode !== 'demo') { clearInterval(demoTimer); demoTimer = null; return; }
  const R = LOCAL.room;
  if (R.stage === 'round') {
    const now = Date.now();
    Object.entries(demoPlan).forEach(([id, at]) => {
      if (at > now) return; delete demoPlan[id];
      const p = LOCAL.players.find(x => x.id === id); if (!p) return;
      const a = EN.botAlloc(p.style, R.round, Number(p.balance));
      LOCAL.subs = LOCAL.subs.filter(s => !(s.player_id === id && s.round === R.round));
      LOCAL.subs.push({ room_id: S.roomId, player_id: id, round: R.round, alloc: a, invested: EN.costOf(a, R.round), gain: 0, end_balance: 0 });
    });
  }
  demoSync(); paint(); if (R.stage === 'round') hostAutoAdvance();
}
