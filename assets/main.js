/* =============================================================================
   코스피 인더 주머니 — 첫 화면 · 입장 · 화면 전환 · 시작
   · QR로 들어오면: 이 폰으로 들어갔던 방이면 바로 이어서, 개인 QR이면 재입장 코드로 이어서, 아니면 이름 입력
   · 진행 넘기기 QR로 들어오면 진행자 화면이 그대로 열림
   ============================================================================= */

/* ---------- 화면 전환 ---------- */
let lastStageKey = '';
function render() {
  const app = $('app');
  const key = `${S.role}|${S.mode}|${S.room ? S.room.stage + S.room.round : ''}`;
  if (key !== lastStageKey) { lastStageKey = key; window.scrollTo(0, 0); }
  document.body.classList.toggle('host', S.role === 'host');
  if (S.role !== 'student') document.body.classList.remove('paper-bg');
  if (S.role === 'host') return renderHost(app);
  if (S.mode === 'solo-setup') return renderSoloSetup(app);
  if (S.role === 'student') return S.playerId ? renderStudent(app) : renderJoin(app);
  return renderLanding(app);
}
const hashParams = () => { const q = (location.hash.split('?')[1] || ''); const o = {}; q.split('&').forEach(kv => { const [k, v] = kv.split('='); if (k) o[k] = decodeURIComponent(v || ''); }); return o; };
window.addEventListener('hashchange', () => {
  if (!S.role && !S.mode && location.hash.startsWith('#/play')) { S.role = 'student'; render(); }
});

/* 신문의 시장 지표 칸 → 설명 (학생은 아래에서 올라오는 창, 진행자는 가운데 큰 창) */
ACT.indicator = arg => {
  const [r, i] = String(arg).split('|').map(Number), html = PAPER.indicatorSheet(LV, r, i); if (!html) return;
  if (S.role === 'host') openOverlay(`<div class="ind-wrap"><button class="sheet-x ind-x" data-act="closeOverlay" aria-label="닫기">×</button>${html}<button class="btn primary lg block mt-l" data-act="closeOverlay">닫기</button></div>`, { center: true, kind: 'indicator', back: true });
  else openOverlay(`<div class="ind-pad">${html}</div>`, { title: '시장 지표 알아보기', kind: 'indicator', back: true });
};

