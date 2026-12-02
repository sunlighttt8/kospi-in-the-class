/* =============================================================================
   코스피 인 더 클래스 — 차트 (캔버스)
   · 라인/캔들/거래량/이동평균, 손가락·마우스 십자선과 수치 표시
   · 리플레이: 하루 캔들이 시가→고가/저가→종가로 자라는 '장중' 애니메이션
   · 색은 CSS 변수에서 읽어 라이트/다크 모두 대응. 상승=빨강, 하락=파랑.
   ============================================================================= */
const CHARTS = (() => {
  const cssVar = (name, el) => getComputedStyle(el || document.body).getPropertyValue(name).trim();
  function theme(el) {
    return {
      up: cssVar('--up', el), down: cssVar('--down', el), ink: cssVar('--ink', el), ink2: cssVar('--ink-2', el), ink3: cssVar('--ink-3', el),
      line: cssVar('--line', el), surface: cssVar('--surface', el), surface2: cssVar('--surface-2', el), accent: cssVar('--accent', el),
      font: cssVar('--fs', el) || 'sans-serif',
    };
  }
  function setup(canvas, fixedH) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(10, canvas.clientWidth || (canvas.parentNode && canvas.parentNode.clientWidth) || 300);
    const h = Math.max(10, fixedH || canvas.clientHeight || 120);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  function alpha(color, a) {
    if (!color) return `rgba(0,0,0,${a})`;
    if (color.startsWith('#')) { let c = color.slice(1); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
    if (color.startsWith('rgb(')) return color.replace('rgb(', 'rgba(').replace(')', `,${a})`);
    return color;
  }
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const fmtCompact = n => { const a = Math.abs(n); if (a >= 1e12) return (n / 1e12).toFixed(a >= 1e13 ? 0 : 1).replace(/\.0$/, '') + '조'; if (a >= 1e8) return fmt(Number((n / 1e8).toFixed(a >= 1e9 ? 0 : 1))) + '억'; if (a >= 1e4) return (n / 1e4).toFixed(a >= 1e5 ? 0 : 1) + '만'; return fmt(n); };
  function niceTicks(min, max, count = 4) {
    const span = max - min || Math.abs(max) || 1;
    const raw = span / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
    const out = []; for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(v);
    return out;
  }
  const dateLabel = (d, yearless) => { if (!d) return ''; const [y, m, dd] = d.split('-'); return yearless ? `${+m}.${+dd}` : `${y.slice(2)}.${m}.${dd}`; };

  /* ---------- 장중 가격 (리플레이) ---------- */
  function microPrice(c, f) {
    f = Math.max(0, Math.min(1, f));
    const upDay = c.c >= c.o, p1 = upDay ? c.l : c.h, p2 = upDay ? c.h : c.l;
    let p;
    if (f < 0.3) p = c.o + (p1 - c.o) * (f / 0.3);
    else if (f < 0.75) p = p1 + (p2 - p1) * ((f - 0.3) / 0.45);
    else p = p2 + (c.c - p2) * ((f - 0.75) / 0.25);
    const wig = Math.sin(f * Math.PI * 7) * (c.h - c.l) * 0.06 * (f < 0.97 ? 1 : 0);
    return Math.min(c.h, Math.max(c.l, p + wig));
  }
  function formingCandle(c, f) {
    const p = microPrice(c, f);
    const upDay = c.c >= c.o, p1 = upDay ? c.l : c.h, p2 = upDay ? c.h : c.l;
    const pts = [c.o, p]; if (f >= 0.3) pts.push(p1); if (f >= 0.75) pts.push(p2);
    return { d: c.d, o: c.o, c: p, h: Math.max(...pts), l: Math.min(...pts), v: c.v * f };
  }

  /* ---------- 스파크라인 ---------- */
  function spark(canvas, values, opts = {}) {
    const { ctx, w, h } = setup(canvas, opts.h);
    if (!values || values.length < 2) return;
    const T = theme(canvas);
    const base = opts.base != null ? opts.base : values[0];
    const last = values[values.length - 1];
    const col = opts.neutral ? T.ink2 : (opts.color || (last > base ? T.up : last < base ? T.down : T.ink3));
    const dotCol = opts.dot != null ? (opts.dot > 0 ? T.up : opts.dot < 0 ? T.down : T.ink3) : col;
    let min = Math.min(...values, base), max = Math.max(...values, base); if (max === min) { max += 1; min -= 1; }
    // 세로 폭을 최소 minRange(기준값 대비 비율)로: 채권처럼 잔잔한 값이 주식만큼 출렁여 보이지 않게
    const need = Math.abs(base) * (opts.minRange != null ? opts.minRange : 0.04);
    if (max - min < need) { const mid = (max + min) / 2; min = mid - need / 2; max = mid + need / 2; }
    const pad = 3, X = i => pad + (w - pad * 2) * i / (values.length - 1), Y = v => pad + (h - pad * 2) * (1 - (v - min) / (max - min));
    if (opts.baseline !== false) { ctx.strokeStyle = alpha(T.ink3, .35); ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(pad, Y(base)); ctx.lineTo(w - pad, Y(base)); ctx.stroke(); ctx.setLineDash([]); }
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha(col, opts.neutral ? .08 : .16)); g.addColorStop(1, alpha(col, 0));
    ctx.beginPath(); values.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.lineTo(X(values.length - 1), h); ctx.lineTo(X(0), h); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); values.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.strokeStyle = col; ctx.lineWidth = opts.lw || 1.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(X(values.length - 1), Y(last), 3, 0, Math.PI * 2); ctx.fillStyle = dotCol; ctx.fill();
  }

  /* ---------- 종목 차트 (라인/캔들 + 거래량 + 십자선) ---------- */
  function price(canvas, data, opts = {}) {
    const state = { hover: null, data, opts };
    const H = opts.h || 260;
    function draw() {
      const { ctx, w, h } = setup(canvas, H);
      const T = theme(canvas), d = state.data, n = d.length;
      if (!n) return;
      const mode = state.opts.mode || 'line';
      const right = 58, top = 22, volH = mode === 'candle' ? Math.round(h * 0.18) : 0, bottom = 20 + volH;
      const pw = w - right - 6, ph = h - top - bottom;
      let min = Infinity, max = -Infinity;
      d.forEach(x => { if (x.gap) return; const lo = mode === 'candle' ? x.l : x.c, hi = mode === 'candle' ? x.h : x.c; if (lo < min) min = lo; if (hi > max) max = hi; });
      if (state.opts.ref) { min = Math.min(min, state.opts.ref); max = Math.max(max, state.opts.ref); }
      const padv = (max - min) * 0.08 || max * 0.02; min -= padv; max += padv;
      const step = pw / Math.max(1, n), X = i => 6 + step * (i + 0.5), Y = v => top + ph * (1 - (v - min) / (max - min));
      // 격자 + 가격 눈금
      ctx.font = `600 11px ${T.font}`; ctx.textBaseline = 'middle'; ctx.fillStyle = T.ink3; ctx.strokeStyle = T.line; ctx.lineWidth = 1;
      niceTicks(min, max, 4).forEach(v => { const y = Math.round(Y(v)) + .5; ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(6 + pw, y); ctx.stroke(); ctx.textAlign = 'left'; ctx.fillText(fmt(v), 6 + pw + 6, y); });
      // 날짜 눈금
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const idxs = []; const every = Math.max(1, Math.round(n / 4)); for (let i = Math.floor(every / 2); i < n; i += every) idxs.push(i);
      idxs.forEach(i => { const x = d[i]; if (x && !x.gap) ctx.fillText(dateLabel(x.d, state.opts.yearless), X(i), h - 5); });
      // 라운드 경계(시간 건너뜀)
      d.forEach((x, i) => { if (!x.gap) return; ctx.strokeStyle = alpha(T.ink3, .5); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(i), top); ctx.lineTo(X(i), top + ph); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = T.ink3; ctx.font = `700 10px ${T.font}`; ctx.fillText(x.label || '', X(i), top - 8); });
      // 기준선(매수가 등)
      if (state.opts.ref) {
        const y = Y(state.opts.ref); ctx.strokeStyle = alpha(T.ink2, .6); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(6 + pw, y); ctx.stroke(); ctx.setLineDash([]);
        if (state.opts.refLabel) { ctx.font = `700 10.5px ${T.font}`; ctx.fillStyle = T.ink2; ctx.textAlign = 'left'; ctx.fillText(state.opts.refLabel, 10, y - 5); }
      }
      const first = d.find(x => !x.gap), last = [...d].reverse().find(x => !x.gap);
      const dirCol = last.c > (state.opts.ref || first.c) ? T.up : last.c < (state.opts.ref || first.c) ? T.down : T.ink3;
      if (mode === 'line') {
        const segs = []; let cur = [];
        d.forEach((x, i) => { if (x.gap) { if (cur.length) segs.push(cur); cur = []; } else cur.push([X(i), Y(x.c)]); }); if (cur.length) segs.push(cur);
        const g = ctx.createLinearGradient(0, top, 0, top + ph); g.addColorStop(0, alpha(dirCol, .14)); g.addColorStop(1, alpha(dirCol, 0));
        segs.forEach(s => {
          ctx.beginPath(); s.forEach(([x, y], j) => j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineTo(s[s.length - 1][0], top + ph); ctx.lineTo(s[0][0], top + ph); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
          ctx.beginPath(); s.forEach(([x, y], j) => j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = dirCol; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
        });
      } else {
        const bw = Math.max(1.5, Math.min(9, step * 0.68));
        const vmax = Math.max(...d.filter(x => !x.gap).map(x => x.v));
        d.forEach((x, i) => {
          if (x.gap) return; const up = x.c >= x.o, col = up ? T.up : T.down, cx = X(i);
          ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(cx) + .5, Y(x.h)); ctx.lineTo(Math.round(cx) + .5, Y(x.l)); ctx.stroke();
          const y1 = Y(Math.max(x.o, x.c)), y2 = Y(Math.min(x.o, x.c)); ctx.fillStyle = col; ctx.fillRect(cx - bw / 2, y1, bw, Math.max(1, y2 - y1));
          const vh = (volH - 6) * (x.v / vmax); ctx.fillStyle = alpha(col, .42); ctx.fillRect(cx - bw / 2, h - 20 - vh, bw, vh);
        });
        // 이동평균선
        [[5, T.accent], [20, T.ink3]].forEach(([p, col]) => {
          ctx.beginPath(); let started = false, buf = [];
          d.forEach((x, i) => { if (x.gap) { buf = []; started = false; return; } buf.push(x.c); if (buf.length > p) buf.shift(); if (buf.length === p) { const m = buf.reduce((a, b) => a + b, 0) / p; if (!started) { ctx.moveTo(X(i), Y(m)); started = true; } else ctx.lineTo(X(i), Y(m)); } });
          ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.stroke();
        });
        ctx.font = `700 10.5px ${T.font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        [['이동평균 5일', T.accent, 8], ['20일', T.ink3, 92]].forEach(([t, col, x]) => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 9); ctx.lineTo(x + 12, 9); ctx.stroke(); ctx.fillStyle = T.ink2; ctx.fillText(t, x + 16, 9.5); });
      }
      // 현재가 라벨
      const ly = Y(last.c); ctx.fillStyle = state.opts.lastDir != null ? (state.opts.lastDir > 0 ? T.up : state.opts.lastDir < 0 ? T.down : T.ink3) : dirCol; const lab = fmt(last.c); ctx.font = `800 11px ${T.font}`;
      const tw = ctx.measureText(lab).width + 10; ctx.fillRect(6 + pw + 2, ly - 9, Math.min(right - 2, tw), 18); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 6 + pw + 7, ly + .5);
      // 십자선 + 수치
      if (state.hover != null && d[state.hover] && !d[state.hover].gap) {
        const i = state.hover, x = d[i], cx = X(i), cy = Y(x.c);
        ctx.strokeStyle = alpha(T.ink, .55); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(cx) + .5, top); ctx.lineTo(Math.round(cx) + .5, h - 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6, Math.round(cy) + .5); ctx.lineTo(6 + pw, Math.round(cy) + .5); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fillStyle = T.surface; ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fillStyle = x.c >= x.o ? T.up : T.down; ctx.fill();
        const prev = d[i - 1] && !d[i - 1].gap ? d[i - 1].c : x.o, chg = (x.c / prev - 1) * 100;
        const lines = mode === 'candle'
          ? [[`${fmt(x.c)}원`, `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`], [`시 ${fmt(x.o)}  고 ${fmt(x.h)}  저 ${fmt(x.l)}`, ''], [`거래량 ${fmtCompact(x.v)}주`, dateLabel(x.d, state.opts.yearless)]]
          : [[`${fmt(x.c)}원`, `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`], [dateLabel(x.d, state.opts.yearless), `거래량 ${fmtCompact(x.v)}`]];
        ctx.font = `800 13px ${T.font}`; const bw = Math.max(150, ...lines.map(l => ctx.measureText(l[0] + '   ' + l[1]).width + 20));
        const bh = lines.length * 18 + 10, by = top + 4;
        let bx = cx + 12 + bw > w - right ? cx - 12 - bw : cx + 12; bx = Math.max(4, Math.min(w - right - bw, bx));
        ctx.fillStyle = alpha(T.surface, .96); ctx.strokeStyle = T.line; ctx.lineWidth = 1; roundRect(ctx, bx, by, bw, bh, 9); ctx.fill(); ctx.stroke();
        lines.forEach((l, j) => {
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = j === 0 ? `800 13px ${T.font}` : `600 11.5px ${T.font}`; ctx.fillStyle = j === 0 ? T.ink : T.ink2; ctx.fillText(l[0], bx + 10, by + 14 + j * 18);
          if (l[1]) { ctx.textAlign = 'right'; ctx.fillStyle = j === 0 ? (chg >= 0 ? T.up : T.down) : T.ink3; ctx.fillText(l[1], bx + bw - 10, by + 14 + j * 18); }
        });
      }
      state.X = X; state.step = step; state.n = n;
    }
    function pick(ev) {
      const r = canvas.getBoundingClientRect(); const x = ev.clientX - r.left;
      if (!state.step) return; let i = Math.round((x - 6) / state.step - 0.5); i = Math.max(0, Math.min(state.n - 1, i));
      if (state.data[i] && state.data[i].gap) i = Math.max(0, i - 1);
      if (state.hover !== i) { state.hover = i; draw(); }
    }
    const onMove = e => pick(e), onLeave = () => { state.hover = null; draw(); };
    canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onMove); canvas.addEventListener('pointerleave', onLeave);
    canvas.setAttribute('role', 'img');
    draw();
    return {
      update(data, opts) { if (data) state.data = data; if (opts) state.opts = { ...state.opts, ...opts }; state.hover = null; draw(); },
      redraw: draw,
      destroy() { canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onMove); canvas.removeEventListener('pointerleave', onLeave); },
    };
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* ---------- 리플레이 프레임: 직전 구간(회색) + 진행 중 구간(색) ---------- */
  // pre: 일봉 배열(과거), post: 일봉 배열(리플레이 대상), t: 0..post.length (소수 = 장중)
  function replayFrame(canvas, pre, post, t, opts = {}) {
    const { ctx, w, h } = setup(canvas, opts.h);
    const T = theme(canvas);
    const N = post.length, full = Math.floor(t), f = t - full;
    const shown = post.slice(0, Math.min(full, N)).map(x => ({ ...x }));
    if (full < N && f > 0) shown.push(formingCandle(post[full], f));
    const all = [...pre, ...post];
    let min = Math.min(...all.map(x => opts.candle ? x.l : x.c)), max = Math.max(...all.map(x => opts.candle ? x.h : x.c));
    const pad = (max - min) * 0.1 || 1; min -= pad; max += pad;
    const total = pre.length + N, padX = 4, step = (w - padX * 2) / total;
    const X = i => padX + step * (i + 0.5), Y = v => 4 + (h - 8) * (1 - (v - min) / (max - min));
    const base = opts.base != null ? opts.base : (pre.length ? pre[pre.length - 1].c : post[0].o);
    const cur = shown.length ? shown[shown.length - 1].c : base;
    const col = cur > base ? T.up : cur < base ? T.down : T.ink3;
    // 기준선
    ctx.strokeStyle = alpha(T.ink3, .45); ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(padX, Y(base)); ctx.lineTo(w - padX, Y(base)); ctx.stroke(); ctx.setLineDash([]);
    if (pre.length) { const xs = X(pre.length - 0.5); ctx.strokeStyle = alpha(T.ink3, .35); ctx.beginPath(); ctx.moveTo(xs, 2); ctx.lineTo(xs, h - 2); ctx.stroke(); }
    // 과거 구간
    ctx.beginPath(); pre.forEach((x, i) => i ? ctx.lineTo(X(i), Y(x.c)) : ctx.moveTo(X(i), Y(x.c))); ctx.strokeStyle = alpha(T.ink3, .75); ctx.lineWidth = 1.4; ctx.stroke();
    if (!shown.length) return { price: base };
    if (opts.candle) {
      const bw = Math.max(1.5, Math.min(10, step * 0.7));
      shown.forEach((x, i) => { const up = x.c >= x.o, c2 = up ? T.up : T.down, cx = X(pre.length + i); ctx.strokeStyle = c2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, Y(x.h)); ctx.lineTo(cx, Y(x.l)); ctx.stroke(); const y1 = Y(Math.max(x.o, x.c)), y2 = Y(Math.min(x.o, x.c)); ctx.fillStyle = c2; ctx.fillRect(cx - bw / 2, y1, bw, Math.max(1, y2 - y1)); });
    } else {
      const pts = [[X(pre.length - 1), Y(base)], ...shown.map((x, i) => [X(pre.length + i - (i === shown.length - 1 && f > 0 && full < N ? 1 - f : 0)), Y(x.c)])];
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha(col, .2)); g.addColorStop(1, alpha(col, 0));
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineTo(pts[pts.length - 1][0], h); ctx.lineTo(pts[0][0], h); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = col; ctx.lineWidth = opts.lw || 2; ctx.lineJoin = 'round'; ctx.stroke();
      const [lx, ly] = pts[pts.length - 1];
      if (t < N) { ctx.beginPath(); ctx.arc(lx, ly, 6 + Math.sin(performance.now() / 120) * 1.5, 0, Math.PI * 2); ctx.fillStyle = alpha(col, .22); ctx.fill(); }
      ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    }
    return { price: cur };
  }

  /* ---------- 값 하나짜리 진행 라인(지수·내 자산) ---------- */
  function lineFrame(canvas, values, t, opts = {}) {
    const { ctx, w, h } = setup(canvas, opts.h);
    const T = theme(canvas);
    const N = values.length - 1, full = Math.floor(t), f = t - full;
    const base = opts.base != null ? opts.base : values[0];
    let min = Math.min(...values, base), max = Math.max(...values, base); const pad = (max - min) * 0.12 || Math.abs(max) * 0.01 || 1; min -= pad; max += pad;
    const left = opts.axis ? 4 : 4, right = opts.axis ? 64 : 4;
    const X = i => left + (w - left - right) * i / N, Y = v => 6 + (h - 24) * (1 - (v - min) / (max - min));
    if (opts.axis) {
      ctx.font = `600 11px ${T.font}`; ctx.fillStyle = T.ink3; ctx.textBaseline = 'middle'; ctx.strokeStyle = T.line; ctx.lineWidth = 1;
      niceTicks(min, max, 3).forEach(v => { const y = Math.round(Y(v)) + .5; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(w - right, y); ctx.stroke(); ctx.textAlign = 'left'; ctx.fillText(opts.fmtAxis ? opts.fmtAxis(v) : fmt(v), w - right + 6, y); });
    }
    if (opts.labels) { ctx.font = `600 11px ${T.font}`; ctx.fillStyle = T.ink3; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; opts.labels.forEach(([i, s]) => ctx.fillText(s, Math.min(w - right - 14, Math.max(left + 14, X(i))), h - 4)); }
    ctx.strokeStyle = alpha(T.ink3, .5); ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(left, Y(base)); ctx.lineTo(w - right, Y(base)); ctx.stroke(); ctx.setLineDash([]);
    const pts = []; for (let i = 0; i <= Math.min(full, N); i++) pts.push([X(i), Y(values[i])]);
    let cur = values[Math.min(full, N)];
    if (full < N && f > 0) { cur = opts.valueAt ? opts.valueAt(t) : values[full] + (values[full + 1] - values[full]) * (opts.ease ? opts.ease(f) : f); pts.push([X(full + f), Y(cur)]); }
    const col = opts.color || (cur > base ? T.up : cur < base ? T.down : T.ink3);
    if (pts.length > 1) {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha(col, .18)); g.addColorStop(1, alpha(col, 0));
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineTo(pts[pts.length - 1][0], h - 18); ctx.lineTo(pts[0][0], h - 18); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = col; ctx.lineWidth = opts.lw || 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    }
    const [lx, ly] = pts[pts.length - 1] || [X(0), Y(base)];
    if (t < N) { ctx.beginPath(); ctx.arc(lx, ly, 8 + Math.sin(performance.now() / 130) * 2, 0, Math.PI * 2); ctx.fillStyle = alpha(col, .2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = T.surface; ctx.stroke();
    if (opts.points) opts.points.forEach(i => { if (i > t) return; ctx.beginPath(); ctx.arc(X(i), Y(values[i]), 4, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = T.surface; ctx.stroke(); });
    return { value: cur };
  }

  return { theme, setup, alpha, spark, price, replayFrame, lineFrame, microPrice, formingCandle, dateLabel, fmtCompact };
})();
