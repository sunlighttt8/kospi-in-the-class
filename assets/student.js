/* =============================================================================
   코스피 인 더 클래스 — 학생 화면 (증권앱처럼)
   뉴스(신문 지면) → 종목(목록·상세 차트) → 매수·매도(숫자 패드) → 주문 완료 → 장 마감 리플레이 → 결과
   주문은 누르는 즉시 서버에 접수되고, 마감 전까지 몇 번이든 고칠 수 있어요.
   ============================================================================= */
const ACT = window.ACT || (window.ACT = {});

/* ---------- 입장 ---------- */
async function findRoom(code) { ROOM_CODE_HDR = code; const rooms = await q(sb.from('invest_rooms').select('*').eq('code', code).limit(1)); return rooms[0] || null; }
function readJoin() { return { code: (($('joinCode') || {}).value || '').trim().toUpperCase(), name: (($('joinName') || {}).value || '').trim().replace(/\s+/g, ' ') }; }
function joinError(msg) { const e = $('joinErr'); if (e) { e.textContent = msg; e.style.display = ''; } else toast(msg, 3500); }
async function stillMine(rec) { if (!rec) return null; try { const p = await q(sb.from('invest_players').select('id,name').eq('id', rec.playerId).limit(1)); return p[0] || null; } catch (e) { return isNetErr(e) ? { id: rec.playerId, name: rec.name } : null; } }
ACT.join = async () => {
  const { code, name } = readJoin();
  if (code.length < 5) return joinError('입장 코드 6자리를 확인해 주세요.');
  const bad = nameProblem(name); if (bad) return joinError(bad);
  if (!LIVE_OK) return joinError('온라인 서버에 연결되지 않았어요. 인터넷을 확인해 주세요.');
  if (S.busy) return; S.busy = true;
  const b = $('joinBtn'); if (b) { b.disabled = true; b.textContent = '입장하는 중…'; }
  try {
    const room = await findRoom(code);
    if (!room) return joinError('그런 입장 코드를 찾을 수 없어요. 선생님 화면의 코드를 다시 확인해 주세요.');
    // 이 폰으로 들어갔던 방이면 같은 이름으로 이어서
    const rec = minePlayer(code);
    if (rec && rec.roomId === room.id && String(rec.name).toLowerCase() === name.toLowerCase()) { const p = await stillMine(rec); if (p) return resumeStudent({ ...rec, name: p.name }, true); }
    if (room.stage === 'final') return joinError('이미 끝난 게임이에요.');
    useRoomCode(room.code);
    let player = null;
    for (let i = 0; i < 2 && !player; i++) {
      const t0 = Date.now();
      try { player = await q(sb.from('invest_players').insert({ room_id: room.id, name, balance: START }).select().single()); CLOCK.learn(player.created_at, t0, Date.now()); }
      catch (e) {
        if (e.code === '23505') {
          if (i > 0) { const all = await q(sb.from('invest_players').select('*').eq('room_id', room.id)); const p = all.find(x => x.name.toLowerCase() === name.toLowerCase() && Date.now() - Date.parse(x.created_at) < 90000); if (p) { player = p; break; } }
          return renderJoin($('app'), { code, name, rejoin: true, msg: `‘${name}’ 이름이 이미 있어요. 전에 쓰던 폰이 아니라면 선생님께 이름을 말하고 [다시 들어오기 QR]을 받아 찍어 주세요. 내가 아니라면 반·번호를 붙여 이름을 바꿔 주세요.` });
        }
        if (!isNetErr(e) || i > 0) throw e;
        await sleep(800);
      }
    }
    enterStudent(room, player);
  } catch (e) { joinError('입장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. (' + e.message + ')'); }
  finally { S.busy = false; const b2 = $('joinBtn'); if (b2) { b2.disabled = false; b2.textContent = '입장하기'; } }
};
/* 재입장 코드(선생님 화면의 개인 QR 또는 4자리 숫자)로 다른 폰에서 이어하기 */
async function claimRejoin(code, name, pin) {
  const room = await findRoom(code); if (!room) throw new Error('그런 입장 코드를 찾을 수 없어요.');
  useRoomCode(room.code);
  const pid = await q(sb.rpc('claim_player', { p_room_code: code, p_name: name, p_code: pin }));
  if (!pid) return null;
  const pl = await q(sb.from('invest_players').select('*').eq('id', pid).limit(1));
  enterStudent(room, pl[0]); toast(`${pl[0].name} 님으로 이어서 참여해요`, 2600);
  return pl[0];
}
ACT.rejoin = async () => {
  const { code, name } = readJoin(); const pin = (($('rjCode') || {}).value || '').trim();
  if (code.length < 5 || !name || !/^\d{4}$/.test(pin)) return joinError('입장 코드, 이름, 재입장 코드 4자리를 모두 입력해 주세요.');
  if (S.busy) return; S.busy = true;
  try { const p = await claimRejoin(code, name, pin); if (!p) joinError('이름 또는 재입장 코드가 맞지 않아요. 5번 틀리거나 30분이 지나면 코드가 막혀요. 선생님께 새 코드를 받아 주세요.'); }
  catch (e) { joinError('이어하기 실패: ' + e.message); }
  finally { S.busy = false; }
};
function enterStudent(room, player) {
  Object.assign(S, { role: 'student', mode: 'live', roomId: room.id, roomCode: room.code, playerId: player.id, name: player.name, room, me: player, mySub: null, hist: [], allPlayers: [], targetRound: -1, autoRound: -1, tab: 'news' });
  useRoomCode(room.code); S.brkSeen = LS.get(brkKey()) || {}; checkFeatures();
  SOUND.setRole('student'); applyTheme('student');
  saveStu(); location.hash = '#/play'; lastRoomSig = ''; lastSig = ''; startPolling(); render();
}
function resumeStudent(s, announce) {
  if (!s || !s.playerId) return render();
  Object.assign(S, { role: 'student', mode: 'live', roomId: s.roomId, roomCode: s.roomCode, playerId: s.playerId, name: s.name, room: null, me: null, mySub: null, hist: [], allPlayers: [], targetRound: -1, autoRound: -1 });
  ROOM_CODE_HDR = s.roomCode; useRoomCode(s.roomCode); S.brkSeen = LS.get(brkKey()) || SS.get(brkKey()) || {}; checkFeatures();
  SOUND.setRole('student'); applyTheme('student');
  saveStu(); location.hash = '#/play'; lastRoomSig = ''; lastSig = ''; startPolling(); render();
  if (announce) toast(`${s.name} 님으로 이어서 들어왔어요`, 2600);
}
ACT.studentLeave = async () => {
  const ok = await ask('이 기기에서 게임을 나갈까요?', '나가도 기록은 그대로 남아요. 같은 폰으로 입장 코드와 같은 이름을 넣으면 이어서 할 수 있어요.', [{ label: '계속하기', value: false, style: 'line' }, { label: '나가기', value: true, style: 'dark' }]);
  if (!ok) return;
  if (S.mode === 'solo') { soloQuit(); return; }
  // 기록은 남겨 두되 '나감' 표시: 같은 폰에서 QR을 찍어도 자동으로 들어가지 않고, 같은 이름을 넣으면 이어짐
  const m = LS.get(SK_MINE) || {}; if (m[S.roomCode]) { m[S.roomCode].left = true; LS.set(SK_MINE, m); }
  stopPolling(); LS.del(SK_STU); Object.assign(S, { playerId: null, mode: null, role: null, room: null, me: null }); location.hash = '#/'; render();
};

/* ---------- 주문 상태 ----------
   · 고른 주문은 이 기기에 담아 두고(초안), [주문 마감]을 누를 때 서버에 접수돼요.
   · 마감 뒤 [주문 고치기]로 다시 고칠 수 있고, 시간이 끝나거나 선생님이 마감하면 담아 둔 주문이 자동으로 접수돼요. */
