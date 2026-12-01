/* =============================================================================
   코스피 인 더 클래스 — 학생 화면 (실제 증권앱처럼)
   뉴스 스크랩 → 종목 목록·상세 차트 → 매수(빨강)/매도(파랑) 주문 → 장 시작 리플레이 → 결과
   주문은 누르는 즉시 서버에 접수되고, 마감 전까지 몇 번이든 고칠 수 있어요.
   ============================================================================= */
const ACT = window.ACT || (window.ACT = {});

/* ---------- 입장 ---------- */
async function findRoom(code) { ROOM_CODE_HDR = code; const rooms = await q(sb.from('invest_rooms').select('*').eq('code', code).limit(1)); return rooms[0] || null; }
function readJoin() { return { code: (($('joinCode') || {}).value || '').trim().toUpperCase(), name: (($('joinName') || {}).value || '').trim().replace(/\s+/g, ' ') }; }
function joinError(msg) { const e = $('joinErr'); if (e) { e.textContent = msg; e.style.display = ''; } else toast(msg); }
ACT.join = async () => {
  const { code, name } = readJoin();
  if (code.length < 5) return joinError('방 코드를 확인해 주세요. (6자리)');
  const bad = nameProblem(name); if (bad) return joinError(bad);
  if (!LIVE_OK) return joinError('온라인 서버에 연결되지 않았어요. 인터넷을 확인해 주세요.');
  if (S.busy) return; S.busy = true;
  const b = $('joinBtn'); if (b) { b.disabled = true; b.textContent = '입장하는 중…'; }
  try {
    const room = await findRoom(code);
    if (!room) return joinError('그런 방 코드를 찾을 수 없어요. 선생님 화면의 코드를 다시 확인해 주세요.');
    const saved = fresh(LS.get(SK_STU));
    if (saved && saved.roomId === room.id && String(saved.name).toLowerCase() === name.toLowerCase()) return resumeStudent(saved);
    if (room.stage === 'final') return joinError('이미 끝난 게임이에요.');
    useLevel(levelFromCode(room.code));
    let player = null;
    for (let i = 0; i < 2 && !player; i++) {
      const t0 = Date.now();
      try { player = await q(sb.from('invest_players').insert({ room_id: room.id, name, balance: START }).select().single()); CLOCK.learn(player.created_at, t0, Date.now()); }
      catch (e) {
        if (e.code === '23505') {
          if (i > 0) { const mine = await q(sb.from('invest_players').select('*').eq('room_id', room.id)); const p = mine.find(x => x.name.toLowerCase() === name.toLowerCase() && Date.now() - Date.parse(x.created_at) < 90000); if (p) { player = p; break; } }
          return renderJoin($('app'), { code, name, rejoin: true, msg: `‘${name}’ 이름이 이미 있어요. 본인이 맞다면 선생님께 재입장 코드를 받아 아래에 입력하세요. 아니라면 반·번호를 붙여 이름을 바꿔 주세요.` });
        }
        if (!isNetErr(e) || i > 0) throw e;
        await sleep(800);
      }
    }
    enterStudent(room, player);
  } catch (e) { joinError('입장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. (' + e.message + ')'); }
  finally { S.busy = false; const b2 = $('joinBtn'); if (b2) { b2.disabled = false; b2.textContent = '입장하기'; } }
};
ACT.rejoin = async () => {
  const { code, name } = readJoin(); const pin = (($('rjCode') || {}).value || '').trim();
  if (code.length < 5 || !name || !/^\d{4}$/.test(pin)) return joinError('방 코드, 이름, 재입장 코드 4자리를 모두 입력해 주세요.');
  if (S.busy) return; S.busy = true;
  try {
    const room = await findRoom(code); if (!room) return joinError('그런 방 코드를 찾을 수 없어요.');
    useLevel(levelFromCode(room.code));
    const pid = await q(sb.rpc('claim_player', { p_room_code: code, p_name: name, p_code: pin }));
    if (!pid) return joinError('이름 또는 재입장 코드가 맞지 않아요. (5번 틀리거나 30분이 지나면 코드가 막혀요 — 선생님께 새 코드를 받아 주세요)');
    const pl = await q(sb.from('invest_players').select('*').eq('id', pid).limit(1));
    enterStudent(room, pl[0]); toast('이어서 참여합니다!');
  } catch (e) { joinError('이어하기 실패: ' + e.message); }
  finally { S.busy = false; }
};
function enterStudent(room, player) {
  Object.assign(S, { role: 'student', mode: 'live', roomId: room.id, roomCode: room.code, playerId: player.id, name: player.name, room, me: player, mySub: null, hist: [], allPlayers: [], targetRound: -1, autoRound: -1, tab: 'news' });
  useLevel(levelFromCode(room.code)); S.brkSeen = SS.get('kitc_brk_' + room.id) || {};
  SOUND.setRole('student'); applyTheme('student');
  saveStu(); location.hash = '#/play'; lastRoomSig = ''; lastSig = ''; startPolling(); render();
}
function resumeStudent(s) {
  if (!s || !s.playerId) return render();
  Object.assign(S, { role: 'student', mode: 'live', roomId: s.roomId, roomCode: s.roomCode, playerId: s.playerId, name: s.name, room: null, me: null, mySub: null, hist: [], allPlayers: [], targetRound: -1, autoRound: -1 });
  ROOM_CODE_HDR = s.roomCode; useLevel(levelFromCode(s.roomCode)); S.brkSeen = SS.get('kitc_brk_' + s.roomId) || {};
  SOUND.setRole('student'); applyTheme('student');
  location.hash = '#/play'; lastRoomSig = ''; lastSig = ''; startPolling(); render();
}
ACT.studentLeave = async () => {
  const ok = await ask('이 기기에서 게임을 나갈까요?', '같은 이름으로 다시 들어오려면 선생님께 재입장 코드를 받아야 해요.', [{ label: '계속하기', value: false, style: 'line' }, { label: '나가기', value: true, style: 'primary' }]);
  if (!ok) return;
  if (S.mode === 'solo') { soloQuit(); return; }
  stopPolling(); LS.del(SK_STU); Object.assign(S, { playerId: null, mode: null, role: null, room: null, me: null }); location.hash = '#/'; applyTheme(null); render();
};

