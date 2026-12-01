/* =============================================================================
   코스피 인 더 클래스 — 첫 화면 · 입장 · 화면 전환 · 시작
   ============================================================================= */

/* ---------- 화면 전환 ---------- */
let lastStageKey = '';
function render() {
  const app = $('app');
  const key = `${S.role}|${S.mode}|${S.room ? S.room.stage + S.room.round : ''}`;
  if (key !== lastStageKey) { lastStageKey = key; window.scrollTo(0, 0); }
  document.body.classList.toggle('host', S.role === 'host');
  if (S.role === 'host') return renderHost(app);
  if (S.mode === 'solo-setup') return renderSoloSetup(app);
  if (S.role === 'student') return S.playerId ? renderStudent(app) : renderJoin(app);
  return renderLanding(app);
}
window.addEventListener('hashchange', () => {
  if (!S.role && !S.mode && location.hash.startsWith('#/play')) { S.role = 'student'; render(); }
});

/* ---------- 첫 화면 ---------- */
let HERO = null;
function renderLanding(app) {
  applyTheme(null);
  const hs = LIVE_OK ? fresh(LS.get(SK_HOST)) : null, ss = LIVE_OK ? fresh(LS.get(SK_STU)) : null, so = LS.get(SOLO_KEY);
  const resume = (ss ? `<button class="role resume" data-act="resumeStu"><b>학생으로 이어하기</b><span>${esc(ss.name)} · 방 ${esc(ss.roomCode)}</span></button>` : '')
    + (hs ? `<button class="role resume" data-act="resumeHost"><b>진행 중인 방 이어서 진행</b><span>방 ${esc(hs.roomCode)} · ${esc((LEVELS[hs.level] || LEVELS.H).label)}</span></button>` : '');
  const tiles = ['tech', 'elec', 'hwa', 'pharm', 'car', 'net'].map(k => `<div class="hb-tile" id="hb-${k}">${logo(k, 28)}<div class="grow"><div class="nm">${coOf(k).name}</div><div class="hb-q"><span class="px num" id="hbp-${k}"></span><span class="pc num" id="hbc-${k}"></span></div></div></div>`).join('');
  app.innerHTML = topbar(`${themeBtn(null)}`, { home: 'noop' }) + `<main class="landing">
    <section class="copy">
      <h1>경제 기사로 하는<br>모의투자 수업</h1>
      <p class="lede">학생들은 코스피일보 기사를 읽고 가상 회사 10곳의 주식을 사요. 주문이 마감되면 한 달 치 주가가 10초 동안 움직이고, 수익률로 순위가 갈려요. 초등·중등·고등 난이도가 따로 있어요.</p>
      <div class="join-card">
        <label class="lbl" for="landCode">학생은 방 코드를 입력하세요</label>
        <div class="row"><input class="field code-input" id="landCode" maxlength="6" placeholder="M7K2QP" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="방 코드 6자리"><button class="btn primary lg" data-act="landJoin">입장</button></div>
      </div>
      ${resume ? `<div class="roles" style="grid-template-columns:1fr">${resume}</div>` : ''}
      <div class="roles">
        <button class="role" data-act="hostStart"><span class="ic">${BRAND.ICON.teacher(19)}</span><b>수업 열기</b><span>선생님용. 난이도를 고르고 방을 만들어 프로젝터로 진행해요.</span></button>
        <button class="role" data-act="soloStart"><span class="ic">${BRAND.ICON.robot(19)}</span><b>혼자 연습</b><span>AI 투자자 11명과 수익률을 겨뤄요.${so && so.room && so.room.stage !== 'final' ? ' 하던 게임이 있어요.' : ''}</span></button>
        <button class="role" data-act="demoFromLanding"><span class="ic">${BRAND.ICON.screen(19)}</span><b>진행 화면 미리 보기</b><span>AI 학생 12명으로 수업 한 판을 돌려 봐요.</span></button>
      </div>
      ${LIVE_OK ? '' : '<div class="notice mt-m">서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요. 혼자 연습과 미리 보기는 인터넷 없이도 돼요.</div>'}
      <p class="legal">게임 속 회사, 기사, 주가는 실제 사례를 참고해 만든 가상 자료예요. 국내 증시처럼 오르면 <span class="up b">빨강 ▲</span>, 내리면 <span class="down b">파랑 ▼</span>으로 표시해요. ${esc(VERSION_LABEL)}</p>
    </section>
    <section class="hero-board" aria-label="지난 장 다시보기 시세판">
      <div class="hb-top"><div class="hb-idx"><small>KITC 종합지수 · 다시보기</small><b class="num" id="hbIdx">0</b><span class="d num" id="hbIdxC"></span></div><div class="hb-date"><div id="hbLv"></div><div id="hbDate"></div></div></div>
      <canvas class="hb-chart" id="hbChart" aria-hidden="true"></canvas>
      <div class="hb-grid">${tiles}</div>
    </section></main>`;
  const inp = $('landCode'); if (inp) { inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.landJoin(); }); }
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
    $('hbIdx').textContent = iv.toFixed(2); const c = $('hbIdxC'); c.textContent = `${arw(iv - i0)} ${pct((iv / i0 - 1) * 100)}`; c.className = 'd num ' + cls(iv - i0);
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
  S.role = 'student'; location.hash = code ? '#/play?code=' + code : '#/play'; render();
  setTimeout(() => { const n = $('joinName'); if (n && code) n.focus(); }, 50);
};
ACT.resumeStu = () => resumeStudent(fresh(LS.get(SK_STU)));
ACT.resumeHost = () => resumeHost(fresh(LS.get(SK_HOST)));
ACT.demoFromLanding = () => { S.role = 'host'; S.mode = 'setup'; S.setupLevel = S.setupLevel || 'M'; SOUND.setRole('host'); applyTheme('host'); location.hash = '#/host'; render(); };