function initTarget() {
  const r = S.room.round;
  if (S.targetRound === r) return;
  const L = EN.ledger(S.hist, r); S.ledger = L; S.holdings = L.holdings;
  const draft = LS.get(draftKey(r));
  const base = draft || (S.mySub && S.mySub.round === r ? S.mySub.alloc : L.holdings);
  S.target = EN.fitAlloc(base, r, myBalance()); S.targetRound = r;
}
const committedAlloc = () => (S.mySub && S.room && S.mySub.round === S.room.round) ? EN.sanitizeAlloc(S.mySub.alloc) : (S.holdings || {});
function pendingOrders() { return S.room && S.room.stage === 'round' && S.targetRound === S.room.round && !EN.sameAlloc(S.target, committedAlloc()); }
const cashAfter = () => myBalance() - EN.costOf(S.target, S.room.round);
/* 주문 마감 상태: 이번 라운드 주문이 접수됐고, 고치는 중이 아니며, 담아 둔 변경이 없을 때 */
const isDone = () => !!(S.room && S.room.stage === 'round' && S.mySub && S.mySub.round === S.room.round && S.targetRound === S.room.round && !LS.get(editKey(S.room.round)) && !pendingOrders());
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
    if (last && last.code === '42501') toast(S.room.stage === 'round' ? '이 이름은 다른 기기에서 쓰고 있어요. 선생님께 다시 들어오기 QR을 받아 주세요.' : '주문이 이미 마감되어 접수하지 못했어요', 4000);
    else if (auto) { S.autoRound = -1; toast('담아 둔 주문을 다시 보내는 중…', 1500); }
    else toast('주문을 접수하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', 3500);
    updOrderUI(); return false;
  }
  S.mySub = { round: r, alloc, invested: spent, gain: 0, end_balance: 0 }; S.lastSentAt = Date.now(); LS.del(draftKey(r));
  if (auto) { LS.del(editKey(r)); if (!quiet) toast('시간이 끝나서 담아 둔 주문을 자동으로 접수했어요', 3500); }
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
  const R = S.room, inRound = R && R.stage === 'round';
  document.body.classList.toggle('paper-bg', !!(inRound && S.tab === 'news'));
  const replaying = R && R.stage === 'reveal' && S.mySub && !(SS.get(`kitc_rp_${S.roomId || 'solo'}_${R.round}_${S.playerId}`) || reduceMotion());
  const shownBal = replaying ? Number(S.mySub.end_balance) - Number(S.mySub.gain) : myBalance();
  const right = `${clockChip()}<div class="acct-bar"><small>총자산</small><b class="num">${won(shownBal)}</b></div>`;
  const head = inRound || (R && (R.stage === 'closing' || R.stage === 'reveal'))
    ? { title: `${R.round}라운드`, sub: `${NROUNDS}라운드 중 · ${LV.ROUNDS[R.round].label}` }
    : { title: '코스피 인 더 클래스', sub: `${S.name || ''}${S.level ? ' · ' + LV.label : ''}` };
  let body = '';
  if (!R) body = `<div class="card wait"><div class="spinner"></div><h2 class="mt-m">게임에 연결하는 중<span class="dots"></span></h2><p class="muted t14 mt-s">${esc(S.name || '')} · 방 ${esc(S.roomCode || '')}</p></div>`;
  else if (R.stage === 'lobby') body = stuLobby();
  else if (R.stage === 'round') body = stuRound();
  else if (R.stage === 'closing') body = stuClosing();
  else if (R.stage === 'reveal') body = stuReveal();
  else if (R.stage === 'final') body = stuFinal();
  const leave = S.mode === 'solo' ? '' : `<div class="center mt-l"><button class="link" data-act="studentLeave">이 기기에서 게임 나가기</button></div>`;
  const bar = inRound && !isDone();
  app.innerHTML = topbar(right, { narrow: true, home: 'noop', title: head.title, sub: head.sub, markSize: 30 }) + `<main class="page ${bar ? '' : 'free'}">${body}${leave}</main>` + (bar ? orderBar() : '');
  afterStudentRender();
}
function afterStudentRender() {
  updClock();
  document.querySelectorAll('canvas[data-spark]').forEach(cv => { const [k, r] = cv.dataset.spark.split('|'); const pre = MK.pre(k, +r).slice(-60).map(x => x.c); CHARTS.spark(cv, pre, { base: pre[0], neutral: true, dot: MK.dayChange(k, +r).diff }); });
  const ic = $('idxSpark'); if (ic) { const s = MK.index.pre(S.room.round).slice(-60).map(x => x.c); CHARTS.spark(ic, s, { base: s[0] }); }
  if (S.room && S.room.stage === 'reveal') mountStudentReplay();
  if (S.room && S.room.stage === 'final') { const cv = $('curve'); if (cv) drawCurve(cv); }
  if (S.room && S.room.stage === 'round') updOrderUI();
  runTipTimer(!!(S.room && S.room.stage === 'round' && isDone()));
  if (S.room && S.room.stage === 'round') setTimeout(maybeNewsletter, 350);
}
function stuLobby() {
  const me = BRAND.avatarOf(S.playerId);
  return `<section class="card wait"><div class="me-av">${BRAND.avatar(S.playerId, 84)}<span class="ok-dot">${BRAND.ICON.check(16)}</span></div><h2>${esc(S.name)} 님, 입장했어요</h2><p class="muted t15 mt-s">선생님 화면에 <b>${esc(me.a.name)}</b> 얼굴로 나와요. 선생님이 시작하면 화면이 저절로 넘어가요<span class="dots"></span></p>
      <div class="row mt-m wrap" style="justify-content:center">${levelChip(S.level)}${EN.products.length ? '<span class="chip sky">ETF·채권 포함</span>' : ''}<span class="chip">시작 자산 ${won(START)}</span></div></section>
    <section class="card"><div class="card-h"><h3>게임 규칙</h3></div>${rulesHtml()}</section>
    <section class="card"><div class="card-h"><h3>주식 · 투자할 회사 10곳</h3></div>
      ${COMPANIES.map(c => `<div class="co-row">${logo(c.k, 40)}<div class="grow"><div class="nm">${c.name}</div><div class="sub">${esc(S.level === 'E' ? c.easy : c.sector)}</div></div><div class="px num">${won(MK.price(c.k, 1))}</div></div>`).join('')}</section>
    ${EN.products.length ? `<section class="card"><div class="card-h"><h3>ETF · 채권 ${EN.products.length}종목</h3><span class="chip sky">이번 게임에 포함</span></div>
      ${assetsOf(EN.products).map(c => `<div class="co-row">${logo(c.k, 40)}<div class="grow"><div class="nm">${c.name}</div><div class="sub">${esc(c.easy)}</div></div><div class="px num">${won(MK.price(c.k, 1))}</div></div>`).join('')}</section>` : ''}
    <p class="notice mt-m">화면이 꺼지거나 창이 닫혀도 같은 폰으로 선생님 화면의 QR을 다시 찍으면 하던 곳부터 이어져요.</p>`;
}
function rulesHtml() {
  return `<ol class="rules">
    <li>라운드마다 코스피일보 기사를 읽고, 오를 것 같은 회사의 주식을 사요.</li>
    <li>종목을 눌러 매수·매도를 담고, 다 골랐으면 <b>주문 마감</b>을 눌러요. 주문은 지금 가격으로 들어가요.</li>
    <li>모두 마감하거나 시간이 끝나면 한 달 동안의 주가 변화가 펼쳐져요. 마감하지 않아도 담아 둔 주문은 자동으로 접수돼요.</li>
    <li>산 주식은 다음 라운드에도 그대로 가지고 있어요. 팔고 싶으면 매도해요.</li>
    <li>마감 1분 전에 속보가 뜰 수 있어요. 마감한 뒤에도 <b>주문 고치기</b>로 바꿀 수 있어요.</li>
    ${EN.products.length ? '<li>회사 주식 말고 ETF·채권도 같은 방법으로 사고팔 수 있어요. 레버리지·인버스는 하루 등락을 배수로 따라가요.</li>' : ''}
    <li>${NROUNDS}라운드가 끝났을 때 총자산이 많은 순서로 순위를 매겨요.</li></ol>`;
}

