/* =============================================================================
   코스피 인더 주머니 — 주스피일보 (주머니경제 신문)
   · 학생 폰(뉴스 탭): 앱처럼 읽기 쉬운 지면 — 제호 → 시장 지표(누르면 설명) → 기사 카드(모두 왼쪽 글 · 오른쪽 그림) → 용어
   · 진행자 화면: 종이 신문 1면 · 새 라운드 뉴스 팝업(주스피일보 한 장: 기사 제목 + 그림 2단)
   · 삽화는 ILLUST(픽셀 도트), 인포그래픽은 기사에 나온 숫자만 그립니다(주가 정답과 무관)
   ============================================================================= */
const PAPER = (() => {
  const T0 = '#1E3A36', T20 = '#4F6964', APR0 = '#F08A5D', MINT0 = '#5FD3B4';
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
  function gfx(g, theme) {
    if (!g) return '';
    const app = theme === 'app', T = app ? '#333D4B' : T0, T2 = app ? '#8B95A1' : T20, APR = app ? '#3182F6' : APR0, MINT = app ? '#B6D5FF' : MINT0, DOT = app ? '#FFFFFF' : '#FFF6E8';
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
        body += `<rect x="88" y="${y}" width="${w.toFixed(1)}" height="${bh}" rx="3" fill="${last ? APR : MINT}" stroke="${app ? 'none' : T}" stroke-width="1.4"/>`;
        body += `<text x="${(88 + w + 6).toFixed(1)}" y="${y + bh / 2 + 5}" style="${font};font-size:13.5px;font-weight:800" fill="${T}">${f(v)}</text>`;
      });
    } else {
      let min = Math.min(...vals, g.kind === 'bar' ? 0 : Infinity), max = Math.max(...vals, g.kind === 'bar' ? 0 : -Infinity);
      if (g.kind !== 'bar') { const p = (max - min) * 0.25 || 1; min -= p; max += p * 0.6; }
      const plotH = H - top - bot, X = i => padL + 16 + (W - padL - padR - 32) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => top + plotH * (1 - (v - min) / (max - min || 1));
      body += `<line x1="${padL}" x2="${W - padR}" y1="${Y(g.kind === 'bar' ? 0 : min).toFixed(1)}" y2="${Y(g.kind === 'bar' ? 0 : min).toFixed(1)}" stroke="${app ? '#D1D6DB' : T}" stroke-width="1.2"/>`;
      if (g.kind === 'bar') {
        const bw = Math.min(30, (W - 40) / n * 0.55);
        g.pts.forEach(([lab, v], i) => {
          const x = X(i), y0 = Y(0), y1 = Y(v), last = i === n - 1;
          body += `<rect x="${(x - bw / 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}" rx="${app ? 4 : 2}" fill="${last ? APR : MINT}" stroke="${app ? 'none' : T}" stroke-width="1.3"/>`;
          body += `<text x="${x.toFixed(1)}" y="${(v >= 0 ? y1 - 5 : y1 + 14).toFixed(1)}" text-anchor="middle" style="${font};font-size:12px;font-weight:800" fill="${T}">${f(v)}</text>`;
          body += `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" style="${font};font-size:11.5px;font-weight:600" fill="${T2}">${esc(lab)}</text>`;
        });
      } else {
        let d = '';
        g.pts.forEach(([, v], i) => {
          if (g.kind === 'step' && i > 0) d += ` L${X(i).toFixed(1)} ${Y(vals[i - 1]).toFixed(1)}`;
          d += `${i ? ' L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
        });
        body += `<path d="${d}" fill="none" stroke="${app ? APR : T}" stroke-width="${app ? 2.6 : 2.4}" stroke-linejoin="round" stroke-linecap="round"/>`;
        g.pts.forEach(([lab, v], i) => {
          const last = i === n - 1, first = i === 0;
          body += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${last ? 5 : 3.2}" fill="${last ? APR : DOT}" stroke="${app ? APR : T}" stroke-width="${app ? 2 : 1.6}"/>`;
          if (first || last || g.kind === 'step') body += `<text x="${X(i).toFixed(1)}" y="${(Y(v) - 9).toFixed(1)}" text-anchor="middle" style="${font};font-size:${last ? 13.5 : 11.5}px;font-weight:800" fill="${T}">${f(v)}</text>`;
          body += `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" style="${font};font-size:11.5px;font-weight:600" fill="${T2}">${esc(lab)}</text>`;
        });
      }
    }
    return `<figure class="np-gfx"><figcaption><b>${esc(g.title)}</b><small>단위: ${esc(g.unit)}</small></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.title)} 그래프">${body}</svg>
      <div class="np-src"><span>자료=${esc(g.src)}</span><span>그래픽=주스피일보</span></div></figure>`;
  }

  /* ---------- 종이 지면 조각 (진행자 1면) ---------- */
  function masthead(L, r, opts = {}) {
    const R = L.ROUNDS[r];
    return `<header class="np-mast">
      <div class="np-meta"><span>${esc(R.issue || '')}</span>${opts.wide ? `<span>${esc(L.label)} 경제 교실판 · ${r}라운드 · ${esc(R.era || '')}</span>` : ''}<span>${dateText(L, r)}</span></div>
      <h2 class="np-name">주스피일보</h2>
      <div class="np-tagline"><span>주머니경제 · 모의투자 뉴스</span></div>
    </header><div class="np-dbl"></div>`;
  }
  /* 시장 지표 3칸: 누르면 설명 (학생·진행자 모두) */
  function indicators(L, r) {
    const m = L.ROUNDS[r].macro; if (!m) return '';
    return `<div class="np-ind"><div class="lab"><b>시장 지표</b><small>${shortDate(L, r)}</small><span class="tap">눌러서 알아보기</span></div>
      ${m.map(([a, b, c], i) => `<button class="cell" data-act="indicator" data-arg="${r}|${i}" aria-label="${esc(a)} ${esc(b)} ${esc(c)} 설명 보기"><small>${esc(a)}</small><b>${esc(b)}</b><i class="${dirOf(c)}">${esc(c)}</i></button>`).join('')}</div>`;
  }
  /* 지표 설명 창 */
  function indicatorSheet(L, r, i) {
    const [label, value, change] = L.ROUNDS[r].macro[i], kind = LEARN.kindOf(label); if (!kind) return '';
    const g = LEARN.IND[kind], d = dirOf(change), deep = L.code === 'H';
    return `<div class="ind-sheet">
      <div class="ind-top"><span class="ind-ic ${kind}">${ILLUST.icon(kind)}</span><div><small>시장 지표 · ${esc(g.short)}</small><h3>${esc(g.title)}</h3></div></div>
      <div class="ind-now ${d}"><div><small>${shortDate(L, r)} 기준</small><b>${esc(value)}</b><i>${esc(change)}</i></div><p>${esc(LEARN.readNow(kind, label, value, change))}</p></div>
      <dl class="ind-dl"><div><dt>무엇인가요?</dt><dd>${esc(g.what)}</dd></div><div><dt>누가 어떻게 정하나요?</dt><dd>${esc(g.who)}</dd></div>
        <div class="${d === 'down' ? 'dim' : ''}"><dt>${kind === 'fx' ? '환율이 오르면' : kind === 'rate' ? '금리를 올리면' : kind === 'oil' ? '유가가 오르면' : '물가가 빨리 오르면'}</dt><dd>${esc(g.up)}</dd></div>
        <div class="${d === 'up' ? 'dim' : ''}"><dt>${kind === 'fx' ? '환율이 내리면' : kind === 'rate' ? '금리를 내리면' : kind === 'oil' ? '유가가 내리면' : '물가가 천천히 오르면'}</dt><dd>${esc(g.down)}</dd></div></dl>
      <h4 class="ind-h">주식과 채권에는?</h4><ul class="ind-eff">${g.effects.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>
      ${deep ? `<p class="ind-deep"><b>더 알아보기</b> ${esc(g.deeper)}</p>` : ''}
      <p class="ind-rem">${esc(g.remember)}</p></div>`;
  }
  function terms(L, r) {
    const t = L.NEWS[r].terms || []; if (!t.length) return '';
    return `<aside class="np-terms"><h4>기사 속 경제 용어</h4><dl>${t.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></aside>`;
  }
  function article(L, r, it, opts = {}) {
    const kind = opts.lead ? 'lead' : 'sm';
    const fig = `<figure class="np-fig">${ILLUST.svg(ILLUST.keyFor(it), opts.lead ? { crop: !!opts.cropLead } : { square: true })}</figure>`;
    const by = it.breaking ? '<span>주스피일보 호외</span>' : `<span>주스피일보${it.page ? ' · ' + esc(it.page) : ''}</span>${it.by ? `<span>${esc(it.by)} 기자</span>` : ''}`;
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
  const ordered = items => { const li = leadIndex(items); return [items[li], ...items.filter((_, i) => i !== li)]; };

  /* ---------- 학생 뉴스 탭: 모든 기사가 같은 모양 (왼쪽 글 · 오른쪽 그림) ---------- */
  function newsArticle(L, r, it, opts = {}) {
    const fig = it.breaking ? '' : `<figure class="art-fig">${ILLUST.svg(ILLUST.keyFor(it), { square: true })}</figure>`;
    const by = it.breaking ? '주스피일보 호외' : [it.page, it.by ? it.by + ' 기자' : ''].filter(Boolean).join(' · ');
    return `<article class="art ${it.breaking ? 'breaking' : ''}">
      <div class="art-top"><span class="art-sec">${esc(it.breaking ? '속보' : it.sec)}</span><span class="art-by">${esc(by)}</span></div>
      <h3 class="art-hd">${esc(it.hd)}</h3>
      ${it.sub ? `<p class="art-sub">${esc(it.sub)}</p>` : ''}
      <div class="art-body">${fig}<p>${linkify(it.bd, opts.interactive)}</p></div>
      ${gfx(it.gfx, 'app')}
    </article>`;
  }
  function scrapbook(L, r, opts = {}) {
    ILLUST.mount();
    const R = L.ROUNDS[r], items = ordered(L.NEWS[r].items);
    const brk = opts.breaking && L.BREAKING && L.BREAKING[r] ? { ...L.BREAKING[r], breaking: true } : null;
    const t = L.NEWS[r].terms || [];
    const mk = typeof BRAND !== 'undefined' && BRAND.kangaroo ? BRAND.kangaroo('read', 72) : '';
    return `<section class="scrap news" aria-label="${r}라운드 주스피일보">
      <header class="news-mast ${mk ? 'has-k' : ''}">
        <div class="nm-row"><span class="nm-name">주스피일보</span></div>
        <div class="nm-sub"><span class="nm-era">${esc(R.era || R.label)}</span><span>${dateText(L, r)}</span></div>
        <div class="nm-sub" style="margin-top:6px"><span>${esc(R.issue || '')}${R.weather ? ' · ' + esc(R.weather) : ''}</span></div>
        ${mk}
      </header>
      ${R.macro ? `${indicators(L, r)}<p class="ind-tip">지표를 누르면 무슨 뜻인지 알려 줘요</p>` : ''}
      ${brk ? newsArticle(L, r, brk, opts) : ''}
      ${items.map(it => newsArticle(L, r, it, opts)).join('')}
      ${t.length ? `<aside class="news-terms"><h4>기사 속 경제 용어</h4><dl>${t.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></aside>` : ''}
      <footer class="news-foot"><span>자료=주스피리서치</span><span>그래픽=주스피일보</span></footer>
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
      <div class="front-top">${article(L, r, items[li], { lead: true, cropLead: true })}<div class="front-side">${indicators(L, r)}${frontBriefs(L, r)}</div></div>
      <div class="np-dbl"></div>
      <div class="front-cols">${rest.map(it => article(L, r, it)).join('')}${terms(L, r)}</div>
    </div>`;
  }
  /* 진행자 1면 옆: 오늘의 기사 제목 (지표 아래) */
  function frontBriefs(L, r) {
    const items = L.NEWS[r].items, li = leadIndex(items);
    return `<aside class="np-briefs"><h4>오늘의 기사</h4><ol>${items.filter((_, i) => i !== li).map(it => `<li><span class="np-sec">${esc(it.sec)}</span>${esc(it.hd)}</li>`).join('')}</ol></aside>`;
  }
  function breakingModal(L, r, opts = {}) {
    const b = L.BREAKING[r];
    const btns = opts.done ? `<div class="row mt-m" style="gap:8px"><button class="btn line lg grow" data-act="closeOverlay">그대로 두기</button><button class="btn primary lg grow" data-act="editOrders">주문 고치기</button></div>`
      : `<button class="btn primary lg block mt-m" data-act="closeOverlay">확인하고 주문 다시 보기</button>`;
    return `<div class="breaking-modal np" role="alertdialog" aria-labelledby="brk-hd">
      <div class="bh"><span class="siren"></span>속보</div>
      <div class="bb paper"><div class="np-meta"><span>주스피일보 호외</span><span>${dateText(L, r)}</span></div>
        <h3 class="np-hd" id="brk-hd">${esc(b.hd)}</h3><div class="np-bd"><p>${linkify(b.bd, false)}</p></div>${btns}</div></div>`;
  }
  /* ---------- 새 라운드 뉴스 팝업: 주스피일보 한 장 (제목 + 그림 2단). 닫기 없이 [자세히 읽기]만 ---------- */
  function newsletter(L, r) {
    ILLUST.mount();
    const R = L.ROUNDS[r], items = ordered(L.NEWS[r].items);
    const ind = R.macro ? `<div class="nl-ind">${R.macro.map(([a, b, c]) => `<span>${esc(a)} ${esc(b)} (${esc(c)})</span>`).join('')}</div>` : '';
    return `<div class="nl-modal np" role="dialog" aria-modal="true" aria-labelledby="nl-h">
      <div class="nl-scroll">
        <header class="nl-head"><h2 class="nl-name" id="nl-h">주스피일보</h2><div class="nl-tag"><span>주머니경제 · 모의투자 뉴스</span></div></header>
        <div class="nl-rule"></div>
        <div class="nl-meta${String(R.era || R.label).length + String(dateText(L, r, false)).length > 16 ? ' stack' : ''}"><span class="lv">${esc(L.name)} · ${r}라운드</span><span class="era">${esc(R.era || R.label)}</span><span class="dt">${dateText(L, r, false)}</span></div>
        ${ind}
        <div class="nl-grid">${items.map(it => `<div class="nl-item"><div class="nl-pic">${ILLUST.svg(ILLUST.keyFor(it), { crop: true })}<span class="np-sec">${esc(it.sec)}</span></div><b>${esc(it.hd)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</div>`).join('')}</div>
      </div>
      <div class="nl-foot"><button class="btn lg block nl-read" data-act="newsletterRead" autofocus>자세히 읽기</button></div></div>`;
  }
  return { scrapbook, frontPage, breakingModal, newsletter, indicatorSheet, article, gfx, dateText, esc, linkify };
})();