/* ---------- 주문 상태 ---------- */
function initTarget() {
  const r = S.room.round;
  if (S.targetRound === r) return;
  const L = EN.ledger(S.hist, r); S.ledger = L; S.holdings = L.holdings;
  const draft = LS.get(draftKey(r));
  const base = draft || (S.mySub && S.mySub.round === r ? S.mySub.alloc : L.holdings);
  S.target = EN.fitAlloc(base, r, myBalance()); S.targetRound = r;
  if (S.mode === 'live' && draft && !EN.sameAlloc(draft, committedAlloc())) setTimeout(() => sendOrders(false, true), 400);
}
const committedAlloc = () => (S.mySub && S.room && S.mySub.round === S.room.round) ? EN.sanitizeAlloc(S.mySub.alloc) : (S.holdings || {});
function pendingOrders() { return S.room && S.room.stage === 'round' && S.targetRound === S.room.round && !EN.sameAlloc(S.target, committedAlloc()); }
const cashAfter = () => myBalance() - EN.costOf(S.target, S.room.round);
let sendAgain = false;
async function sendOrders(auto, quiet) {
  if (!S.room || S.room.stage !== 'round') return false;
  if (S.sending) { sendAgain = true; return false; }
  const r = S.room.round, alloc = EN.fitAlloc(S.target, r, myBalance()), spent = EN.costOf(alloc, r);
  S.sending = true; updOrderUI();
  let ok = false, last = null;
  if (S.mode === 'solo') { ok = soloSubmit(alloc, spent); }
  else for (let i = 0; i < 3 && !ok; i++) {
    try { await q(sb.from('invest_submissions').upsert({ room_id: S.roomId, player_id: S.playerId, round: r, alloc, invested: spent, gain: 0, end_balance: 0 }, { onConflict: 'player_id,round' })); ok = true; }
    catch (e) { last = e; if (e.code === '42501') break; await sleep(650); }
  }
  S.sending = false;
  if (!ok) {
    if (last && last.code === '42501') toast(S.room.stage === 'round' ? '이 이름은 다른 기기에서 쓰고 있어요. 선생님께 재입장 코드를 받아 주세요.' : '주문이 마감되어 보내지 못했어요', 4000);
    else if (auto) { S.autoRound = -1; toast('자동 주문 다시 시도 중…', 1500); }
    else toast('주문을 보내지 못했어요. 연결을 확인하면 자동으로 다시 보낼게요.', 3500);
    updOrderUI(); return false;
  }
  S.mySub = { round: r, alloc, invested: spent, gain: 0, end_balance: 0 }; S.lastSentAt = Date.now(); LS.del(draftKey(r));
  if (auto && !quiet) toast('시간이 끝나서 담아 둔 주문을 자동으로 보냈어요', 3500);
  if (sendAgain) { sendAgain = false; if (!EN.sameAlloc(S.target, alloc)) return sendOrders(auto, true); }
  updOrderUI(); return true;
}
function setTarget(k, qty, how) {
  const r = S.room.round, p = MK.price(k, r);
  qty = Math.max(0, Math.floor(qty || 0));
  const others = EN.costOf({ ...S.target, [k]: 0 }, r);
  const maxQ = Math.floor((myBalance() - others) / p);
  if (qty > maxQ) { qty = Math.max(0, maxQ); if (how !== 'silent') toast('예수금(현금)이 부족해 가능한 만큼만 담았어요', 1800); }
  const t = { ...S.target }; if (qty > 0) t[k] = qty; else delete t[k];
  S.target = t; LS.set(draftKey(r), EN.sanitizeAlloc(t));
}

/* ---------- 학생 화면 ---------- */
function renderStudent(app) {
  if (!S.playerId) return renderJoin(app);
  const R = S.room;
  const replaying = R && R.stage === 'reveal' && S.mySub && !(SS.get(`kitc_rp_${S.roomId || 'solo'}_${R.round}_${S.playerId}`) || reduceMotion());
  const shownBal = replaying ? Number(S.mySub.end_balance) - Number(S.mySub.gain) : myBalance();
  const right = `${clockChip()}<div class="acct-bar"><small>${esc(S.name || '')} · 총자산</small><b class="num">${won(shownBal)}</b></div>`;
  let body = '';
  if (!R) body = `<div class="panel wait"><div class="spinner"></div><h2>게임에 연결하는 중<span class="dots"></span></h2><p class="muted t14">${esc(S.name || '')} · 방 ${esc(S.roomCode || '')}</p></div>`;
  else if (R.stage === 'lobby') body = stuLobby();
  else if (R.stage === 'round') body = stuRound();
  else if (R.stage === 'closing') body = stuClosing();
  else if (R.stage === 'reveal') body = stuReveal();
  else if (R.stage === 'final') body = stuFinal();
  const leave = S.mode === 'solo' ? '' : `<div class="center mt-l"><button class="link" data-act="studentLeave">이 기기에서 게임 나가기</button></div>`;
  app.innerHTML = topbar(right, { narrow: true, home: 'noop' }) + `<main class="page ${R && R.stage === 'round' ? '' : 'free'}">${body}${leave}</main>` + (R && R.stage === 'round' ? orderBar() : '');
  afterStudentRender();
}
function afterStudentRender() {
  updClock();
  document.querySelectorAll('canvas[data-spark]').forEach(cv => { const [k, r] = cv.dataset.spark.split('|'); const pre = MK.pre(k, +r).slice(-60).map(x => x.c); CHARTS.spark(cv, pre, { base: pre[0], neutral: true, dot: MK.dayChange(k, +r).diff }); });
  const ic = $('idxSpark'); if (ic) { const s = MK.index.pre(S.room.round).slice(-60).map(x => x.c); CHARTS.spark(ic, s, { base: s[0] }); }
  if (S.room && S.room.stage === 'reveal') mountStudentReplay();
  if (S.room && S.room.stage === 'final') { const cv = $('curve'); if (cv) drawCurve(cv); }
  if (S.room && S.room.stage === 'round') updOrderUI();
}
function stuLobby() {
  return `<div class="panel wait"><div class="ok-mark">${BRAND.ICON.check(30)}</div><h2>${esc(S.name)} 님, 입장했어요</h2><p class="muted t15">선생님이 시작하면 화면이 저절로 넘어가요<span class="dots"></span></p>
    <p class="faint t13 mt-s">${esc(LV.label)} · 시작 자산 ${won(START)}</p></div>
  <div class="panel"><div class="panel-h"><h3>규칙</h3></div>${rulesHtml()}</div>
  <div class="panel"><div class="panel-h"><h3>투자할 회사 10곳</h3></div>
    <div class="stock-list" style="border:0">${COMPANIES.map(c => `<div class="srow" style="cursor:default"><span>${logo(c.k, 38)}</span><div class="grow"><div class="nm">${c.name}</div><div class="sub">${esc(S.level === 'E' ? c.easy : c.sector)}</div></div><span></span><div class="px"><b class="num">${fmt(MK.price(c.k, 1))}</b><span class="faint" style="font-weight:700">원</span></div></div>`).join('')}</div></div>
  <p class="notice mt-m">화면이 꺼지거나 창이 닫혀도 같은 폰으로 다시 들어오면 하던 곳부터 이어져요.</p>`;
}
function rulesHtml() {
  return `<ol class="t14" style="margin-left:18px;line-height:1.85;color:var(--ink-2)">
    <li>라운드마다 코스피일보 기사를 읽고, 오를 것 같은 회사의 주식을 사요.</li>
    <li>주문은 지금 가격으로 들어가요. 주문이 마감되면 한 달 동안의 주가 변화가 펼쳐져요.</li>
    <li>산 주식은 다음 라운드에도 그대로 가지고 있어요. 팔고 싶으면 매도해요.</li>
    <li>마감 1분 전에 속보가 뜰 수 있어요. 마감 전까지는 주문을 몇 번이든 고칠 수 있어요.</li>
    <li>${NROUNDS}라운드가 끝났을 때 총자산이 많은 순서로 순위를 매겨요.</li></ol>`;
}

