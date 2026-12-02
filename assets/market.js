/* =============================================================================
   코스피 인 더 클래스 — 시장 엔진
   · 라운드 매수가/매도가: RETURNS(%)를 실제 호가 단위로 반올림한 정확한 값 (정산 기준)
   · 차트용 일봉(시가·고가·저가·종가·거래량): 시드 고정 난수로 만들어 모든 기기에서 같은 그림
     - 라운드 전 6개월(120거래일): 마지막 종가 = 이번 라운드 매수가
     - 라운드 후 1개월(20거래일): 마지막 종가 = 다음 라운드 매수가(= 이번 라운드 매도가)
   · 뉴스 서사(STORY)를 따라 갭·되돌림·급등 같은 실제 장세의 모양을 만듭니다.
   ============================================================================= */
function createMarket(L) {
  const PRE_DAYS = 120, POST_DAYS = 20, INDEX_BASE = 2000;
  const RETURNS = L.RETURNS, ROUNDS = L.ROUNDS, STORY = L.STORY || {}, SHOCKS = L.SHOCKS || {};
  const NOISE = L.noise || { pre: 1, post: 0.78 };

  /* ---------- 호가 단위 (한국거래소, 2023년~) ---------- */
  const tickSize = p => p < 2000 ? 1 : p < 5000 ? 5 : p < 20000 ? 10 : p < 50000 ? 50 : p < 200000 ? 100 : p < 500000 ? 500 : 1000;
  const roundTick = p => { const t = tickSize(p); return Math.max(t, Math.round(p / t) * t); };
  const floorTick = p => { const t = tickSize(p); return Math.max(t, Math.floor(p / t) * t); };
  const ceilTick = p => { const t = tickSize(p); return Math.ceil(p / t) * t; };

  /* ---------- 라운드 가격 (정산 기준, 정수 원) ---------- */
  const PRICE = {};
  COMPANIES.forEach(c => {
    const a = [null, c.price];
    for (let r = 1; r <= NROUNDS; r++) a.push(roundTick(a[r] * (1 + ((RETURNS[r] || {})[c.k] || 0) / 100)));
    PRICE[c.k] = a;
  });
  const price = (k, r) => (PRICE[k] || prodPrices(k))[r];   // r라운드 매수가 (r = NROUNDS+1 이면 마지막 종가)
  const sellPrice = (k, r) => price(k, r + 1);        // r라운드 매도가(평가가)
  const retPct = (k, r) => (price(k, r + 1) / price(k, r) - 1) * 100;

  /* ---------- 결정적 난수 ---------- */
  function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  /* ---------- 거래일 달력 (주말 제외) ---------- */
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const iso = d => d.toISOString().slice(0, 10);
  const isWeekday = d => { const w = d.getUTCDay(); return w !== 0 && w !== 6; };
  function daysBefore(day, n) { const out = []; const d = parse(day); while (out.length < n) { d.setUTCDate(d.getUTCDate() - 1); if (isWeekday(d)) out.unshift(iso(d)); } return out; }
  function daysFrom(day, n) { const out = []; const d = parse(day); if (isWeekday(d)) out.push(iso(d)); while (out.length < n) { d.setUTCDate(d.getUTCDate() + 1); if (isWeekday(d)) out.push(iso(d)); } return out; }

  /* ---------- 모양 함수 ---------- */
  const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
  const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const PRE_PROFILE = {
    steady: u => u,
    late: u => u < 0.5 ? 0.16 * (u / 0.5) : 0.16 + 0.84 * Math.pow((u - 0.5) / 0.5, 1.15),
    early: u => 1 - Math.pow(1 - u, 2.2),
  };
  const MARKET_SHAPE = {
    w: u => -0.065 * (bump(u, 0.28, 0.075) + 0.85 * bump(u, 0.72, 0.07)),
    bull: u => -0.025 * bump(u, 0.55, 0.06),
    covid: u => { const T = -0.44; if (u < 0.1) return 0; if (u < 0.24) return T * smooth((u - 0.1) / 0.14); if (u < 0.8) return T * (1 - smooth((u - 0.24) / 0.56)); return 0; },
    dip: u => -0.085 * bump(u, 0.22, 0.085),
    calm: u => -0.012 * Math.sin(u * Math.PI * 3),
  };
  // 결과 공개 구간: D = 전체 로그 등락. 반환값 = 시점 u(0..1)의 누적 로그 등락
  const POST_SHAPE = {
    trend: (u, D) => D * u,
    gap: (u, D, N) => u === 0 ? 0 : D * (0.55 + 0.45 * Math.max(0, (u * N - 1) / (N - 1))),
    fade: (u, D) => D * u + 0.042 * bump(u, 0.09, 0.11) * (u > 0 ? 1 : 0),
    dip: (u, D) => D * u - 0.03 * bump(u, 0.1, 0.1) * (u > 0 ? 1 : 0),
    surge: (u, D) => D * Math.pow(u, 1.7),
    flat: (u, D) => D * u,
  };

  /* ---------- 경로 → 일봉 ---------- */
  const STOCK_TICK = { round: roundTick, floor: floorTick, ceil: ceilTick };
  function buildCandles({ k, r, kind, dates, startPrice, endPrice, shape, noiseScale, sigma, beta, common, baseVol, newsDay, pins, spikes, tk = STOCK_TICK }) {
    const N = dates.length;
    const R = rng(hash(`${L.code}|${k}|${r}|${kind}`));
    const L0 = Math.log(startPrice);
    // 상관된 잡음: 시장 공통 요인 + 종목 고유 요인
    const sM = 0.008, sI = Math.sqrt(Math.max(1e-8, sigma * sigma - beta * beta * sM * sM));
    const X = [0];
    for (let t = 1; t <= N; t++) X.push(X[t - 1] + (beta * common[t] * sM + gauss(R) * sI) * noiseScale);
    // 브라운 브리지: pins(0..1) 시점에서는 잡음이 0 → 기사 속 숫자(예: 석 달 전 가격)와 끝점이 정확히 맞음
    const P = (pins || [0, 1]).map(u => Math.round(u * N));
    const noiseAt = t => { let i = 0; while (i < P.length - 2 && t > P[i + 1]) i++; const a = P[i], b = P[i + 1]; const w = b === a ? 0 : (t - a) / (b - a); return X[t] - (X[a] + (X[b] - X[a]) * w); };
    const path = [];
    for (let t = 0; t <= N; t++) path.push(L0 + shape(t / N) + noiseAt(t));
    const candles = [];
    let prevClose = startPrice;
    for (let t = 1; t <= N; t++) {
      const c = t === N ? endPrice : tk.round(Math.exp(path[t]));
      const move = Math.log(c / prevClose);
      let o;
      if (newsDay && t === 1) o = tk.round(prevClose * Math.exp(move * 0.72 + gauss(R) * sigma * 0.1));
      else o = tk.round(prevClose * Math.exp(gauss(R) * sigma * 0.28));
      const span = sigma * (0.38 + 0.25 * R());
      const h = tk.ceil(Math.max(o, c) * Math.exp(Math.abs(gauss(R)) * span));
      const l = tk.floor(Math.min(o, c) * Math.exp(-Math.abs(gauss(R)) * span));
      let v = baseVol * Math.exp(gauss(R) * 0.22) * (1 + 2.3 * Math.abs(move) / sigma);
      if (newsDay && t === 1) v *= 2.4; else if (newsDay && t === 2) v *= 1.5;
      if (spikes && spikes.includes(t)) v *= 2.6;
      candles.push({ d: dates[t - 1], o, h: Math.max(h, o, c), l: Math.min(l, o, c), c, v: Math.round(v) });
      prevClose = c;
    }
    return candles;
  }

  function commonFactor(r, kind, N) { const R = rng(hash(`${L.code}|market|${r}|${kind}`)); const f = [0]; for (let t = 1; t <= N; t++) f.push(gauss(R)); return f; }

  /* ---------- 캐시 ---------- */
  const cache = {};
  const dateCache = {};
  function dates(r) {
    if (!dateCache[r]) dateCache[r] = { pre: daysBefore(ROUNDS[r].day, PRE_DAYS), post: daysFrom(ROUNDS[r].day, POST_DAYS) };
    return dateCache[r];
  }
  function series(k, r) {
    const key = k + '|' + r; if (cache[key]) return cache[key];
    if (isProd(k)) return (cache[key] = prodSeries(k, r));
    const c = COMPANIES.find(x => x.k === k), st = STORY[r] || {}, ds = dates(r);
    const [prePct, preShape] = (st.pre && st.pre[k]) || [0, 'steady'];
    const mShape = MARKET_SHAPE[st.mkt] || (() => 0);
    const buy = price(k, r), sell = sellPrice(k, r);
    let preStart, preShapeFn, pins = [0, 1];
    if (preShape === 'late') {
      // pct = 최근 석 달(60거래일) 등락. 그 전 석 달은 ±5% 안에서 잔잔하게
      const mid = buy / (1 + prePct / 100);
      const early = (rng(hash(`${L.code}|${k}|${r}|early`))() * 2 - 1) * 5;
      preStart = roundTick(mid / (1 + early / 100));
      const a = Math.log(mid) - Math.log(preStart), b = Math.log(buy) - Math.log(mid);
      preShapeFn = u => (u <= 0.5 ? a * (u / 0.5) : a + b * Math.pow((u - 0.5) / 0.5, 1.12)) + c.beta * mShape(u);
      pins = [0, 0.5, 1];
    } else {
      preStart = roundTick(buy / (1 + prePct / 100));
      const Dpre = Math.log(buy) - Math.log(preStart), prof = PRE_PROFILE[preShape] || PRE_PROFILE.steady;
      preShapeFn = u => Dpre * prof(u) + c.beta * mShape(u);
    }
    const pre = buildCandles({
      k, r, kind: 'pre', dates: ds.pre, startPrice: preStart, endPrice: buy,
      shape: preShapeFn, noiseScale: NOISE.pre, sigma: c.vol, beta: c.beta, pins,
      common: commonFactor(r, 'pre', PRE_DAYS), baseVol: c.baseVol, newsDay: false,
    });
    const postKind = (st.post && st.post[k]) || 'trend';
    const Dpost = Math.log(sell) - Math.log(buy);
    const pshape = POST_SHAPE[postKind] || POST_SHAPE.trend;
    // 장중 돌발: 그날 급락했다가 rec일에 걸쳐 회복 (최종 종가는 그대로)
    const myShocks = (SHOCKS[r] || []).filter(x => x.ks === 'all' || x.ks.includes(k)).map(x => ({ day: x.day, rec: x.rec, amp: x.depth * (x.ks === 'all' ? c.beta : 1) }));
    const shockAt = t => myShocks.reduce((s, x) => t < x.day ? s : s + x.amp * Math.pow(Math.max(0, 1 - (t - x.day) / x.rec), 1.3), 0);
    const post = buildCandles({
      k, r, kind: 'post', dates: ds.post, startPrice: buy, endPrice: sell,
      shape: u => pshape(u, Dpost, POST_DAYS) + shockAt(Math.round(u * POST_DAYS)), noiseScale: NOISE.post * (postKind === 'flat' ? 0.7 : 1), sigma: c.vol, beta: c.beta,
      common: commonFactor(r, 'post', POST_DAYS), baseVol: c.baseVol, newsDay: postKind !== 'trend' && postKind !== 'flat' && postKind !== 'surge',
      spikes: myShocks.map(x => x.day),
    });
    return (cache[key] = { pre, post, preStart });
  }

  /* ---------- 종합지수 (시가총액 가중, 라운드 경계에서 연속) ---------- */
  const DIV = COMPANIES.reduce((s, c) => s + c.shares * price(c.k, 1), 0) / INDEX_BASE;
  const idxCache = {};
  function indexSeries(r, kind) {
    const key = r + kind; if (idxCache[key]) return idxCache[key];
    const ds = dates(r)[kind];
    const out = ds.map((d, i) => ({ d, c: COMPANIES.reduce((s, c) => s + c.shares * series(c.k, r)[kind][i].c, 0) / DIV }));
    return (idxCache[key] = out);
  }
  const indexAt = r => COMPANIES.reduce((s, c) => s + c.shares * price(c.k, r), 0) / DIV;   // r라운드 시작 시점

  /* ---------- ETF · 채권 · 레버리지 · 인버스 (중등·고등) ----------
     · 지수 ETF = 지수 × 10원. 레버리지(2배)·인버스(-1배) = '하루' 지수 등락 × 배수를 매일 곱함 → 변동성 끌림이 실제처럼 생김
     · 채권 ETF = 라운드 수익률 L.BOND(금리 뉴스에 맞춤). 가격 단위는 ETF 호가 5원 */
  const PRODUCT_KEYS = (L.products || []).filter(k => typeof productOf === 'function' && productOf(k));
  const isProd = k => PRODUCT_KEYS.includes(k);
  const ETF_TICK = { round: p => Math.max(5, Math.round(p / 5) * 5), floor: p => Math.max(5, Math.floor(p / 5) * 5), ceil: p => Math.ceil(p / 5) * 5 };
  const MULT = { etf: 1, lev: 2, inv: -1 };
  /* 지수 일별 경로 [시작값, 1일째 종가, …]: pre는 6개월 전 시작가부터, post는 라운드 시작 지수부터 */
  function idxPath(r, kind) {
    const start = kind === 'post' ? indexAt(r) : COMPANIES.reduce((a, c) => a + c.shares * series(c.k, r).preStart, 0) / DIV;
    return [start, ...indexSeries(r, kind).map(x => x.c)];
  }
  /* 하루 등락의 m배를 매일 곱해 간 상대 경로 (시작 = 1) */
  function multPath(path, m) { const out = [1]; for (let t = 1; t < path.length; t++) out.push(out[t - 1] * (1 + m * (path[t] / path[t - 1] - 1))); return out; }
  function prodPrices(k) {
    const P = isProd(k) && productOf(k); if (!P) throw new Error('알 수 없는 종목: ' + k);
    const a = [null, P.start];
    for (let r = 1; r <= NROUNDS; r++) {
      let next;
      if (k === 'bond') next = a[r] * (1 + ((L.BOND || {})[r] || 0) / 100);
      else if (k === 'etf') next = P.start * indexAt(r + 1) / INDEX_BASE;
      else { const mp = multPath(idxPath(r, 'post'), MULT[k]); next = a[r] * mp[mp.length - 1]; }
      a.push(ETF_TICK.round(next));
    }
    return (PRICE[k] = a);
  }
  const PROD_SIGMA = { etf: 0.009, lev: 0.018, inv: 0.009, bond: 0.0011 };
  const PROD_VOL = { etf: 2.4e6, lev: 9e6, inv: 5.5e6, bond: 1.6e5 };
  function prodSeries(k, r) {
    const ds = dates(r), buy = price(k, r), sell = sellPrice(k, r), sigma = PROD_SIGMA[k], baseVol = PROD_VOL[k];
    const base = { k, r, sigma, beta: 0, baseVol, tk: ETF_TICK };
    if (k === 'bond') {
      // 이자가 쌓이는 완만한 흐름 + 아주 작은 흔들림. 금리가 크게 바뀐 라운드는 발표 다음 날 한 번에 움직임
      const prePct = (L.BOND_PRE || {})[r] || 0.5, preStart = ETF_TICK.round(buy / (1 + prePct / 100));
      const Dpre = Math.log(buy / preStart), Dpost = Math.log(sell / buy);
      const jump = Math.abs((L.BOND || {})[r] || 0) >= 1;
      const pre = buildCandles({ ...base, kind: 'pre', dates: ds.pre, startPrice: preStart, endPrice: buy, shape: u => Dpre * u, noiseScale: 1, common: commonFactor(r, 'pre', PRE_DAYS), newsDay: false });
      const post = buildCandles({ ...base, kind: 'post', dates: ds.post, startPrice: buy, endPrice: sell, shape: u => (jump ? POST_SHAPE.gap : POST_SHAPE.trend)(u, Dpost, POST_DAYS), noiseScale: 0.8, common: commonFactor(r, 'post', POST_DAYS), newsDay: jump });
      return { pre, post, preStart };
    }
    const mk = (kind, start, end, N) => {
      const mp = multPath(idxPath(r, kind), MULT[k]);
      const s0 = start != null ? start : ETF_TICK.round(end / mp[N]);
      return buildCandles({ ...base, kind, dates: ds[kind], startPrice: s0, endPrice: end, shape: u => Math.log(mp[Math.round(u * N)]), noiseScale: 0, common: commonFactor(r, kind, N), newsDay: false });
    };
    const pre = mk('pre', null, buy, PRE_DAYS), post = mk('post', buy, sell, POST_DAYS);
    return { pre, post, preStart: ETF_TICK.round(buy / multPath(idxPath(r, 'pre'), MULT[k])[PRE_DAYS]) };
  }
  /* 결과표의 '이유' (상품은 기사 대신 계산으로 설명) */
  function productWhy(k, r) {
    const f = x => (x >= 0 ? '+' : '') + x.toFixed(2) + '%';
    const ir = (indexAt(r + 1) / indexAt(r) - 1) * 100, pr = retPct(k, r);
    if (k === 'bond') return (L.BOND_WHY || {})[r] || '';
    if (k === 'etf') return `회사 10곳을 시가총액만큼 담고 있어 KITC 지수(${f(ir)})와 거의 똑같이 움직였어요.`;
    const target = MULT[k] * ir, head = k === 'lev' ? `지수가 ${f(ir)} 움직이는 동안 매일 등락의 2배를 따라가 ${f(pr)}가 됐어요.` : `매일 지수와 반대로 움직여, 지수가 ${f(ir)}일 때 ${f(pr)}가 됐어요.`;
    const m = k === 'lev' ? '2배' : '-1배';
    if (pr - target >= 0.3) return head + ` 매일 새로 ${m}를 적용하기 때문에, 한쪽으로 꾸준히 움직인 달에는 딱 ${m}(${f(target)})보다 결과가 좋아요(복리 효과).`;
    if (target - pr >= 0.3) return head + ` 매일 새로 ${m}를 적용하기 때문에, 오르내림이 반복된 달에는 딱 ${m}(${f(target)})보다 결과가 나빠요(변동성 끌림).`;
    return head;
  }

  /* ---------- 편의 함수 ---------- */
  function dayChange(k, r) { // r라운드 시작 시점 '전일 대비'
    const pre = series(k, r).pre; const a = pre[pre.length - 2].c, b = pre[pre.length - 1].c;
    return { diff: b - a, pct: (b / a - 1) * 100 };
  }
  function rangeOf(candles) { let hi = -Infinity, lo = Infinity; candles.forEach(x => { if (x.h > hi) hi = x.h; if (x.l < lo) lo = x.l; }); return { hi, lo }; }
  function chunk(k, r, kind) { return series(k, r)[kind]; }
  /* 지난 라운드까지 공개된 전체 일봉 (라운드 사이 공백은 gap 표시) */
  function history(k, uptoRound, includePostOfLast) {
    const out = [];
    for (let rr = 1; rr <= uptoRound; rr++) {
      const s = series(k, rr);
      if (rr > 1) out.push({ gap: true, label: ROUNDS[rr].label });
      s.pre.forEach(x => out.push(x));
      if (rr < uptoRound || includePostOfLast) s.post.forEach(x => out.push(x));
    }
    return out;
  }
  const mcap = (k, r) => { const c = COMPANIES.find(x => x.k === k) || productOf(k); return c.shares * price(k, r); };
  const roundTickOf = (k, p) => isProd(k) ? ETF_TICK.round(p) : roundTick(p);
  const fmtDate = s => s.replace(/-/g, '.');

  /* 장중 돌발 상황: 리플레이 배너용 */
  const shocks = r => (SHOCKS[r] || []).map(x => ({ ...x, keys: x.ks === 'all' ? COMPANIES.map(c => c.k) : x.ks }));
  return {
    level: L.code, PRE_DAYS, POST_DAYS, tickSize, roundTick, roundTickOf, price, sellPrice, retPct, shocks,
    products: PRODUCT_KEYS, isProduct: isProd, why: productWhy,
    pre: (k, r) => chunk(k, r, 'pre'), post: (k, r) => chunk(k, r, 'post'), history,
    dates, dayChange, rangeOf, mcap, fmtDate,
    index: { pre: r => indexSeries(r, 'pre'), post: r => indexSeries(r, 'post'), at: indexAt },
  };
}
