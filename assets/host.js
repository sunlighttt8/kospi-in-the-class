/* =============================================================================
   코스피 인 더 클래스 — 진행자(선생님) 화면 · 프로젝터용
   난이도 선택 → 대기실(QR) → 라운드(신문 1면·시세판·타이머·속보) → 장 마감 리플레이 → 순위 → 시상
   · 어느 단계에서든 [입장 QR]로 튕긴 학생을 다시 들여보낼 수 있어요(같은 폰은 QR만, 다른 폰은 개인 QR).
   · 진행자 화면이 꺼져도 방 상태는 서버에 남고, 같은 기기·넘겨받은 기기에서 그대로 이어집니다.
   · 결과 집계는 몇 번을 다시 눌러도 같은 결과가 나옵니다(멱등).
   ============================================================================= */

/* ---------- 시작 · 방 만들기 ---------- */
ACT.hostStart = async () => {
  if (!LIVE_OK) return notifyBox('온라인 서버에 연결되지 않았어요', '인터넷 연결을 확인해 주세요. 그동안 <b>AI 학생으로 미리 보기</b>로 진행 화면을 볼 수 있어요.');
  const saved = fresh(LS.get(SK_HOST));
  if (saved) {
    const v = await ask('진행하던 수업이 있어요', `이 기기에서 진행하던 방 <b>${esc(saved.roomCode)}</b> (${esc((LEVELS[saved.level] || LEVELS.H).label)})을 이어서 진행할까요?`, [{ label: '새 방 만들기', value: 'new', style: 'line' }, { label: '이어서 진행', value: 'resume', style: 'primary' }]);
    if (v === 'resume') return resumeHost(saved);
    if (v == null) return;
  }
  S.role = 'host'; S.mode = 'setup'; S.setupLevel = S.setupLevel || 'M'; SOUND.setRole('host'); applyTheme('host'); location.hash = '#/host'; render();
};
function renderHostSetup(app) {
  const cards = LEVEL_ORDER.map(code => { const L = LEVELS[code]; const nb = Object.keys(L.BREAKING || {}).length, ns = Object.values(L.SHOCKS || {}).reduce((s, x) => s + x.length, 0);
    return `<button class="lcard ${S.setupLevel === code ? 'on' : ''}" data-act="pickLevel" data-arg="${code}" aria-pressed="${S.setupLevel === code}">
      <div class="lt"><b>${L.label}</b><span class="chk">${BRAND.ICON.check(16)}</span></div>
      <p>${esc(L.pitch)}</p>
      <ul>${L.focus.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <p class="faint t13">${esc(L.curriculum)}. 기사 ${Object.values(L.NEWS).reduce((s, n) => s + n.items.length, 0)}건, 속보 ${nb}번, 장중 돌발 ${ns}번, 라운드마다 ${fmtMin(L.timer)}.</p></button>`; }).join('');
  app.innerHTML = topbar(`${soundBtn()}`, { sub: '진행자 · 새 수업' }) + `<main class="stage">
    <div class="rhead"><h1>난이도 선택</h1><p class="muted t15">학생 학년에 맞는 기사와 주가 움직임으로 진행돼요.</p></div>
    <div class="level-cards">${cards}</div>
    <div class="board-panel mt-l setup-foot"><div><h3>${LEVELS[S.setupLevel].label} · ${NROUNDS}라운드</h3><p class="muted t14 mt-s">방을 만들면 QR 코드와 6자리 방 코드가 나와요. 학생은 앱 설치 없이 휴대폰 브라우저로 들어오고, 늦게 와도 중간에 들어올 수 있어요.</p></div>
      <div class="btns"><button class="btn line lg" data-act="demoStart">AI 학생으로 미리 보기</button><button class="btn primary lg" data-act="createRoom">방 만들기</button></div></div>
    <div class="center mt-l"><button class="link" data-act="home">처음 화면으로</button></div></main>`;
}
ACT.pickLevel = code => { S.setupLevel = code; render(); };
ACT.createRoom = async () => {
  if (S.busy) return; S.busy = true;
  const level = S.setupLevel || 'M';
  try {
    S.hostKey = null;
    let room = null, lastErr = null;
    for (let i = 0; i < 6 && !room; i++) {
      const code = genCode(level); ROOM_CODE_HDR = code; const t0 = Date.now();
      try { room = await q(sb.from('invest_rooms').insert({ code, stage: 'lobby', round: 0 }).select().single()); CLOCK.learn(room.created_at, t0, Date.now()); }
      catch (e) { lastErr = e; if (isNetErr(e)) await sleep(600); }
    }
    if (!room) { S.busy = false; return notifyBox('방을 만들지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.' + (lastErr ? `<br><small class="faint">(${esc(lastErr.message)})</small>` : '')); }
    useLevel(level);
    Object.assign(S, { role: 'host', mode: 'live', roomId: room.id, roomCode: room.code, room, players: [], subs: [], allSubs: [], brkSeen: {} });
    saveHost(); location.hash = '#/host'; lastSig = ''; lastHostSig = ''; startPolling(); render();
  } catch (e) { notifyBox('오류가 났어요', esc(e.message)); }
  S.busy = false;
};
function resumeHost(s) {
  if (!s || !s.roomId) return render();
  useLevel(s.level || levelFromCode(s.roomCode));
  Object.assign(S, { role: 'host', mode: 'live', roomId: s.roomId, roomCode: s.roomCode, room: null, players: [], subs: [], allSubs: [], hostKey: s.key || null, autoSettleAt: 0 });
  ROOM_CODE_HDR = s.roomCode; S.brkSeen = LS.get(brkKey()) || SS.get(brkKey()) || {};
  SOUND.setRole('host'); applyTheme('host');
  saveHost(); location.hash = '#/host'; lastSig = ''; lastHostSig = ''; startPolling(); render();
}
ACT.hostLeave = async () => {
  closeOverlay(true);
  const ok = await ask('처음 화면으로 갈까요?', S.mode === 'demo' ? '미리 보기를 끝내요.' : '방과 학생들의 기록은 그대로 남아요. 이 기기에서 [수업 열기]를 누르면 이어서 진행할 수 있어요.');
  if (!ok) return;
  stopPolling(); S.role = null; S.mode = null; S.room = null; location.hash = '#/'; render();
};