/* ---------- 라운드: 뉴스 · 종목 · 내 계좌 ---------- */
function stuRound() {
  initTarget();
  const r = S.room.round, orders = EN.orders(S.holdings, S.target, r);
  const tabs = `<nav class="tabs" role="tablist">
    <button role="tab" class="${S.tab === 'news' ? 'on' : ''}" data-act="tab" data-arg="news">뉴스</button>
    <button role="tab" class="${S.tab === 'market' ? 'on' : ''}" data-act="tab" data-arg="market">종목</button>
    <button role="tab" class="${S.tab === 'account' ? 'on' : ''}" data-act="tab" data-arg="account">내 계좌${orders.length ? `<span class="dot" id="ordDot">${orders.length}</span>` : '<span class="dot hidden" id="ordDot"></span>'}</button></nav>`;
  const head = `<div class="rhead"><h2>${r}라운드 <span class="faint" style="font-weight:700;font-size:15px">/ ${NROUNDS}</span></h2><span class="faint t13 b">${esc(LV.ROUNDS[r].label)}</span></div>`;
  let pane = '';
  if (S.tab === 'news') pane = PAPER.scrapbook(LV, r, { interactive: true, breaking: !!S.brkSeen[r] }) + `<button class="btn primary block mt-m" data-act="tab" data-arg="market">종목 보러 가기</button>`;
  else if (S.tab === 'market') pane = marketPane(r);
  else pane = accountPane(r);
  return head + tabs + pane;
}
function marketPane(r) {
  const idx = MK.index.pre(r), iv = idx[idx.length - 1].c, ip = idx[idx.length - 2].c;
  const rows = COMPANIES.map(c => {
    const p = MK.price(c.k, r), dc = MK.dayChange(c.k, r), h = S.holdings[c.k] || 0;
    return `<button class="srow" data-act="stock" data-arg="${c.k}" aria-label="${c.name} 상세 보기">
      <span>${logo(c.k, 40)}</span>
      <div class="grow"><div class="nm">${c.name}<span id="ob-${c.k}"></span></div><div class="sub">${esc(c.sector)}${h ? ` · <span class="hold">보유 ${fmt(h)}주</span>` : ''}</div></div>
      <canvas data-spark="${c.k}|${r}" width="64" height="30" aria-hidden="true"></canvas>
      <div class="px"><b class="num">${fmt(p)}</b><span class="${cls(dc.diff)} num">${pct(dc.pct)}</span></div></button>`;
  }).join('');
  return `<div class="panel" style="padding:12px 14px;margin-bottom:12px"><div class="row between"><div><div class="faint t12 b">KITC 종합지수 · 장 시작 전</div><div class="row" style="gap:8px;align-items:baseline"><b style="font-size:22px;letter-spacing:-.03em" class="num">${iv.toFixed(2)}</b>${chgHtml(iv - ip, (iv / ip - 1) * 100, { noDiff: true })}</div></div><canvas id="idxSpark" style="width:110px;height:40px" aria-hidden="true"></canvas></div></div>
    <div class="mkt-head"><span>종목 ${COMPANIES.length}</span><span>현재가 · 전일 대비</span></div>
    <div class="stock-list">${rows}</div>
    <p class="hint center">종목을 누르면 차트와 주문 화면이 열려요. 주문은 현재가로 접수돼요.</p>`;
}
function accountPane(r) {
  const bal = myBalance(), hv = EN.costOf(S.holdings, r), cash = bal - hv, ret = (bal / START - 1) * 100;
  const orders = EN.orders(S.holdings, S.target, r);
  const mix = COMPANIES.filter(c => S.target[c.k]).map(c => `<span style="width:${(S.target[c.k] * MK.price(c.k, r) / bal * 100).toFixed(2)}%;background:${c.color}" title="${c.name}"></span>`).join('');
  const hold = Object.keys(S.ledger.pos).map(k => {
    const ps = S.ledger.pos[k], p = MK.price(k, r), pl = ps.qty * (p - ps.avg), plp = (p / ps.avg - 1) * 100;
    return `<div class="hrow"><span>${logo(k, 36)}</span><div class="grow"><div class="b t15">${coOf(k).name}</div><div class="faint t12 num">${fmt(ps.qty)}주 · 평균 ${fmt(ps.avg)}원 → ${fmt(p)}원</div></div><div class="r"><div class="b num">${won(ps.qty * p)}</div><div class="t12 num ${cls(pl)}" style="font-weight:800">${signedWon(Math.round(pl))} (${pct(plp)})</div></div></div>`;
  }).join('');
  return `<section class="acct"><div class="k">총자산 · ${r}라운드 시작</div><div class="v num">${won(bal)}</div><div class="d ${cls(ret)} num">${pct(ret)} <span class="faint" style="font-weight:600">시작 자산 대비</span></div>
    <div class="split"><div><small>주식 평가</small><b class="num">${won(hv)}</b></div><div><small>예수금(현금)</small><b class="num">${won(cash)}</b></div></div>
    <div class="mixbar" aria-label="주문 후 비중">${mix}</div><div class="faint t12 mt-s">주문 후 종목 비중</div></section>
    <div class="panel mt-m"><div class="panel-h"><h3>이번 라운드 주문</h3><span class="chip ${pendingOrders() ? 'accent' : (S.mySub ? 'ok' : '')}">${pendingOrders() ? '보내는 중' : (S.mySub && S.mySub.round === r ? '접수 완료' : orders.length ? '접수 대기' : '주문 없음')}</span></div>
      ${orders.length ? `<div class="olist">${orders.map(o => `<div class="orow"><span class="tag ${o.side}">${o.side === 'buy' ? '매수' : '매도'}</span><span>${logo(o.k, 28)}</span><div class="grow"><div class="b t14">${coOf(o.k).name}</div><div class="faint t12 num">${fmt(o.qty)}주 × ${fmt(MK.price(o.k, r))}원</div></div><b class="num t14">${won(o.amount)}</b><button class="x-btn" data-act="cancelOrder" data-arg="${o.k}" aria-label="${coOf(o.k).name} 주문 취소">×</button></div>`).join('')}</div>`
      : `<p class="muted t14">${Object.keys(S.holdings).length ? '주문하지 않으면 지금 보유한 주식을 그대로 들고 가요.' : '아직 주문이 없어요. 종목 탭에서 사고 싶은 회사를 골라 보세요.'}</p>`}
    </div>
    <div class="panel"><div class="panel-h"><h3>보유 종목</h3><span class="faint t12">${r > 1 ? '지난 라운드에서 이어짐' : ''}</span></div>${hold || '<p class="muted t14">아직 보유한 주식이 없어요.</p>'}</div>`;
}
function orderBar() {
  return `<div class="orderbar" id="orderbar"><div class="in">
    <div class="sum"><span id="obLeft">주문 없음</span><span>예수금 <b class="num" id="obCash">${won(myBalance())}</b></span></div>
    <button class="btn primary block lg" id="obBtn" data-act="tab" data-arg="account">내 주문 보기</button></div></div>`;
}
function updOrderUI() {
  if (!S.room || S.room.stage !== 'round' || S.targetRound !== S.room.round) return;
  const r = S.room.round, orders = EN.orders(S.holdings, S.target, r);
  const buy = orders.filter(o => o.side === 'buy').reduce((s, o) => s + o.amount, 0), sell = orders.filter(o => o.side === 'sell').reduce((s, o) => s + o.amount, 0);
  const L = $('obLeft'), C = $('obCash'), B = $('obBtn'), D = $('ordDot');
  if (L) L.innerHTML = orders.length ? `주문 <b>${orders.length}건</b> · 매수 <span class="up b num">${fmt(buy)}</span> · 매도 <span class="down b num">${fmt(sell)}</span>` : (Object.keys(S.holdings).length ? '보유 주식 그대로 유지' : '주문 없음');
  if (C) C.textContent = won(cashAfter());
  if (D) { D.textContent = orders.length; D.classList.toggle('hidden', !orders.length); }
  if (B) {
    if (S.sending) { B.disabled = true; B.className = 'btn primary block lg'; B.textContent = '주문 보내는 중…'; }
    else if (pendingOrders()) { B.disabled = false; B.className = 'btn buy block lg'; B.dataset.act = 'sendNow'; B.textContent = '보내지 못한 주문 다시 보내기'; }
    else { B.disabled = false; B.className = 'btn primary block lg'; B.dataset.act = 'tab'; B.dataset.arg = 'account'; B.textContent = orders.length ? `주문 ${orders.length}건 접수됨` : '내 계좌 보기'; }
  }
  COMPANIES.forEach(c => {
    const e = $('ob-' + c.k); if (!e) return; const o = orders.find(x => x.k === c.k);
    e.innerHTML = o ? `<span class="ord ${o.side}">${o.side === 'buy' ? '매수' : '매도'} ${fmt(o.qty)}</span>` : '';
  });
  if (typeof soloOrderUI === 'function') soloOrderUI();
}
ACT.tab = t => { S.tab = t; render(); window.scrollTo(0, 0); };
ACT.sendNow = () => sendOrders(false);
ACT.cancelOrder = async k => { setTarget(k, S.holdings[k] || 0, 'silent'); updOrderUI(); if (S.tab === 'account') render(); await sendOrders(false, true); if (S.tab === 'account') render(); toast(coOf(k).name + ' 주문을 취소했어요'); };