/* ---------- 첫 화면 ---------- */
let HERO = null;
function renderLanding(app) {
  applyTheme();
  const hs = LIVE_OK ? fresh(LS.get(SK_HOST)) : null, ss = LIVE_OK ? fresh(LS.get(SK_STU)) : null, so = LS.get(SOLO_KEY);
  const resume = (ss ? `<button class="resume-card" data-act="resumeStu"><span class="ic">${BRAND.ICON.play(20)}</span><span><b>학생으로 이어하기</b><span>${esc(ss.name)} · 입장 코드 ${esc(fmtCode(ss.roomCode))}</span></span><span class="go">이어하기</span></button>` : '')
    + (hs ? `<button class="resume-card" data-act="resumeHost"><span class="ic">${BRAND.ICON.teacher(20)}</span><span><b>진행 중인 수업으로 돌아가기</b><span>${channelOf(hs.roomId) ? '채널 ' + channelOf(hs.roomId) + ' · ' : ''}입장 코드 ${esc(fmtCode(hs.roomCode))} · ${esc((LEVELS[hs.level] || LEVELS.H).label)}</span></span><span class="go">돌아가기</span></button>` : '');
  const tiles = ['tech', 'elec', 'hwa', 'pharm', 'car', 'net'].map(k => `<div class="hb-tile" id="hb-${k}">${logo(k, 30)}<div class="grow" style="min-width:0"><div class="nm">${coOf(k).name}</div><div class="hb-q"><span class="px num" id="hbp-${k}"></span><span class="pc num" id="hbc-${k}"></span></div></div></div>`).join('');
  app.innerHTML = topbar('', { home: 'noop' }) + `<main class="landing">
    <section class="copy">
      <div class="hero-kanga">${BRAND.kangaroo('wave', 112, '손을 흔드는 캥거루 마스코트')}<p class="hero-bubble">기사 읽고, 주머니에 쏙!<br>같이 투자해 볼까요?</p></div>
      <h1>경제 기사로 하는<br>모의투자 수업</h1>
      <p class="lede">학생들은 주스피일보 기사를 읽고 가상 회사 10곳의 주식을 사요. 중등·고등은 ETF·채권·레버리지도 사고팔 수 있어요. 주문이 마감되면 한 달 치 주가가 10초 동안 움직이고, 수익률로 순위가 갈려요.</p>
      ${resume}
      <div class="join-card">
        <label class="lbl" for="landCode">학생은 선생님 화면의 입장 코드를 입력하세요</label>
        <div class="row"><input class="field code-input" id="landCode" maxlength="7" inputmode="numeric" pattern="[0-9 ]*" placeholder="000 000" autocomplete="off" spellcheck="false" aria-label="입장 코드 숫자 6자리"><button class="btn primary lg" data-act="landJoin">입장</button></div>
      </div>
      <div class="roles">
        <button class="role" data-act="hostStart"><span class="ic">${BRAND.ICON.teacher(20)}</span><span><b>수업 열기</b><br><span>선생님용. 내 게임 목록에서 새 게임을 만들고 프로젝터로 진행해요.</span></span></button>
        <button class="role" data-act="soloStart"><span class="ic">${BRAND.ICON.robot(20)}</span><span><b>혼자 연습</b><br><span>AI 투자자 11명과 수익률을 겨뤄요.${so && so.room && so.room.stage !== 'final' ? ' 하던 게임이 있어요.' : ''}</span></span></button>
        <button class="role" data-act="demoFromLanding"><span class="ic">${BRAND.ICON.screen(20)}</span><span><b>진행 화면 미리 보기</b><br><span>AI 학생 12명으로 수업 한 판을 돌려 봐요.</span></span></button>
      </div>
      ${LIVE_OK ? '' : '<div class="notice warn mt-m">서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요. 혼자 연습과 미리 보기는 인터넷 없이도 돼요.</div>'}
      <p class="legal">게임 속 회사, 기사, 주가는 실제 사례를 참고해 만든 가상 자료예요. 국내 증시처럼 오르면 <span class="up b">▲ 붉은색</span>, 내리면 <span class="down b">▼ 푸른색</span>으로 표시해요. ${esc(VERSION_LABEL)}</p>
    </section>
    <section class="hero-board" aria-label="지난 장 다시보기 시세판">
      <div class="hb-top"><div class="hb-idx"><small>주스피 · 다시보기</small><b class="num" id="hbIdx">0</b><span class="d num" id="hbIdxC"></span></div><div class="hb-date"><div id="hbLv"></div><div id="hbDate" class="num"></div></div></div>
      <canvas class="hb-chart" id="hbChart" aria-hidden="true"></canvas>
      <div class="hb-grid">${tiles}</div>
    </section></main>`;
  const inp = $('landCode'); if (inp) { inp.addEventListener('input', e => normCode(inp, e)); inp.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.landJoin(); }); }
  startHero();
}
function startHero() {
  if (HERO) cancelAnimationFrame(HERO.raf);
  const scenes = [['H', 3], ['M', 1], ['H', 2], ['E', 1], ['M', 4], ['H', 4]];
  let si = Math.floor(Math.random() * scenes.length);
  const setup = () => {
    const [lv, r] = scenes[si % scenes.length]; const g = gameFor(lv);
    return { lv, r, g, t0: performance.now(), idx: [g.MK.index.at(r), ...g.MK.index.post(r).map(x => x.c)], last: -1 };
  };
  let sc = setup();
  const DAY = 420, HOLD = 2600, keys = ['tech', 'elec', 'hwa', 'pharm', 'car', 'net'];
  const frame = now => {
    const cv = $('hbChart'); if (!cv) return;
    const N = sc.g.MK.POST_DAYS, el = Math.max(0, now - sc.t0), t = Math.min(N, el / DAY);
    if (reduceMotion() && t < N) sc.t0 = now - N * DAY;
    const iv = CHARTS.lineFrame(cv, sc.idx, t, { h: 120, base: sc.idx[0] }).value;
    const i0 = sc.idx[0];
    $('hbIdx').textContent = iv.toFixed(2); const c = $('hbIdxC'); c.textContent = `${apct((iv / i0 - 1) * 100)}`; c.className = 'd num ' + cls(iv - i0);
    const di = Math.min(N - 1, Math.floor(t)), d = sc.g.MK.dates(sc.r).post[di];
    $('hbLv').textContent = `${sc.g.L.name} · ${sc.r}라운드`;
    $('hbDate').textContent = sc.g.L.yearless ? d.slice(5).replace('-', '.') : d.replace(/-/g, '.');
    keys.forEach(k => {
      const post = sc.g.MK.post(k, sc.r), buy = sc.g.MK.price(k, sc.r), cd = post[di];
      const px = t >= N ? cd.c : CHARTS.microPrice(cd, t - Math.floor(t)), chg = (px / buy - 1) * 100;
      const pe = $('hbp-' + k), ce = $('hbc-' + k); if (pe) { pe.textContent = fmt(sc.g.MK.roundTick(px)); pe.className = 'px num ' + cls(chg); } if (ce) { ce.textContent = pct(chg); ce.className = 'pc num ' + cls(chg); }
      if (di !== sc.last && t < N) { const tl = $('hb-' + k); if (tl) { const prev = di ? post[di - 1].c : buy; tl.classList.remove('flash-up', 'flash-down'); void tl.offsetWidth; tl.classList.add(cd.c >= prev ? 'flash-up' : 'flash-down'); } }
    });
    sc.last = di;
    if (el > N * DAY + HOLD) { si++; sc = setup(); }
    HERO = { raf: requestAnimationFrame(frame) };
  };
  HERO = { raf: requestAnimationFrame(frame) };
}
ACT.landJoin = () => {
  const code = (($('landCode') || {}).value || '').trim().toUpperCase();
  if (code.length >= 5 && LIVE_OK) { const rec = minePlayer(code); if (rec && !rec.left) { location.hash = '#/play?code=' + code; return resumeMine(rec, code); } }
  S.role = 'student'; location.hash = code ? '#/play?code=' + code : '#/play'; render();
  setTimeout(() => { const n = $('joinName'); if (n && code) n.focus(); }, 50);
};
ACT.resumeStu = () => resumeStudent(fresh(LS.get(SK_STU)), true);
ACT.resumeHost = () => resumeHost(fresh(LS.get(SK_HOST)));
ACT.demoFromLanding = () => { S.role = 'host'; S.mode = 'setup'; S.setupLevel = S.setupLevel || 'M'; SOUND.setRole('host'); applyTheme('host'); location.hash = '#/host'; render(); };