/* ---------- 진행 동작 ---------- */
async function hostAction(fn) {
  if (S.busy) return; S.busy = true;
  try { await fn(); }
  catch (e) { notifyBox('처리하지 못했어요', e.code === 'NOHOST' ? esc(e.message) : '인터넷 연결을 확인하고 다시 눌러 주세요.<br><small class="faint">(' + esc(e.message) + ')</small>'); }
  S.busy = false; lastSig = ''; if (S.mode === 'live') await tickHost(); else demoSync(); paint(true);
}
const deadlineIn = sec => new Date(CLOCK.now() + sec * 1000).toISOString();
ACT.hostStartGame = () => hostAction(async () => { await API.updateRoom({ stage: 'round', round: 1, deadline: deadlineIn(LV.timer) }); SOUND.whoosh(); if (S.mode === 'demo') demoRoundStart(1); });
ACT.hostNext = () => hostAction(async () => {
  if (S.room.round >= NROUNDS) { await API.updateRoom({ stage: 'final', deadline: null }); SOUND.fanfare(); }
  else { await API.updateRoom({ stage: 'round', round: S.room.round + 1, deadline: deadlineIn(LV.timer) }); SOUND.whoosh(); if (S.mode === 'demo') demoRoundStart(S.room.round); }
});
ACT.hostTimer = sec => hostAction(() => API.updateRoom({ deadline: deadlineIn(Number(sec)) }));
ACT.hostAddTime = () => hostAction(() => { const cur = S.room.deadline ? Math.max(Date.parse(S.room.deadline), CLOCK.now()) : CLOCK.now(); return API.updateRoom({ deadline: new Date(cur + 30000).toISOString() }); });
ACT.hostTimerOff = () => hostAction(() => API.updateRoom({ deadline: null }));
ACT.hostBreaking = () => hostAction(() => API.updateRoom({ deadline: deadlineIn(60) }));
const breakingPending = () => { const r = S.room && S.room.round; if (!r || !LV.BREAKING || !LV.BREAKING[r]) return false; const ms = remainMs(); return !(ms != null && ms <= 60000) && !S.brkSeen[r]; };

/* 주문 마감 → (6초 유예) → closing → 정산 → reveal */
ACT.hostClose = async () => {
  if (S.busy || !S.room) return;
  if (S.room.stage === 'round') {
    if (breakingPending()) {
      const v = await ask('이번 라운드에는 속보가 있어요', '속보를 내보내면 모든 학생 화면에 기사가 뜨고, 1분 뒤에 주문이 마감돼요.', [{ label: '취소', value: null, style: 'line' }, { label: '속보 없이 마감', value: 'close', style: 'line' }, { label: '속보 내보내기', value: 'brk', style: 'primary' }]);
      if (v === 'brk') return ACT.hostBreaking();
      if (v !== 'close') return;
    } else {
      const ordered = new Set(S.subs.map(s => s.player_id)), notYet = S.players.filter(p => !ordered.has(p.id)).length, ms = remainMs();
      if (S.mode === 'live' && notYet > 0 && !(ms != null && ms <= 0)) {
        const ok = await ask('주문을 마감할까요?', `아직 주문을 내지 않은 학생이 <b>${notYet}명</b> 있어요.<br>마감하면 담아 둔 주문은 자동으로 접수되고, 주문하지 않은 학생은 가진 주식을 그대로 들고 가요.`, [{ label: '조금 더 기다리기', value: false, style: 'line' }, { label: '마감하고 장 시작', value: true, style: 'primary' }]);
        if (!ok) return;
      }
    }
  }
  S.busy = true;
  const round = S.room.round; let stage = S.room.stage;
  const btn = () => $('closeBtn');
  const label = t => { const b = btn(); if (b) { b.disabled = true; b.textContent = t; } };
  try {
    if (stage === 'round') {
      let dl = S.room.deadline; const ms = remainMs();
      if (ms == null || ms > 0) { dl = new Date(CLOCK.now()).toISOString(); await API.updateRoom({ deadline: dl }); }
      const until = Date.parse(dl) + (S.mode === 'live' ? 6000 : 600);
      while (CLOCK.now() < until) { label(`마지막 주문 받는 중… ${Math.ceil((until - CLOCK.now()) / 1000)}초`); await sleep(250); }
      await API.updateRoom({ stage: 'closing' }); stage = 'closing'; SOUND.bell(true); lastSig = ''; render();
    }
    if (stage === 'closing') {
      label('체결·정산 중…');
      const players = await API.players(), subs = await API.allSubs();
      const { rows, newBal } = EN.settle(players, subs, round, S.roomId);
      await API.upsertSubs(rows);
      await API.setBalances(players.filter(p => Number(p.balance) !== newBal[p.id]).map(p => [p.id, newBal[p.id]]));
      await sleep(S.mode === 'live' ? 400 : 900);
      await API.updateRoom({ stage: 'reveal', deadline: null });
    }
  } catch (e) { notifyBox('정산 중 문제가 생겼어요', e.code === 'NOHOST' ? esc(e.message) : '[결과 다시 집계]를 눌러 주세요. 여러 번 눌러도 중복 계산되지 않아요.<br><small class="faint">(' + esc(e.message) + ')</small>'); }
  S.busy = false; lastSig = ''; if (S.mode === 'live') await tickHost(); else demoSync(); paint(true);
};
ACT.hostRestart = async () => {
  const ok = await ask('같은 학생들과 다시 할까요?', '모든 학생의 자산이 200만원으로 돌아가고 1라운드부터 다시 시작해요.');
  if (!ok) return;
  hostAction(async () => { await API.resetGame(); await API.updateRoom({ stage: 'lobby', round: 0, deadline: null }); S.brkSeen = {}; if (S.mode === 'live') saveBrk(); SS.del(brkKey()); forgetHostMarks(); });
};
// 새 판에서 장 마감 리플레이와 최종 축하가 다시 나오도록 지난 판 기록을 지움
function forgetHostMarks() { const id = S.roomId || 'demo'; for (let r = 1; r <= NROUNDS; r++) { SS.del(`kitc_hrp_${id}_${r}`); SS.del('kitc_conf_' + id + r); } }
ACT.hostNewRoom = async () => {
  const ok = await ask('새 방을 만들까요?', '지금 방의 학생들은 새 방 코드로 다시 들어와야 해요. 난이도를 다시 고를 수 있어요.');
  if (!ok) return;
  stopPolling(); LS.del(SK_HOST); S.mode = 'setup'; S.room = null; S.hostKey = null; S.setupLevel = S.level; render();
};