/* ---------- 종목 상세 + 주문 ---------- */
let SHEET = null;
ACT.stock = k => openStock(k);
function openStock(k, side) {
  const c = coOf(k); if (!c || !S.room) return;
  const stage = S.room.stage, r = Math.max(1, S.room.round || 1);
  const canTrade = S.role === 'student' && stage === 'round';
  const showPost = stage === 'reveal' || stage === 'final';
  const p = MK.price(k, r), dc = MK.dayChange(k, r), pre = MK.pre(k, r);
  const hi = Math.max(...pre.map(x => x.h)), lo = Math.min(...pre.map(x => x.l)), last = pre[pre.length - 1];
  const holdQ = S.role === 'student' && S.holdings ? (S.holdings[k] || 0) : 0, pos = S.ledger && S.ledger.pos[k];
  SHEET = { k, side: side || (holdQ && !canTrade ? 'sell' : 'buy'), qty: 0, mode: 'line', range: 60, showPost };
  const related = LV.NEWS[r] ? LV.NEWS[r].items.filter(it => (it.hd + it.bd).includes(c.name)) : [];
  const html = `<div class="sd-top">${logo(k, 48)}<div class="grow"><div class="nm">${c.name}</div><div class="meta">${c.ticker} · ${esc(c.sector)}</div></div><button class="sheet-x" data-act="closeOverlay" aria-label="닫기">×</button></div>
    <div class="sd-px"><b class="num">${fmt(showPost ? MK.sellPrice(k, r) : p)}</b><span class="d">${showPost ? chgHtml(MK.sellPrice(k, r) - p, MK.retPct(k, r), { paren: true }) : chgHtml(dc.diff, dc.pct, { paren: true })}</span>
      <small>${showPost ? `${r}라운드 한 달 결과 · 시작가 ${fmt(p)}원 대비` : '현재가 · 장 시작 전 (주문하면 이 가격으로 접수돼요)'}</small></div>
    <div class="row" style="gap:6px"><div class="seg" style="flex:1"><button class="on" data-sheet-mode="line">라인</button><button data-sheet-mode="candle">캔들</button></div>
      <div class="seg" style="flex:1.4"><button data-sheet-range="20">1개월</button><button class="on" data-sheet-range="60">3개월</button><button data-sheet-range="120">6개월</button></div></div>
    <div class="chart-box mt-s"><canvas id="sheetChart" height="250" aria-label="${c.name} 주가 차트"></canvas></div>
    <div class="kv"><div><small>시가총액</small><b class="num">${CHARTS.fmtCompact(MK.mcap(k, r))}원</b></div><div><small>전일 거래량</small><b class="num">${CHARTS.fmtCompact(last.v)}주</b></div>
      <div><small>6개월 최고</small><b class="num up">${fmt(hi)}</b></div><div><small>6개월 최저</small><b class="num down">${fmt(lo)}</b></div></div>
    <div class="co-about"><b>${esc(S.level === 'E' ? c.easy : '주력 사업 · ' + c.biz)}</b>${S.level === 'E' ? '' : `<ul>${c.strat.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`}</div>
    ${related.length ? `<div class="co-about"><b>이번 라운드 관련 기사</b><ul>${related.map(it => `<li>${esc(it.hd)}</li>`).join('')}</ul></div>` : ''}
    ${canTrade ? ticketHtml(k) : (holdQ ? `<div class="notice mt-m">보유 ${fmt(holdQ)}주${pos ? ` · 평균단가 ${fmt(pos.avg)}원` : ''}</div>` : '')}`;
  openOverlay(html, { kind: 'stock', arg: k, onClose: () => { if (SHEET && SHEET.chart) SHEET.chart.destroy(); SHEET = null; } });
  drawSheetChart();
  OVERLAY.el.querySelectorAll('[data-sheet-mode]').forEach(b => b.addEventListener('click', () => { SHEET.mode = b.dataset.sheetMode; OVERLAY.el.querySelectorAll('[data-sheet-mode]').forEach(x => x.classList.toggle('on', x === b)); drawSheetChart(); }));
  OVERLAY.el.querySelectorAll('[data-sheet-range]').forEach(b => b.addEventListener('click', () => { SHEET.range = +b.dataset.sheetRange; OVERLAY.el.querySelectorAll('[data-sheet-range]').forEach(x => x.classList.toggle('on', x === b)); drawSheetChart(); }));
  if (canTrade) bindTicket();
}
function drawSheetChart() {
  if (!SHEET) return; const cv = $('sheetChart'); if (!cv) return;
  const r = Math.max(1, S.room.round || 1);
  let data = MK.pre(SHEET.k, r).slice(-SHEET.range);
  if (SHEET.showPost) data = data.slice(-(SHEET.range > 20 ? SHEET.range - 20 : 20)).concat(MK.post(SHEET.k, r));
  const opts = { mode: SHEET.mode, h: 250, yearless: LV.yearless, ref: SHEET.showPost ? MK.price(SHEET.k, r) : null, refLabel: SHEET.showPost ? '라운드 시작가' : '', lastDir: SHEET.showPost ? null : MK.dayChange(SHEET.k, r).diff };
  if (SHEET.chart) SHEET.chart.update(data, opts); else SHEET.chart = CHARTS.price(cv, data, opts);
}
function ticketHtml(k) {
  const r = S.room.round, h = S.holdings[k] || 0, pos = S.ledger.pos[k], p = MK.price(k, r);
  return `<section class="ticket" id="ticket">
    ${h ? `<div class="row between t13" style="margin-bottom:10px"><span class="muted b">보유 ${fmt(h)}주 · 평균 ${fmt(pos ? pos.avg : p)}원</span><span class="${cls(p - (pos ? pos.avg : p))} bb num">${signedWon(Math.round(h * (p - (pos ? pos.avg : p))))}</span></div>` : ''}
    <div class="side" role="tablist"><button class="b ${SHEET.side === 'buy' ? 'on' : ''}" data-side="buy">매수</button><button class="s ${SHEET.side === 'sell' ? 'on' : ''}" data-side="sell" ${h ? '' : 'disabled title="보유한 주식이 없어요"'}>매도</button></div>
    <div class="qty"><button data-q="-1" aria-label="1주 빼기">−</button><input id="tkQty" type="number" inputmode="numeric" min="0" step="1" placeholder="0" aria-label="주문 수량(주)"><button data-q="1" aria-label="1주 더하기">+</button></div>
    <div class="quick" id="tkQuick"></div>
    <div class="lines" id="tkLines"></div>
    <button class="btn block lg mt-m" id="tkBtn" data-act="placeOrder"></button>
    <p class="hint">주문은 바로 접수되고, 마감 전까지 언제든 고치거나 취소할 수 있어요. 장이 열리면 현재가 ${fmt(p)}원에 체결돼요.</p></section>`;
}
function bindTicket() {
  const el = OVERLAY.el;
  el.querySelectorAll('[data-side]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; SHEET.side = b.dataset.side; SHEET.qty = 0; el.querySelectorAll('[data-side]').forEach(x => x.classList.toggle('on', x === b)); updTicket(); }));
  el.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { SHEET.qty = Math.max(0, SHEET.qty + Number(b.dataset.q)); clampTicket(); updTicket(); }));
  const inp = $('tkQty'); inp.addEventListener('input', () => { SHEET.qty = Math.max(0, parseInt(inp.value, 10) || 0); clampTicket(true); updTicket(true); });
  updTicket();
}
function ticketLimits() {
  const r = S.room.round, k = SHEET.k, p = MK.price(k, r), cur = S.target[k] || 0, h = S.holdings[k] || 0;
  const freeCash = cashAfter();
  return { p, cur, h, maxBuy: Math.max(0, Math.floor(freeCash / p)), maxSell: cur };
}
function clampTicket(fromInput) {
  const L = ticketLimits(), max = SHEET.side === 'buy' ? L.maxBuy : L.maxSell;
  if (SHEET.qty > max) { SHEET.qty = max; if (fromInput) toast(SHEET.side === 'buy' ? '예수금 안에서 살 수 있는 만큼만 넣었어요' : '가진 주식보다 많이 팔 수 없어요', 1600); }
}
function updTicket(keepInput) {
  if (!SHEET) return; const L = ticketLimits(), buy = SHEET.side === 'buy';
  const inp = $('tkQty'); if (inp && !keepInput) inp.value = SHEET.qty || '';
  const qk = $('tkQuick');
  if (qk) qk.innerHTML = (buy ? [[10, '10%'], [25, '25%'], [50, '50%'], [100, '최대']] : [[25, '25%'], [50, '50%'], [75, '75%'], [100, '전량']]).map(([v, t]) => `<button data-pct="${v}">${t}</button>`).join('');
  qk && qk.querySelectorAll('[data-pct]').forEach(b => b.addEventListener('click', () => { const v = +b.dataset.pct; SHEET.qty = buy ? Math.floor(L.maxBuy * v / 100) : Math.floor(L.maxSell * v / 100); if (v === 100) SHEET.qty = buy ? L.maxBuy : L.maxSell; updTicket(); }));
  const amt = SHEET.qty * L.p, after = buy ? L.cur + SHEET.qty : L.cur - SHEET.qty, cashAfterOrder = cashAfter() + (buy ? -amt : amt);
  const ln = $('tkLines'); if (ln) ln.innerHTML = `<div><span>주문 금액</span><b class="num">${won(amt)}</b></div><div><span>주문 후 보유</span><b class="num">${fmt(after)}주</b></div><div><span>주문 후 예수금</span><b class="num">${won(cashAfterOrder)}</b></div><div><span>${buy ? '살 수 있는 최대' : '팔 수 있는 최대'}</span><b class="num">${fmt(buy ? L.maxBuy : L.maxSell)}주</b></div>`;
  const b = $('tkBtn'); if (b) { b.className = `btn block lg mt-m ${buy ? 'buy' : 'sell'}`; b.disabled = !SHEET.qty || S.sending; b.textContent = SHEET.qty ? `${fmt(SHEET.qty)}주 ${buy ? '매수' : '매도'} 주문` : (buy ? '매수할 수량을 정하세요' : '매도할 수량을 정하세요'); }
}
ACT.placeOrder = async () => {
  if (!SHEET || !SHEET.qty || !S.room || S.room.stage !== 'round') return;
  const k = SHEET.k, L = ticketLimits(), buy = SHEET.side === 'buy', qty = SHEET.qty;
  setTarget(k, buy ? L.cur + qty : L.cur - qty);
  const name = coOf(k).name;
  closeOverlay(); updOrderUI(); if (S.tab === 'account') render();
  vibrate(30);
  const ok = await sendOrders(false, true);
  if (ok) { toast(`${name} ${fmt(qty)}주 ${buy ? '매수' : '매도'} 주문이 들어갔어요`); SOUND.coin(); }
  if (S.tab === 'account') render();
};
ACT.closeOverlay = () => closeOverlay();

