/* =============================================================================
   코스피 인 더 클래스 — 브랜드 (게임 마크 · 가상 기업 10곳의 심볼)
   모든 심볼은 이 게임을 위해 새로 그린 오리지널 도형입니다. 48×48 격자, 흰 도형 + 기업 색 원.
   ============================================================================= */
const BRAND = (() => {
  const W = '#FFFFFF';
  /* 기업 심볼: c = 기업 색(구멍·눈 등 안쪽 디테일에 사용) */
  const GLYPH = {
    // 새솔케미칼 — 벤젠 고리(육각형 + 원): 화학
    hwa: c => `<path d="M24 9.5 36.6 16.75v14.5L24 38.5 11.4 31.25v-14.5Z" fill="none" stroke="${W}" stroke-width="4.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="5.6" fill="none" stroke="${W}" stroke-width="3.2"/>`,
    // 포근생명 — 방패 속 하트: 지켜주는 보험
    life: c => `<path d="M24 8.5 36.5 13.2v9.6c0 8-5.4 13.6-12.5 16.7C16.9 36.4 11.5 30.8 11.5 22.8v-9.6Z" fill="${W}"/><path d="M24 30.2c-.4 0-.8-.2-1.1-.4-3.9-3-6-5.3-6-7.9 0-2.2 1.7-3.9 3.8-3.9 1.4 0 2.6.7 3.3 1.8.7-1.1 1.9-1.8 3.3-1.8 2.1 0 3.8 1.7 3.8 3.9 0 2.6-2.1 4.9-6 7.9-.3.2-.7.4-1.1.4Z" fill="${c}"/>`,
    // 새싹은행 — 동전에서 돋아난 새싹: 저축이 자라요
    bank: c => `<circle cx="24" cy="25.5" r="13.6" fill="${W}"/><path d="M24 34.6V24.4" stroke="${c}" stroke-width="2.9" stroke-linecap="round"/><path d="M23.8 25.6c-1.1-4.9-4.7-7.6-9.2-7.2.3 4.6 3.9 7.8 9.2 7.2Z" fill="${c}"/><path d="M24.2 23.6c1-4.6 4.4-7.1 8.6-6.7-.3 4.3-3.6 7.2-8.6 6.7Z" fill="${c}"/>`,
    // 누리모터스 — 운전대: 달리는 즐거움
    car: c => `<circle cx="24" cy="24" r="12.6" fill="none" stroke="${W}" stroke-width="4.2"/><path d="M12.4 22.2c3.4-1.6 7.3-2.4 11.6-2.4s8.2.8 11.6 2.4" fill="none" stroke="${W}" stroke-width="4.2" stroke-linecap="round"/><path d="M24 26.5V36" stroke="${W}" stroke-width="4.2" stroke-linecap="round"/><circle cx="24" cy="25.2" r="3.6" fill="${W}"/>`,
    // 푸른제약 — 반쯤 찬 캡슐
    pharm: c => `<g transform="rotate(-45 24 24)"><rect x="17" y="8.5" width="14" height="31" rx="7" fill="none" stroke="${W}" stroke-width="3.4"/><path d="M17 24h14v8.5a7 7 0 0 1-14 0Z" fill="${W}"/></g>`,
    // 굳센철강 — H형강 단면
    steel: c => `<path d="M12.5 11.5h23v6.2h-8.4v12.6h8.4v6.2h-23v-6.2h8.4V17.7h-8.4Z" fill="${W}"/>`,
    // 별빛전자 — 반짝이는 별 두 개
    elec: c => `<path d="M21.5 8c1.3 8 4.6 11.3 12.6 12.6-8 1.3-11.3 4.6-12.6 12.6-1.3-8-4.6-11.3-12.6-12.6 8-1.3 11.3-4.6 12.6-12.6Z" fill="${W}"/><path d="M33.6 28.4c.6 3.3 2 4.7 5.3 5.3-3.3.6-4.7 2-5.3 5.3-.6-3.3-2-4.7-5.3-5.3 3.3-.6 4.7-2 5.3-5.3Z" fill="${W}"/>`,
    // 온마당 — 모두가 모이는 말풍선 마당
    net: c => `<path d="M14.5 11.5h19a5 5 0 0 1 5 5v10.2a5 5 0 0 1-5 5H22.2l-6.9 5.6v-5.6h-.8a5 5 0 0 1-5-5V16.5a5 5 0 0 1 5-5Z" fill="${W}"/><circle cx="18.2" cy="21.6" r="2.25" fill="${c}"/><circle cx="24" cy="21.6" r="2.25" fill="${c}"/><circle cx="29.8" cy="21.6" r="2.25" fill="${c}"/>`,
    // 다온세미콘 — 반도체 칩
    tech: c => `<rect x="14.5" y="14.5" width="19" height="19" rx="3.4" fill="${W}"/><rect x="19.6" y="19.6" width="8.8" height="8.8" rx="1.6" fill="${c}"/><path d="M19.5 9.5v4M24 9.5v4M28.5 9.5v4M19.5 34.5v4M24 34.5v4M28.5 34.5v4M9.5 19.5h4M9.5 24h4M9.5 28.5h4M34.5 19.5h4M34.5 24h4M34.5 28.5h4" stroke="${W}" stroke-width="2.6" stroke-linecap="round"/>`,
    // 두근게임 — 하트 속 게임 버튼
    telecom: c => `<path d="M24 38.2c-.7 0-1.3-.2-1.9-.7C14.1 31.2 9.8 26.7 9.8 21.2c0-4.5 3.4-7.9 7.7-7.9 2.7 0 5 1.3 6.5 3.4 1.5-2.1 3.8-3.4 6.5-3.4 4.3 0 7.7 3.4 7.7 7.9 0 5.5-4.3 10-12.3 16.3-.6.5-1.2.7-1.9.7Z" fill="${W}"/><path d="M16.6 22.6h6.2M19.7 19.5v6.2" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="28.4" cy="20.8" r="1.85" fill="${c}"/><circle cx="31.4" cy="24.6" r="1.85" fill="${c}"/>`,
  };
  /* ETF·채권 심볼: 회사(원)와 구분되게 둥근 사각형 바탕 */
  const PGLYPH = {
    // 지수 ETF — 바구니에 담긴 여러 회사(막대)
    etf: c => `<rect x="14.6" y="9.6" width="5" height="10" rx="1.6" fill="${W}"/><rect x="21.5" y="6.4" width="5" height="13.2" rx="1.6" fill="${W}"/><rect x="28.4" y="11.8" width="5" height="7.8" rx="1.6" fill="${W}"/><path d="M10.5 21.6h27l-3.3 14.6a2.8 2.8 0 0 1-2.7 2.2H16.5a2.8 2.8 0 0 1-2.7-2.2Z" fill="${W}"/><path d="M18 26.6v6.6M24 26.6v6.6M30 26.6v6.6" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
    // 국고채 — 도장이 찍힌 증서
    bond: c => `<rect x="11.5" y="8.5" width="25" height="31" rx="3.2" fill="${W}"/><path d="M16.5 15.5h15M16.5 20.5h15M16.5 25.5h8.5" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><circle cx="30" cy="31.6" r="4.4" fill="${c}"/><circle cx="30" cy="31.6" r="1.9" fill="${W}"/>`,
    // 레버리지 — 겹친 화살표 두 개 (하루 2배)
    lev: c => `<path d="M13.5 24.5 24 14l10.5 10.5M13.5 35 24 24.5 34.5 35" fill="none" stroke="${W}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    // 인버스 — 서로 반대로 가는 화살표
    inv: c => `<path d="M17.5 36.5v-23m0 0-6 6m6-6 6 6M30.5 11.5v23m0 0-6-6m6 6 6-6" fill="none" stroke="${W}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  const byKey = {}; COMPANIES.forEach(c => { byKey[c.k] = c; });
  function logo(k, size = 40, extra = '') {
    if (PGLYPH[k]) { const p = productOf(k); return `<svg class="logo-svg prod" viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="${p.name} 상품 표시" ${extra}><rect width="48" height="48" rx="14" fill="${p.color}"/>${PGLYPH[k](p.color)}</svg>`; }
    const c = byKey[k]; if (!c) return '';
    return `<svg class="logo-svg" viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="${c.name} 로고" ${extra}><circle cx="24" cy="24" r="24" fill="${c.color}"/>${GLYPH[k](c.color)}</svg>`;
  }
  /* 게임 마크: 딥틸 칠판 위 세 개의 캔들(하락·상승·상승)과 민트 받침 */
  function mark(size = 32) {
    return `<svg class="kitc-mark" viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="코스피 인 더 클래스"><rect width="48" height="48" rx="12" fill="#224A45"/>
      <path d="M14 15.5v18" stroke="#A4D9F3" stroke-width="2" stroke-linecap="round"/><rect x="10.5" y="19" width="7" height="10.5" rx="1.6" fill="#A4D9F3"/>
      <path d="M24 10v20" stroke="#FFB392" stroke-width="2" stroke-linecap="round"/><rect x="20.5" y="13.5" width="7" height="12.5" rx="1.6" fill="#FFB392"/>
      <path d="M34 6.5v19" stroke="#FFB392" stroke-width="2" stroke-linecap="round"/><rect x="30.5" y="9" width="7" height="13" rx="1.6" fill="#FFB392"/>
      <rect x="8" y="36" width="32" height="3.6" rx="1.8" fill="#42B89E"/></svg>`;
  }
  function wordmark(sub = true) {
    return `<span class="wordmark">${mark(30)}<span class="wm-text"><b>코스피 인 더 클래스</b>${sub ? '<small>KOSPI in the Class</small>' : ''}</span></span>`;
  }
  const favicon = () => 'data:image/svg+xml,' + encodeURIComponent(mark(64).replace('class="kitc-mark" ', 'xmlns="http://www.w3.org/2000/svg" '));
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

  /* ---------- 마스코트 '새싹이': 동글동글한 몸에 새싹이 난 캐릭터 ---------- */
  function mascot(size = 96, mood = 'happy') {
    const g = blob(20, 21, 10, 13.2, 8.2, 6.9, 'm', 'o');
    for (let y = 0; y < 21; y++) for (let x = 0; x < 20; x++) if (g[y][x] === 'm' && (x - 10) * 0.5 + (y - 13) > 3.2) g[y][x] = 'M';   // 오른쪽 아래 그늘
    put(g, [[5, 10], [6, 9], [7, 9]], 'w');                                                           // 반짝
    put(g, mood === 'wow' ? [[6, 12], [7, 12], [6, 13], [7, 13], [12, 12], [13, 12], [12, 13], [13, 13]] : [[7, 12], [7, 13], [12, 12], [12, 13]], 'o');   // 눈
    put(g, [[5, 15], [6, 15], [13, 15], [14, 15]], 'p');                                              // 볼
    put(g, mood === 'wow' ? [[9, 15], [10, 15], [9, 16], [10, 16]] : [[9, 15], [10, 15]], 'o');       // 입
    put(g, [[10, 3], [10, 4], [10, 5]], 'o');                                                          // 줄기
    put(g, [[7, 2], [8, 2], [6, 3], [7, 3], [8, 3], [9, 3], [7, 4], [8, 4]], 'l');                     // 왼쪽 잎
    put(g, [[11, 1], [12, 1], [13, 1], [11, 2], [12, 2], [13, 2], [14, 2], [12, 3], [13, 3]], 'l');    // 오른쪽 잎
    put(g, [[6, 20], [7, 20], [12, 20], [13, 20]], 'o');                                               // 발
    return pixels(g, { o: '#224A45', m: '#42B89E', M: '#2E9C84', w: '#DDF4E8', p: '#FFB392', l: '#7FD3B8' }, size, '마스코트 새싹이').replace('class="pix"', 'class="pix kitc-mascot"');
  }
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

  return { logo, mark, wordmark, favicon, GLYPH, ICON, mascot, mascotGrid, cloud, avatar, avatarOf, animal, animalGrid, animalByKey, ANIMALS };
})();