/* 입장 코드 입력: 숫자(옛 영문 코드도 허용)만 남김. 바뀐 게 있을 때만 값을 고쳐 커서와 키보드가 흔들리지 않게 */
function normCode(el, e) {
  if (e && e.isComposing) return;
  const v = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (v !== el.value) { const pos = el.selectionStart; el.value = v; try { el.setSelectionRange(Math.min(pos, v.length), Math.min(pos, v.length)); } catch (x) {} }
}

/* ---------- 학생 입장 화면 ---------- */
function renderJoin(app, opts = {}) {
  let code = opts.code || hashParams().code || ''; code = code.toUpperCase();
  S.role = 'student'; applyTheme('student'); document.body.classList.remove('paper-bg');
  const rec = code ? minePlayer(code) : null;
  app.innerHTML = topbar('', { narrow: true }) + `<main class="page free">
    <div class="form-head"><h1>${opts.busyMsg ? '다시 들어가는 중' : '게임에 입장하기'}</h1><p>${opts.busyMsg ? esc(opts.busyMsg) : '선생님 화면의 입장 코드와 내 이름을 넣어 주세요.'}</p></div>
    ${opts.busyMsg ? '<section class="card wait"><div class="spinner"></div></section>' : `
    ${rec && !opts.msg ? `<button class="resume-card" style="margin:0 0 12px" data-act="resumeMine" data-arg="${esc(code)}"><span class="ic">${BRAND.ICON.play(20)}</span><span><b>${esc(rec.name)} 님으로 이어서 하기</b><span>이 폰으로 들어갔던 게임이에요 · ${esc(fmtCode(code))}</span></span><span class="go">이어하기</span></button>` : ''}
    <section class="card">
      <label class="lbl" for="joinCode">입장 코드 (숫자 6자리)</label>
      <input class="field code-input" id="joinCode" maxlength="7" inputmode="numeric" pattern="[0-9 ]*" placeholder="000 000" value="${esc(code)}" autocomplete="off" spellcheck="false">
      <label class="lbl mt-m" for="joinName">이름</label>
      <input class="field" id="joinName" maxlength="14" placeholder="예) 3반 김하늘" value="${esc(opts.name || '')}" autocomplete="off">
      <button class="btn primary lg block mt-m" id="joinBtn" data-act="join">입장하기</button>
      <div class="err" id="joinErr" role="alert" ${opts.msg ? '' : 'style="display:none"'}>${esc(opts.msg || '')}</div>
      <details class="rejoin-box" ${opts.rejoin ? 'open' : ''}><summary>다른 폰이나 브라우저에서 이어하기</summary>
        <p class="t14 muted">선생님께 내 이름을 말하고 <b>다시 들어오기 QR</b>을 찍으면 바로 이어져요. QR을 못 찍으면 위에 입장 코드와 처음과 같은 이름을 넣고, 선생님이 알려 준 4자리 숫자를 입력하세요.</p>
        <input class="field code-input mt-s" id="rjCode" maxlength="4" inputmode="numeric" placeholder="0000" autocomplete="off" aria-label="재입장 코드 4자리">
        <button class="btn line block mt-s" data-act="rejoin">이어하기</button></details>
      ${LIVE_OK ? '' : '<div class="notice warn mt-m">서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.</div>'}
    </section>`}
    <div class="center mt-m"><button class="link" data-act="home">처음 화면으로</button></div></main>`;
  const c = $('joinCode'); if (c) c.addEventListener('input', e => normCode(c, e));
  const n = $('joinName'); if (n) n.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.join(); });
  const rj = $('rjCode'); if (rj) rj.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.rejoin(); });
}
/* 이 폰으로 들어갔던 방: 참가자가 아직 있으면 바로 이어서 */
async function resumeMine(rec, code) {
  renderJoin($('app'), { code, busyMsg: `${rec.name} 님으로 이어서 들어가고 있어요` });
  ROOM_CODE_HDR = rec.roomCode;
  const p = await stillMine(rec);
  if (p) return resumeStudent({ ...rec, name: p.name }, true);
  forgetPlayer(rec.roomCode); renderJoin($('app'), { code: rec.roomCode, msg: '전에 쓰던 참가 기록을 찾지 못했어요. 이름을 넣고 다시 입장해 주세요.' });
}
ACT.resumeMine = code => { const rec = minePlayer(code); if (rec) resumeMine(rec, code); };
/* 선생님이 보여 준 개인 QR: 재입장 코드로 바로 이어서 */
async function autoClaim(code, name, pin) {
  history.replaceState(null, '', location.pathname + '#/play?code=' + code);
  renderJoin($('app'), { code, busyMsg: `${name} 님으로 이어서 들어가고 있어요` });
  try {
    const p = await claimRejoin(code, name, pin);
    if (!p) renderJoin($('app'), { code, name, rejoin: true, msg: 'QR이 이미 쓰였거나 30분이 지났어요. 선생님께 새 QR을 받아 주세요.' });
  } catch (e) { renderJoin($('app'), { code, name, rejoin: true, msg: '이어서 들어가지 못했어요. 인터넷을 확인하고 QR을 다시 찍어 주세요. (' + e.message + ')' }); }
}
/* 진행 넘기기 QR: 진행자 키를 받아 같은 방을 이어서 진행 */
async function importHostKey(code, key, ch) {
  history.replaceState(null, '', location.pathname + '#/host');
  S.role = 'host'; S.mode = 'live'; S.hostKey = key; S.roomCode = code; S.room = null; S.players = [];
  ROOM_CODE_HDR = code; useRoomCode(code); render();
  try {
    const room = await findRoom(code);
    if (!room) { S.role = null; S.mode = null; S.hostKey = null; render(); return notifyBox('방을 찾을 수 없어요', '방이 닫혔거나 코드가 바뀌었어요.'); }
    resumeHost({ roomId: room.id, roomCode: room.code, level: levelFromCode(room.code), key, ch: Number(ch) || null });
    toast('진행을 넘겨받았어요. 이 기기에서 이어서 진행할 수 있어요', 3200);
  } catch (e) { notifyBox('진행을 넘겨받지 못했어요', '인터넷 연결을 확인하고 QR을 다시 찍어 주세요.<br><small class="faint">(' + esc(e.message) + ')</small>'); }
}