/* ---------- 장 시작(체결 중) ---------- */
function stuClosing() {
  const r = S.room.round, a = EN.sanitizeAlloc((S.mySub && S.mySub.alloc) || S.holdings || {});
  const picks = COMPANIES.filter(c => a[c.k]);
  return `<div class="opening"><div><div class="bell-ic">${BRAND.ICON.bell(64)}</div><h1>주문 마감</h1><p class="muted t15 mt-s">주문을 체결하고 있어요. 곧 한 달 치 장이 열려요<span class="dots"></span></p>
    <div class="panel mt-l" style="text-align:left"><div class="panel-h"><h3>${r}라운드에 가진 주식</h3></div>
    ${picks.length ? picks.map(c => `<div class="hrow"><span>${logo(c.k, 34)}</span><div class="grow b">${c.name}</div><div class="r num b">${fmt(a[c.k])}주</div></div>`).join('') : '<p class="muted t14">이번 라운드는 현금으로만 보유해요.</p>'}</div></div></div>`;
}

/* ---------- 결과 공개: 내 계좌 리플레이 → 결과 ---------- */
let SREPLAY = null;
function stuReveal() {
  const r = S.room.round, s = S.mySub;
  const key = `kitc_rp_${S.roomId || 'solo'}_${r}_${S.playerId}`;
  const done = SS.get(key) || reduceMotion();
  if (!done) {
    return `<section class="panel" id="srp"><div class="row between"><span class="bell">${BRAND.ICON.bell(16)} 장이 열렸어요</span><span class="faint t13 b" id="srpDate"></span></div>
      <div class="big-result"><small>내 자산 · 실시간</small><div class="v num" id="srpVal">${won(s ? Number(s.end_balance) - Number(s.gain) : myBalance())}</div><div class="d num" id="srpChg">0.00%</div></div>
      <canvas id="srpChart" style="width:100%;height:170px" aria-label="한 달 동안 내 자산 변화"></canvas>
      <div class="progress mt-s"><span id="srpProg"></span></div>
      <div id="srpShock"></div>
      <div class="col mt-m" id="srpHold"></div>
      <button class="btn line block mt-m" data-act="skipReplay">결과 바로 보기</button></section>`;
  }
  return stuResult(r, s);
}
function stuResult(r, s) {
  const tbl = resultsTable(r);
  const lesson = `<div class="lesson mt-m"><b>해설</b><br>${LV.NEWS[r].lesson}</div>`;
  const next = S.mode === 'solo' ? soloNextButton() : `<p class="center muted t14 mt-m">${r >= NROUNDS ? '곧 최종 결과가 발표돼요' : '선생님이 다음 라운드를 열 때까지 기다려요'}<span class="dots"></span></p>`;
  if (!s) return `<div class="panel"><div class="big-result"><small>${r}라운드 결과</small><div class="v num">${won(myBalance())}</div><div class="d muted">이번 라운드는 참여 기록이 없어요</div></div></div><div class="panel">${tbl}${lesson}${next}</div>`;
  const alloc = EN.sanitizeAlloc(s.alloc), { per, spent, sold } = EN.computeGain(alloc, r);
  const gain = Number(s.gain), endBal = Number(s.end_balance), startBal = endBal - gain, ret = startBal ? gain / startBal * 100 : 0;
  const rk = myRank();
  const picks = COMPANIES.filter(c => per[c.k].qty > 0).sort((a, b) => per[b.k].gain - per[a.k].gain);
  const list = picks.length ? picks.map(c => { const p = per[c.k]; return `<div class="hrow"><span>${logo(c.k, 36)}</span><div class="grow"><div class="b">${c.name}</div><div class="faint t12 num">${fmt(p.qty)}주 · ${fmt(p.price)} → ${fmt(p.newP)}원</div></div><div class="r"><div class="pct ${cls(p.ret)}">${arw(p.ret)} ${pct(p.ret)}</div><div class="t12 num ${cls(p.gain)}" style="font-weight:800">${signedWon(p.gain)}</div></div></div>`; }).join('') : `<p class="muted t14 center" style="padding:10px">이번 라운드는 현금만 보유했어요 (변동 없음)</p>`;
  return `<div class="panel"><div class="big-result"><small>${r}라운드 손익</small><div class="v num ${cls(gain)}">${signedWon(gain)}</div><div class="d ${cls(gain)} num">${pct(ret)} · 총자산 ${won(endBal)}</div>${rk ? `<div class="rank-chip">${rk.n}명 중 ${rk.rank}위</div>` : ''}</div>
      <div class="mt-m">${list}</div>
      <div class="notice mt-m t13">시작 자산 <b>${won(startBal)}</b> − 매수 <b>${won(spent)}</b> + 한 달 뒤 평가 <b>${won(sold)}</b> = 총자산 <b>${won(endBal)}</b></div></div>
    <div class="panel"><div class="panel-h"><h3>${r}라운드 시장 결과</h3></div>${tbl}${lesson}${next}</div>`;
}
function myRank() { const L = S.allPlayers; if (!L || !L.length) return null; const me = L.find(p => p.id === S.playerId); const bal = me ? Number(me.balance) : myBalance(); return { rank: 1 + L.filter(p => Number(p.balance) > bal).length, n: L.length }; }
function resultsTable(r) {
  const sorted = [...COMPANIES].sort((a, b) => MK.retPct(b.k, r) - MK.retPct(a.k, r));
  const why = LV.NEWS[r].why || {};
  return `<table class="rtab"><thead><tr><th>회사와 이유</th><th class="r">한 달 등락</th></tr></thead><tbody>${sorted.map(c => { const v = MK.retPct(c.k, r); return `<tr><td><div class="cc">${logo(c.k, 30)}<div><div class="b">${c.name}</div><div class="why">${esc(why[c.k] || '')}</div></div></div></td><td class="r"><span class="pct ${cls(v)}">${arw(v)} ${pct(v)}</span><div class="faint t12 num">${fmt(MK.price(c.k, r))} → ${fmt(MK.sellPrice(c.k, r))}</div></td></tr>`; }).join('')}</tbody></table>`;
}
function mountStudentReplay() {
  const cv = $('srpChart'); if (!cv) return;
  const r = S.room.round, s = S.mySub, N = MK.POST_DAYS;
  const alloc = EN.sanitizeAlloc(s ? s.alloc : {}), startBal = s ? Number(s.end_balance) - Number(s.gain) : myBalance();
  const cash = startBal - EN.costOf(alloc, r), keys = Object.keys(alloc);
  const post = {}; keys.forEach(k => { post[k] = MK.post(k, r); });
  const valueAt = t => { const d = Math.min(N - 1, Math.floor(t)), f = t - Math.floor(t); return cash + keys.reduce((sum, k) => { const c = post[k][Math.min(N - 1, d)]; const px = t >= N ? c.c : (f > 0 ? CHARTS.microPrice(c, f) : (d > 0 ? post[k][d - 1].c : MK.price(k, r))); return sum + alloc[k] * px; }, 0); };
  const values = [startBal]; for (let i = 0; i < N; i++) values.push(cash + keys.reduce((sum, k) => sum + alloc[k] * post[k][i].c, 0));
  const shocks = MK.shocks(r);
  const hold = $('srpHold');
  if (hold) hold.innerHTML = keys.length ? keys.map(k => `<div class="hrow" style="padding:8px 2px"><span>${logo(k, 30)}</span><div class="grow b t14">${coOf(k).name} <span class="faint t12">${fmt(alloc[k])}주</span></div><div class="r"><div class="b num t14" id="sp-${k}">${fmt(MK.price(k, r))}</div><div class="t12 num" id="sc-${k}" style="font-weight:800">0.00%</div></div></div>`).join('') : '<p class="muted t14 center">이번 라운드는 주식 없이 현금만 가지고 있어요</p>';
  const key = `kitc_rp_${S.roomId || 'solo'}_${r}_${S.playerId}`;
  const dates = MK.dates(r).post;
  const DAY = 480;
  if (SREPLAY && SREPLAY.key === key) { /* 다시 그리기만 */ } else SREPLAY = { key, t0: performance.now(), shown: {} };
  cancelAnimationFrame(SREPLAY.raf);
  const step = () => {
    if (!$('srpChart')) return;
    const t = Math.min(N, (performance.now() - SREPLAY.t0) / DAY);
    const cur = t >= N ? values[N] : valueAt(t);
    CHARTS.lineFrame(cv, values, t, { h: 170, base: startBal, valueAt });
    const vEl = $('srpVal'), cEl = $('srpChg'); if (vEl) { vEl.textContent = won(cur); vEl.className = 'v num ' + cls(cur - startBal); } if (cEl) { cEl.textContent = pct((cur / startBal - 1) * 100) + ' · ' + signedWon(Math.round(cur - startBal)); cEl.className = 'd num ' + cls(cur - startBal); }
    const di = Math.min(N - 1, Math.floor(t)); const dEl = $('srpDate'); if (dEl) dEl.textContent = `D+${di + 1} · ${MK.fmtDate(dates[di]).slice(LV.yearless ? 5 : 0)}`;
    const pg = $('srpProg'); if (pg) pg.style.width = (t / N * 100) + '%';
    keys.forEach(k => { const c = post[k][di]; const px = t >= N ? c.c : CHARTS.microPrice(c, t - Math.floor(t)); const e = $('sp-' + k), e2 = $('sc-' + k); const chg = (px / MK.price(k, r) - 1) * 100; if (e) { e.textContent = fmt(MK.roundTick(px)); e.className = 'b num t14 ' + cls(chg); } if (e2) { e2.textContent = pct(chg); e2.className = 't12 num ' + cls(chg); } });
    shocks.forEach(sk => { if (t >= sk.day - 0.95 && !SREPLAY.shown[sk.day]) { SREPLAY.shown[sk.day] = true; const box = $('srpShock'); if (box) box.innerHTML = `<div class="shock mt-m"><span class="lab">돌발</span>${esc(sk.hd)}</div>`; SOUND.alarm(); vibrate([120, 60, 120]); } });
    if (t < N) SREPLAY.raf = requestAnimationFrame(step);
    else { SS.set(key, true); const gain = values[N] - startBal; if (gain > 0) SOUND.coin(); else if (gain < 0) SOUND.thud(); setTimeout(() => { lastSig = ''; paint(true); }, 900); }
  };
  SREPLAY.raf = requestAnimationFrame(step);
}
ACT.skipReplay = () => { if (!S.room) return; SS.set(`kitc_rp_${S.roomId || 'solo'}_${S.room.round}_${S.playerId}`, true); if (SREPLAY) cancelAnimationFrame(SREPLAY.raf); lastSig = ''; paint(true); };

