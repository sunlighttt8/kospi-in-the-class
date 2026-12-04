/* =============================================================================
   코스피 인더 주머니 — 브랜드 (캥거루 마스코트 · 종목 도트 아이콘 · 앱 마크)
   · 종목 아이콘: 16×16 도트 한 덩어리. 기업색 3단(진함·기본·연함) + 흰색·먹색·금색만 써서 작게 봐도 또렷하게.
     회사는 동그라미, ETF·채권은 둥근 네모 위에 그려요. 14종 (주식 10 · 지수ETF 주머니 · 채권 증서 · 레버리지 두 겹 화살표 · 인버스 반대 화살표)
   · 마스코트: 주머니 캥거루 9가지 동작 (assets/img/mascot/kangaroo-*.png)
   ============================================================================= */
const BRAND = (() => {
  const W = '#FFFFFF';
  /* 도트 아이콘 팔레트 (테두리 · 크림 · 민트 · 하늘 · 회색 · 살구 · 노랑 · 보라) */
  /* 도트 아이콘 16×16: b 기업색 · d 진한 기업색 · l 연한 기업색 · w 흰색 · k 먹색 · a 금색 · p 도장색 */
  const INK = '#2A2420', GOLD = '#F2B233', SEAL = '#D9644A';
  const ICONS = {
    hwa: [  // 플라스크
      '................',
      '.....cccccc.....',
      '......effc......',
      '......cffc......',
      '......effc......',
      '.....eghhic.....',
      '....ehhhhhhj....',
      '...chhhhhhhhc...',
      '...emmmmmmmme...',
      '..cmmnmmmmmmme..',
      '..emmfmmmmnmmc..',
      '..cmmmmmmmommc..',
      '..emmmmmmmmmmc..',
      '..heeeeeeeeecf..',
      '...ccccccccce...',
      '................'],
    life: [  // 우산
      '................',
      '......jee.......',
      '.....ffffflj....',
      '...cffffffffj...',
      '.jffgffffffffj..',
      '.ffgffffffffff..',
      'cfffffffffffffc.',
      'ecfceffcffeffee.',
      'll.ll.lkh.......',
      '......ikh.......',
      '......ikh.......',
      '......ikh.......',
      '......ikh..k....',
      '......ihkhhk....',
      '........hhhi....',
      '................'],
    bank: [  // 돼지 저금통
      '........cc......',
      '.......ceac.....',
      '.......cfac.....',
      '....gg..cc......',
      '....gg..........',
      '...hgbbhhbbbb...',
      '..bbbbbiiibbebb.',
      '.jbkwbbbbbbbebb.',
      'gjbkwbbbbbbbbbhg',
      'gjbbbbbbbbbbbbhg',
      'gjbbbbbbbbbbbbhg',
      '.hbbbbbbbbbbbhg.',
      '..hhhhhhhhhhhgj.',
      '...bgg....ggg...',
      '...bgg....ggg...',
      '................'],
    car: [  // 자동차
      '................',
      '................',
      '................',
      '...cbbcbbc......',
      '..cwwbwwwbcc....',
      '..cwwbwwwbbb....',
      '.cbwwbwwwbbbb...',
      'cbbbbbbbbbbbecc.',
      'cfbbbbbbbbbbbghh',
      'cbbiibbbbiiibbcc',
      'cckwwkcckkwkkc..',
      '..kwwk..kkwkk...',
      '...kk....kkk....',
      '................',
      '................',
      '................'],
    steel: [  // H빔
      '................',
      '................',
      '..ceeeeeeeeeee..',
      '..bfffffffffff..',
      '..bfffffffffff..',
      '......gggf......',
      '......gggf......',
      '......gggf......',
      '......eggf......',
      '......bbgf......',
      '..llllllllllll..',
      '..cggeeeggeege..',
      '..bfffffffffff..',
      '................',
      '................',
      '................'],
    elec: [  // 별
      '................',
      '................',
      '.......bb.......',
      '......cbeb......',
      '......bbbe......',
      '......bfbe......',
      '.bbbbbbbbebbbbc.',
      '..ebbfbbbbbbbe..',
      '...gbbbbbbbbe...',
      '....bbbbbbbe....',
      '....ebbbbbbe....',
      '...ebbbhhbbbb...',
      '..bbbeehgebbbe..',
      '..beehh..hhhee..',
      '................',
      '................'],
    net: [  // 지구
      '................',
      '......ccec......',
      '....cccllcce....',
      '..eccclcelcccf..',
      '..ecclcccclcce..',
      '.gecclcccelcccg.',
      '.hllllllllllllh.',
      '.ceccleeeelccec.',
      '.ccccleeccleccc.',
      '.fgllllllllllge.',
      '..fcclcccclccf..',
      '..fcclcccclcce..',
      '...ccclcclccc...',
      '....cccllcce....',
      '......feef......',
      '................'],
    telecom: [  // 게임패드
      '................',
      '................',
      '................',
      '...bbbbbbbbbb...',
      '..bbbbbbbbbbbb..',
      '.bbkbbbbbbbbbbb.',
      '.bkkkbbbbbwbbbb.',
      '.bbkbbbbbwbwbbb.',
      '.bbbbbbbbbwbbbb.',
      '.bbbbbbbbbbbbbb.',
      '.dbbbddddddbbbd.',
      '..dbd......dbd..',
      '...d........d...',
      '................',
      '................',
      '................'],
    pharm: [  // 캡슐
      '................',
      '.........cccc...',
      '........cbbbbc..',
      '.......cbbebbbc.',
      '......cbfbbbbbc.',
      '.....cgbbbbbbbc.',
      '....ceeecbbbbc..',
      '...ceeeeegbgc...',
      '..cheeeeeiccj...',
      '.mjeeeeeemjm....',
      '.ceeeeeenj......',
      '.ceeeeemj.......',
      '.ceeeeec........',
      '..cieeg.........',
      '...ccc..........',
      '................'],
    tech: [  // 칩
      '................',
      '....d.d.d.d.....',
      '....d.d.d.d.....',
      '..bbbbbbbbbbb...',
      'ddbbbbbbbbbbbdd.',
      '..bblllllllbb...',
      'ddbblbbbbblbbdd.',
      '..bblbaaablbb...',
      'ddbblbaaablbbdd.',
      '..bblbbbbblbb...',
      'ddbblllllllbbdd.',
      '..bbbbbbbbbbb...',
      '..bbbbbbbbbbb...',
      '....d.d.d.d.....',
      '....d.d.d.d.....',
      '................'],
    etf: [  // 주머니
      '................',
      '......k..k......',
      '.......kk.......',
      '......kkkk......',
      '.....bbbbbb.....',
      '....bbbbbbbb....',
      '...bblbbbbbbb...',
      '..bblbbaaaabbb..',
      '..bbbbawwaaabb..',
      '..bbbbawaaaabb..',
      '..bbbbaaaaaabb..',
      '..bbbbbaaaabbb..',
      '...dbbbbbbbbd...',
      '....dddddddd....',
      '................',
      '................'],
    bond: [  // 증서
      '................',
      '.ccccccccccccc..',
      '.ceeeeeeeeeeec..',
      '.cfffffffffffc..',
      '.cfgggggggggfc..',
      '.cfffffffffffc..',
      '.cfgggggggggfc..',
      '.cfffffffffffc..',
      '.cfggggggffffc..',
      '.cfffffffffffc..',
      '.cfffffffhiifc..',
      '.cffffffjhhhic..',
      '.cccccccihhhhc..',
      '........jh.ih...',
      '........i...i...',
      '................'],
    lev: [  // 두 겹 화살표
      '................',
      '.......bb.......',
      '......bbbb......',
      '.....bbbbbb.....',
      '....bbbbbbbb....',
      '...bbbb..bbbb...',
      '..bbb......bbb..',
      '.......dd.......',
      '......dddd......',
      '.....dddddd.....',
      '....dddddddd....',
      '...dddd..dddd...',
      '..ddd......ddd..',
      '................',
      '................',
      '................'],
    inv: [  // 반대 화살표
      '................',
      '...dd...........',
      '..dddd..........',
      '.dddddd.........',
      'dddddddd........',
      '...dd......bb...',
      '...dd......bb...',
      '...dd......bb...',
      '...dd......bb...',
      '...dd......bb...',
      '...dd...bbbbbbbb',
      '.........bbbbbb.',
      '..........bbbb..',
      '...........bb...',
      '................',
      '................'],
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
  const hexRgb = hex => { const n = parseInt(String(hex).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixHex = (hex, to, a) => { const c = hexRgb(hex), t = hexRgb(to); return '#' + c.map((v, i) => Math.round(v + (t[i] - v) * a).toString(16).padStart(2, '0')).join(''); };
  const tint = (hex, a = 0.15) => mixHex(hex, '#FFFFFF', 1 - a);
  const palOf = color => ({ b: color, d: mixHex(color, '#28201B', 0.38), l: mixHex(color, '#FFFFFF', 0.5), w: '#FFFFFF', k: INK, a: GOLD, p: SEAL });
  /* v6.2 도트 작업실에서 다시 그린 아이콘의 음영 색 (기업색 3단 · 흰색 · 먹색 · 금색 · 도장색 밖의 색) */
  const ICON_PAL = {
    bank: { c: "#F6A816", e: "#FEE4EB", f: "#FBD6A1", g: "#B24F6B", h: "#CC6280", i: "#54313B", j: "#F8AABF" },
    bond: { c: "#906144", e: "#B5947C", f: "#FEF5E7", g: "#DAB291", h: "#F16045", i: "#DB4F3B", j: "#F17C5F" },
    car: { c: "#1A4AB1", e: "#5576B2", f: "#A4C4F3", g: "#C8C65A", h: "#F7C22A", i: "#28344F" },
    elec: { c: "#F9C14B", e: "#E79F14", f: "#FEF8E3", g: "#9F700D", h: "#B98B28" },
    hwa: { c: "#09726A", e: "#0E8177", f: "#A7EADF", g: "#74D5C5", h: "#8CE4D6", i: "#6EC2B7", j: "#308C84", m: "#07B297", n: "#D0F7F2", o: "#EAF8F2" },
    life: { c: "#1C74CB", e: "#0E58A9", f: "#2E97FC", g: "#DAEDFD", h: "#201918", i: "#B5C5CF", j: "#558FCC" },
    net: { c: "#7C4FE7", e: "#7444E3", f: "#6C38DF", g: "#AB8CED", h: "#936DE6" },
    pharm: { c: "#39812E", e: "#FBFAE8", f: "#A0E08A", g: "#499D36", h: "#D6F1D0", i: "#E0F8DD", j: "#5A924F", m: "#A2CC98", n: "#8EB47A" },
    steel: { c: "#ADB6C8", e: "#919DB4", f: "#4F5769", g: "#8894AE" }
  };
  const iconPal = (k, color) => Object.assign(palOf(color), ICON_PAL[k]);
  const byKey = {}; COMPANIES.forEach(c => { byKey[c.k] = c; });
  const infoOf = k => byKey[k] || (typeof productOf === 'function' ? productOf(k) : null) || { name: k, color: '#8E8B82' };
  /* 종목 로고: 회사는 동그라미, ETF·채권은 둥근 네모 (연한 기업색 바탕 + 도트 아이콘이 2/3 크기) */
  function logo(k, size = 40, extra = '') {
    const g = ICONS[k]; if (!g) return '';
    const c = infoOf(k), prod = !byKey[k], n = g.length, box = n / 0.66, pad = (box - n) / 2;
    const bg = prod ? `<rect width="${box}" height="${box}" rx="${(box * 0.3).toFixed(2)}" fill="${tint(c.color)}"/>` : `<circle cx="${box / 2}" cy="${box / 2}" r="${box / 2}" fill="${tint(c.color)}"/>`;
    return `<svg class="logo-svg ${prod ? 'prod' : ''}" viewBox="0 0 ${box.toFixed(2)} ${box.toFixed(2)}" width="${size}" height="${size}" role="img" aria-label="${c.name}" ${extra}>${bg}<g transform="translate(${pad.toFixed(2)} ${pad.toFixed(2)})" shape-rendering="crispEdges">${pixPaths(g, iconPal(k, c.color))}</g></svg>`;
  }
  /* 아이콘만 (배경 없음) */
  function icon(k, size = 32) { const g = ICONS[k]; return g ? `<svg class="pix-ic" viewBox="0 0 ${g.length} ${g.length}" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${pixPaths(g, iconPal(k, infoOf(k).color))}</svg>` : ''; }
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
    return pixels(g, { o: '#E2DDD3', w: '#FFFFFF' }, size);
  }

  /* ---------- 학생 아바타: 픽셀 동물 13종 (참가자 id로 고정) ---------- */
  const ANIMALS = [
    { k: 'cat', name: '고양이', face: '#FFD9A8', ears: 'tri' }, { k: 'dog', name: '강아지', face: '#F3D2B3', ears: 'flop', ear: '#B9825A' },
    { k: 'rabbit', name: '토끼', face: '#FFFFFF', ears: 'long', inner: '#FFB392' }, { k: 'bear', name: '곰', face: '#C98E5F', ears: 'round', muzzle: '#F3D2B3' },
    { k: 'panda', name: '판다', face: '#FFFFFF', ears: 'round', ear: '#46281F', patch: true }, { k: 'fox', name: '여우', face: '#F59A5C', ears: 'tri', muzzle: '#FFFFFF' },
    { k: 'frog', name: '개구리', face: '#A6D69A', ears: 'frog' }, { k: 'chick', name: '병아리', face: '#FFE070', ears: 'tuft', beak: true },
    { k: 'pig', name: '돼지', face: '#FFC2C2', ears: 'tri', ear: '#FF9E9E', snout: true }, { k: 'tiger', name: '호랑이', face: '#FFB25E', ears: 'round', stripes: true, muzzle: '#FFFFFF' },
    { k: 'koala', name: '코알라', face: '#C8C3BA', ears: 'big', nose: true }, { k: 'penguin', name: '펭귄', face: '#4A403A', ears: 'none', mask: '#FFFFFF', beak: true },
    { k: 'owl', name: '부엉이', face: '#B88A5E', ears: 'tri', ear: '#8A6142', owl: true },
  ];
  /* 동물 얼굴 칸 목록 + 색 (신문 삽화에서도 같은 얼굴을 씀) */
  /* v6.2 도트 작업실에서 고친 동물 얼굴은 격자 그대로 */
  const ANIMAL_GRID = {
    frog: { rows: ['..............', '...oo....oo...', '..owwo..owwo..', '..oowoooowoo..', '..oooffffooo..', '..offffffffo..', '..offffffffo..', '.offffffffffo.', '.offffffffffo.', '..offffffffo..', '..opffooffpo..', '...offffffo...', '....oooooo....', '..............'], pal: {"b": "#F08A3C", "f": "#A6D69A", "o": "#46281F", "p": "#FFB392", "s": "#FF9E9E", "w": "#FFFFFF"} },
  };
  function animalGrid(a) {
    const fixed = ANIMAL_GRID[a.k]; if (fixed) return { g: fixed.rows.map(r => [...r]), pal: { ...fixed.pal } };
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
    return { g, pal: { o: '#46281F', f: a.face, e: E, i: a.inner || E, k: a.mask || a.face, z: a.muzzle || a.face, w: '#FFFFFF', p: '#FFB392', b: '#F08A3C', s: '#FF9E9E' } };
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
    return { g, pal: { o: '#46281F', m: '#6DB58A', M: '#549C72', w: '#E9F4E5', p: '#FFB392', l: '#A3D6A8' } };
  }
  const hashStr = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const AV_BG = ['#F2ECE1', '#E5EFE8', '#F8E6DC', '#F7EFD9'];
  function avatarOf(seed) { const h = hashStr(String(seed || '')); return { a: ANIMALS[h % ANIMALS.length], bg: AV_BG[(h >>> 8) % AV_BG.length] }; }
  function avatar(seed, size = 32) { const { a, bg } = avatarOf(seed); return `<span class="av" style="width:${size}px;height:${size}px;background:${bg}">${animal(a, Math.round(size * 0.86), a.name)}</span>`; }
  const animalByKey = k => ANIMALS.find(a => a.k === k) || ANIMALS[0];

  /* 첫 화면 메뉴 도트 아이콘 (16×16 · 밤색 테두리): 수업 열기 = 칠판, 혼자 연습 = AI 로봇, 진행 화면 미리 보기 = 화면 */
  const UI_PAL = { o: '#46281F', n: '#C68B52', M: '#5A9A72', w: '#FFFFFF', y: '#F2C45C', s: '#B6D7E2', p: '#F2A8B5', r: '#D9574D', G: '#A49D92' };
  const UI_ICONS = {
    board: ['................', '.oooooooooooooo.', '.onnnnnnnnnnnno.', '.onMMMMMMMMMMno.', '.onMMMMMMMMMyno.', '.onMMMMMMMMwMno.', '.onMMMwMMMwMMno.', '.onMMwMwMwMMMno.', '.onMwMMMwMMMMno.', '.onwMMMMMMMMMno.', '.onnnnnnnnnnnno.', '.oooooooooooooo.', '....o......o....', '...o........o...', '..oo........oo..', '................'],
    robot: ['................', '.......yy.......', '.......oo.......', '...oooooooooo...', '..osssssssssso..', '..osssssssssso..', '..osswosswosso..', '.oossoossoossoo.', '..osssssssssso..', '..ospsssssspso..', '..osssossossso..', '..ossssoosssso..', '..osssssssssso..', '...oooooooooo...', '................', '................'],
    screen: ['................', '.oooooooooooooo.', '.osssssssssssso.', '.oswsssssssssso.', '.osssssrsssssso.', '.osssssrrssssso.', '.osssssrrrsssso.', '.osssssrrssssso.', '.osssssrsssssso.', '.osssssssssssso.', '.oGGGGGGGGGGGGo.', '.oooooooooooooo.', '.......oo.......', '.....oooooo.....', '................', '................'],
  };
  function uiIcon(k, size = 32) { const g = UI_ICONS[k]; return g ? `<svg class="pix-ui" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${pixPaths(g, UI_PAL)}</svg>` : ''; }

  return { uiIcon, logo, icon, ICONS, pixPaths, kangaroo, POSES, mark, wordmark, favicon, ICON, mascot, mascotGrid, cloud, avatar, avatarOf, animal, animalGrid, animalByKey, ANIMALS, tint };
})();
