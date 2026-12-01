/* =============================================================================
   코스피 인 더 클래스 — 코스피일보 (주머니경제 신문 지면)
   · 학생 폰: 한 장짜리 신문 지면 (제호 → 시장 지표 → 머리기사 → 투자 전 체크 → 기사들 → 용어)
   · 진행자 화면: 같은 지면을 넓게 펼친 1면
   · 삽화는 ILLUST(동판화 SVG), 인포그래픽은 기사에 나온 숫자만 그립니다(주가 정답과 무관)
   ============================================================================= */
const PAPER = (() => {
  const T = '#224A45', T2 = '#4F6964', APR = '#F08A5D', MINT = '#42B89E';
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function dateText(L, r, withWeek = true) {
    const d = new Date(L.ROUNDS[r].day + 'T00:00:00Z');
    const s = (L.yearless ? '' : d.getUTCFullYear() + '년 ') + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일';
    return withWeek ? s + ' ' + WEEK[d.getUTCDay()] + '요일' : s;
  }
  const shortDate = (L, r) => { const d = new Date(L.ROUNDS[r].day + 'T00:00:00Z'); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; };
  /* 본문 속 기업 이름: 학생 화면에서는 누르면 종목 상세 */
  function linkify(text, interactive) {
    let html = esc(text);
    COMPANIES.forEach(c => { html = html.split(c.name).join(interactive ? `<button class="co-link" data-act="stock" data-arg="${c.k}">${c.name}</button>` : `<mark class="co-hl">${c.name}</mark>`); });
    return html;
  }
  const dirOf = s => /^[▲+]/.test(s) ? 'up' : /^[▼−-]/.test(s) ? 'down' : 'flat';

  /* ---------- 인포그래픽 (딥틸 선 + 강조색 1개) ---------- */
  function gfx(g) {
    if (!g) return '';
    const W = 320, H = 136, padL = 8, padR = 8, top = 20, bot = 22;
    const vals = g.pts.map(p => p[1]); const n = vals.length;
    const f = v => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('ko-KR') : (Math.round(v * 100) / 100).toString());
    const font = `font-family:'Pretendard Variable',Pretendard,sans-serif`;
    let body = '';
    if (g.kind === 'pair') {
      const max = Math.max(...vals.map(Math.abs)) || 1, bh = 26;
      g.pts.forEach(([lab, v], i) => {
        const y = top + 6 + i * (bh + 18), w = (W - 116) * Math.abs(v) / max, last = i === n - 1;
        body += `<text x="${padL}" y="${y + bh / 2 + 4}" style="${font};font-size:12.5px;font-weight:700" fill="${T}">${esc(lab)}</text>`;
        body += `<rect x="88" y="${y}" width="${w.toFixed(1)}" height="${bh}" rx="3" fill="${last ? APR : MINT}" stroke="${T}" stroke-width="1.4"/>`;
        body += `<text x="${(88 + w + 6).toFixed(1)}" y="${y + bh / 2 + 5}" style="${font};font-size:13.5px;font-weight:800" fill="${T}">${f(v)}</text>`;
      });
    } else {
      let min = Math.min(...vals, g.kind === 'bar' ? 0 : Infinity), max = Math.max(...vals, g.kind === 'bar' ? 0 : -Infinity);
      if (g.kind !== 'bar') { const p = (max - min) * 0.25 || 1; min -= p; max += p * 0.6; }
      const plotH = H - top - bot, X = i => padL + 16 + (W - padL - padR - 32) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => top + plotH * (1 - (v - min) / (max - min || 1));
      body += `<line x1="${padL}" x2="${W - padR}" y1="${Y(g.kind === 'bar' ? 0 : min).toFixed(1)}" y2="${Y(g.kind === 'bar' ? 0 : min).toFixed(1)}" stroke="${T}" stroke-width="1.2"/>`;
      if (g.kind === 'bar') {
        const bw = Math.min(30, (W - 40) / n * 0.55);
        g.pts.forEach(([lab, v], i) => {
          const x = X(i), y0 = Y(0), y1 = Y(v), last = i === n - 1;
          body += `<rect x="${(x - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" rx="2" fill="${last ? APR : MINT}" stroke="${T}" stroke-width="1.3"/>`;
          body += `<text x="${x.toFixed(1)}" y="${(v >= 0 ? y1 - 5 : y1 + 14).toFixed(1)}" text-anchor="middle" style="${font};font-size:12px;font-weight:800" fill="${T}">${f(v)}</text>`;
          body += `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" style="${font};font-size:11.5px;font-weight:600" fill="${T2}">${esc(lab)}</text>`;
        });
      } else {
        let d = '';
        g.pts.forEach(([, v], i) => {
          if (g.kind === 'step' && i > 0) d += ` L${X(i).toFixed(1)} ${Y(vals[i - 1]).toFixed(1)}`;
          d += `${i ? ' L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
        });
        body += `<path d="${d}" fill="none" stroke="${T}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
        g.pts.forEach(([lab, v], i) => {
          const last = i === n - 1, first = i === 0;
          body += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${last ? 5 : 3.2}" fill="${last ? APR : '#FFF6E8'}" stroke="${T}" stroke-width="1.6"/>`;
          if (first || last || g.kind === 'step') body += `<text x="${X(i).toFixed(1)}" y="${(Y(v) - 9).toFixed(1)}" text-anchor="middle" style="${font};font-size:${last ? 13.5 : 11.5}px;font-weight:800" fill="${T}">${f(v)}</text>`;
          body += `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" style="${font};font-size:11.5px;font-weight:600" fill="${T2}">${esc(lab)}</text>`;
        });
      }
    }
    return `<figure class="np-gfx"><figcaption><b>${esc(g.title)}</b><small>단위: ${esc(g.unit)}</small></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.title)} 그래프">${body}</svg>
      <div class="np-src"><span>자료=${esc(g.src)}</span><span>그래픽=코스피일보</span></div></figure>`;
  }

  /* ---------- 지면 조각 ---------- */
  function masthead(L, r, opts = {}) {
    const R = L.ROUNDS[r];
    return `<header class="np-mast">
      <div class="np-meta"><span>${esc(R.issue || '')}</span>${opts.wide ? `<span>${esc(L.label)} 경제 교실판 · ${r}라운드</span>` : ''}<span>${dateText(L, r)}</span></div>
      <h2 class="np-name">코스피일보</h2>
      <div class="np-tagline"><span>주머니경제 · 경제 뉴스 스크랩</span></div>
    </header><div class="np-dbl"></div>`;
  }
  function indicators(L, r) {
    const m = L.ROUNDS[r].macro; if (!m) return '';
    return `<div class="np-ind"><div class="lab"><b>시장 지표</b><small>${shortDate(L, r)}</small></div>
      ${m.map(([a, b, c]) => `<div class="cell"><small>${esc(a)}</small><b>${esc(b)}</b><i class="${dirOf(c)}">${esc(c)}</i></div>`).join('')}</div>`;
  }
  function checklist(L) {
    return `<aside class="np-check" aria-label="투자 전 체크"><h4>투자 전 체크</h4><ol>${L.guide.map((g, i) => `<li><em>${String(i + 1).padStart(2, '0')}</em><span>${esc(g)}</span></li>`).join('')}</ol></aside>`;
  }
  function terms(L, r) {
    const t = L.NEWS[r].terms || []; if (!t.length) return '';
    return `<aside class="np-terms"><h4>기사 속 경제 용어</h4><dl>${t.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></aside>`;
  }
  function article(L, r, it, opts = {}) {
    const kind = opts.lead ? 'lead' : 'sm';
    const fig = `<figure class="np-fig">${ILLUST.svg(ILLUST.keyFor(it), { crop: !opts.lead || opts.cropLead })}</figure>`;
    const by = it.breaking ? '<span>코스피일보 호외</span>' : `<span>코스피일보${it.page ? ' · ' + esc(it.page) : ''}</span>${it.by ? `<span>${esc(it.by)} 기자</span>` : ''}`;
    return `<article class="np-art ${kind} ${it.breaking ? 'breaking' : ''}">
      <div class="np-top"><span class="np-sec">${esc(it.breaking ? '속보' : it.sec)}</span><span class="np-by">${by}</span></div>
      <h3 class="np-hd">${esc(it.hd)}</h3>
      ${it.sub ? `<p class="np-sub">${esc(it.sub)}</p>` : ''}
      ${it.breaking ? '' : (opts.lead ? fig : '')}
      <div class="np-bd">${!opts.lead && !it.breaking ? fig : ''}<p>${linkify(it.bd, opts.interactive)}</p></div>
      ${gfx(it.gfx)}
    </article>`;
  }
  const leadIndex = items => Math.max(0, items.findIndex(x => x.page === 'A1' || x.page === '1면'));

  /* ---------- 학생용 지면 ---------- */
  function scrapbook(L, r, opts = {}) {
    ILLUST.mount();
    const items = L.NEWS[r].items, li = leadIndex(items);
    const brk = opts.breaking && L.BREAKING && L.BREAKING[r] ? { ...L.BREAKING[r], breaking: true } : null;
    return `<section class="scrap np paper" aria-label="${r}라운드 코스피일보">
      ${masthead(L, r)}${indicators(L, r)}${L.ROUNDS[r].macro ? '<div class="np-dbl"></div>' : ''}
      ${brk ? article(L, r, brk, opts) : ''}
      ${article(L, r, items[li], { ...opts, lead: true })}
      ${opts.guide !== false ? checklist(L) : ''}
      ${items.filter((_, i) => i !== li).map(it => article(L, r, it, opts)).join('')}
      ${terms(L, r)}
      <footer class="np-foot"><span>자료=KITC리서치</span><span>그래픽=코스피일보</span></footer>
    </section>`;
  }
  /* ---------- 진행자용 1면 ---------- */
  function frontPage(L, r, opts = {}) {
    ILLUST.mount();
    const items = L.NEWS[r].items, li = leadIndex(items), rest = items.filter((_, i) => i !== li);
    const brk = opts.breaking && L.BREAKING && L.BREAKING[r];
    return `<div class="front np paper">
      ${masthead(L, r, { wide: true })}
      ${brk ? `<div class="np-band"><span>속보</span><b>${esc(brk.hd)}</b></div>` : ''}
      <div class="front-top">${article(L, r, items[li], { lead: true, cropLead: true })}<div class="front-side">${indicators(L, r)}${checklist(L)}</div></div>
      <div class="np-dbl"></div>
      <div class="front-cols">${rest.map(it => article(L, r, it)).join('')}${terms(L, r)}</div>
    </div>`;
  }
  function breakingModal(L, r) {
    const b = L.BREAKING[r];
    return `<div class="breaking-modal" role="alertdialog" aria-labelledby="brk-hd">
      <div class="bh"><span class="siren"></span>속보</div>
      <div class="bb np paper"><div class="np-meta"><span>코스피일보 호외</span><span>${dateText(L, r)}</span></div>
        <h3 class="np-hd" id="brk-hd">${esc(b.hd)}</h3><div class="np-bd"><p>${linkify(b.bd, false)}</p></div>
        <button class="btn primary lg block mt-m" data-act="closeOverlay">확인하고 주문 다시 보기</button></div></div>`;
  }
  return { scrapbook, frontPage, breakingModal, article, gfx, dateText, esc, linkify };
})();
