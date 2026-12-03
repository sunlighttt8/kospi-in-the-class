/* =============================================================================
   코스피 인더 주머니 — 브랜드 (게임 마크 · 가상 기업 10곳의 심볼)
   모든 심볼은 이 게임을 위해 새로 그린 오리지널 도형입니다. 48×48 격자, 흰 도형 + 기업 색 원.
   ============================================================================= */
/* =============================================================================
   코스피 인더 주머니 — 브랜드 (캥거루 마스코트 · 종목 도트 아이콘 · 앱 마크)
   · 종목 아이콘: 24×24 도트 격자(테두리 1칸), 같은 팔레트로 그린 14종 (주식 10 · ETF · 채권 · 레버리지 · 인버스)
   · 마스코트: 주머니 캥거루 9가지 동작 (assets/img/mascot/kangaroo-*.png)
   ============================================================================= */
const BRAND = (() => {
  const W = '#FFFFFF';
  /* 도트 아이콘 팔레트 (테두리 · 크림 · 민트 · 하늘 · 회색 · 살구 · 노랑 · 보라) */
  const IPAL = { o: '#0C3A34', c: '#FCF0E0', t: '#39B49B', s: '#8BD2F4', l: '#C7DDEC', v: '#A0A3BB', n: '#637788', p: '#FCAC8C', r: '#FC885F', y: '#FCCA6C', w: '#FDFDFD', u: '#988DCC' };
  const ICONS = {
    hwa: [
      '...............ooo......',
      '..............ottto.....',
      '..........oo..ottto.....',
      '.........otto..ooo......',
      '.........otto...........',
      '..........oo...oo.......',
      '..............otto......',
      '...............oo.......',
      '.......oooooooooo.......',
      '.........owccco.........',
      '.........owccco.........',
      '.........occcco.........',
      '.........occcco.........',
      '........occcccco........',
      '.......ocwcccccco.......',
      '......occcccccccco......',
      '.....otttttttttttto.....',
      '....otttttttctttttto....',
      '...otttccttttttttttto...',
      '...otttccttttttctttto...',
      '...ottttttttttcctttto...',
      '...oottttttttttttttoo...',
      '....oooooooooooooooo....',
      '........................'],
    life: [
      '........................',
      '.........ooooo..........',
      '........ooooooo.........',
      '.....ooooosssooooo......',
      '..oooooossscsssooooooo..',
      '.ooooossscccccsssooooo..',
      '.oosssscccccccccssssoo..',
      '.ooscccccccccccccccsoo..',
      '.ooscccooocccooocccsoo..',
      '.oosccooppoooppooccsoo..',
      '.oosccoppppoppppoccsoo..',
      '.oosccopppppppppoccsoo..',
      '.oosccoopppppppooccsoo..',
      '.ooosccoopppppooccsooo..',
      '..ooscccoopppoocccsoo...',
      '..oosscccoopoocccssoo...',
      '...oosscccooocccssoo....',
      '...ooosscccccccssooo....',
      '....ooosscccccssooo.....',
      '......oossscsssooo......',
      '.......oosssssoo........',
      '........ooosooo.........',
      '..........ooo...........',
      '........................'],
    bank: [
      '........................',
      '............ooo.........',
      '...........ooooo........',
      '...........oyyyo........',
      '........o..oyyyo..o.....',
      '.........o.oyyyo.o......',
      '...........ooyyo..o.....',
      '....oooo....oooo........',
      '....oppooooopppooo......',
      '....opppoppooooopoo.....',
      '....oopppppoooooppo.....',
      '....opppppppppppppoo.o..',
      '...ooppppppppppccppoooo.',
      '..ooopppooppppppccpoopo.',
      '.occccppoopppppppppoooo.',
      '.ocoocpppppppppppppooo..',
      '.ococcpppppppppppppoo...',
      '.oocccpppppppppppppo....',
      '..ooopppppppppppppoo....',
      '....oooppppppppppoo.....',
      '.....oopppoooooppo......',
      '......ooooo..ooooo......',
      '.......ooo....ooo.......',
      '........................'],
    car: [
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........ooooooooo.......',
      '.......oosssoossoo......',
      '......oossssoosssoo.....',
      '......osssssoosssso.....',
      '.....oosssssoossssoo....',
      '...oootttttttttttttooo..',
      '.ooctttttttttttttttttoo.',
      '.occttttttttttttttttrro.',
      '.occtoootttttttooottrro.',
      '.ottoooootttttooooottto.',
      '.oooooccooooooooccooooo.',
      '..oooocoooooooooccoooo..',
      '....ooooo.....ooooo.....',
      '.....ooo.......ooo......',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'],
    steel: [
      '........................',
      '........................',
      '........................',
      '........................',
      '..oooooooooooooooooooo..',
      '.ollllllllllllllllllllo.',
      '.ovvnvvvvvvvvvvvvvvnvvo.',
      '.ovvvvvvvvvvvvvvvvvvvvo.',
      '.onnnnnnnnnnnnnnnnnnnno.',
      '.oooooooooooooooooooooo.',
      '........owllllvo........',
      '........owllllvo........',
      '........owllllvo........',
      '........owllllvo........',
      '........owllllvo........',
      '.oooooooovvvvvvoooooooo.',
      '.ollllllllllllllllllllo.',
      '.ovvnvvvvvvvvvvvvvvnvvo.',
      '.ovvvvvvvvvvvvvvvvvvvvo.',
      '.onnnnnnnnnnnnnnnnnnnno.',
      '..oooooooooooooooooooo..',
      '........................',
      '........................',
      '........................'],
    elec: [
      '........................',
      '...oooooooooooooooooo...',
      '..ooccccccccccccccccoo..',
      '.ooccccccccccccccccccoo.',
      '.octtttttttttttttttttco.',
      '.octtttttttyyttttttttco.',
      '.octtccttttyyttttctttco.',
      '.octttttttyyyytttttttco.',
      '.octttttyyyyyyyytttttco.',
      '.octtctttyyyyyyttccttco.',
      '.octttttttyyyytttttttco.',
      '.octtttttyyyyyyttttttco.',
      '.octttcttyyttyyttctttco.',
      '.octtttttttttttttttttco.',
      '.octtttttttttttttttttco.',
      '.occcccccccccccccccccco.',
      '.ooccccccccccccccccccoo.',
      '..oooooooooooooooooooo..',
      '.........ollllo.........',
      '......oooolllcoooo......',
      '......ooccccccccoo......',
      '......oooooooooooo......',
      '........................',
      '........................'],
    net: [
      '........................',
      '.........oooooo.........',
      '.......ooosoooooo.......',
      '.....ooooosoosoooo......',
      '....oossossoosoosoo.....',
      '...oossoossoossoosoo....',
      '..oosssosssoossoossoo...',
      '..ooooooooooooooooooo...',
      '.ooossoosssoossoossooo..',
      '.oosssoosssoosssosssoo..',
      '.oosssoosssoosssosssoo..',
      '.ooooooooooooooooooooo..',
      '.ooooooooooooooooooooo..',
      '.oosssoosssoosoooossoo..',
      '.oosssoosssoosocooooo...',
      '..oooooooooooooccoooo...',
      '..oooooooooooooccccooo..',
      '...oossosssoosoccccccoo.',
      '....oosoossoosoccccoooo.',
      '.....oosoosooooccocoo...',
      '......ooooooooocooccoo..',
      '.........oooooooooocoo..',
      '..................ooo...',
      '........................'],
    telecom: [
      '........................',
      '........................',
      '..............oo........',
      '.............oo.........',
      '............oo..........',
      '............o...........',
      '............o...........',
      '....oooooooooooooooo....',
      '..ooccccccccccccccccoo..',
      '.occcoooccccccccoocccco.',
      '.occcotocccccccorroccco.',
      '.ocoootooocccccorroccco.',
      '.ocotttttoccccccoooocco.',
      '.ocoootooocccccccoyyoco.',
      '.occcotocccccccccoyyoco.',
      '.occcoooccccccccccoocco.',
      '.ossssssoooooooosssssso.',
      '.osssssso......osssssso.',
      '..oooooo........oooooo..',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'],
    pharm: [
      '........................',
      '.................oooo...',
      '..........ooooo.ottto...',
      '..........otttooottoo...',
      '..........ootttottoo....',
      '...........ooottooo.....',
      '............oootoo......',
      '.............ooto.......',
      '...........oooooooo.....',
      '..........ooppcpppoo....',
      '.........ooppccpppoo....',
      '........ooppccpppppo....',
      '.......ooppccppppppo....',
      '......oocppppppppppo....',
      '.....oocccppppppppoo....',
      '....ooccwwcppppppoo.....',
      '...ooccwwcccppppoo......',
      '...oocwwcccccppoo.......',
      '...oocwcccccccoo........',
      '...ooccccccccoo.........',
      '....ooccccccoo..........',
      '.....ooccccoo...........',
      '......oooooo............',
      '........................'],
    tech: [
      '........................',
      '.......oooooo.ooo.......',
      '.......ocoooo.oco.......',
      '.....ooocoooooocooo.....',
      '....oooooooooooooooo....',
      '....otttttttttttttto....',
      '.oooottttttttttttttoooo.',
      '.occottoooooooooottocco.',
      '.oooottoccccccccottoooo.',
      '....ottoccccccccotto....',
      '..ooottoccccccccottooo..',
      '.oooottoccccccccottoooo.',
      '.oooottoccccccccottoooo.',
      '..ooottoccccccccottooo..',
      '...oottoccccccccotto....',
      '.oooottooccccccoottoooo.',
      '.occottoooooooooottocco.',
      '.oooottttttttttttttoooo.',
      '....otttttttttttttto....',
      '....oooooooooooooooo....',
      '.....oooooooooooooo.....',
      '.......oooooo.ooo.......',
      '.......ooo.oo.ooo.......',
      '........................'],
    etf: [
      '........................',
      '........................',
      '........oooooooo........',
      '......otttttttttto......',
      '.....otooooooooooto.....',
      '....oto..........oto....',
      '....oto..........oto....',
      '....oto..oooooo..oto....',
      '...ooooooowssso.........',
      '...ottttoossssooooooo...',
      '...ottttoossssooppppo...',
      '...ottttoossssooppppo...',
      '...oooooooooooooooooo...',
      '.oooooooooooooooooooooo.',
      '.occcccccccccccccccccco.',
      '.oooooooooooooooooooooo.',
      '..ovvvvvvvvvvvvvvvvvvo..',
      '..occcvcccvccvcccvccco..',
      '..occcvcccvccvcccvccco..',
      '...occvcccvccvcccvcco...',
      '...occvcccvccvcccvcco...',
      '..ooccccccccccccccccoo..',
      '...oooooooooooooooooo...',
      '........................'],
    bond: [
      '........................',
      '........................',
      '...oooooooooooooooooo...',
      '..oooooooooooooooooooo..',
      '.ooocttttttttttttttcooo.',
      '.oocctcccccccccccctccoo.',
      '.octtccccccccccccccttco.',
      '.octccoooooooooooccctco.',
      '.octccoooooooooooccctco.',
      '.octcccccccccccccccctco.',
      '.octccoooooooocccccctco.',
      '.octcccccccccccooooctco.',
      '.octccccccccccooppoocco.',
      '.octccoooooocooppppocco.',
      '.octcccccccccoppppppoco.',
      '.octtccccccccopppppooco.',
      '.occttccccccccoppppocco.',
      '.ooocttttttttcooooooooo.',
      '..oocccccccccorroorooo..',
      '...ooooooooooorrooroo...',
      '.............oooooooo...',
      '.............ooo..ooo...',
      '........................',
      '........................'],
    lev: [
      '.......oooooooo.........',
      '.....otttttttttto.......',
      '....otooooooooooto......',
      '...oto..........oto.....',
      '...oto..........oto.....',
      '...oto..oooooo..oto.....',
      '..ooooooowssso..........',
      '..ottttoossssooooooo....',
      '..ottttoossssooppppo....',
      '..ottttoossssooppppo....',
      '..oooooooooooooooooo....',
      'oooooooooooooooooooooo..',
      'occcccccccccccccccccco..',
      'ooooooooooooooooooooooo.',
      '.ovvvvvvvvvorrrrrrrrrrro',
      '.occcvcccvcorrrrrrrrrrro',
      '.occcvcccvcorcccrrrrrrro',
      '..occvcccvcorrrrcrcrcrro',
      '..occvcccvcorrccrrrcrrro',
      '.ooccccccccorcrrrrcrcrro',
      '..oooooooooorccccrrrrrro',
      '...........orrrrrrrrrrro',
      '...........orrrrrrrrrrro',
      '............ooooooooooo.'],
    inv: [
      '.......oooooooo.........',
      '.....otttttttttto.......',
      '....otooooooooooto......',
      '...oto..........oto.....',
      '...oto..........oto.....',
      '...oto..oooooo..oto.....',
      '..ooooooowssso..........',
      '..ottttoossssooooooo....',
      '..ottttoossssooppppo....',
      '..ottttoossssooppppo....',
      '..oooooooooooooooooo....',
      'oooooooooooooooooooooo..',
      'occcccccccccccccccccco..',
      'ooooooooooooooooooooooo.',
      '.ovvvvvvvvvouuuuuuuuuuuo',
      '.occcvcccvcouuuuuucuuuuo',
      '.occcvcccvcoucccccccuuuo',
      '..occvcccvcouuuuuucuuuuo',
      '..occvcccvcouuucuuuuuuuo',
      '.ooccccccccouucccccccuuo',
      '..oooooooooouuucuuuuuuuo',
      '...........ouuuuuuuuuuuo',
      '...........ouuuuuuuuuuuo',
      '............ooooooooooo.'],
  };
  /* 격자 → SVG: 같은 색의 가로 줄을 한 path로 묶어 가볍고 선명하게 */
  function pixPaths(grid, pal) {
    const by = {};
    grid.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const ch = row[x]; let e = x + 1;
        while (e < row.length && row[e] === ch) e++;
        if (ch !== '.' && pal[ch]) (by[ch] = by[ch] || []).push(`M${x} ${y}h${e - x + 0.02}v1.02h-${e - x + 0.02}z`);
        x = e;
      }
    });
    return Object.keys(by).map(ch => `<path fill="${pal[ch]}" d="${by[ch].join('')}"/>`).join('');
  }
  const tint = (hex, a = 0.14) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, m = v => Math.round(255 - (255 - v) * a); return `rgb(${m(r)},${m(g)},${m(b)})`; };
  const byKey = {}; COMPANIES.forEach(c => { byKey[c.k] = c; });
  /* 종목 로고: 회사는 동그라미, ETF·채권은 둥근 네모 (연한 기업 색 바탕 + 도트 아이콘) */
  function logo(k, size = 40, extra = '') {
    const g = ICONS[k]; if (!g) return '';
    const c = byKey[k] || (typeof productOf === 'function' ? productOf(k) : null) || { name: k, color: '#8B95A1' };
    const prod = !byKey[k], pad = prod ? 3.2 : 4.4, box = 24 + pad * 2;
    const bg = prod ? `<rect width="${box}" height="${box}" rx="${box * 0.3}" fill="${tint(c.color)}"/>` : `<circle cx="${box / 2}" cy="${box / 2}" r="${box / 2}" fill="${tint(c.color)}"/>`;
    return `<svg class="logo-svg ${prod ? 'prod' : ''}" viewBox="0 0 ${box} ${box}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="${c.name}" ${extra}>${bg}<g transform="translate(${pad} ${pad})">${pixPaths(g, IPAL)}</g></svg>`;
  }
  /* 아이콘만 (배경 없음) */
  function icon(k, size = 32) { const g = ICONS[k]; return g ? `<svg class="pix-ic" viewBox="0 0 24 24" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${pixPaths(g, IPAL)}</svg>` : ''; }
  /* 마스코트: 주머니 캥거루 (wave 인사 · love 하트 · cheer 만세 · coin 동전 · up 올라요 · down 내려요 · read 신문 · think 생각 · sleep 잠) */
  const POSES = ['wave', 'love', 'cheer', 'coin', 'up', 'down', 'read', 'think', 'sleep'];
  const MOOD = { happy: 'cheer', wow: 'think' };
  const imgV = typeof KITC_VERSION !== 'undefined' ? KITC_VERSION : '6';
  function kangaroo(pose = 'wave', size = 120, label = '') {
    const p = POSES.includes(pose) ? pose : (MOOD[pose] || 'wave');
    return `<img class="kanga kanga-${p}" src="assets/img/mascot/kangaroo-${p}.png?v=${imgV}" width="${size}" height="${Math.round(size * 393 / 362)}" alt="${label}" ${label ? '' : 'aria-hidden="true"'} decoding="async" draggable="false">`;
  }
  const mascot = (size = 96, mood = 'happy') => kangaroo(MOOD[mood] || mood, size);
  /* 앱 마크: 주머니색 둥근 네모 + 웃는 캥거루 */
  function mark(size = 32) {
    return `<span class="kitc-mark" style="width:${size}px;height:${size}px" role="img" aria-label="코스피 인더 주머니"><img src="assets/img/favicon-64.png?v=${imgV}" width="${size}" height="${size}" alt="" decoding="async" draggable="false"></span>`;
  }
  function wordmark(sub = true) {
    return `<span class="wordmark">${mark(32)}<span class="wm-text"><b>코스피 인더 주머니</b>${sub ? '<small>모의투자 수업 게임</small>' : ''}</span></span>`;
  }
  const favicon = () => 'assets/img/favicon-64.png';
  /* 화면용 아이콘 (선 굵기 2, currentColor) */
  const I = (d, s = 20) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    bell: s => I('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/><path d="M12 3v2"/>', s),
    check: s => I('<path d="m5 12.5 4.2 4.2L19 7"/>', s),
    soundOn: s => I('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>', s),
    soundOff: s => I('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>', s),
    teacher: s => I('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/><path d="m7 12 3-3 2.5 2L17 7"/>', s),
    robot: s => I('<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16h5"/>', s),
    screen: s => I('<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M3 13.5h18M9 21h6"/>', s),
    qr: s => I('<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h3v3M20.5 14v.01M14 20.5h3M20.5 17.5v3h-3"/>', s),
    more: s => I('<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>', s),
    link: s => I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', s),
    users: s => I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>', s),
    refresh: s => I('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', s),
    chevL: s => I('<path d="m15 5-7 7 7 7"/>', s),
    chevR: s => I('<path d="m9 5 7 7-7 7"/>', s),
    backspace: s => I('<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7Z"/><path d="m12 9 6 6M18 9l-6 6"/>', s),
    devices: s => I('<rect x="2.5" y="5" width="13" height="9" rx="1.5"/><path d="M1 17.5h16"/><rect x="17.5" y="9" width="5" height="10" rx="1.2"/>', s),
    home: s => I('<path d="M3 11 12 4l9 7"/><path d="M5 9.5V20h14V9.5"/>', s),
    info: s => I('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', s),
    news: s => I('<rect x="3" y="4" width="15" height="16" rx="1.5"/><path d="M18 8h3v10a2 2 0 0 1-2 2"/><path d="M7 8h7M7 12h7M7 16h4"/>', s),
    wallet: s => I('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14.5h2"/>', s),
    copy: s => I('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', s),
    logout: s => I('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>', s),
    play: s => I('<path d="M7 5v14l11-7Z"/>', s),
    plus: s => I('<path d="M12 5v14M5 12h14"/>', s),
  };

  /* ---------- 픽셀 그림 공통: 칸 목록 → SVG (선명한 픽셀) ---------- */
  function pixels(grid, palette, size, label) {
    const h = grid.length, w = grid[0].length; let rects = '';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = grid[y][x]; if (c !== '.' && palette[c]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${palette[c]}"/>`; }
    return `<svg class="pix" viewBox="0 0 ${w} ${h}" width="${size}" height="${Math.round(size * h / w)}" shape-rendering="crispEdges" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${rects}</svg>`;
  }
  /* 타원 몸통을 칸으로 채우고 가장자리는 테두리색 */
  function blob(W, H, cx, cy, rx, ry, fill, edge) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y)) g[y][x] = (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) ? edge : fill;
    return g;
  }
  const put = (g, pts, c) => pts.forEach(([x, y]) => { if (g[y] && g[y][x] !== undefined) g[y][x] = c; });

  /* 픽셀 구름 */
  function cloud(size = 120) {
    const g = ['....oooo........', '...owwwwo.oooo..', '.oowwwwwwowwwwo.', 'owwwwwwwwwwwwwwo', 'owwwwwwwwwwwwwwo', '.oooooooooooooo.'].map(r => r.split(''));
    return pixels(g, { o: '#CBDAD5', w: '#FFFFFF' }, size);
  }

  /* ---------- 학생 아바타: 픽셀 동물 13종 (참가자 id로 고정) ---------- */
  const ANIMALS = [
    { k: 'cat', name: '고양이', face: '#FFD9A8', ears: 'tri' }, { k: 'dog', name: '강아지', face: '#F3D2B3', ears: 'flop', ear: '#B9825A' },
    { k: 'rabbit', name: '토끼', face: '#FFFFFF', ears: 'long', inner: '#FFB392' }, { k: 'bear', name: '곰', face: '#C98E5F', ears: 'round', muzzle: '#F3D2B3' },
    { k: 'panda', name: '판다', face: '#FFFFFF', ears: 'round', ear: '#224A45', patch: true }, { k: 'fox', name: '여우', face: '#F59A5C', ears: 'tri', muzzle: '#FFFFFF' },
    { k: 'frog', name: '개구리', face: '#7FD3B8', ears: 'frog' }, { k: 'chick', name: '병아리', face: '#FFE070', ears: 'tuft', beak: true },
    { k: 'pig', name: '돼지', face: '#FFC2C2', ears: 'tri', ear: '#FF9E9E', snout: true }, { k: 'tiger', name: '호랑이', face: '#FFB25E', ears: 'round', stripes: true, muzzle: '#FFFFFF' },
    { k: 'koala', name: '코알라', face: '#B9C7C4', ears: 'big', nose: true }, { k: 'penguin', name: '펭귄', face: '#3D5F5A', ears: 'none', mask: '#FFFFFF', beak: true },
    { k: 'owl', name: '부엉이', face: '#B88A5E', ears: 'tri', ear: '#8A6142', owl: true },
  ];
  /* 동물 얼굴 칸 목록 + 색 (신문 삽화에서도 같은 얼굴을 씀) */
  function animalGrid(a) {
    const g = blob(14, 14, 7, 8.2, 5.6, 4.9, 'f', 'o'), E = a.ear || a.face;
    const ears = {
      tri: [[3, 2], [3, 3], [4, 3], [10, 2], [10, 3], [9, 3]], round: [[2, 2], [3, 2], [2, 3], [3, 3], [10, 2], [11, 2], [10, 3], [11, 3]],
      long: [[4, 0], [4, 1], [4, 2], [5, 0], [5, 1], [5, 2], [8, 0], [8, 1], [8, 2], [9, 0], [9, 1], [9, 2]], big: [[1, 2], [2, 2], [3, 2], [1, 3], [2, 3], [1, 4], [10, 2], [11, 2], [12, 2], [11, 3], [12, 3], [12, 4]],
      flop: [[1, 5], [1, 6], [1, 7], [1, 8], [2, 5], [2, 6], [2, 7], [11, 5], [11, 6], [11, 7], [12, 5], [12, 6], [12, 7], [12, 8]],
      frog: [[3, 2], [4, 2], [3, 3], [4, 3], [9, 2], [10, 2], [9, 3], [10, 3]], tuft: [[6, 2], [7, 1], [7, 2], [8, 2]], none: [],
    }[a.ears] || [];
    put(g, ears, 'e');
    // 귀에도 테두리: 귀 칸 둘레의 빈칸을 테두리색으로
    const H = g.length, W = g[0].length, edge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (g[y + dy] || [])[x + dx] === 'e')) edge.push([x, y]);
    put(g, edge, 'o');
    if (a.ears === 'long') put(g, [[4, 1], [9, 1]], 'i');
    if (a.mask) for (let y = 6; y < 13; y++) for (let x = 3; x < 11; x++) if (g[y][x] === 'f' && ((x - 7) / 3.4) ** 2 + ((y - 9.4) / 2.9) ** 2 <= 1) g[y][x] = 'k';
    if (a.muzzle) put(g, [[6, 10], [7, 10], [8, 10], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11]], 'z');
    if (a.patch) put(g, [[4, 7], [5, 7], [4, 8], [5, 8], [8, 7], [9, 7], [8, 8], [9, 8]], 'o');
    if (a.stripes) put(g, [[6, 4], [7, 4], [8, 4], [7, 5], [2, 8], [11, 8]], 'o');
    if (a.owl) put(g, [[4, 7], [5, 7], [8, 7], [9, 7], [4, 8], [9, 8]], 'w');
    put(g, a.ears === 'frog' ? [[3, 3], [10, 3]] : [[5, 8], [8, 8]], a.patch ? 'w' : 'o');                 // 눈
    if (a.ears === 'frog') put(g, [[3, 2], [4, 2], [9, 2], [10, 2], [4, 3], [9, 3]], 'w');
    put(g, [[3, 10], [10, 10]], 'p');                                                                    // 볼
    if (a.beak) put(g, [[6, 10], [7, 10]], 'b'); else if (a.snout) put(g, [[6, 10], [7, 10], [6, 11], [7, 11]], 's'); else if (a.nose) put(g, [[6, 9], [7, 9], [6, 10], [7, 10]], 'o'); else put(g, [[6, 10], [7, 10]], 'o');
    return { g, pal: { o: '#224A45', f: a.face, e: E, i: a.inner || E, k: a.mask || a.face, z: a.muzzle || a.face, w: '#FFFFFF', p: '#FFB392', b: '#F08A3C', s: '#FF9E9E' } };
  }
  function animal(a, size, label) { const { g, pal } = animalGrid(a); return pixels(g, pal, size, label); }
  /* 픽셀게임즈 게임 속 캐릭터 '새싹이' (신문 삽화 모니터 화면) */
  function mascotGrid(mood = 'happy') {
    const g = blob(20, 21, 10, 13.2, 8.2, 6.9, 'm', 'o');
    for (let y = 0; y < 21; y++) for (let x = 0; x < 20; x++) if (g[y][x] === 'm' && (x - 10) * 0.5 + (y - 13) > 3.2) g[y][x] = 'M';
    put(g, [[5, 10], [6, 9], [7, 9]], 'w');
    put(g, mood === 'wow' ? [[6, 12], [7, 12], [6, 13], [7, 13], [12, 12], [13, 12], [12, 13], [13, 13]] : [[7, 12], [7, 13], [12, 12], [12, 13]], 'o');
    put(g, [[5, 15], [6, 15], [13, 15], [14, 15]], 'p');
    put(g, mood === 'wow' ? [[9, 15], [10, 15], [9, 16], [10, 16]] : [[9, 15], [10, 15]], 'o');
    put(g, [[10, 3], [10, 4], [10, 5]], 'o');
    put(g, [[7, 2], [8, 2], [6, 3], [7, 3], [8, 3], [9, 3], [7, 4], [8, 4]], 'l');
    put(g, [[11, 1], [12, 1], [13, 1], [11, 2], [12, 2], [13, 2], [14, 2], [12, 3], [13, 3]], 'l');
    put(g, [[6, 20], [7, 20], [12, 20], [13, 20]], 'o');
    return { g, pal: { o: '#224A45', m: '#42B89E', M: '#2E9C84', w: '#DDF4E8', p: '#FFB392', l: '#7FD3B8' } };
  }
  const hashStr = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const AV_BG = ['#DDF4E8', '#E4F4FC', '#FFEDE4', '#FFF6E8'];
  function avatarOf(seed) { const h = hashStr(String(seed || '')); return { a: ANIMALS[h % ANIMALS.length], bg: AV_BG[(h >>> 8) % AV_BG.length] }; }
  function avatar(seed, size = 32) { const { a, bg } = avatarOf(seed); return `<span class="av" style="width:${size}px;height:${size}px;background:${bg}">${animal(a, Math.round(size * 0.86), a.name)}</span>`; }
  const animalByKey = k => ANIMALS.find(a => a.k === k) || ANIMALS[0];

  return { logo, icon, ICONS, IPAL, pixPaths, kangaroo, POSES, mark, wordmark, favicon, ICON, mascot, mascotGrid, cloud, avatar, avatarOf, animal, animalGrid, animalByKey, ANIMALS, tint };
})();