/* ---------- 공통 동작 ---------- */
ACT.noop = () => {};
ACT.home = async () => {
  if (S.mode === 'live' && S.role) { if (S.role === 'host') return ACT.hostLeave(); return ACT.studentLeave(); }
  if (S.mode === 'demo') { clearInterval(demoTimer); }
  stopPolling(); closeOverlay(true); Object.assign(S, { role: null, mode: null, room: null }); location.hash = '#/'; render();
};
ACT.toggleSound = (arg, el) => {
  SOUND.toggle();
  if (OVERLAY && OVERLAY.kind === 'menu') closeOverlay(true);
  document.querySelectorAll('.icon-btn[data-act="toggleSound"]').forEach(b => { b.innerHTML = SOUND.enabled() ? BRAND.ICON.soundOn(19) : BRAND.ICON.soundOff(19); b.setAttribute('aria-label', '효과음 ' + (SOUND.enabled() ? '끄기' : '켜기')); });
  toast(SOUND.enabled() ? '효과음을 켰어요' : '효과음을 껐어요', 1400);
};

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const fn = ACT[t.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(t.dataset.arg, t, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && OVERLAY && OVERLAY.kind !== 'ask') closeOverlay();
  if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
});
// 휴대폰 키보드가 열리면 화면 높이만 바뀜: 그때 다시 그리면 입력칸이 사라져 키보드가 닫히므로, 폭이 바뀔 때만 다시 그림
let lastW = window.innerWidth;
const typing = () => { const a = document.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)); };
window.addEventListener('resize', () => {
  clearTimeout(window.__rz);
  window.__rz = setTimeout(() => {
    if (window.innerWidth === lastW || typing()) return;
    lastW = window.innerWidth;
    if (S.role === 'host' && S.room && S.room.stage === 'reveal') return; if (OVERLAY && OVERLAY.kind === 'stock') return;
    lastSig = ''; paint(true);
  }, 250);
});
let errShown = 0;
window.addEventListener('error', e => { console.error(e.error || e.message); if (Date.now() - errShown > 15000) { errShown = Date.now(); toast('일시적인 오류가 있었어요. 계속 이상하면 새로고침해 주세요.', 3500); } });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });

/* ---------- 버전 확인 · 시작 ---------- */
(function boot() {
  const me = document.querySelector('script[src*="assets/main.js"]');
  const v = me && (me.src.match(/[?&]v=([^&]+)/) || [])[1];
  if (v && v !== KITC_VERSION) { const b = document.createElement('div'); b.id = 'verBanner'; b.className = 'show'; b.innerHTML = '새 버전이 나왔어요. <button class="btn sm primary" onclick="location.reload()">새로고침</button>'; document.body.appendChild(b); }
  const icon = document.querySelector('link[rel="icon"]'); if (icon) icon.href = BRAND.favicon();
  applyTheme();
  const h = location.hash, P = hashParams(), hs = fresh(LS.get(SK_HOST)), ss = fresh(LS.get(SK_STU));
  const qcode = (P.code || '').toUpperCase();
  if (h.startsWith('#/host')) {
    if (LIVE_OK && qcode && /^[a-f0-9]{64}$/.test(P.key || '')) return importHostKey(qcode, P.key, P.ch);
    if (LIVE_OK && hs) return resumeHost(hs);
    if (LIVE_OK) return ACT.hostStart();
    history.replaceState(null, '', location.pathname + '#/');
    return render();
  }
  if (h.startsWith('#/games') && LIVE_OK) return ACT.hostStart();
  if (h.startsWith('#/play')) {
    if (LIVE_OK && qcode && /^\d{4}$/.test(P.rj || '') && P.n) return autoClaim(qcode, P.n, P.rj);
    if (LIVE_OK && qcode) { const rec = minePlayer(qcode); if (rec && !rec.left) return resumeMine(rec, qcode); }
    if (LIVE_OK && ss && (!qcode || qcode === ss.roomCode)) return resumeStudent(ss);
    S.role = 'student'; return render();
  }
  if (h.startsWith('#/solo')) { const so = LS.get(SOLO_KEY); if (so && so.room && so.room.stage !== 'final') return soloResume(); return ACT.soloStart(); }
  render();
})();