/* ---------- 학생 관리: 이름 바꾸기 · 다시 들어오기 QR ---------- */
const joinURL = code => location.origin + location.pathname + '#/play?code=' + code;
ACT.hostPlayer = id => {
  const p = S.players.find(x => x.id === id); if (!p) return;
  const ordered = S.subs.some(s => s.player_id === id);
  openOverlay(`<div class="col" style="gap:14px">
      <div class="muted t15">총자산 <b class="num">${won(p.balance)}</b>${S.room && S.room.stage === 'round' ? (ordered ? ' · 이번 라운드 주문 냄' : ' · 아직 주문 없음') : ''}</div>
      <div><label class="lbl" for="rnName">이름 바꾸기</label>
      <div class="row"><input class="field grow" id="rnName" maxlength="14" value="${esc(p.name)}"><button class="btn primary" data-act="hostRename" data-arg="${p.id}">바꾸기</button></div></div>
      ${S.mode === 'live' ? `<div class="divider" style="margin:2px 0"></div><div><h3>다른 폰으로 이어하기</h3><p class="muted t14 mt-s">같은 폰이면 입장 QR만 다시 찍으면 돼요. 폰이나 브라우저가 바뀌었을 때 이 학생에게만 개인 QR을 보여 주세요.</p></div>
      <div id="rjOut"><button class="btn line block" data-act="hostIssueRejoin" data-arg="${p.id}">${BRAND.ICON.qr(18)} 다시 들어오기 QR 만들기</button></div>` : ''}</div>`, { center: true, title: p.name });
};
ACT.hostRename = id => {
  const v = (($('rnName') || {}).value || '').trim().replace(/\s+/g, ' ');
  const bad = nameProblem(v); if (bad) return toast(bad);
  hostAction(async () => {
    try { await API.rename(id, v); closeOverlay(); toast('이름을 바꿨어요'); }
    catch (e) { if (e.code === '23505') toast('같은 이름이 이미 있어요'); else throw e; }
  });
};
ACT.hostIssueRejoin = async id => {
  const p = S.players.find(x => x.id === id); if (!p) return;
  const out = $('rjOut'); if (out) out.innerHTML = '<div class="spinner"></div>';
  try {
    const code = await q(sb.rpc('issue_rejoin_code', { p_player: id }));
    const url = joinURL(S.roomCode) + '&rj=' + encodeURIComponent(code) + '&n=' + encodeURIComponent(p.name);
    if (out) out.innerHTML = `<div class="pqr"><div class="qr">${qrSvg(url, p.name + ' 다시 들어오기 QR')}</div>
      <div class="faint t13 b mt-m">QR이 안 되면 방 코드와 이름을 넣고 이 숫자를 입력</div><div class="code4 num">${esc(code)}</div>
      <p class="notice warn mt-s t13">30분 동안 한 번만 쓸 수 있어요. 다른 학생이 먼저 찍지 않도록 ${esc(p.name)} 학생에게만 보여 주세요.</p></div>`;
  } catch (e) { if (out) out.innerHTML = `<div class="err">코드를 만들지 못했어요: ${esc(e.message)}</div>`; }
};

/* ---------- 입장 QR (모든 단계) ---------- */
ACT.hostQR = () => {
  if (!S.roomCode) return;
  const live = S.mode === 'live', url = joinURL(S.roomCode);
  const list = S.players.length ? S.players.map(p => `<button data-act="${live ? 'hostPlayer' : 'noop'}" data-arg="${p.id}">${esc(p.name)}<span>${live ? '개인 QR' : 'AI 학생'}</span></button>`).join('') : '<p class="empty">아직 입장한 학생이 없어요.</p>';
  openOverlay(`<div class="qr-modal"><div class="center"><div class="qr">${qrSvg(url, '학생 입장 QR 코드')}</div><div class="big-code num"><span class="lv">${esc(S.roomCode[0])}</span>${esc(S.roomCode.slice(1))}</div><div class="faint t13 b mt-s">${esc(location.host + location.pathname)}</div></div>
      <div><h3>튕긴 학생 다시 들어오기</h3>
        <div class="steps"><b>같은 폰</b>이면 이 QR을 다시 찍거나 방 코드와 같은 이름을 넣으면 하던 곳부터 이어져요.<br><b>폰이나 브라우저가 바뀌었다면</b> 아래에서 이름을 눌러 개인 QR을 보여 주세요.<br>늦게 온 학생은 이 QR로 새로 들어와 ${won(START)}으로 시작해요.</div>
        <div class="qr-list mt-m">${list}</div></div></div>`, { wide: true, title: '학생 입장 QR', kind: 'qr' });
};