/* ---------- 최종 ---------- */
function stuFinal() {
  const bal = myBalance(), ret = (bal / START - 1) * 100, rk = myRank();
  const hist = S.hist.filter(h => h.round >= 1 && h.round <= NROUNDS);
  const rows = hist.map(h => { const st = Number(h.end_balance) - Number(h.gain); const picks = Object.keys(EN.sanitizeAlloc(h.alloc)).map(k => coOf(k).name).join(', ') || '현금'; return `<tr><td>${h.round}R<div class="faint t12" style="max-width:150px;white-space:normal">${esc(picks)}</div></td><td class="r num ${cls(h.gain)}">${signed(h.gain)}<div class="t12">${pct(st ? h.gain / st * 100 : 0)}</div></td><td class="r num">${fmt(h.end_balance)}</td></tr>`; }).join('');
  const rev = EN.review(hist);
  const wins = hist.filter(h => Number(h.gain) > 0).length;
  const badges = [];
  if (rk && rk.rank === 1) badges.push('최종 1위');
  else if (rk && rk.rank <= 3) badges.push(`최종 ${rk.rank}위`);
  if (wins === NROUNDS) badges.push('모든 라운드 수익');
  else if (wins >= 3) badges.push(`${wins}개 라운드 수익`);
  const avgHeld = hist.length ? hist.reduce((s, h) => s + Object.keys(EN.sanitizeAlloc(h.alloc)).length, 0) / hist.length : 0;
  if (avgHeld >= 3) badges.push(`평균 ${avgHeld.toFixed(1)}종목 분산`);
  if (EN.hasTraps && rev.length && rev.every(x => !x.trapHeld.length)) badges.push('함정 종목 0개');
  if (rev.some(x => x.contraHeld.length)) badges.push('역발상 성공');
  if (ret >= 20) badges.push('수익률 20% 이상');
  const best = EN.bestStockOverall();
  const revHtml = rev.map(x => {
    const parts = [];
    if (x.trapAvoided.length) parts.push(`<span class="ok-t">함정 피함</span> ${x.trapAvoided.map(k => coOf(k).name).join(', ')}`);
    if (x.trapHeld.length) parts.push(`<span class="ng-t">함정에 빠짐</span> ${x.trapHeld.map(k => coOf(k).name).join(', ')}`);
    if (x.contraHeld.length) parts.push(`<span class="ok-t">역발상 성공</span> ${x.contraHeld.map(k => coOf(k).name).join(', ')}`);
    return parts.length ? `<li><b>${x.round}라운드</b> · ${parts.join(' · ')}</li>` : '';
  }).join('');
  return `<div class="panel"><div class="big-result"><small>${esc(S.name)} 님의 최종 자산</small><div class="v num ${cls(bal - START)}">${won(bal)}</div><div class="d ${cls(bal - START)} num">${pct(ret)} · ${signedWon(bal - START)}</div>${rk ? `<div class="rank-chip">${rk.n}명 중 ${rk.rank}위</div>` : ''}</div>
      <canvas id="curve" style="width:100%;height:150px" aria-label="라운드별 총자산 변화"></canvas>
      ${badges.length ? `<div class="badge-list mt-m">${badges.map(b => `<span class="badge">${b}</span>`).join('')}</div>` : ''}</div>
    ${rows ? `<div class="panel"><div class="panel-h"><h3>라운드별 기록</h3></div><table class="rtab"><thead><tr><th>라운드 · 보유 종목</th><th class="r">손익(원)</th><th class="r">총자산(원)</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}
    ${revHtml ? `<div class="panel"><div class="panel-h"><h3>내 판단 돌아보기</h3></div><ul class="review">${revHtml}</ul></div>` : ''}
    <div class="notice mt-m">${NROUNDS}라운드 동안 가장 많이 오른 주식은 ${best.name}(${pct(best.cum, 1)})이었어요.</div>
    ${S.mode === 'solo' ? soloFinalButtons() : ''}`;
}
function drawCurve(cv) {
  const hist = S.hist.filter(h => h.round >= 1 && h.round <= NROUNDS).sort((a, b) => a.round - b.round);
  const vals = [START, ...hist.map(h => Number(h.end_balance))];
  if (vals.length < 2) return;
  CHARTS.lineFrame(cv, vals, vals.length - 1, { h: 150, base: START, axis: true, fmtAxis: v => CHARTS.fmtCompact(v), labels: vals.map((_, i) => [i, i ? i + 'R' : '시작']), points: vals.map((_, i) => i) });
}