/* ---------- 라운드: 뉴스 · 종목 · 내 계좌 (주문 마감 뒤에는 대기 화면) ---------- */
function stuRound() {
  initTarget();
  if (isDone()) return stuWait();
  const r = S.room.round, orders = EN.orders(S.holdings, S.target, r);
  const tab = (t, label, extra = '') => `<button role="tab" aria-selected="${S.tab === t}" class="${S.tab === t ? 'on' : ''}" data-act="tab" data-arg="${t}">${label}${extra}</button>`;
  const tabs = `<div class="tabs-wrap"><nav class="tabs" role="tablist">${tab('news', '뉴스')}${tab('market', '종목')}${tab('account', '내 계좌', `<span class="dot ${orders.length ? '' : 'hidden'}" id="ordDot">${orders.length || ''}</span>`)}</nav></div>`;
  let pane = '';
  if (S.tab === 'news') pane = PAPER.scrapbook(LV, r, { interactive: true, breaking: !!S.brkSeen[r] });
  else if (S.tab === 'market') pane = marketPane(r);
  else pane = accountPane(r);
  return tabs + editingNote(r) + pane;
}
/* 마감한 주문을 고치는 중이면 알려 줌 */
function editingNote(r) {
  if (!(S.mySub && S.mySub.round === r && LS.get(editKey(r)))) return '';
  return `<div class="edit-note">${BRAND.ICON.info(16)}<span>마감한 주문을 고치는 중이에요. 다 고쳤으면 <b>주문 마감</b>을 다시 눌러 주세요.</span></div>`;
}
function rateLine(r) {   // 이번 라운드 기준금리 (뉴스 상단 지표)
  const m = ((LV.ROUNDS[r] || {}).macro || []).find(x => x[0] === '기준금리'); return m ? { v: m[1], d: m[2] } : null;
}
/* 종목 묶음: 주식(개별 회사) · ETF(지수·레버리지·인버스) · 채권 */
const GROUPS = { stock: { label: '주식', sub: '개별 회사' }, etf: { label: 'ETF', sub: '지수를 따라가는 상품' }, bond: { label: '채권', sub: '나라에 빌려준 돈' } };
function groupKeys(g) { return EN.KEYS.filter(k => groupOf(k) === g); }
function stockRow(c, r) {
  const p = MK.price(c.k, r), dc = MK.dayChange(c.k, r), h = S.holdings[c.k] || 0, risky = RISKY[c.k];
  return `<button class="srow ${h ? 'held' : ''}" data-act="stock" data-arg="${c.k}" aria-label="${c.name} 상세 보기">
      ${logo(c.k, 42)}
      <div class="grow" style="min-width:0"><div class="nm">${c.name}${risky ? '<span class="risk-tag">고위험</span>' : ''}<span id="ob-${c.k}"></span></div><div class="sub">${h ? `<span class="hold">보유 ${fmt(h)}주</span>` : esc(c.sector)}</div></div>
      <canvas data-spark="${c.k}|${r}" width="56" height="28" aria-hidden="true"></canvas>
      <div class="px"><b class="num">${fmt(p)}</b><span class="${cls(dc.diff)} num">${pct(dc.pct)}</span></div></button>`;
}
/* 내 종목: 지금 가진 종목을 맨 위에 */
function myStocksCard(r) {
  const keys = EN.KEYS.filter(k => (S.holdings[k] || 0) > 0); if (!keys.length) return '';
  const total = keys.reduce((s, k) => s + S.holdings[k] * MK.price(k, r), 0);
  const rows = keys.map(k => {
    const c = coOf(k), q = S.holdings[k], p = MK.price(k, r), ps = S.ledger && S.ledger.pos[k], plp = ps ? (p / ps.avg - 1) * 100 : 0;
    return `<button class="mrow" data-act="stock" data-arg="${k}" aria-label="${c.name} 상세 보기">${logo(k, 34)}<div class="grow"><b>${c.name}</b><span class="num">${fmt(q)}주 · ${won(q * p)}</span></div><div class="r"><span class="num ${cls(plp)}">${ps ? pct(plp) : ''}</span><span id="mb-${k}"></span></div></button>`;
  }).join('');
  return `<section class="card my-stocks"><div class="card-h"><h3>내 종목 <span class="cnt">${keys.length}</span></h3><span class="num t14 b">평가 ${won(total)}</span></div>${rows}</section>`;
}
function marketPane(r) {
  const idx = MK.index.pre(r), iv = idx[idx.length - 1].c, ip = idx[idx.length - 2].c;
  const hasP = EN.products.length > 0, g = hasP && GROUPS[S.mgroup] ? S.mgroup : 'stock';
  const seg = hasP ? `<div class="mgroup" role="tablist" aria-label="종목 묶음">${Object.keys(GROUPS).filter(x => groupKeys(x).length).map(x => `<button role="tab" aria-selected="${g === x}" class="${g === x ? 'on' : ''}" data-act="mgroup" data-arg="${x}"><b>${GROUPS[x].label}</b><span>${groupKeys(x).length}</span><i id="gd-${x}" class="gdot" aria-hidden="true"></i></button>`).join('')}</div>` : '';
  const rt = rateLine(r);
  const intro = g === 'etf' ? `<div class="g-intro"><b>ETF는 여러 회사를 한 바구니에 담은 상품이에요.</b> 지수ETF는 KITC 지수를 그대로 따라가고, <span class="risk-tag">고위험</span> 레버리지·인버스는 지수의 <b>하루</b> 등락을 2배, 반대로 따라가요.</div>`
    : g === 'bond' ? `<div class="g-intro"><b>채권은 나라에 돈을 빌려주고 이자를 받는 약속이에요.</b> 금리가 오르면 이미 있는 채권값은 내리고, 금리가 내리면 올라요.${rt ? ` <span class="rate-chip">기준금리 <b>${esc(rt.v)}</b> ${esc(rt.d)}</span>` : ''}</div>` : '';
  const list = assetsOf(groupKeys(g));
  return `${myStocksCard(r)}<section class="card idx-card"><div><small>KITC 종합지수 · 장 시작 전</small><div class="row" style="gap:8px;align-items:baseline"><b class="num">${iv.toFixed(2)}</b>${chgHtml(iv - ip, (iv / ip - 1) * 100, { noDiff: true })}</div></div><canvas id="idxSpark" aria-hidden="true"></canvas></section>
    ${seg}${intro}
    <div class="list-h"><span>${hasP ? `${GROUPS[g].label} · ${GROUPS[g].sub}` : `종목 ${list.length}개`}</span><span>현재가 · 전일 대비</span></div>
    <div class="stock-list">${list.map(c => stockRow(c, r)).join('')}</div>
    <p class="hint center">종목을 누르면 차트와 주문 칸이 열려요. 다 골랐으면 아래 <b>주문 마감</b>을 눌러요.</p>`;
}
ACT.mgroup = g => { S.mgroup = g; render(); };
function accountPane(r) {
  const bal = myBalance(), hv = EN.costOf(S.holdings, r), cash = bal - hv, ret = (bal / START - 1) * 100;
  const orders = EN.orders(S.holdings, S.target, r), afterCash = cashAfter();
  const tk = assetsOf(EN.KEYS).filter(c => S.target[c.k]);
  const mix = tk.map(c => `<span style="width:${(S.target[c.k] * MK.price(c.k, r) / bal * 100).toFixed(2)}%;background:${c.color}" title="${c.name}"></span>`).join('') + (afterCash > 0 ? `<span style="width:${(afterCash / bal * 100).toFixed(2)}%;background:var(--line-2)" title="현금"></span>` : '');
  const legend = tk.map(c => `<span><i style="background:${c.color}"></i>${c.name} ${(S.target[c.k] * MK.price(c.k, r) / bal * 100).toFixed(0)}%</span>`).join('') + `<span><i style="background:var(--line-2)"></i>현금 ${(Math.max(0, afterCash) / bal * 100).toFixed(0)}%</span>`;
  const hold = Object.keys(S.ledger.pos).map(k => {
    const ps = S.ledger.pos[k], p = MK.price(k, r), pl = ps.qty * (p - ps.avg), plp = (p / ps.avg - 1) * 100;
    return `<div class="hrow">${logo(k, 38)}<div class="grow"><div class="b t15">${coOf(k).name}</div><div class="faint t13 num">${fmt(ps.qty)}주 · 평균 ${fmt(ps.avg)}원</div></div><div class="r"><div class="b num">${won(ps.qty * p)}</div><div class="t13 num ${cls(pl)}" style="font-weight:800">${signedWon(Math.round(pl))} (${pct(plp)})</div></div></div>`;
  }).join('');
  const status = orders.length ? '<span class="chip apricot">마감 전 · 담아 둔 주문</span>' : '';
  return `<section class="card acct"><div class="k">${esc(S.name || '')} 님의 총자산 · ${r}라운드 시작 기준</div><div class="v num">${won(bal)}</div><div class="d ${cls(ret)} num">${arw(ret)} ${pct(ret)} <span class="faint" style="font-weight:600">시작 자산 대비</span></div>
      <div class="split"><div><small>주식 평가</small><b class="num">${won(hv)}</b></div><div><small>예수금(현금)</small><b class="num">${won(cash)}</b></div></div>
      <div class="mixbar" aria-label="주문 후 비중">${mix}</div><div class="mix-legend">${legend}</div></section>
    <section class="card"><div class="card-h"><h3>이번 라운드 주문</h3>${status}</div>
      ${orders.length ? orders.map(o => `<div class="orow">${logo(o.k, 38)}<div class="grow"><div class="b t15">${coOf(o.k).name}</div><div class="t13 num muted"><span class="tag ${o.side}">${o.side === 'buy' ? '매수' : '매도'}</span> ${fmt(o.qty)}주 × ${fmt(MK.price(o.k, r))}원</div></div><b class="num t15">${won(o.amount)}</b><button class="x-btn" data-act="cancelOrder" data-arg="${o.k}" aria-label="${coOf(o.k).name} 주문 취소">×</button></div>`).join('')
      : `<p class="empty">${Object.keys(S.holdings).length ? '주문하지 않으면 지금 가진 종목을 그대로 들고 가요.' : '아직 주문이 없어요. 종목 탭에서 사고 싶은 종목을 골라 보세요.'}</p>`}</section>
    <section class="card"><div class="card-h"><h3>보유 종목</h3><span class="faint t13">${r > 1 ? '지난 라운드에서 이어짐' : ''}</span></div>${hold || '<p class="empty">아직 가진 종목이 없어요.</p>'}</section>`;
}
/* 아래 주문 막대: 뉴스 탭은 [종목 보러 가기], 종목·내 계좌 탭은 [전체 매도] [주문 마감] */
function orderBar() {
  return `<div class="actionbar" id="orderbar"><div class="in">
    <div class="sum"><span id="obLeft">주문 없음</span><span>예수금 <b class="num" id="obCash">${won(myBalance())}</b></span></div>
    <div class="btns" id="obBtns"><button class="btn line lg" id="obSell" data-act="sellAll">전체 매도</button><button class="btn primary lg grow" id="obBtn" data-act="finishOrders">주문 마감</button></div></div></div>`;
}
function updOrderUI() {
  if (!S.room || S.room.stage !== 'round' || S.targetRound !== S.room.round) return;
  const r = S.room.round, orders = EN.orders(S.holdings, S.target, r);
  const buy = orders.filter(o => o.side === 'buy').reduce((s, o) => s + o.amount, 0), sell = orders.filter(o => o.side === 'sell').reduce((s, o) => s + o.amount, 0);
  const L = $('obLeft'), C = $('obCash'), B = $('obBtn'), X = $('obSell'), D = $('ordDot');
  // 건수는 [주문 마감 · N건] 버튼에 있으니 여기는 금액만
  if (L) L.innerHTML = orders.length ? [buy ? `매수 <b class="up num">${fmt(buy)}</b>` : '', sell ? `매도 <b class="down num">${fmt(sell)}</b>` : ''].filter(Boolean).join(' · ') : (Object.keys(S.holdings).length ? '가진 종목 그대로 유지' : '주문 없음');
  if (C) C.textContent = won(cashAfter());
  if (D) { D.textContent = orders.length || ''; D.classList.toggle('hidden', !orders.length); }
  const bar = $('orderbar'); if (bar) bar.classList.toggle('compact', S.tab === 'news');
  if (X) { X.hidden = S.tab === 'news'; X.disabled = S.sending || !Object.keys(S.target).length; }
  if (B) {
    if (S.tab === 'news') { B.textContent = '종목 보러 가기'; B.dataset.act = 'tab'; B.dataset.arg = 'market'; B.disabled = false; B.className = 'btn primary lg grow'; }
    else { B.dataset.act = 'finishOrders'; delete B.dataset.arg; B.disabled = !!S.sending; B.className = 'btn primary lg grow'; B.textContent = S.sending ? '접수하는 중…' : (orders.length ? `주문 마감 · ${orders.length}건` : '주문 마감'); }
  }
  // 묶음 탭 점: 그 묶음에 담아 둔 주문(주황)이나 가진 종목(초록)이 있으면 표시
  Object.keys(GROUPS).forEach(g => {
    const e = $('gd-' + g); if (!e) return;
    const ks = groupKeys(g), ord = ks.some(k => orders.some(o => o.k === k)), hold = ks.some(k => (S.holdings[k] || 0) > 0);
    e.className = 'gdot' + (ord ? ' g-ord' : hold ? ' g-hold' : '');
    e.closest('button').setAttribute('aria-label', GROUPS[g].label + (ord ? ' · 담아 둔 주문 있음' : hold ? ' · 가진 종목 있음' : ''));
  });
  EN.KEYS.forEach(k => {
    const o = orders.find(x => x.k === k), html = o ? `<span class="ord ${o.side}">${o.side === 'buy' ? '매수' : '매도'} ${fmt(o.qty)}</span>` : '';
    const e = $('ob-' + k); if (e) e.innerHTML = html;
    const m = $('mb-' + k); if (m) m.innerHTML = html;
  });
}
ACT.tab = t => { S.tab = t; render(); window.scrollTo(0, 0); };
ACT.sendNow = () => sendOrders(false);
/* 전체 매도: 가진 종목을 모두 팔고 담아 둔 매수도 지움 (마감 전까지는 되돌릴 수 있음) */
ACT.sellAll = async () => {
  if (!S.room || S.room.stage !== 'round') return;
  const held = Object.keys(S.holdings).length, buys = EN.orders(S.holdings, S.target, S.room.round).filter(o => o.side === 'buy').length;
  if (!held && !buys) return toast('팔 종목이 없어요');
  const ok = await ask('전체 매도할까요?', `${held ? '가진 종목을 <b>모두 판다</b>는 주문을 담아요.' : ''}${buys ? ' 담아 둔 매수 주문도 지워요.' : ''}<br><span class="faint">주문 마감을 누르기 전까지는 다시 고칠 수 있어요.</span>`, [{ label: '취소', value: false, style: 'line' }, { label: '전체 매도', value: true, style: 'sell' }]);
  if (!ok) return;
  S.target = {}; LS.set(draftKey(S.room.round), {}); vibrate(30);
  toast(held ? '가진 종목을 모두 파는 주문을 담았어요' : '담아 둔 매수 주문을 지웠어요');
  render();
};
ACT.finishOrders = async () => {
  if (!S.room || S.room.stage !== 'round') return;
  const r = S.room.round, orders = EN.orders(S.holdings, S.target, r);
  if (!orders.length && !Object.keys(S.holdings).length) {
    const ok = await ask('주문 없이 마감할까요?', `이번 라운드는 종목을 사지 않고 현금 ${won(myBalance())}을 그대로 들고 가요.`, [{ label: '종목 더 보기', value: false, style: 'line' }, { label: '주문 없이 마감', value: true, style: 'primary' }]);
    if (!ok) return;
  }
  const sent = await sendOrders(false, true);   // 바뀐 것이 없어도 한 번 보내서 '주문 마감'으로 보이게
  if (!sent) return;
  LS.del(editKey(r)); vibrate(30); SOUND.coin();
  S.tipAt = Date.now(); render(); window.scrollTo(0, 0);
  if (S.mode === 'solo') soloAfterClose();
};
ACT.soloOpenNow = () => { if (S.mode === 'solo' && typeof ACT.soloOpen === 'function') ACT.soloOpen(); };   // 혼자 연습: 속보를 본 뒤 1분을 다 기다리지 않아도 됨
ACT.editOrders = () => { if (!S.room || S.room.stage !== 'round') return; closeOverlay(true); LS.set(editKey(S.room.round), 1); S.tab = 'market'; render(); window.scrollTo(0, 0); };
ACT.cancelOrder = k => { setTarget(k, S.holdings[k] || 0, 'silent'); updOrderUI(); if (S.tab !== 'news') render(); toast(coOf(k).name + ' 주문을 지웠어요'); };

