/* =============================================================================
   코스피 인 더 클래스 — 게임 규칙 (화면과 무관한 순수 계산)
   · 정산: 라운드 매수가로 사서 라운드 매도가로 평가. 수수료 없음, 정수 원 단위.
   · 보유 유지: 이번 라운드 주문이 없으면 직전 라운드 보유 주식을 그대로 들고 갑니다(실제 계좌처럼).
     매도가(r) = 매수가(r+1) 이므로 '팔고 다시 산 것'과 '그대로 보유'는 금액이 같습니다.
   · 정산은 몇 번을 다시 돌려도 같은 결과(멱등)가 나옵니다.
   ============================================================================= */
function createEngine(L, MARKET, withProducts) {
  const TAGS = L.TAGS, HEADLINE_TONE = L.HEADLINE_TONE;
  const hasTraps = Object.values(TAGS).some(t => t.trap.length);
  const PRODUCTS_ON = withProducts ? MARKET.products : [];     // 이 방에서 살 수 있는 ETF·채권 (없으면 주식만)
  const KEYS = COMPANIES.map(c => c.k).concat(PRODUCTS_ON);
  const priceAt = (k, r) => MARKET.price(k, r);
  const sellAt = (k, r) => MARKET.sellPrice(k, r);

  function sanitizeAlloc(a) {
    const o = {};
    KEYS.forEach(k => { const q = Math.floor(Number(a && a[k]) || 0); if (q > 0) o[k] = Math.min(q, 1e9); });
    return o;
  }
  const costOf = (a, r) => KEYS.reduce((s, k) => s + (a[k] || 0) * priceAt(k, r), 0);
  const valueAtClose = (a, r) => KEYS.reduce((s, k) => s + (a[k] || 0) * sellAt(k, r), 0);
  /* 예산을 넘는 주문은 비율대로 줄여서 반드시 예산 안으로 */
  function fitAlloc(a, r, budget) {
    const o = sanitizeAlloc(a); const cost = costOf(o, r);
    if (cost <= budget) return o;
    const f = Math.max(0, budget) / cost;
    KEYS.forEach(k => { if (o[k]) { o[k] = Math.floor(o[k] * f); if (!o[k]) delete o[k]; } });
    return o;
  }
  function computeGain(alloc, r) {
    const a = sanitizeAlloc(alloc); let gain = 0, spent = 0, sold = 0; const per = {};
    KEYS.forEach(k => {
      const qty = a[k] || 0, price = priceAt(k, r), newP = sellAt(k, r);
      per[k] = { qty, price, newP, ret: MARKET.retPct(k, r), cost: qty * price, value: qty * newP, gain: qty * (newP - price) };
      spent += qty * price; sold += qty * newP; gain += qty * (newP - price);
    });
    return { gain, spent, sold, per };
  }
  const sameAlloc = (a, b) => { const x = sanitizeAlloc(a), y = sanitizeAlloc(b); return KEYS.every(k => (x[k] || 0) === (y[k] || 0)); };
  const isCash = a => !Object.keys(sanitizeAlloc(a)).length;

  /* 라운드 정산 (진행자 기기에서 실행) — 반환값을 그대로 upsert / balance 갱신 */
  function settle(players, subs, round, roomId) {
    const rows = [], newBal = {};
    for (const p of players) {
      const mine = subs.filter(s => s.player_id === p.id);
      const startBal = START + mine.filter(s => s.round < round).reduce((a, s) => a + Number(s.gain || 0), 0);
      const cur = mine.find(s => s.round === round);
      const prev = mine.find(s => s.round === round - 1);
      const base = cur ? cur.alloc : (prev ? prev.alloc : {});
      const alloc = fitAlloc(base, round, startBal);
      const { gain, spent } = computeGain(alloc, round);
      rows.push({ room_id: roomId, player_id: p.id, round, alloc, invested: spent, gain, end_balance: startBal + gain });
      newBal[p.id] = startBal + gain;
    }
    return { rows, newBal };
  }

  /* 라운드 시작 시점의 내 계좌: 보유 수량·평균단가·실현손익 (정산된 기록으로 재구성) */
  function ledger(hist, uptoRound) {
    const pos = {}; let realized = 0, last = 0;
    const rows = (hist || []).filter(h => h.round < uptoRound).sort((a, b) => a.round - b.round);
    for (const h of rows) {
      if (h.round !== last + 1) Object.keys(pos).forEach(k => delete pos[k]);   // 빠진 라운드가 있으면 그 전 보유는 없던 것으로
      const a = sanitizeAlloc(h.alloc);
      KEYS.forEach(k => {
        const newQ = a[k] || 0, cur = pos[k] || { qty: 0, avg: 0 }, p = priceAt(k, h.round);
        if (newQ > cur.qty) { cur.avg = (cur.avg * cur.qty + (newQ - cur.qty) * p) / newQ; }
        else if (newQ < cur.qty) { realized += (cur.qty - newQ) * (p - cur.avg); }
        cur.qty = newQ;
        if (newQ > 0) pos[k] = cur; else delete pos[k];
      });
      last = h.round;
    }
    const holdings = {}; Object.keys(pos).forEach(k => { holdings[k] = pos[k].qty; });
    return { pos, holdings, realized, lastRound: last };
  }
  /* 보유 → 목표 수량 차이를 주문 목록으로 */
  function orders(holdings, target, r) {
    const out = [];
    KEYS.forEach(k => {
      const h = holdings[k] || 0, t = target[k] || 0;
      if (t > h) out.push({ k, side: 'buy', qty: t - h, amount: (t - h) * priceAt(k, r) });
      else if (t < h) out.push({ k, side: 'sell', qty: h - t, amount: (h - t) * priceAt(k, r) });
    });
    return out;
  }

  /* 진행자 화면용 통계 */
  function roundStats(subs, round) {
    const scored = subs.filter(s => s.round === round);
    const buyers = {}, amount = {};
    scored.forEach(s => Object.entries(sanitizeAlloc(s.alloc)).forEach(([k, v]) => { buyers[k] = (buyers[k] || 0) + 1; amount[k] = (amount[k] || 0) + v * priceAt(k, round); }));
    const top = Object.entries(buyers).sort((a, b) => b[1] - a[1] || (amount[b[0]] || 0) - (amount[a[0]] || 0))[0];
    const rets = scored.map(s => { const st = Number(s.end_balance) - Number(s.gain); return st > 0 ? Number(s.gain) / st * 100 : 0; });
    const avg = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0;
    const cashOnly = scored.filter(s => isCash(s.alloc)).length;
    const winners = rets.filter(x => x > 0).length;
    return { top: top ? { k: top[0], n: top[1] } : null, buyers, amount, avg, cashOnly, winners, n: scored.length };
  }
  function bestStockOverall() {
    let best = null;
    COMPANIES.forEach(c => { const cum = (MARKET.price(c.k, NROUNDS + 1) / MARKET.price(c.k, 1) - 1) * 100; if (!best || cum > best.cum) best = { k: c.k, name: c.name, cum }; });
    return best;
  }
  function perfectPlay() {
    let b = START;
    for (let r = 1; r <= NROUNDS; r++) {
      const k = [...KEYS].sort((x, y) => MARKET.retPct(y, r) - MARKET.retPct(x, r))[0];
      const q = Math.floor(b / priceAt(k, r)); b += q * (sellAt(k, r) - priceAt(k, r));
    }
    return b;
  }
  /* 최종 시상: 모든 라운드 기록이 필요 */
  function awards(players, subs) {
    const by = {}; subs.forEach(s => { (by[s.player_id] = by[s.player_id] || []).push(s); });
    const rows = players.map(p => {
      const h = (by[p.id] || []).sort((a, b) => a.round - b.round);
      let best = -Infinity, bestRound = 0, held = 0, trap = 0, contraGain = 0, wins = 0, inv = 0;
      h.forEach(s => {
        const st = Number(s.end_balance) - Number(s.gain); const ret = st > 0 ? Number(s.gain) / st * 100 : 0;
        if (ret > best) { best = ret; bestRound = s.round; }
        if (Number(s.gain) > 0) wins++;
        const a = sanitizeAlloc(s.alloc); held += Object.keys(a).length; if (Object.keys(a).length) inv++;
        const tg = TAGS[s.round] || { trap: [], contra: [] };
        tg.trap.forEach(k => { if (a[k]) trap++; });
        tg.contra.forEach(k => { if (a[k]) contraGain += a[k] * (sellAt(k, s.round) - priceAt(k, s.round)); });
      });
      return { p, n: h.length, inv, best: h.length ? best : null, bestRound, avgHeld: h.length ? held / h.length : 0, trap, contraGain, wins, bal: Number(p.balance) };
    });
    const full = rows.filter(x => x.n >= NROUNDS);
    const won = new Set();
    // 한 학생이 상을 독차지하지 않도록: 아직 상을 받지 않은 학생 중에서 먼저 고름 (없으면 전체에서)
    const pick = (list, f) => { if (!list.length) return null; const fresh = list.filter(x => !won.has(x.p.id)); const pool = fresh.length ? fresh : list; const w = pool.reduce((a, b) => (f(b) > f(a) ? b : a)); won.add(w.p.id); return w; };
    const out = [];
    const top = pick(rows, x => x.bal); if (top) out.push({ id: 'top', title: '최종 수익왕', who: top.p, value: (top.bal / START - 1) * 100, unit: 'pct' });
    const br = pick(rows.filter(x => x.best != null && x.best > 0), x => x.best); if (br) out.push({ id: 'round', title: '한 방의 승부사', who: br.p, value: br.best, unit: 'pct', note: br.bestRound + '라운드' });
    const dv = pick(full.length ? full : rows, x => x.avgHeld * 1e9 + x.bal); if (dv && dv.avgHeld >= 2) out.push({ id: 'diverse', title: '분산 투자왕', who: dv.p, value: dv.avgHeld, unit: 'stocks' });
    // 함정 탐지기: 주식을 거의 매 라운드 들고 있으면서 함정 종목을 하나도 사지 않은 학생 (현금만 들고 있던 학생은 제외)
    if (hasTraps) { const td = pick(rows.filter(x => x.trap === 0 && x.inv >= Math.max(1, NROUNDS - 1)), x => x.bal); if (td) out.push({ id: 'trap', title: '함정 탐지기', who: td.p, value: 0, unit: 'trap' }); }
    const sd = pick(rows.filter(x => x.wins > 0), x => x.wins * 1e9 + x.bal); if (sd) out.push({ id: 'steady', title: '꾸준한 투자자', who: sd.p, value: sd.wins, unit: 'wins' });
    const ct = pick(rows.filter(x => x.contraGain > 0), x => x.contraGain); if (ct) out.push({ id: 'contra', title: '역발상 투자자', who: ct.p, value: ct.contraGain, unit: 'won' });
    return out;
  }

  /* 학생 최종 리포트: 라운드별 함정/역발상 판단 */
  function review(hist) {
    return (hist || []).filter(h => h.round >= 1 && h.round <= NROUNDS).sort((a, b) => a.round - b.round).map(h => {
      const a = sanitizeAlloc(h.alloc), tg = TAGS[h.round] || { trap: [], contra: [] };
      return { round: h.round, trapHeld: tg.trap.filter(k => a[k]), trapAvoided: tg.trap.filter(k => !a[k]), contraHeld: tg.contra.filter(k => a[k]) };
    });
  }

  /* ---------- AI 투자자 (혼자 플레이 · 데모) ---------- */
  // stats: [숫자 읽기, 과감함, 나눠 담기] 0~3
  const BOT_STYLES = {
    analyst:   { label: '분석파',   desc: '숫자와 속뜻을 읽어요', stats: [3, 2, 2] },
    headline:  { label: '헤드라인파', desc: '제목이 좋은 종목을 사요', stats: [1, 3, 2] },
    diversify: { label: '분산파',   desc: '여러 종목에 고르게 나눠요', stats: [2, 1, 3] },
    safe:      { label: '안전파',   desc: '현금을 넉넉히 남겨요', stats: [2, 0, 2] },
    allin:     { label: '몰빵파',   desc: '한 종목에 다 걸어요', stats: [1, 3, 0] },
    random:    { label: '감각파',   desc: '느낌 가는 대로 골라요', stats: [0, 2, 1] },
  };
  function shuffle(arr, rnd) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function botAlloc(style, round, balance, rnd = Math.random) {
    const tone = HEADLINE_TONE[round] || {};
    let picks = [], invest = 0.9;
    if (style === 'analyst') {
      const noisy = KEYS.map(k => ({ k, s: MARKET.retPct(k, round) + (rnd() - 0.5) * 14 })).sort((a, b) => b.s - a.s);
      picks = noisy.filter(x => x.s > 2).slice(0, 3).map(x => x.k); invest = 0.92;
    } else if (style === 'headline') {
      picks = shuffle(KEYS, rnd).filter(k => (tone[k] || 0) >= 2).slice(0, 3); if (!picks.length) picks = shuffle(KEYS, rnd).filter(k => (tone[k] || 0) >= 1).slice(0, 3); invest = 0.95;
    } else if (style === 'diversify') {
      picks = shuffle(KEYS, rnd).sort((a, b) => (tone[b] || 0) - (tone[a] || 0)).slice(0, 5); invest = 0.85;
    } else if (style === 'safe') {
      picks = shuffle(KEYS, rnd).sort((a, b) => (tone[b] || 0) - (tone[a] || 0)).slice(0, 2); invest = 0.35;
    } else if (style === 'allin') {
      const best = Math.max(...KEYS.map(k => tone[k] || 0)); picks = shuffle(KEYS.filter(k => (tone[k] || 0) === best), rnd).slice(0, 1); invest = 0.97;
    } else {
      picks = shuffle(KEYS, rnd).slice(0, 2 + Math.floor(rnd() * 3)); invest = 0.6 + rnd() * 0.4;
    }
    // ETF·채권이 있는 방: 안전파는 채권, 분산파는 지수 ETF, 몰빵파는 가끔 레버리지
    const has = k => PRODUCTS_ON.includes(k);
    if (style === 'safe' && has('bond')) { picks = ['bond', ...picks.slice(0, 1)]; invest = 0.6; }
    else if (style === 'diversify' && has('etf')) picks = ['etf', ...picks.slice(0, 3)];
    else if (style === 'allin' && has('lev') && rnd() < 0.3) picks = ['lev'];
    if (!picks.length) return {};
    const per = balance * invest / picks.length, a = {};
    picks.forEach(k => { const q = Math.floor(per / priceAt(k, round)); if (q > 0) a[k] = q; });
    return fitAlloc(a, round, balance);
  }

  return { level: L.code, hasTraps, KEYS, products: PRODUCTS_ON, priceAt, sellAt, sanitizeAlloc, costOf, valueAtClose, fitAlloc, computeGain, sameAlloc, isCash, settle, ledger, orders, roundStats, bestStockOverall, perfectPlay, awards, review, BOT_STYLES, botAlloc };
}

