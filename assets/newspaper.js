/* =============================================================================
   코스피 인 더 클래스 — 코스피일보 (신문 스크랩 · 1면 · 인포그래픽 · 속보)
   · 학생 폰: 오려 붙인 스크랩북 (들쭉날쭉한 가위 자국, 테이프, 종이 그림자)
   · 진행자 화면: 경제신문 1면 지면
   · 인포그래픽은 기사에 나온 숫자만 그립니다 (주가 정답과 무관)
   ============================================================================= */
const PAPER = (() => {
  const INK = '#1D1913', INK2 = '#5A4F40', SPOT = '#8B5E1A', RULE = '#2A241B';
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function seeded(seed) { let a = 0; for (let i = 0; i < seed.length; i++) a = (Math.imul(a ^ seed.charCodeAt(i), 2654435761) >>> 0); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* 가위로 오린 테두리 (위·아래는 들쭉날쭉, 양옆은 살짝 비뚤게) */
  function clipPath(seed) {
    const R = seeded(seed), pts = [];
    const n = 14;
    for (let i = 0; i <= n; i++) pts.push(`${(i / n * 100).toFixed(2)}% ${(R() * 6).toFixed(1)}px`);
    pts.push(`calc(100% - ${(R() * 3).toFixed(1)}px) 35%`, `calc(100% - ${(R() * 3).toFixed(1)}px) 70%`);
    for (let i = n; i >= 0; i--) pts.push(`${(i / n * 100).toFixed(2)}% calc(100% - ${(R() * 6).toFixed(1)}px)`);
    pts.push(`${(R() * 3).toFixed(1)}px 66%`, `${(R() * 3).toFixed(1)}px 30%`);
    return `polygon(${pts.join(',')})`;
  }
  function dateText(L, r, withWeek = true) {
    const d = new Date(L.ROUNDS[r].day + 'T00:00:00Z');
    const s = (L.yearless ? '' : d.getUTCFullYear() + '년 ') + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일';
    return withWeek ? s + ' ' + WEEK[d.getUTCDay()] + '요일' : s;
  }
  /* 본문 속 기업 이름 → 누르면 종목 상세 */
  function linkify(text, interactive) {
    let html = esc(text);
    if (!interactive) return html;
    COMPANIES.forEach(c => { html = html.split(c.name).join(`<button class="co-link" data-act="stock" data-arg="${c.k}">${c.name}</button>`); });
    return html;
  }
  /* ---------- 인포그래픽 (흑백 + 별색 1개) ---------- */
  function gfx(g) {
    if (!g) return '';
    const W = 320, H = 132, padL = 8, padR = 8, top = 18, bot = 22;
    const vals = g.pts.map(p => p[1]); const n = vals.length;
    const f = v => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('ko-KR') : (Math.round(v * 100) / 100).toString());
    const font = `font-family:'Pretendard Variable',Pretendard,sans-serif`;
    let body = '';
    if (g.kind === 'pair') {
      const max = Math.max(...vals.map(Math.abs)) || 1, bh = 26;
      g.pts.forEach(([lab, v], i) => {
        const y = top + 8 + i * (bh + 18), w = (W - 110) * Math.abs(v) / max;
        body += `<text x="${padL}" y="${y + bh / 2 + 4}" style="${font};font-size:12px;font-weight:700" fill="${INK}">${esc(lab)}</text>`;
        body += `<rect x="86" y="${y}" width="${w.toFixed(1)}" height="${bh}" fill="${i === n - 1 ? SPOT : INK}" opacity="${i === n - 1 ? 1 : .82}"/>`;
        body += `<text x="${(86 + w + 6).toFixed(1)}" y="${y + bh / 2 + 5}" style="${font};font-size:13px;font-weight:800" fill="${INK}">${f(v)}</text>`;
      });
    } else {
      let min = Math.min(...vals, g.kind === 'bar' ? 0 : Infinity), max = Math.max(...vals, g.kind === 'bar' ? 0 : -Infinity);
      if (g.kind !== 'bar') { const p = (max - min) * 0.25 || 1; min -= p; max += p * 0.6; }
      const plotH = H - top - bot, X = i => padL + 14 + (W - padL - padR - 28) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => top + plotH * (1 - (v - min) / (max - min || 1));
      body += `<line x1="${padL}" x2="${W - padR}" y1="${Y(g.kind === 'bar' ? 0 : min).toFixed(1)}" y2="${Y(g.kind === 'bar' ? 0 : min).toFixed(1)}" stroke="${RULE}" stroke-width="1"/>`;
      if (g.kind === 'bar') {
        const bw = Math.min(30, (W - 40) / n * 0.55);
        g.pts.forEach(([lab, v], i) => {
          const x = X(i), y0 = Y(0), y1 = Y(v), last = i === n - 1;
          body += `<rect x="${(x - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" fill="${last ? SPOT : INK}" opacity="${last ? 1 : .8}"/>`;
          body += `<text x="${x.toFixed(1)}" y="${(v >= 0 ? y1 - 5 : y1 + 13).toFixed(1)}" text-anchor="middle" style="${font};font-size:11.5px;font-weight:800" fill="${INK}">${f(v)}</text>`;
          body += `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" style="${font};font-size:11px;font-weight:600" fill="${INK2}">${esc(lab)}</text>`;
        });
      } else {
        let d = '';
        g.pts.forEach(([, v], i) => {
          if (g.kind === 'step' && i > 0) d += ` L${X(i).toFixed(1)} ${Y(vals[i - 1]).toFixed(1)}`;
          d += `${i ? ' L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
        });
        body += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
        g.pts.forEach(([lab, v], i) => {
          const last = i === n - 1, first = i === 0;
          body += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${last ? 4.5 : 3}" fill="${last ? SPOT : INK}" stroke="#EFE7D6" stroke-width="1.5"/>`;
          if (first || last || g.kind === 'step') body += `<text x="${X(i).toFixed(1)}" y="${(Y(v) - 8).toFixed(1)}" text-anchor="middle" style="${font};font-size:${last ? 13 : 11}px;font-weight:800" fill="${last ? SPOT : INK}">${f(v)}</text>`;
          body += `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" style="${font};font-size:11px;font-weight:600" fill="${INK2}">${esc(lab)}</text>`;
        });
      }
    }
    return `<figure class="gfx"><figcaption class="gt"><span>${esc(g.title)}</span><small>단위: ${esc(g.unit)}</small></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.title)} 그래프">${body}</svg>
      <div class="np-src"><span>자료=${esc(g.src)}</span><span>그래픽=코스피일보</span></div></figure>`;
  }
  /* ---------- 스크랩 한 조각 ---------- */
  function clipping(L, r, item, i, opts = {}) {
    const seed = `${L.code}${r}-${i}`, R = seeded(seed);
    const rot = opts.flat ? 0 : ((R() - 0.5) * 1.3).toFixed(2), dx = opts.flat ? 0 : ((R() - 0.5) * 6).toFixed(1);
    const tape = R() > 0.5 ? 'tl' : 'tr';
    return `<div class="clip-wrap" style="transform:rotate(${rot}deg) translateX(${dx}px)">
      <span class="tape ${tape}"></span>
      <article class="clip paper ${item.breaking ? 'breaking' : ''}" style="clip-path:${clipPath(seed)}">
        ${item.breaking ? '<span class="stamp">속 보</span>' : ''}
        <div class="clip-meta"><span>코스피일보 · ${esc(item.breaking ? '호외' : (item.page || ''))}</span><span>${dateText(L, r)}</span></div>
        <span class="np-kicker">${esc(item.breaking ? '속보' : item.sec)}</span>
        <h3 class="np-hd">${esc(item.hd)}</h3>
        ${item.sub ? `<p class="np-sub">${esc(item.sub)}</p>` : ''}
        <div class="np-bd"><p>${linkify(item.bd, opts.interactive)}</p></div>
        ${gfx(item.gfx)}
        <div class="np-by">${esc(item.by ? item.by + ' 기자' : '코스피일보 속보팀')}</div>
      </article></div>`;
  }
  function termsClip(L, r, opts = {}) {
    const t = (L.NEWS[r].terms || []); if (!t.length) return '';
    const seed = `${L.code}${r}-terms`;
    return `<div class="clip-wrap" style="transform:rotate(-.5deg)"><span class="tape tr"></span>
      <article class="clip paper terms-clip" style="clip-path:${clipPath(seed)}">
        <div class="clip-meta"><span>코스피일보 · 경제 용어</span><span>${dateText(L, r, false)}</span></div>
        <h3 class="np-hd">기사 속 경제 용어</h3>
        <dl>${t.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      </article></div>`;
  }
  function macroStrip(L, r) {
    const m = L.ROUNDS[r].macro; if (!m) return '';
    return `<div class="macro-strip">${m.map(([a, b, c]) => `<div><small>${esc(a)}</small><b>${esc(b)}</b><i>${esc(c)}</i></div>`).join('')}</div>`;
  }
  /* ---------- 학생용 스크랩북 ---------- */
  function scrapbook(L, r, opts = {}) {
    const N = L.NEWS[r], items = [...N.items];
    const brk = opts.breaking && L.BREAKING && L.BREAKING[r] ? { ...L.BREAKING[r], breaking: true } : null;
    return `<section class="scrap" aria-label="${r}라운드 뉴스 스크랩">
      <div class="scrap-title"><b>코스피일보 스크랩</b><span>${dateText(L, r)} · ${esc(L.ROUNDS[r].issue || '')}</span></div>
      ${opts.guide !== false ? `<div class="guide" style="margin:0 0 16px;transform:rotate(.4deg);background:#FFF1A8;border-color:#E9D46A;color:#3A3000"><b>투자 전 체크</b><ol>${L.guide.map(g => `<li>${esc(g)}</li>`).join('')}</ol></div>` : ''}
      ${L.ROUNDS[r].macro ? `<div class="clip-wrap" style="transform:rotate(-.3deg)"><article class="clip paper" style="clip-path:${clipPath(L.code + r + 'macro')};padding:14px 14px 12px"><div class="clip-meta"><span>코스피일보 · 시장 지표</span><span>${dateText(L, r, false)}</span></div>${macroStrip(L, r)}</article></div>` : ''}
      ${brk ? clipping(L, r, brk, 'brk', opts) : ''}
      ${items.map((it, i) => clipping(L, r, it, i, opts)).join('')}
      ${termsClip(L, r, opts)}
    </section>`;
  }
  /* ---------- 진행자용 1면 ---------- */
  function frontPage(L, r, opts = {}) {
    const N = L.NEWS[r], items = N.items;
    const leadIdx = Math.max(0, items.findIndex(x => x.page === 'A1' || x.page === '1면'));
    const lead = items[leadIdx], rest = items.filter((_, i) => i !== leadIdx);
    const cols = [[], []]; const len = it => (it.bd.length + it.hd.length * 3 + (it.gfx ? 260 : 0));
    let a = 0, b = 0; rest.forEach(it => { if (a <= b) { cols[0].push(it); a += len(it); } else { cols[1].push(it); b += len(it); } });
    const art = (it, isLead) => `<article class="f-art ${isLead ? 'lead' : ''}"><span class="np-kicker">${esc(it.sec)}</span><h3 class="np-hd">${esc(it.hd)}</h3>${it.sub ? `<p class="np-sub">${esc(it.sub)}</p>` : ''}<div class="np-bd">${linkify(it.bd, opts.interactive)}</div>${gfx(it.gfx)}<div class="np-by">${esc(it.by)} 기자</div></article>`;
    const brk = opts.breaking && L.BREAKING && L.BREAKING[r];
    const terms = (N.terms || []).length ? `<article class="f-art terms-clip"><span class="np-kicker">경제 용어</span><dl>${N.terms.map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(y)}</dd>`).join('')}</dl></article>` : '';
    return `<div class="front paper">
      <header class="masthead">
        <div class="top"><span>${esc(L.ROUNDS[r].issue || '')}</span><span>${L.label} 경제 교실판 · ${r}라운드</span><span>${esc(L.ROUNDS[r].weather || '')}</span></div>
        <div class="name">코스피일보<small>THE KOSPI DAILY</small></div>
        <div class="bot"><span>${dateText(L, r)}</span><span>${esc(L.ROUNDS[r].era || '')}</span><span>1,000원</span></div>
      </header>
      ${brk ? `<div class="breaking-band"><span>속보</span>${esc(brk.hd)}</div>` : ''}
      <div class="front-grid">
        <section>${art(lead, true)}${L.ROUNDS[r].macro ? macroStrip(L, r) : ''}</section>
        <section>${cols[0].map(x => art(x)).join('')}</section>
        <section>${cols[1].map(x => art(x)).join('')}${terms}</section>
      </div></div>`;
  }
  function breakingModal(L, r) {
    const b = L.BREAKING[r];
    return `<div class="breaking-modal" role="alertdialog" aria-labelledby="brk-hd">
      <div class="bh"><span class="siren"></span>속보</div>
      <div class="bb paper"><div class="clip-meta"><span>코스피일보 호외</span><span>${dateText(L, r)}</span></div>
        <h3 class="np-hd" id="brk-hd">${esc(b.hd)}</h3><div class="np-bd">${linkify(b.bd, false)}</div>
        <button class="btn primary block mt-m" data-act="closeOverlay">확인하고 주문 다시 보기</button></div></div>`;
  }
  return { scrapbook, frontPage, breakingModal, clipping, gfx, dateText, esc };
})();