/* ---------- 주문 마감 뒤 대기: 마감한 친구(실시간) + 투자 상식 ---------- */
function waitPeople() {
  if (S.mode === 'solo') return LOCAL.players.map(p => ({ id: p.id, name: p.name, done: true, ai: p.id !== 'me' }));
  if (!S.progress) return null;            // 서버에 진행 현황 함수가 없으면(SQL 적용 전) 명단 없이
  const done = new Set(S.progress); done.add(S.playerId);
  return (S.roundPlayers || []).map(p => ({ id: p.id, name: p.name, done: done.has(p.id) })).sort((a, b) => (b.done - a.done));
}
function stuWait() {
  const r = S.room.round, a = EN.sanitizeAlloc(S.mySub.alloc), orders = EN.orders(S.holdings, a, r), ppl = waitPeople();
  const n = ppl ? ppl.length : 0, d = ppl ? ppl.filter(p => p.done).length : 0, all = ppl && n > 0 && d >= n;
  const ms = remainMs(), closing = ms != null && ms <= 0;
  const brk = !!(LV.BREAKING && LV.BREAKING[r] && S.brkSeen[r]);
  const head = closing ? '곧 장이 열려요' : brk ? (S.mode === 'solo' ? '속보가 나왔어요 · 1분 안에 고칠 수 있어요' : '속보가 나왔어요 · 시간이 끝나면 장이 열려요') : all ? (S.mode === 'solo' ? 'AI 투자자도 모두 마감했어요' : '모두 주문을 마감했어요') : '다른 친구들을 기다리는 중';
  const people = ppl ? `<div class="wprog"><div class="bar"><i style="width:${n ? (d / n * 100).toFixed(1) : 0}%"></i></div><span><b class="px-font">${d}</b> / ${n}명 마감</span></div>
      <div class="wlist">${ppl.map(p => `<span class="wp ${p.done ? 'done' : ''} ${p.id === S.playerId ? 'me' : ''}">${BRAND.avatar(p.id, 26)}<span class="nm">${esc(p.name)}</span>${p.done ? `<i>${BRAND.ICON.check(12)}</i>` : ''}</span>`).join('')}</div>`
    : `<p class="hint mt-s">누가 마감했는지는 선생님 화면에서 실시간으로 볼 수 있어요.</p>`;
  const sum = orders.length ? orders.map(o => `<span class="wo"><span class="tag ${o.side}">${o.side === 'buy' ? '매수' : '매도'}</span>${coOf(o.k).name} ${fmt(o.qty)}주</span>`).join('') : `<span class="faint">${Object.keys(S.holdings).length ? '가진 종목을 그대로 들고 가요' : '현금으로만 들고 가요'}</span>`;
  return `<section class="card wait-card">
      <div class="me-av">${BRAND.avatar(S.playerId, 72)}<span class="ok-dot">${BRAND.ICON.check(16)}</span></div>
      <h2>주문을 마감했어요</h2>
      <p class="muted t15 mt-s">${S.mode === 'solo' ? '모두 마감하면 바로 장이 열려요' : '모두 마감하거나, 시간이 끝나거나, 선생님이 진행하면 장이 열려요'}</p>
      <div class="wait-state ${all || closing ? 'go' : ''}"><span>${head}</span><span class="clock" data-clock style="display:none"></span></div>
      ${people}
      ${S.mode === 'solo' && S.brkSeen[r] && !closing ? `<button class="btn primary lg block mt-m" data-act="soloOpenNow">기다리지 않고 바로 장 열기</button>` : ''}
    </section>
    <section class="card wait-orders"><div class="card-h"><h3>${r}라운드 내 주문</h3><button class="btn soft sm" data-act="editOrders">주문 고치기</button></div><div class="wos">${sum}</div>
      <div class="row mt-m" style="gap:8px"><button class="btn line block" data-act="waitNews">뉴스 다시 보기</button><button class="btn line block" data-act="waitAccount">내 계좌 보기</button></div></section>
    ${tipCard()}`;
}
ACT.waitNews = () => openOverlay(`<div class="sheet-scroll">${PAPER.scrapbook(LV, S.room.round, { interactive: false, breaking: !!S.brkSeen[S.room.round] })}</div>`, { title: `${S.room.round}라운드 코스피일보`, kind: 'news', back: true });
ACT.waitAccount = () => openOverlay(`<div class="sheet-pad">${accountPaneRead(S.room.round)}</div>`, { title: '내 계좌', kind: 'acct', back: true });
function accountPaneRead(r) {
  const bal = myBalance(), hold = Object.keys(S.ledger.pos).map(k => { const ps = S.ledger.pos[k], p = MK.price(k, r); return `<div class="hrow">${logo(k, 34)}<div class="grow"><b class="t15">${coOf(k).name}</b><div class="faint t13 num">${fmt(ps.qty)}주 · 평균 ${fmt(ps.avg)}원</div></div><b class="num">${won(ps.qty * p)}</b></div>`; }).join('');
  return `<div class="acct-mini"><small>총자산 · ${r}라운드 시작 기준</small><b class="num">${won(bal)}</b></div>${hold || '<p class="empty">아직 가진 종목이 없어요.</p>'}`;
}
/* 투자 상식 · OX 퀴즈 카드 (12초마다 넘어가고, 퀴즈는 답을 고를 때까지 기다림) */
let tipTimer = null;
function tipList() { return LEARN.cardsFor(S.level); }
function tipCard() {
  const L = tipList(), i = ((S.tipI || 0) % L.length + L.length) % L.length, c = L[i], ans = S.tipAns && S.tipAns.i === i ? S.tipAns.v : null;
  const body = c.ox == null ? `<p>${esc(c.b)}</p>`
    : ans == null ? `<div class="ox"><button data-act="tipAnswer" data-arg="O" class="o">O</button><button data-act="tipAnswer" data-arg="X" class="x">X</button></div>`
      : `<div class="ox-res ${(ans === 'O') === c.ox ? 'right' : 'wrong'}"><b>${(ans === 'O') === c.ox ? '정답이에요!' : '아쉬워요!'} 정답은 ${c.ox ? 'O' : 'X'}</b><p>${esc(c.b)}</p></div>`;
  return `<section class="card tip-card" aria-label="기다리는 동안 투자 상식"><div class="tip-h"><span class="tip-mascot">${BRAND.mascot(40, c.ox == null ? 'happy' : 'wow')}</span><div><small>${c.ox == null ? '기다리는 동안 투자 상식' : 'OX 퀴즈'}</small><h3>${esc(c.t)}</h3></div></div>${body}
    <div class="tip-f"><span class="faint t13">${i + 1} / ${L.length}</span><button class="btn soft sm" data-act="tipNext">다음 ${BRAND.ICON.chevR ? BRAND.ICON.chevR(14) : '›'}</button></div></section>`;
}
ACT.tipNext = () => { S.tipI = (S.tipI || 0) + 1; S.tipAns = null; S.tipAt = Date.now(); render(); };
ACT.tipAnswer = v => { S.tipAns = { i: ((S.tipI || 0) % tipList().length + tipList().length) % tipList().length, v }; S.tipAt = Date.now(); vibrate(15); render(); };
function runTipTimer(on) {
  clearInterval(tipTimer); tipTimer = null; if (!on) return;
  tipTimer = setInterval(() => {
    if (!S.room || S.room.stage !== 'round' || !isDone() || OVERLAY) return;
    const L = tipList(), i = ((S.tipI || 0) % L.length + L.length) % L.length, c = L[i];
    if (c.ox != null && !(S.tipAns && S.tipAns.i === i)) return;      // 퀴즈는 답할 때까지
    if (Date.now() - (S.tipAt || 0) < (c.ox != null ? 9000 : 12000)) return;
    S.tipI = i + 1; S.tipAns = null; S.tipAt = Date.now(); render();
  }, 1000);
}