/* 난이도별 게임 묶음 (콘텐츠 · 시장 · 규칙). 방 코드 첫 글자가 난이도를 정합니다. */
const GAMES = {}, MARKETS = {};
function gameFor(code, products) {
  const c = LEVELS[code] ? code : 'H', L = LEVELS[c], on = !!(products && L.products && L.products.length), key = c + (on ? '+' : '');
  if (!GAMES[key]) { const MK = MARKETS[c] || (MARKETS[c] = createMarket(L)); GAMES[key] = { L, MK, EN: createEngine(L, MK, on), products: on }; }
  return GAMES[key];
}
/* 방 코드: 6자리 = 난이도 글자 + 5자리. 예전(v4) 5자리 방은 고등 콘텐츠로 */
function levelFromCode(code) {
  code = String(code || '').toUpperCase();
  if (/^[2-9]{6}$/.test(code)) return LEVEL_ORDER[[...code].reduce((a, d) => a + Number(d), 0) % 3];   // 숫자 코드: 숫자 합으로 난이도
  return code.length === 6 && LEVEL_ORDER.includes(code[0]) ? code[0] : 'H';                          // 예전 영문 코드(E·M·H + 5자리)
}
/* 숫자 코드의 둘째 신호: (숫자 합 ÷ 3)의 몫이 홀수면 ETF·채권을 쓰는 방 (중등·고등만). 영문 옛 코드는 주식만 */
function productsFromCode(code) {
  code = String(code || '');
  if (!/^[2-9]{6}$/.test(code)) return false;
  const sum = [...code].reduce((a, d) => a + Number(d), 0), L = LEVELS[LEVEL_ORDER[sum % 3]];
  return !!(L.products && L.products.length) && Math.floor(sum / 3) % 2 === 1;
}
/* 화면 표시용: 숫자 코드는 3자리씩 띄움 */
const fmtCode = code => /^[2-9]{6}$/.test(String(code || '')) ? code.slice(0, 3) + ' ' + code.slice(3) : String(code || '');