/* ---------- 진행자 메뉴 · 다른 기기에서 이어서 진행 ---------- */
ACT.hostMenu = () => {
  const item = (act, icon, t, sub) => `<button data-act="${act}"><span class="ic">${icon}</span><span class="grow">${t}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  openOverlay(`<div class="menu-list">
      ${item('hostQR', BRAND.ICON.qr(20), '학생 입장 QR', '튕긴 학생 다시 들어오기, 늦게 온 학생 입장')}
      ${S.mode === 'live' ? item('hostHandoff', BRAND.ICON.devices(20), '다른 기기에서 이어서 진행', '노트북이 꺼졌을 때 휴대폰이나 다른 컴퓨터로 진행 넘기기') : ''}
      ${S.room && S.room.stage === 'round' ? item('hostNews', BRAND.ICON.news(20), '신문 크게 보기', '') : ''}
      ${item('toggleSound', SOUND.enabled() ? BRAND.ICON.soundOn(20) : BRAND.ICON.soundOff(20), SOUND.enabled() ? '효과음 끄기' : '효과음 켜기', '')}
      ${item('hostLeave', BRAND.ICON.home(20), '처음 화면으로', S.mode === 'live' ? '방은 그대로 남아요' : '')}</div>`, { center: true, title: '진행 메뉴', kind: 'menu' });
};
ACT.hostHandoff = async () => {
  const ok = await ask('다른 기기로 진행을 넘길까요?', '진행 권한이 담긴 QR을 보여 줘요. <b>프로젝터 화면 공유를 잠시 끄고</b>, 이어서 진행할 휴대폰이나 컴퓨터로만 찍어 주세요. 학생이 찍으면 그 학생이 진행할 수 있게 돼요.', [{ label: '취소', value: false, style: 'line' }, { label: 'QR 보기', value: true, style: 'dark' }]);
  if (!ok) return;
  const key = S.hostKey || GAME_TOKEN;
  const url = location.origin + location.pathname + '#/host?code=' + S.roomCode + '&key=' + key;
  openOverlay(`<div class="pqr"><div class="qr">${qrSvg(url, '진행 넘기기 QR')}</div>
      <p class="muted t14 mt-m">새 기기에서 이 QR을 찍으면 방 <b>${esc(S.roomCode)}</b>의 진행 화면이 그대로 열려요. 이 기기에서도 계속 진행할 수 있어요.</p>
      <div class="row mt-m"><button class="btn line grow" id="hoCopy">${BRAND.ICON.copy(18)} 링크 복사</button><button class="btn dark grow" data-act="closeOverlay">닫기</button></div>
      <p class="faint t12 mt-s">2분 뒤 이 창은 저절로 닫혀요.</p></div>`, { center: true, title: '다른 기기에서 이어서 진행', kind: 'handoff' });
  const c = $('hoCopy'); if (c) c.addEventListener('click', () => copyText(url, '진행 링크를 복사했어요. 학생에게 보내지 마세요.'));
  const el = OVERLAY && OVERLAY.el; setTimeout(() => { if (OVERLAY && OVERLAY.el === el) closeOverlay(true); }, 120000);
};
ACT.hostNews = () => { const r = S.room.round; openOverlay(PAPER.frontPage(LV, r, { breaking: !!S.brkSeen[r] }), { wide: true, title: `${r}라운드 코스피일보` }); };
ACT.hostTab = t => { S.hostTab = t; render(); };
ACT.exportCsv = () => {
  const rows = [['순위', '이름', '최종 자산', '수익률(%)', ...Array.from({ length: NROUNDS }, (_, i) => `${i + 1}R 손익`)]];
  const ranked = [...S.players].sort((a, b) => Number(b.balance) - Number(a.balance));
  ranked.forEach(p => {
    const rk = 1 + ranked.filter(x => Number(x.balance) > Number(p.balance)).length;
    const g = Array.from({ length: NROUNDS }, (_, i) => { const s = S.allSubs.find(x => x.player_id === p.id && x.round === i + 1); return s ? Number(s.gain) : ''; });
    rows.push([rk, p.name, Number(p.balance), ((Number(p.balance) / START - 1) * 100).toFixed(2), ...g]);
  });
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `코스피인더클래스_${S.roomCode || 'demo'}_결과.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};