/* ---------- 새 라운드 뉴스레터 (헤드라인만) ---------- */
const nlKey = r => `kitc_nl_${S.roomId || 'solo'}_${r}_${S.playerId}`;
function maybeNewsletter() {
  const R = S.room; if (!R || R.stage !== 'round' || OVERLAY || isDone()) return;
  const r = R.round; if (LS.get(nlKey(r))) return;
  LS.set(nlKey(r), 1);
  openOverlay(PAPER.newsletter(LV, r), { center: true, raw: true, kind: 'newsletter', back: true });
}
ACT.newsletterRead = () => { closeOverlay(); S.tab = 'news'; render(); window.scrollTo(0, 0); };

/* ---------- 종목 상세: 작은 차트 + 바로 매수·매도 ----------
   · 뒤로 가기를 누르면 이 창만 닫혀요(브라우저 기록 한 칸). 닫기 버튼은 스크롤해도 위에 붙어 있어요. */
let SHEET = null;
ACT.stock = k => openStock(k);
function openStock(k, side) {
  const c = coOf(k); if (!c || !S.room) return;
  const stage = S.room.stage, canTrade = S.role === 'student' && stage === 'round' && !isDone();
  SHEET = { k, side: side || 'buy', qty: 0, range: 60, showPost: stage === 'reveal' || stage === 'final', canTrade };
  if (canTrade) { const cur = S.target[k] || 0; if (!side && cur > 0 && Math.floor(cashAfter() / MK.price(k, S.room.round)) === 0) SHEET.side = 'sell'; }
  openOverlay(`<div id="sdBody" class="sd"></div>`, { kind: 'stock', arg: k, title: null, back: true, onClose: () => { if (SHEET && SHEET.chart) SHEET.chart.destroy(); SHEET = null; } });
  const sh = OVERLAY && OVERLAY.el.querySelector('.sheet'); if (sh) sh.classList.add('stock-sheet');
  renderSheet();
}
function renderSheet() {
  if (!SHEET) return; const box = $('sdBody'); if (!box) return;
  if (SHEET.chart) { SHEET.chart.destroy(); SHEET.chart = null; }
  box.innerHTML = stockSheetHtml(SHEET.k);
  drawSheetChart();
  box.querySelectorAll('[data-sheet-range]').forEach(b => b.addEventListener('click', () => { SHEET.range = +b.dataset.sheetRange; box.querySelectorAll('[data-sheet-range]').forEach(x => x.classList.toggle('on', x === b)); drawSheetChart(); }));
  if (SHEET.canTrade) bindOrderPanel(box);
}
function stockSheetHtml(k) {
  const c = coOf(k), r = Math.max(1, S.room.round || 1), showPost = SHEET.showPost;
  const p = MK.price(k, r), dc = MK.dayChange(k, r), pre = MK.pre(k, r);
  const hi = Math.max(...pre.map(x => x.h)), lo = Math.min(...pre.map(x => x.l)), last = pre[pre.length - 1];
  const holdQ = S.role === 'student' && S.holdings ? (S.holdings[k] || 0) : 0, pos = S.ledger && S.ledger.pos[k];
  const related = LV.NEWS[r] ? LV.NEWS[r].items.filter(it => (it.hd + it.bd).includes(c.name)) : [];
  const prod = MK.isProduct(k);
  const lockNote = S.role === 'student' && S.room.stage === 'round' && !SHEET.canTrade ? `<div class="notice mt-m">주문을 마감했어요. 바꾸려면 <button class="link" data-act="editOrders">주문 고치기</button>를 눌러 주세요.</div>` : '';
  return `<div class="sd-head">${logo(k, 40)}<div class="grow"><div class="nm">${c.name}${RISKY[k] ? '<span class="risk-tag">고위험</span>' : ''}</div><div class="meta">${c.ticker} · ${esc(c.sector)}</div></div><button class="sheet-x" data-act="closeOverlay" aria-label="닫기">×</button></div>
    <div class="sd-px"><b class="num">${fmt(showPost ? MK.sellPrice(k, r) : p)}원</b><span class="d">${showPost ? chgHtml(MK.sellPrice(k, r) - p, MK.retPct(k, r), { paren: true }) : chgHtml(dc.diff, dc.pct, { paren: true })}</span>
      <small>${showPost ? `${r}라운드 한 달 결과 · 시작가 ${fmt(p)}원 대비` : '현재가 · 주문하면 이 가격으로 접수돼요'}</small></div>
    ${holdQ ? `<div class="hold-line"><span>보유 <b class="num">${fmt(holdQ)}주</b></span>${pos ? `<span>평균 <b class="num">${fmt(pos.avg)}원</b></span><span>평가손익 <b class="num ${cls(p - pos.avg)}">${signedWon(Math.round(holdQ * (p - pos.avg)))}</b></span>` : ''}</div>` : ''}
    <div class="sd-chart"><div class="sd-range">${[[20, '1개월'], [60, '3개월'], [120, '6개월']].map(([v, t]) => `<button class="${SHEET.range === v ? 'on' : ''}" data-sheet-range="${v}">${t}</button>`).join('')}</div><canvas id="sheetChart" height="150" aria-label="${c.name} 주가 차트"></canvas></div>
    ${SHEET.canTrade ? orderPanelHtml(k, r) : lockNote}
    <div class="kv"><div><small>${prod ? '순자산' : '시가총액'}</small><b class="num">${CHARTS.fmtCompact(MK.mcap(k, r))}원</b></div><div><small>전일 거래량</small><b class="num">${CHARTS.fmtCompact(last.v)}주</b></div>
      <div><small>6개월 최고</small><b class="num up">${fmt(hi)}</b></div><div><small>6개월 최저</small><b class="num down">${fmt(lo)}</b></div></div>
    ${prod ? productAbout(k, r) : `<div class="co-about"><b>${esc(S.level === 'E' ? c.easy : '주력 사업 · ' + c.biz)}</b>${S.level === 'E' ? '' : `<ul>${c.strat.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`}</div>`}
    ${related.length ? `<div class="co-about"><b>이번 라운드 관련 기사</b><ul>${related.map(it => `<li>${esc(it.hd)}</li>`).join('')}</ul></div>` : ''}
    ${SHEET.canTrade ? `<div class="sd-foot"><button class="btn block lg" id="opBtn" data-act="placeOrder"></button></div>` : ''}`;
}
function productAbout(k, r) {
  const P = productOf(k), rt = rateLine(r), idx = MK.index.pre(r), iv = idx[idx.length - 1].c;
  const line = k === 'bond' ? (rt ? `이번 라운드 기준금리 <b>${esc(rt.v)}</b> <span class="faint">${esc(rt.d)}</span>` : '') : `따라가는 지수 · KITC 종합지수 <b class="num">${iv.toFixed(2)}</b>`;
  return `<div class="co-about"><b>${esc(P.easy)}</b><ul>${P.strat.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${line ? `<p class="t14 mt-s">${line}</p>` : ''}<p class="risk-line">${BRAND.ICON.info(16)} ${esc(P.risk)}</p>${RISKY[k] ? '<p class="t13 faint mt-s">실제로 개인이 레버리지·인버스 상품을 처음 사려면 위험을 알려 주는 사전 교육을 받아야 해요.</p>' : ''}</div>`;
}
function drawSheetChart() {
  if (!SHEET) return; const cv = $('sheetChart'); if (!cv) return;
  const r = Math.max(1, S.room.round || 1);
  let data = MK.pre(SHEET.k, r).slice(-SHEET.range);
  if (SHEET.showPost) data = data.slice(-(SHEET.range > 20 ? SHEET.range - 20 : 20)).concat(MK.post(SHEET.k, r));
  const opts = { mode: 'line', h: 150, yearless: LV.yearless, ref: SHEET.showPost ? MK.price(SHEET.k, r) : null, refLabel: SHEET.showPost ? '라운드 시작가' : '', lastDir: SHEET.showPost ? null : MK.dayChange(SHEET.k, r).diff };
  if (SHEET.chart) SHEET.chart.update(data, opts); else SHEET.chart = CHARTS.price(cv, data, opts);
}
/* 주문 칸: 매수/매도 → 수량(− 입력 +) → 빠른 비율 → 금액 */
function orderPanelHtml(k, r) {
  const cur = S.target[k] || 0;
  return `<section class="op" id="ticket" aria-label="주문">
    <div class="side" role="group" aria-label="매수·매도"><button class="b ${SHEET.side === 'buy' ? 'on' : ''}" data-side="buy" aria-pressed="${SHEET.side === 'buy'}">매수</button><button class="s ${SHEET.side === 'sell' ? 'on' : ''}" data-side="sell" aria-pressed="${SHEET.side === 'sell'}" ${cur ? '' : 'disabled title="가진 종목이 없어요"'}>매도</button></div>
    <div class="op-qty"><button class="stp" data-step="-1" aria-label="1주 빼기">−</button>
      <label class="qbox"><input id="opQty" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="0" aria-label="주문 수량(주)"><span>주</span></label>
      <button class="stp" data-step="1" aria-label="1주 더하기">+</button></div>
    <div class="quick" id="tkQuick"></div>
    <div class="op-lines" id="tkLines"></div></section>`;
}
function bindOrderPanel(box) {
  box.querySelectorAll('[data-side]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; SHEET.side = b.dataset.side; SHEET.qty = 0; box.querySelectorAll('[data-side]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); updTicket(); }));
  box.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => { SHEET.qty = Math.max(0, SHEET.qty + Number(b.dataset.step)); clampTicket(true); updTicket(); vibrate(8); }));
  const inp = $('opQty');
  inp.addEventListener('input', e => {
    if (e.isComposing) return;
    const v = inp.value.replace(/[^0-9]/g, '').slice(0, 7), typed = parseInt(v, 10) || 0;
    SHEET.qty = typed; clampTicket(true);
    const show = SHEET.qty !== typed ? (SHEET.qty ? String(SHEET.qty) : '') : v;   // 살 수 있는 만큼으로 줄었으면 칸에도 그 숫자
    if (show !== inp.value) inp.value = show;
    updTicket(true);
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = $('opBtn'); if (b && !b.disabled) b.click(); } });
  updTicket();
}
function ticketLimits() {
  const r = S.room.round, k = SHEET.k, p = MK.price(k, r), cur = S.target[k] || 0, h = S.holdings[k] || 0;
  return { p, cur, h, maxBuy: Math.max(0, Math.floor(cashAfter() / p)), maxSell: cur };
}
function clampTicket(fromInput) {
  const L = ticketLimits(), max = SHEET.side === 'buy' ? L.maxBuy : L.maxSell;
  if (SHEET.qty > max) { SHEET.qty = max; if (fromInput) toast(SHEET.side === 'buy' ? '예수금 안에서 살 수 있는 만큼만 넣었어요' : '가진 수량보다 많이 팔 수 없어요', 1600); }
}
function updTicket(keepInput) {
  if (!SHEET || !SHEET.canTrade) return; const L = ticketLimits(), buy = SHEET.side === 'buy', max = buy ? L.maxBuy : L.maxSell;
  const inp = $('opQty'); if (inp && !keepInput) inp.value = SHEET.qty ? String(SHEET.qty) : '';
  const qk = $('tkQuick');
  if (qk) {
    qk.innerHTML = (buy ? [[10, '10%'], [25, '25%'], [50, '50%'], [100, '최대']] : [[25, '25%'], [50, '50%'], [75, '75%'], [100, '전부']]).map(([v, t]) => `<button data-pct="${v}">${t}</button>`).join('');
    qk.querySelectorAll('[data-pct]').forEach(b => b.addEventListener('click', () => { const v = +b.dataset.pct; SHEET.qty = v === 100 ? max : Math.floor(max * v / 100); updTicket(); vibrate(8); }));
  }
  const amt = SHEET.qty * L.p, after = buy ? L.cur + SHEET.qty : L.cur - SHEET.qty, cashAfterOrder = cashAfter() + (buy ? -amt : amt);
  const ln = $('tkLines'); if (ln) ln.innerHTML = `<div><span>${buy ? '살 수 있는 최대' : '팔 수 있는 최대'}</span><b class="num">${fmt(max)}주</b></div><div><span>주문 금액</span><b class="num">${won(amt)}</b></div><div><span>주문 후 보유 · 예수금</span><b class="num">${fmt(after)}주 · ${won(cashAfterOrder)}</b></div>`;
  const b = $('opBtn'); if (b) { b.className = `btn block lg ${buy ? 'buy' : 'sell'}`; b.disabled = !SHEET.qty || S.sending; b.textContent = SHEET.qty ? `${fmt(SHEET.qty)}주 ${buy ? '매수' : '매도'}` : (buy ? '살 수량을 정해 주세요' : '팔 수량을 정해 주세요'); }
}
ACT.placeOrder = () => {
  if (!SHEET || !SHEET.qty || !S.room || S.room.stage !== 'round') return;
  const k = SHEET.k, L = ticketLimits(), buy = SHEET.side === 'buy', qty = SHEET.qty;
  setTarget(k, buy ? L.cur + qty : L.cur - qty);
  const name = coOf(k).name;
  closeOverlay(); vibrate(30); SOUND.coin();
  toast(`${name} ${fmt(qty)}주 ${buy ? '매수' : '매도'}를 담았어요 · 주문 마감을 누르면 접수돼요`, 2600);
  if (S.tab !== 'news') render(); else updOrderUI();
};
ACT.closeOverlay = () => closeOverlay();