/* ---------- 학생 입장 화면 ---------- */
function renderJoin(app, opts = {}) {
  let code = opts.code || ''; if (!code) { const m = location.hash.match(/code=([A-Za-z0-9]+)/); if (m) code = m[1].toUpperCase(); }
  S.role = 'student'; applyTheme('student');
  app.innerHTML = topbar('', { narrow: true }) + `<main class="page free">
    <div class="rhead" style="padding-top:14px"><h1>방에 입장하기</h1></div>
    <div class="panel mt-m">
      <label class="lbl" for="joinCode">방 코드 (6자리)</label>
      <input class="field code-input" id="joinCode" maxlength="6" placeholder="M7K2QP" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <label class="lbl mt-m" for="joinName">이름</label>
      <input class="field" id="joinName" maxlength="14" placeholder="예) 3반 김하늘" value="${esc(opts.name || '')}" autocomplete="off">
      <button class="btn primary lg block mt-m" id="joinBtn" data-act="join">입장하기</button>
      <div class="err" id="joinErr" role="alert" ${opts.msg ? '' : 'style="display:none"'}>${esc(opts.msg || '')}</div>
      <details class="mt-m" ${opts.rejoin ? 'open' : ''}><summary class="b t14 muted" style="cursor:pointer">다른 폰이나 브라우저에서 이어하기</summary>
        <p class="t13 muted mt-s">선생님께 4자리 재입장 코드를 받아 입력하세요. 방 코드와 이름은 처음 들어올 때와 똑같이 적어요.</p>
        <input class="field code-input mt-s" id="rjCode" maxlength="4" inputmode="numeric" placeholder="0000" autocomplete="off" style="font-size:24px">
        <button class="btn line block mt-s" data-act="rejoin">이어하기</button></details>
      ${LIVE_OK ? '' : '<div class="notice mt-m">서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.</div>'}
    </div>
    <div class="center mt-m"><button class="link" data-act="home">처음 화면으로</button></div></main>`;
  const c = $('joinCode'); if (c) c.addEventListener('input', () => { c.value = c.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  const n = $('joinName'); if (n) n.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.join(); });
  const rj = $('rjCode'); if (rj) rj.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.rejoin(); });
}

/* ---------- 공통 동작 ---------- */
ACT.noop = () => {};
ACT.home = async () => {
  if (S.mode === 'live' && S.role) { if (S.role === 'host') return ACT.hostLeave(); return ACT.studentLeave(); }
  if (S.mode === 'demo') { clearInterval(demoTimer); }
  stopPolling(); closeOverlay(true); Object.assign(S, { role: null, mode: null, room: null }); location.hash = '#/'; render();
};
ACT.toggleSound = () => { SOUND.toggle(); const b = document.querySelector('[data-act="toggleSound"]'); if (b) { b.innerHTML = SOUND.enabled() ? BRAND.ICON.soundOn(19) : BRAND.ICON.soundOff(19); b.setAttribute('aria-label', '효과음 ' + (SOUND.enabled() ? '끄기' : '켜기')); } toast(SOUND.enabled() ? '효과음을 켰어요' : '효과음을 껐어요', 1400); };
ACT.toggleTheme = role => { toggleTheme(role || (S.role === 'host' ? 'host' : S.role === 'student' ? 'student' : null)); lastSig = ''; render(); };

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const fn = ACT[t.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(t.dataset.arg, t, e);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && OVERLAY && OVERLAY.kind !== 'ask') closeOverlay(); });
window.addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { if (S.role === 'host' && S.room && S.room.stage === 'reveal') return; lastSig = ''; paint(true); }, 250); });
let errShown = 0;
window.addEventListener('error', e => { console.error(e.error || e.message); if (Date.now() - errShown > 15000) { errShown = Date.now(); toast('일시적인 오류가 있었어요. 계속 이상하면 새로고침해 주세요.', 3500); } });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });

/* ---------- 버전 확인 · 시작 ---------- */
(function boot() {
  const me = document.querySelector('script[src*="assets/main.js"]');
  const v = me && (me.src.match(/[?&]v=([^&]+)/) || [])[1];
  if (v && v !== KITC_VERSION) { const b = document.createElement('div'); b.id = 'verBanner'; b.className = 'show'; b.innerHTML = '새 버전이 나왔어요. <button class="btn sm primary" style="margin-left:8px" onclick="location.reload()">새로고침</button>'; document.body.appendChild(b); }
  document.querySelector('link[rel="icon"]') && (document.querySelector('link[rel="icon"]').href = BRAND.favicon());
  const h = location.hash, hs = fresh(LS.get(SK_HOST)), ss = fresh(LS.get(SK_STU));
  const m = h.match(/code=([A-Za-z0-9]+)/), qcode = m ? m[1].toUpperCase() : '';
  if (LIVE_OK && h.startsWith('#/host') && hs) return resumeHost(hs);
  if (h.startsWith('#/play')) { if (LIVE_OK && ss && (!qcode || qcode === ss.roomCode)) return resumeStudent(ss); S.role = 'student'; return render(); }
  if (h.startsWith('#/solo')) { const so = LS.get(SOLO_KEY); if (so && so.room && so.room.stage !== 'final') return soloResume(); return ACT.soloStart(); }
  render();
})();