/* ---------- 진행자 화면 ---------- */
function renderHost(app) {
  document.body.classList.remove('paper-bg');
  if (S.mode === 'setup') return renderHostSetup(app);
  const R = S.room;
  if (OVERLAY && OVERLAY.kind === 'breaking' && R && R.stage !== 'round') closeOverlay(true);
  const right = `<span class="chip hide-sm">${BRAND.ICON.users(15)} ${S.players.length}명</span><span class="chip code num">${esc(S.roomCode || '')}</span>${clockChip()}
    <button class="tb-btn" data-act="hostQR" aria-label="학생 입장 QR">${BRAND.ICON.qr(18)}<span class="tx">입장 QR</span></button>
    <button class="icon-btn" data-act="hostMenu" aria-label="진행 메뉴">${BRAND.ICON.more(20)}</button>`;
  let body = '';
  if (!R) body = `<div class="board-panel wait"><div class="spinner"></div><h2 class="mt-m">방에 다시 연결하는 중<span class="dots"></span></h2><p class="muted t14 mt-s">방 ${esc(S.roomCode || '')} · 진행 상황은 서버에 그대로 있어요.</p></div>`;
  else if (R.stage === 'lobby') body = hostLobby();
  else if (R.stage === 'round') body = hostRound();
  else if (R.stage === 'closing') body = hostClosing();
  else if (R.stage === 'reveal') body = hostReveal();
  else if (R.stage === 'final') body = hostFinal();
  app.innerHTML = topbar(right, { home: 'hostLeave', sub: (S.mode === 'demo' ? '미리 보기 · ' : '') + LV.label }) + `<main class="stage">${body}<div class="center mt-l"><button class="link" data-act="hostLeave">처음 화면으로</button></div></main>`;
  afterHostRender();
}
function afterHostRender() {
  updClock();
  document.querySelectorAll('canvas[data-spark]').forEach(cv => { const [k, r] = cv.dataset.spark.split('|'); const pre = MK.pre(k, +r).slice(-60).map(x => x.c); CHARTS.spark(cv, pre, { base: pre[0], lw: 2, neutral: true, dot: MK.dayChange(k, +r).diff }); });
  const qr = $('qrBox'); if (qr) qr.innerHTML = qrSvg(joinURL(S.roomCode), '학생 입장 QR 코드');
  if (S.room && S.room.stage === 'reveal') mountHostReplay();
  if (S.room && S.room.stage === 'final') { const key = 'kitc_conf_' + (S.roomId || 'demo') + (S.room.round); if (!SS.get(key)) { SS.set(key, 1); confetti(); SOUND.fanfare(); } }
}
const fmtMin = sec => sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`;
function playerChips(showOrder) {
  const ordered = new Set(S.subs.map(s => s.player_id));
  if (!S.players.length) return `<div class="empty" style="padding:28px 0">아직 입장한 학생이 없어요<span class="dots"></span></div>`;
  return `<div class="pchips">${S.players.map(p => { const d = showOrder && ordered.has(p.id); return `<button class="pchip ${d ? 'done' : ''}" data-act="${S.mode === 'live' || S.mode === 'demo' ? 'hostPlayer' : 'noop'}" data-arg="${p.id}"><span class="nm">${esc(p.name)}</span>${d ? `<span class="st">${BRAND.ICON.check(16)}</span>` : ''}</button>`; }).join('')}</div>`;
}
function hostLobby() {
  const tape = COMPANIES.map(c => `<span class="it">${logo(c.k, 24)}${c.name} <span class="num">${fmt(MK.price(c.k, 1))}</span></span>`).join('');
  return `<div class="lobby">
    <section class="board-panel center"><div class="join-steps">휴대폰 카메라로 QR을 찍거나</div><div class="qr mt-m" id="qrBox" aria-label="입장 QR"></div>
      <div class="join-steps mt-m">${esc(location.host + location.pathname)} 에서 방 코드 입력</div>
      <div class="big-code num mt-s"><span class="lv">${esc(S.roomCode[0])}</span>${esc(S.roomCode.slice(1))}</div></section>
    <section class="col gap-l">
      <div class="board-panel"><div class="row between"><h2>입장한 학생</h2><div class="count-big num">${S.players.length}<span class="faint" style="font-size:22px;font-weight:700">명</span></div></div>
        <div class="mt-m" style="max-height:42vh;overflow:auto">${playerChips(false)}</div></div>
      <button class="btn primary xl block ${S.players.length ? 'glow' : ''}" data-act="hostStartGame" ${S.players.length ? '' : 'disabled'}>${S.players.length ? `게임 시작 · ${S.players.length}명` : '학생을 기다리는 중'}</button>
      <div class="notice">늦게 온 학생도 중간에 들어와 ${won(START)}으로 시작해요. 게임 중에도 위쪽 <b>입장 QR</b>을 누르면 이 QR을 다시 띄울 수 있어요. 학생 이름을 누르면 이름을 바꾸거나 다시 들어오기 QR을 만들 수 있어요.</div>
    </section></div>
    <div class="tape-ticker mt-l" aria-hidden="true"><div class="inner">${tape}${tape}</div></div>`;
}
function hostRound() {
  const r = S.room.round, ordered = new Set(S.subs.map(s => s.player_id));
  const done = S.players.filter(p => ordered.has(p.id)).length, total = S.players.length;
  const pr = total ? done / total : 0, C = 2 * Math.PI * 52;
  const brk = LV.BREAKING && LV.BREAKING[r];
  const main = S.hostTab === 'board' ? hostBoard(r) : PAPER.frontPage(LV, r, { breaking: !!S.brkSeen[r] });
  return `<div class="rhead"><h1>${r}라운드<small>/ ${NROUNDS}</small></h1>
      <div class="seg"><button class="${S.hostTab !== 'board' ? 'on' : ''}" data-act="hostTab" data-arg="paper">신문</button><button class="${S.hostTab === 'board' ? 'on' : ''}" data-act="hostTab" data-arg="board">시세판</button></div></div>
    <div class="h-grid"><div>${main}</div>
      <aside class="h-rail">
        <div class="board-panel center"><span class="clock big" data-clock style="display:none"></span><div class="faint t15 b" ${S.room.deadline ? 'hidden' : ''}>타이머 꺼짐</div>
          <div class="ctl-row mt-m">${[120, 180, 240, 300].map(s => `<button class="btn soft" data-act="hostTimer" data-arg="${s}">${s / 60}분</button>`).join('')}<button class="btn soft" data-act="hostAddTime">+30초</button>${S.room.deadline ? '<button class="btn soft" data-act="hostTimerOff">끄기</button>' : ''}</div></div>
        <div class="board-panel"><div class="row" style="gap:16px"><div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-3)" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="var(--mint)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pr)}"/></svg><div class="lab"><div><b class="num">${done}</b><small>/ ${total}명</small></div></div></div>
          <div class="grow"><h3>주문 낸 학생</h3><p class="muted t14 mt-s">주문하지 않은 학생은 가진 주식을 그대로 들고 가요.</p></div></div>
          <div class="mt-m" style="max-height:28vh;overflow:auto">${playerChips(true)}</div></div>
        ${brk && !S.brkSeen[r] ? `<button class="btn line lg block brk-btn" data-act="hostBreaking">속보 내보내기 (1분 뒤 마감)</button>` : ''}
        ${brk && S.brkSeen[r] ? `<div class="notice"><span class="faint t12 b">내보낸 속보</span><br><b>${esc(brk.hd)}</b></div>` : ''}
        <button class="btn primary xl block" id="closeBtn" data-act="hostClose">주문 마감하고 장 시작</button>
      </aside></div>`;
}
function hostBoard(r) {
  const idx = MK.index.pre(r), iv = idx[idx.length - 1].c, ip = idx[idx.length - 2].c;
  return `<div class="board-panel"><div class="row between wrap"><div><div class="faint b t14">KITC 종합지수 · 장 시작 전</div><div class="row" style="gap:10px;align-items:baseline"><b style="font-size:38px;font-weight:900;letter-spacing:-.03em" class="num">${iv.toFixed(2)}</b>${chgHtml(iv - ip, (iv / ip - 1) * 100, { noDiff: true })}</div></div><span class="chip mint">현재가 = 주문 체결 가격</span></div>
    <div class="board-grid mt-m">${COMPANIES.map(c => { const dc = MK.dayChange(c.k, r); return `<div class="tile"><div class="th">${logo(c.k, 30)}<span class="nm">${c.name}</span></div><div class="px num">${fmt(MK.price(c.k, r))}</div><div class="pc ${cls(dc.diff)}">${arw(dc.diff)} ${pct(dc.pct)}</div><canvas data-spark="${c.k}|${r}" aria-hidden="true"></canvas></div>`; }).join('')}</div></div>`;
}
function hostClosing() {
  return `<div class="opening"><div class="bell-ic">${BRAND.ICON.bell(44)}</div><h1 style="font-size:42px">주문 마감</h1><p class="muted t17 mt-s">주문을 체결하고 정산하는 중이에요<span class="dots"></span></p>
    <button class="btn primary lg mt-l" id="closeBtn" data-act="hostClose" ${S.busy ? 'disabled' : ''}>${S.busy ? '체결·정산 중…' : '결과 다시 집계'}</button>
    <p class="faint t14 mt-s">10초 넘게 멈춰 있으면 다시 눌러 주세요. 여러 번 눌러도 두 번 계산되지 않아요.</p></div>`;
}

/* ---------- 장 마감 리플레이 (시세판) ---------- */
let HREPLAY = null;
function hostReveal() {
  const r = S.room.round, key = `kitc_hrp_${S.roomId || 'demo'}_${r}`;
  const done = !!SS.get(key) || reduceMotion();
  const d = MK.dates(r).post;
  const tiles = COMPANIES.map(c => `<div class="tile" id="tl-${c.k}" data-k="${c.k}"><span class="rank" id="tr-${c.k}"></span><div class="th">${logo(c.k, 30)}<span class="nm">${c.name}</span></div><div class="px num" id="tp-${c.k}">${fmt(MK.price(c.k, r))}</div><div class="pc" id="tc-${c.k}">0.00%</div><canvas id="tv-${c.k}" aria-hidden="true"></canvas></div>`).join('');
  return `<section class="board-panel" id="replayPanel">
      <div class="replay-head"><div><div class="day" id="rpDay">${r}라운드 · 장이 열렸어요</div><div class="date num" id="rpDate">${MK.fmtDate(d[0])}</div></div>
        <div class="row wrap"><span class="live-chip" id="rpBell">장 진행 중</span><button class="btn soft sm" data-act="replayAgain">${BRAND.ICON.refresh(16)} 다시 보기</button>${done ? '' : '<button class="btn soft sm" data-act="replaySkip">건너뛰기</button>'}</div></div>
      <div class="progress"><span id="rpProg"></span></div>
      <div id="rpShock" class="mt-m"></div>
      <div class="idx-box mt-m"><div><div class="faint b t14">KITC 종합지수</div><div class="v num" id="rpIdx">${MK.index.at(r).toFixed(2)}</div><div class="d num" id="rpIdxC">0.00%</div></div><canvas id="rpIdxChart" aria-hidden="true"></canvas></div>
      <div class="board-grid" id="rpGrid">${tiles}</div></section>
    <section id="rpResults" ${done ? '' : 'hidden'}>${hostResults(r)}</section>`;
}
function hostResults(r) {
  const st = EN.roundStats(S.subs, r), last = r >= NROUNDS;
  return `<div class="h-grid mt-l"><div class="board-panel"><div class="panel-h"><h3>${r}라운드 등락률</h3></div>${resultsTable(r)}<div class="lesson mt-m"><b>해설</b>${LV.NEWS[r].lesson}</div></div>
    <aside class="col gap-l"><div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        <div class="stat"><small>평균 수익률</small><b class="num ${cls(st.avg)}">${pct(st.avg)}</b></div>
        <div class="stat"><small>수익 낸 학생</small><b class="num">${st.winners}<span class="faint t15">/${st.n}명</span></b></div>
        <div class="stat"><small>가장 많이 산 종목</small><b style="font-size:19px">${st.top ? coOf(st.top.k).name : '-'}</b>${st.top ? `<span class="faint t13 b"> ${st.top.n}명</span>` : ''}</div>
        <div class="stat"><small>현금만 가진 학생</small><b class="num">${st.cashOnly}명</b></div></div>
      <div class="board-panel"><div class="panel-h"><h3>현재 순위</h3><span class="chip">${S.players.length}명</span></div><div class="lb" id="lb">${leaderboard(S.players, 12, true)}</div></div>
      <button class="btn primary xl block" data-act="hostNext">${last ? '최종 순위 발표' : `${r + 1}라운드 시작`}</button></aside></div>`;
}
function leaderboard(list, limit, withDelta) {
  const subByP = {}; S.subs.forEach(s => { subByP[s.player_id] = s; });
  const prevBal = p => { const s = subByP[p.id]; return s ? Number(s.end_balance) - Number(s.gain) : Number(p.balance); };
  const sorted = [...list].sort((a, b) => Number(b.balance) - Number(a.balance));
  const prevSorted = [...list].sort((a, b) => prevBal(b) - prevBal(a));
  return (limit ? sorted.slice(0, limit) : sorted).map(p => {
    const rk = 1 + sorted.filter(x => Number(x.balance) > Number(p.balance)).length;
    const prk = 1 + prevSorted.filter(x => prevBal(x) > prevBal(p)).length;
    const dlt = prk - rk, ret = (Number(p.balance) / START - 1) * 100;
    return `<div class="lbrow ${rk <= 3 ? 'top' : ''}" data-pid="${p.id}" data-prev="${prk}" data-act="hostPlayer" data-arg="${p.id}" role="button" tabindex="0" style="cursor:pointer"><span class="rk">${rk}</span><span class="nm">${esc(p.name)}</span><span class="rt"><span class="bal">${won(p.balance)}</span><br><span class="sub ${cls(ret)}">${pct(ret, 1)}</span>${withDelta && S.room.round > 1 ? `<span class="sub dl ${dlt > 0 ? 'up' : dlt < 0 ? 'down' : 'faint'}">${dlt > 0 ? '▲' + dlt : dlt < 0 ? '▼' + (-dlt) : '순위 유지'}</span>` : ''}</span></div>`;
  }).join('');
}
function animateLeaderboard() {
  const box = $('lb'); if (!box || reduceMotion()) return;
  const rows = [...box.children]; if (rows.length < 2) return;
  const first = new Map(rows.map(el => [el, el.getBoundingClientRect().top]));
  const byPrev = [...rows].sort((a, b) => Number(a.dataset.prev) - Number(b.dataset.prev));
  byPrev.forEach(el => box.appendChild(el));
  const prevTop = new Map(rows.map(el => [el, el.getBoundingClientRect().top]));
  rows.forEach(el => box.appendChild(el));   // 원래(새 순위) 순서로 복귀
  rows.forEach(el => { const dy = prevTop.get(el) - first.get(el); el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; });
  requestAnimationFrame(() => requestAnimationFrame(() => rows.forEach((el, i) => { el.style.transition = `transform .9s cubic-bezier(.2,.8,.2,1) ${i * 40}ms`; el.style.transform = 'none'; })));
}
function mountHostReplay() {
  const r = S.room.round, key = `kitc_hrp_${S.roomId || 'demo'}_${r}`, N = MK.POST_DAYS, DAY = 450;
  const done = !!SS.get(key) || reduceMotion();
  const posts = {}, pres = {}; COMPANIES.forEach(c => { posts[c.k] = MK.post(c.k, r); pres[c.k] = MK.pre(c.k, r).slice(-25); });
  const idxPost = MK.index.post(r), idxVals = [MK.index.at(r), ...idxPost.map(x => x.c)], idx0 = MK.index.at(r);
  const dates = MK.dates(r).post, shocks = MK.shocks(r);
  if (!HREPLAY || HREPLAY.key !== key) HREPLAY = { key, t0: performance.now(), lastDay: -1, shown: {} };
  if (done) HREPLAY.t0 = performance.now() - N * DAY - 1;
  cancelAnimationFrame(HREPLAY.raf);
  const frame = () => {
    if (!$('rpGrid')) return;
    const t = Math.min(N, (performance.now() - HREPLAY.t0) / DAY), di = Math.min(N - 1, Math.floor(t));
    COMPANIES.forEach(c => {
      const cv = $('tv-' + c.k); if (!cv) return;
      const res = CHARTS.replayFrame(cv, pres[c.k], posts[c.k], t, { h: 58, base: MK.price(c.k, r), lw: 2 });
      const px = MK.roundTick(t >= N ? MK.sellPrice(c.k, r) : res.price), chg = (px / MK.price(c.k, r) - 1) * 100;
      const pe = $('tp-' + c.k), ce = $('tc-' + c.k);
      if (pe) { pe.textContent = fmt(px); pe.className = 'px num ' + cls(chg); }
      if (ce) { ce.textContent = `${arw(chg)} ${pct(chg)}`; ce.className = 'pc ' + cls(chg); }
    });
    if (di !== HREPLAY.lastDay && t < N) {
      HREPLAY.lastDay = di;
      COMPANIES.forEach(c => { const el = $('tl-' + c.k); if (!el) return; const p = posts[c.k][di], prev = di ? posts[c.k][di - 1].c : MK.price(c.k, r); el.classList.remove('fu', 'fd'); void el.offsetWidth; if (p.c > prev) el.classList.add('fu'); else if (p.c < prev) el.classList.add('fd'); });
    }
    const iv = CHARTS.lineFrame($('rpIdxChart'), idxVals, t, { h: 130, base: idx0, axis: true, fmtAxis: v => v.toFixed(0) }).value;
    const ie = $('rpIdx'), ic = $('rpIdxC'); if (ie) { ie.textContent = iv.toFixed(2); ie.className = 'v num ' + cls(iv - idx0); } if (ic) { ic.textContent = `${arw(iv - idx0)} ${(iv - idx0 >= 0 ? '+' : '')}${(iv - idx0).toFixed(2)} (${pct((iv / idx0 - 1) * 100)})`; ic.className = 'd num ' + cls(iv - idx0); }
    const dd = $('rpDate'); if (dd) dd.textContent = MK.fmtDate(dates[di]).slice(LV.yearless ? 5 : 0);
    const dy = $('rpDay'); if (dy) dy.textContent = t >= N ? `${r}라운드 · 장 마감` : `${r}라운드 · 거래일 ${di + 1} / ${N}`;
    const pg = $('rpProg'); if (pg) pg.style.width = (t / N * 100) + '%';
    shocks.forEach(sk => { if (t >= sk.day - 0.95 && t < N && !HREPLAY.shown[sk.day]) { HREPLAY.shown[sk.day] = true; const box = $('rpShock'); if (box) box.innerHTML = `<div class="shock"><span class="lab">돌발</span>${esc(sk.hd)}</div>`; SOUND.alarm(); } });
    if (t < N) { HREPLAY.raf = requestAnimationFrame(frame); return; }
    // 장 마감
    const wasDone = !!SS.get(key); SS.set(key, true);
    const bell = $('rpBell'); if (bell) { bell.textContent = '장 마감'; bell.classList.add('done'); }
    const ranked = [...COMPANIES].sort((a, b) => MK.retPct(b.k, r) - MK.retPct(a.k, r));
    ranked.forEach((c, i) => { const e = $('tr-' + c.k); if (e) e.textContent = (i + 1) + '위'; });
    const grid = $('rpGrid'); if (grid && !wasDone && !reduceMotion()) {
      const before = new Map([...grid.children].map(el => [el, el.getBoundingClientRect()]));
      ranked.forEach(c => grid.appendChild($('tl-' + c.k)));
      [...grid.children].forEach(el => { const a = before.get(el), b = el.getBoundingClientRect(); el.style.transition = 'none'; el.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px)`; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'transform .8s cubic-bezier(.2,.8,.2,1)'; el.style.transform = 'none'; })); });
    } else if (grid) ranked.forEach(c => grid.appendChild($('tl-' + c.k)));
    const res = $('rpResults');
    if (res && res.hidden) { SOUND.bell(false); setTimeout(() => { res.hidden = false; animateLeaderboard(); res.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }); }, 1100); }
  };
  HREPLAY.raf = requestAnimationFrame(frame);
}
ACT.replayAgain = () => { if (!S.room) return; SS.set(`kitc_hrp_${S.roomId || 'demo'}_${S.room.round}`, false); HREPLAY = null; const res = $('rpResults'); if (res) res.hidden = true; const box = $('rpShock'); if (box) box.innerHTML = ''; const bell = $('rpBell'); if (bell) { bell.textContent = '장 진행 중'; bell.classList.remove('done'); } mountHostReplay(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
ACT.replaySkip = () => { if (HREPLAY) HREPLAY.t0 = performance.now() - MK.POST_DAYS * 450 - 1; };

/* ---------- 최종 ---------- */
function hostFinal() {
  const ranked = [...S.players].sort((a, b) => Number(b.balance) - Number(a.balance));
  const avg = ranked.length ? ranked.reduce((s, p) => s + Number(p.balance), 0) / ranked.length : START;
  const winners = ranked.filter(p => Number(p.balance) > START).length;
  const best = EN.bestStockOverall(), perfect = EN.perfectPlay();
  const pod = (p, n) => p ? `<div class="pod p${n}"><div class="who">${esc(p.name)}</div><div class="bal num">${won(p.balance)} <span class="${cls(p.balance - START)}">${pct((p.balance / START - 1) * 100, 1)}</span></div><div class="bar">${n}</div></div>` : '<div></div>';
  const aw = EN.awards(S.players, S.allSubs);
  const awVal = a => a.unit === 'pct' ? pct(a.value, 1) : a.unit === 'won' ? signedWon(a.value) : a.unit === 'stocks' ? `평균 ${a.value.toFixed(1)}종목` : a.unit === 'wins' ? `${a.value}라운드 수익` : '함정 종목 0개';
  return `<div class="center"><h1 style="font-size:46px;font-weight:900">최종 순위</h1><p class="faint b t15 mt-s">${esc(LV.label)} · ${NROUNDS}라운드</p></div>
    <div class="podium">${pod(ranked[1], 2)}${pod(ranked[0], 1)}${pod(ranked[2], 3)}</div>
    <div class="board-panel mt-l"><div class="panel-h"><h3>시상</h3></div><div class="awards">${aw.map(a => `<div class="award"><small>${esc(a.title)}</small><b>${esc(a.who.name)}</b><span>${awVal(a)}${a.note ? ' · ' + esc(a.note) : ''}</span></div>`).join('') || '<p class="muted">참가자가 없어요</p>'}</div></div>
    <div class="stats mt-m"><div class="stat"><small>참가 인원</small><b class="num">${ranked.length}명</b></div><div class="stat"><small>평균 수익률</small><b class="num ${cls(avg - START)}">${pct((avg / START - 1) * 100)}</b></div><div class="stat"><small>수익 낸 학생</small><b class="num">${winners}명</b></div><div class="stat"><small>최고 수익 종목</small><b style="font-size:19px">${best.name} <span class="up t15">${pct(best.cum, 1)}</span></b></div></div>
    <div class="board-panel mt-m"><div class="panel-h"><h3>전체 순위</h3><button class="btn soft sm" data-act="exportCsv">결과 내려받기 (CSV)</button></div><div class="lb cols">${leaderboard(S.players, 0, false)}</div></div>
    <div class="board-panel mt-m"><div class="lesson">${NROUNDS}라운드 동안 가장 많이 오른 주식은 ${best.name}(${pct(best.cum, 1)})이었어요. 매 라운드 가장 많이 오른 종목에 전 재산을 넣었다면 ${won(perfect)}이 됐어요. 우리 반 1등은 ${esc((ranked[0] || {}).name || '-')}의 ${won((ranked[0] || {}).balance || START)}이에요.</div>
      <div class="row mt-m wrap"><button class="btn primary lg grow" data-act="hostRestart">같은 학생들과 다시 하기</button><button class="btn line lg" data-act="hostNewRoom">새 방 만들기</button></div></div>`;
}
function confetti() {
  if (reduceMotion()) return;
  const cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight;
  const cols = ['#42B89E', '#A4D9F3', '#FFB392', '#224A45', '#DDF4E8', '#FFFFFF'];
  const ps = Array.from({ length: 180 }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 5, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  (function f(now) { ctx.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += .38; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); ctx.restore(); }); if (now - t0 < 4500) requestAnimationFrame(f); else cv.remove(); })(t0);
}