/* ---------- 주문 마감(체결 중) ---------- */
function stuClosing() {
  const r = S.room.round, a = EN.sanitizeAlloc((S.mySub && S.mySub.alloc) || S.holdings || {});
  const picks = assetsOf(EN.KEYS).filter(c => a[c.k]);
  return `<div class="opening"><div class="bell-ic">${BRAND.ICON.bell(40)}</div><h1>주문 마감</h1><p class="muted t15 mt-s">주문을 체결하고 있어요. 곧 한 달 치 장이 열려요<span class="dots"></span></p></div>
    <section class="card mt-m"><div class="card-h"><h3>${r}라운드에 가진 주식</h3></div>
    ${picks.length ? picks.map(c => `<div class="hrow">${logo(c.k, 36)}<div class="grow b">${c.name}</div><div class="r num b">${fmt(a[c.k])}주</div></div>`).join('') : '<p class="empty">이번 라운드는 현금으로만 가지고 있어요.</p>'}</section>`;
}

/* ---------- 결과 공개: 내 계좌 리플레이 → 결과 ---------- */
let SREPLAY = null;
function stuReveal() {
  const r = S.room.round, s = S.mySub;
  const key = `kitc_rp_${S.roomId || 'solo'}_${r}_${S.playerId}`;
  const done = SS.get(key) || reduceMotion();
  if (!done) {
    return `<section class="card" id="srp"><div class="row between"><span class="live-chip">장이 열렸어요</span><span class="faint t13 b num" id="srpDate"></span></div>
      <div class="big-result mt-m"><small>내 자산 · 실시간</small><div class="v num" id="srpVal">${won(s ? Number(s.end_balance) - Number(s.gain) : myBalance())}</div><div class="d num" id="srpChg">0.00%</div></div>
      <canvas id="srpChart" style="width:100%;height:170px" aria-label="한 달 동안 내 자산 변화"></canvas>
      <div class="progress mt-s"><span id="srpProg"></span></div>
      <div id="srpShock" class="mt-m"></div>
      <div class="mt-s" id="srpHold"></div>
      <button class="btn soft block mt-m" data-act="skipReplay">결과 바로 보기</button></section>`;
  }
  return stuResult(r, s);
}
function stuResult(r, s) {
  const tbl = resultsTable(r);
  const lesson = `<div class="lesson mt-m"><b>해설</b>${LV.NEWS[r].lesson}</div>`;
  const next = S.mode === 'solo' ? soloNextButton() : `<p class="center muted t14 mt-m">${r >= NROUNDS ? '곧 최종 결과가 발표돼요' : '선생님이 다음 라운드를 열 때까지 기다려요'}<span class="dots"></span></p>`;
  if (!s) return `<section class="card"><div class="big-result"><small>${r}라운드 결과</small><div class="v num">${won(myBalance())}</div><div class="d muted">이번 라운드는 참여 기록이 없어요</div></div></section><section class="card">${tbl}${lesson}${next}</section>`;
  const alloc = EN.sanitizeAlloc(s.alloc), { per, spent, sold } = EN.computeGain(alloc, r);
  const gain = Number(s.gain), endBal = Number(s.end_balance), startBal = endBal - gain, ret = startBal ? gain / startBal * 100 : 0;
  const rk = myRank();
  const picks = assetsOf(EN.KEYS).filter(c => per[c.k].qty > 0).sort((a, b) => per[b.k].gain - per[a.k].gain);
  const list = picks.length ? picks.map(c => { const p = per[c.k]; return `<div class="hrow">${logo(c.k, 38)}<div class="grow"><div class="b">${c.name}</div><div class="faint t13 num">${fmt(p.qty)}주 · ${fmt(p.price)} → ${fmt(p.newP)}원</div></div><div class="r"><div class="pct ${cls(p.ret)}">${arw(p.ret)} ${pct(p.ret)}</div><div class="t13 num ${cls(p.gain)}" style="font-weight:800">${signedWon(p.gain)}</div></div></div>`; }).join('') : `<p class="empty">이번 라운드는 현금만 가지고 있었어요 (변동 없음)</p>`;
  return `<section class="card"><div class="big-result"><small>${r}라운드 손익</small><div class="v num ${cls(gain)}">${signedWon(gain)}</div><div class="d ${cls(gain)} num">${arw(gain)} ${pct(ret)} · 총자산 ${won(endBal)}</div>${rk ? `<div class="rank-chip">${rk.n}명 중 ${rk.rank}위</div>` : ''}</div>
      <div class="mt-m">${list}</div>
      <div class="notice mt-m t13">시작 자산 <b>${won(startBal)}</b> − 매수 <b>${won(spent)}</b> + 한 달 뒤 평가 <b>${won(sold)}</b> = 총자산 <b>${won(endBal)}</b></div></section>
    <section class="card"><div class="card-h"><h3>${r}라운드 시장 결과</h3></div>${tbl}${lesson}${next}</section>`;
}
function myRank() { const L = S.allPlayers; if (!L || !L.length) return null; const me = L.find(p => p.id === S.playerId); const bal = me ? Number(me.balance) : myBalance(); return { rank: 1 + L.filter(p => Number(p.balance) > bal).length, n: L.length }; }
function resultsTable(r) {
  const byRet = list => [...list].sort((a, b) => MK.retPct(b.k, r) - MK.retPct(a.k, r));
  const why = LV.NEWS[r].why || {};
  const tr = c => { const v = MK.retPct(c.k, r); return `<tr><td><div class="cc">${logo(c.k, 32)}<div><div class="b">${c.name}</div><div class="why">${esc(MK.isProduct(c.k) ? MK.why(c.k, r) : (why[c.k] || ''))}</div></div></div></td><td class="r"><span class="pct ${cls(v)}">${arw(v)} ${pct(v)}</span><div class="faint t12 num">${fmt(MK.price(c.k, r))} → ${fmt(MK.sellPrice(c.k, r))}</div></td></tr>`; };
  const prods = assetsOf(EN.products);
  return `<table class="rtab"><thead><tr><th>회사와 이유</th><th class="r">한 달 등락</th></tr></thead><tbody>${byRet(COMPANIES).map(tr).join('')}
    ${prods.length ? `<tr class="sub-h"><td colspan="2">ETF · 채권</td></tr>${byRet(prods).map(tr).join('')}` : ''}</tbody></table>`;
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
  if (hold) hold.innerHTML = keys.length ? keys.map(k => `<div class="hrow">${logo(k, 32)}<div class="grow b t15">${coOf(k).name} <span class="faint t13">${fmt(alloc[k])}주</span></div><div class="r"><div class="b num t15" id="sp-${k}">${fmt(MK.price(k, r))}</div><div class="t13 num" id="sc-${k}" style="font-weight:800">0.00%</div></div></div>`).join('') : '<p class="empty">이번 라운드는 주식 없이 현금만 가지고 있어요</p>';
  const key = `kitc_rp_${S.roomId || 'solo'}_${r}_${S.playerId}`;
  const dates = MK.dates(r).post;
  const DAY = 480;
  if (!(SREPLAY && SREPLAY.key === key)) SREPLAY = { key, t0: performance.now(), shown: {} };
  cancelAnimationFrame(SREPLAY.raf);
  const step = () => {
    if (!$('srpChart')) return;
    const t = Math.min(N, (performance.now() - SREPLAY.t0) / DAY);
    const cur = t >= N ? values[N] : valueAt(t);
    CHARTS.lineFrame(cv, values, t, { h: 170, base: startBal, valueAt });
    const vEl = $('srpVal'), cEl = $('srpChg'); if (vEl) { vEl.textContent = won(cur); vEl.className = 'v num ' + cls(cur - startBal); } if (cEl) { cEl.textContent = `${arw(cur - startBal)} ${pct((cur / startBal - 1) * 100)} · ${signedWon(Math.round(cur - startBal))}`; cEl.className = 'd num ' + cls(cur - startBal); }
    const di = Math.min(N - 1, Math.floor(t)); const dEl = $('srpDate'); if (dEl) dEl.textContent = `${di + 1}일째 · ${MK.fmtDate(dates[di]).slice(LV.yearless ? 5 : 0)}`;
    const pg = $('srpProg'); if (pg) pg.style.width = (t / N * 100) + '%';
    keys.forEach(k => { const c = post[k][di]; const px = t >= N ? c.c : CHARTS.microPrice(c, t - Math.floor(t)); const e = $('sp-' + k), e2 = $('sc-' + k); const chg = (px / MK.price(k, r) - 1) * 100; if (e) { e.textContent = fmt(MK.roundTickOf(k, px)); e.className = 'b num t15 ' + cls(chg); } if (e2) { e2.textContent = pct(chg); e2.className = 't13 num ' + cls(chg); } });
    shocks.forEach(sk => { if (t >= sk.day - 0.95 && !SREPLAY.shown[sk.day]) { SREPLAY.shown[sk.day] = true; const box = $('srpShock'); if (box) box.innerHTML = `<div class="shock"><span class="lab">돌발</span>${esc(sk.hd)}</div>`; SOUND.alarm(); vibrate([120, 60, 120]); } });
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
  const rows = hist.map(h => { const st = Number(h.end_balance) - Number(h.gain); const picks = Object.keys(EN.sanitizeAlloc(h.alloc)).map(k => coOf(k).name).join(', ') || '현금'; return `<tr><td><b>${h.round}라운드</b><div class="faint t12" style="max-width:160px;white-space:normal">${esc(picks)}</div></td><td class="r num ${cls(h.gain)}"><b>${signed(h.gain)}</b><div class="t12">${pct(st ? h.gain / st * 100 : 0)}</div></td><td class="r num">${fmt(h.end_balance)}</td></tr>`; }).join('');
  const rev = EN.review(hist);
  const wins = hist.filter(h => Number(h.gain) > 0).length;
  const badges = [];
  if (rk && rk.rank === 1) badges.push('최종 1위');
  else if (rk && rk.rank <= 3) badges.push(`최종 ${rk.rank}위`);
  if (wins === NROUNDS) badges.push('모든 라운드 수익');
  else if (wins >= 3) badges.push(`${wins}개 라운드 수익`);
  const avgHeld = hist.length ? hist.reduce((s, h) => s + Object.keys(EN.sanitizeAlloc(h.alloc)).length, 0) / hist.length : 0;
  if (avgHeld >= 3) badges.push(`평균 ${avgHeld.toFixed(1)}종목 분산`);
  if (EN.hasTraps && rev.length && rev.every(x => !x.trapHeld.length) && hist.some(h => Object.keys(EN.sanitizeAlloc(h.alloc)).length)) badges.push('함정 종목 0개');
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
  return `<section class="card"><div class="big-result">${BRAND.avatar(S.playerId, 56)}<small>${esc(S.name)} 님의 최종 자산</small><div class="v num ${cls(bal - START)}">${won(bal)}</div><div class="d ${cls(bal - START)} num">${arw(bal - START)} ${pct(ret)} · ${signedWon(bal - START)}</div>${rk ? `<div class="rank-chip">${rk.n}명 중 ${rk.rank}위</div>` : ''}</div>
      <canvas id="curve" class="mt-m" style="width:100%;height:150px" aria-label="라운드별 총자산 변화"></canvas>
      ${badges.length ? `<div class="badge-list mt-m">${badges.map(b => `<span class="badge">${b}</span>`).join('')}</div>` : ''}</section>
    ${rows ? `<section class="card"><div class="card-h"><h3>라운드별 기록</h3></div><table class="rtab"><thead><tr><th>라운드 · 가진 종목</th><th class="r">손익(원)</th><th class="r">총자산(원)</th></tr></thead><tbody>${rows}</tbody></table></section>` : ''}
    ${revHtml ? `<section class="card"><div class="card-h"><h3>내 판단 돌아보기</h3></div><ul class="review">${revHtml}</ul></section>` : ''}
    <div class="notice mt-m">${NROUNDS}라운드 동안 가장 많이 오른 주식은 <b>${best.name}</b>(${pct(best.cum, 1)})이었어요.</div>
    ${S.mode === 'solo' ? soloFinalButtons() : ''}`;
}
function drawCurve(cv) {
  const hist = S.hist.filter(h => h.round >= 1 && h.round <= NROUNDS).sort((a, b) => a.round - b.round);
  const vals = [START, ...hist.map(h => Number(h.end_balance))];
  if (vals.length < 2) return;
  CHARTS.lineFrame(cv, vals, vals.length - 1, { h: 150, base: START, axis: true, fmtAxis: v => CHARTS.fmtCompact(v), labels: vals.map((_, i) => [i, i ? i + 'R' : '시작']), points: vals.map((_, i) => i) });
}
