/* =============================================================================
   코스피 인더 주머니 — 신문 삽화 (픽셀 도트)
   · 학생 아바타·마스코트와 같은 도트 스타일: 밤색 테두리 + 차분한 하늘·풀·살구·크림 팔레트
   · 80×50 칸 격자(한 칸 = 4단위, 320×200 viewBox). 같은 색이 이어지는 칸은 한 줄로 묶어 그립니다.
   · 장면마다 학생 아바타와 같은 동물 친구가 한 마리씩 등장합니다.
   · 기사 분야(sec)와 제목 낱말로 장면을 고릅니다(keyFor). API는 예전과 같아요: svg · keyFor · icon · mount
   ============================================================================= */
const ILLUST = (() => {
  const W = 80, H = 50, U = 4;
  /* 따뜻한 종이(#FAF9F6) 위에 어울리게: 테두리는 캥거루와 같은 짙은 밤색, 하늘·풀·살구는 한 톤 차분하게 */
  const PAL = {
    o: '#46281F', k: '#DDE9EA', K: '#C6DEE2', w: '#FFFFFF', c: '#FFF7EC', C: '#EFE0C6', d: '#DCC49E',
    m: '#79B58C', M: '#5A9A72', l: '#E6F1E3', L: '#B1D5B0', a: '#F4B79C', A: '#DD8462', y: '#F2C45C', Y: '#C99A36',
    r: '#D9574D', R: '#AE4038', b: '#5C89C9', B: '#3F67A6', s: '#B6D7E2', g: '#E0DBD2', G: '#A49D92', D: '#6E665C',
    n: '#C68B52', N: '#8A5A33', v: '#9579CF', V: '#6E56A8', P: '#F2A8B5', e: '#3E3631',
  };

  /* ---------- 칸 그리기 도구 ---------- */
  const grid = c => Array.from({ length: H }, () => Array(W).fill(c));
  const set = (g, x, y, c) => { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < H && x >= 0 && x < W && c) g[y][x] = c; };
  const get = (g, x, y) => (g[y] || [])[x];
  function fill(g, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, c); }
  function box(g, x, y, w, h, f, e = 'o') { fill(g, x, y, w, h, e); if (w > 2 && h > 2) fill(g, x + 1, y + 1, w - 2, h - 2, f); }
  /* 모양(칸 중심이 안에 있는지) → 채우고 가장자리는 테두리색 */
  function shape(g, inside, x0, y0, x1, y1, f, e) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) continue;
      const edge = e && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
      set(g, x, y, edge ? e : f);
    }
  }
  const ellipse = (g, cx, cy, rx, ry, f, e = 'o') => shape(g, (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1, Math.floor(cx - rx - 1), Math.floor(cy - ry - 1), Math.ceil(cx + rx + 1), Math.ceil(cy + ry + 1), f, e);
  const disc = (g, cx, cy, r, f, e = 'o') => ellipse(g, cx, cy, r, r, f, e);
  function poly(g, pts, f, e = 'o') {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const inside = (x, y) => { const px = x + 0.5, py = y + 0.5; let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; };
    shape(g, inside, Math.floor(Math.min(...xs)) - 1, Math.floor(Math.min(...ys)) - 1, Math.ceil(Math.max(...xs)) + 1, Math.ceil(Math.max(...ys)) + 1, f, e);
  }
  function line(g, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    for (;;) { set(g, x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  /* 사각형 안의 한 색을 다른 색으로 (오른쪽 그늘 등) */
  function recolor(g, x, y, w, h, from, to) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (get(g, x + i, y + j) === from) set(g, x + i, y + j, to); }
  function stamp(g, x, y, rows, map = {}) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') set(g, x + i, y + j, map[ch] || ch); })); }
  /* 동물 친구(학생 아바타와 같은 얼굴) · 마스코트 */
  let FACES = [];  // 장면을 그리는 동안 찍힌 동물 얼굴 위치(정사각형으로 자를 때 얼굴이 잘리지 않게)
  function face(g, x, y, key) {
    if (typeof BRAND === 'undefined' || !BRAND.animalGrid) return;
    const { g: a, pal } = BRAND.animalGrid(BRAND.animalByKey(key));
    FACES.push([x, x + (a[0] ? a[0].length : 8)]);
    a.forEach((row, j) => row.forEach((ch, i) => { if (ch !== '.') set(g, x + i, y + j, pal[ch]); }));
  }
  function sprout(g, x, y, mood) {
    if (typeof BRAND === 'undefined' || !BRAND.mascotGrid) return;
    const { g: a, pal } = BRAND.mascotGrid(mood);
    a.forEach((row, j) => row.forEach((ch, i) => { if (ch !== '.') set(g, x + i, y + j, pal[ch]); }));
  }

  /* ---------- 배경 ---------- */
  function sky(horizon = 40) {
    const g = grid('k');
    for (let y = horizon - 7; y < horizon; y++) for (let x = 0; x < W; x++) if (y >= horizon - 4 || (x + y) % 2 === 0) set(g, x, y, 'K');
    return g;
  }
  function ground(g, y, c = 'c', spot = 'C') {
    fill(g, 0, y, W, H - y, c); fill(g, 0, y, W, 1, 'o');
    for (let j = y + 2; j < H; j++) for (let x = 0; x < W; x++) if ((x * 7 + j * 5) % 13 === 0) set(g, x, j, spot);
  }
  function grass(g, y) {
    fill(g, 0, y, W, H - y, 'L'); fill(g, 0, y, W, 1, 'o');
    for (let j = y + 1; j < H; j++) for (let x = 0; x < W; x++) if ((x * 5 + j * 3) % 11 === 0) set(g, x, j, 'M');
  }
  function sun(g, cx, cy, r = 5) {
    [[0, -1], [0, 1], [-1, 0], [1, 0], [-.72, -.72], [.72, -.72], [-.72, .72], [.72, .72]].forEach(([dx, dy]) => { for (let t = r + 2; t <= r + 3; t++) set(g, cx + dx * t, cy + dy * t, 'y'); });
    disc(g, cx, cy, r, 'y', 'Y');
  }
  const CLOUD = ['.....gggg.........', '...ggwwwwgg.ggg...', '..gwwwwwwwwgwwwg..', '.gwwwwwwwwwwwwwwg.', 'gwwwwwwwwwwwwwwwwg', '.gggggggggggggggg.'];
  const cloud = (g, x, y) => stamp(g, x, y, CLOUD);
  const backdrop = (g, cx, cy, r, c = 'a') => disc(g, cx, cy, r, c, null);
  function floor(g, y) { fill(g, 0, y, W, H - y, 'C'); fill(g, 0, y, W, 1, 'o'); for (let x = 0; x < W; x += 2) set(g, x, y + 2, 'd'); }
  const sparkle = (g, x, y, c = 'w') => { set(g, x, y, c); set(g, x - 1, y, c); set(g, x + 1, y, c); set(g, x, y - 1, c); set(g, x, y + 1, c); };

  /* ---------- 작은 물건 ---------- */
  function barrel(g, x, y, c = 'A', hi = 'a') {
    box(g, x, y, 11, 13, c); fill(g, x + 1, y + 4, 9, 1, 'o'); fill(g, x + 1, y + 8, 9, 1, 'o');
    fill(g, x + 2, y + 1, 1, 3, hi); fill(g, x + 2, y + 5, 1, 3, hi); fill(g, x + 2, y + 9, 1, 3, hi);
    recolor(g, x + 7, y + 1, 3, 11, c, 'R');
  }
  function coin(g, cx, cy, r, mark) {
    disc(g, cx, cy, r, 'y', 'o'); disc(g, cx, cy, r - 2, 'y', 'Y');
    if (mark) stamp(g, cx - 2, cy - 3, mark);
  }
  const WON = ['Y...Y', 'Y.Y.Y', 'YYYYY', 'Y.Y.Y', 'YYYYY', '.Y.Y.', '.Y.Y.'];
  const DOLLAR = ['..Y..', '.YYYY', 'Y.Y..', '.YYY.', '..Y.Y', 'YYYY.', '..Y..'];
  const ARROW_UP = ['..r..', '.rrr.', 'rrrrr', '.rrr.', '.rrr.'];
  const ARROW_DN = ['.bbb.', '.bbb.', 'bbbbb', '.bbb.', '..b..'];
  function box3(g, x, y, w, h, c, top, side) {   // 상자(윗면·옆면이 보이는)
    poly(g, [[x, y + 3], [x + 3, y], [x + w + 3, y], [x + w, y + 3]], top || 'C');
    poly(g, [[x + w, y + 3], [x + w + 3, y], [x + w + 3, y + h - 3], [x + w, y + h]], side || 'd');
    box(g, x, y + 3, w + 1, h - 2, c);
  }
  function waves(g, y) { fill(g, 0, y, W, H - y, 's'); fill(g, 0, y, W, 1, 'o'); for (let j = y + 2; j < H; j += 3) for (let x = (j % 6); x < W; x += 6) { set(g, x, j, 'b'); set(g, x + 1, j, 'b'); set(g, x + 2, j - 1, 'w'); } }

  /* ---------- 장면 ---------- */
  /* 백신 장면 바탕 (80×50, 글자 = 팔레트 PAL) — v6.2 도트 작업실 */
  const VACCINE = [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkllllllllkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkllllllllllllllkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkllllllllllllllllDlkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkklllllllllllllllllDlGolkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkklllllllllllllllllDlGoollkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkkllllllllllllllllDDlGoollllkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkklllllllllllollllDlGGoollllllkkkkkkkkkkkkkookkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkklllllllllllowollDloooollllllllkkkkkkkkkooommoookkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkllllllllllowwwoDloolllllllllllkkkkkkooommmmmmmmoookkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkllllllllllowwwwwoGolllllllllllllkkkkommmmmmmmmmmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkklllllllloowwwwwwwoolllllllllllllkkkkommmmmmmmmmmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkllllllllowwwwwwwwwoollllllllllllllkkkommmmmmmmmwmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkklllllllowwowwwwwwooollllllllllllllkkkommmmmmmmwwmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkllllllowwosowwwwooolllllllllllllllkkkommmwmmmwwmmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkllllloowwosssowoooolllllllllllllllllkkommmwwmwwmmmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkllllowwwosssssooolllllllllooooooooolkkommmmwwwmmmmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkklllowwwosssssssollllllllllobbbbbbbolkkommmmmwmmmmmmmmokkkkkkkk',
    'kkkkkkkkkkkkkkkkkkllowwwossssssssollllllllllobbbbbbbolkkkommmmmmmmmmmmokkkkkkkkk',
    'kkkkkkkkkkkkkkkkkklowwoossssssssoollllllllllooooooooolkkkkommmmmmmmmmokkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkoowwosssssssssooollllllllllooooooooolkkkkkommmmmmmmokkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkowwwosssssssssooolllllllllllowwwwwwwolkkkkkkommmmmmokkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkowwwosssssssssooollllllllllllowwwwwwwolkkkkkkkommmmokkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkowwwossssssssooollllllllllllllowwwwwwwokkkkkkkkkommokkkkkkkkkkkkkk',
    'kkkkkkkkkkkkoowwwossssssssooolllllllllllllllowwwwwwwokkkkkkkkkkookkkkkkkkkkkkkkk',
    'kkkkkkkkkkkowwwwossssssssooollllllllllllllllowwwwwwwokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkkkowwwwwwossssssooolllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkkoowwwwwwwwossssooollllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkkogowwwwwwwooossooolllllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkkogggowwwwwooooooolllllllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkogggggowwwoookkoollllllllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkogggggggowoookkkkkklllllllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkogggggggooookkkkkkkkllllllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkkkkogggggooookkkkkkkkkklllllllllllllllllllosssssssokkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'KkKkKkogggooKkKkKkKkKkKkKkKllllllllllllllllloooooooookKkKkKkKkKkKkKkKkKkKkKkKkKk',
    'kKkKkKoogooKkKkKkKkKkKkKkKkKkllllllllllllllKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkK',
    'KkKkKoKkooKkKkKkKkKkKkKkKkKkKkKkllllllllKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKkKk',
    'KKKKoKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    'KKKoKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    'KKoKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    'oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'dCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdCdC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
  ];
  const SCENES = {
    oil: () => {
      const g = sky(40); sun(g, 66, 9, 5); cloud(g, 26, 4); ground(g, 40);
      line(g, 8, 39, 15, 7, 'o'); line(g, 9, 39, 16, 7, 'o'); line(g, 25, 39, 18, 7, 'o'); line(g, 24, 39, 17, 7, 'o');
      for (let y = 13; y < 40; y += 6) { const t = (y - 7) / 32, xl = 15.5 - 7 * t, xr = 17.5 + 7 * t; line(g, xl, y, xr, y, 'o'); if (y + 6 < 40) { const t2 = (y - 1) / 32; line(g, xl, y, 17.5 + 7 * t2, y + 6, 'G'); } }
      fill(g, 13, 5, 7, 2, 'o'); fill(g, 16, 2, 1, 3, 'o'); set(g, 17, 2, 'r'); set(g, 18, 2, 'r'); set(g, 17, 3, 'r');
      barrel(g, 32, 27); barrel(g, 44, 27); barrel(g, 38, 14, 'b', 's'); recolor(g, 45, 15, 3, 11, 'R', 'B');
      stamp(g, 54, 12, ['...o...', '..oeo..', '..oeo..', '.oeeeo.', 'oeeeeeo', 'oewweeo', 'oeweeeo', '.oeeeo.', '..ooo..']);
      face(g, 63, 26, 'bear');
      return g;
    },
    chem: () => {
      const g = sky(40); cloud(g, 52, 6); ground(g, 40);
      box(g, 4, 24, 40, 16, 'l');
      for (let i = 0; i < 3; i++) poly(g, [[4 + i * 13, 24], [4 + i * 13, 17], [17 + i * 13, 24]], 'L');
      for (let i = 0; i < 4; i++) box(g, 8 + i * 9, 29, 5, 5, 'k');
      box(g, 34, 6, 6, 18, 'C'); fill(g, 35, 8, 4, 2, 'r');
      disc(g, 41, 4, 2.6, 'w', 'g'); disc(g, 46, 3, 3.2, 'w', 'g'); disc(g, 52, 4, 2.4, 'w', 'g');
      box(g, 51, 18, 6, 8, 'w'); ellipse(g, 54, 32.5, 8.5, 7.5, 'w');
      for (let y = 31; y < 40; y++) for (let x = 46; x < 63; x++) if (get(g, x, y) === 'w') set(g, x, y, 'm');
      recolor(g, 57, 30, 6, 10, 'm', 'M'); set(g, 51, 33, 'w'); set(g, 54, 35, 'w'); set(g, 52, 36, 'w'); fill(g, 50, 17, 8, 1, 'o');
      face(g, 64, 26, 'fox');
      return g;
    },
    steel: () => {
      const g = sky(40); ground(g, 40, 'C', 'd');
      box(g, 3, 14, 26, 26, 'G'); poly(g, [[3, 14], [16, 6], [29, 14]], 'D'); box(g, 22, 2, 5, 12, 'D');
      disc(g, 25, 0, 2.2, 'g', null); disc(g, 29, -1, 2.6, 'g', null); for (let i = 0; i < 3; i++) box(g, 7 + i * 7, 20, 4, 6, 'y');
      box(g, 9, 31, 12, 9, 'D'); fill(g, 10, 32, 10, 2, 'A');
      poly(g, [[31, 15], [45, 15], [42, 24], [34, 24]], 'D'); fill(g, 33, 16, 11, 2, 'A'); fill(g, 34, 16, 6, 1, 'y');
      for (let y = 24; y < 33; y++) { set(g, 38, y, 'y'); set(g, 39, y, 'A'); }
      box(g, 32, 32, 14, 8, 'D'); fill(g, 33, 33, 12, 2, 'A'); fill(g, 34, 33, 8, 1, 'y');
      sparkle(g, 35, 28, 'y'); sparkle(g, 43, 27, 'y');
      const beam = (x, y, w) => { box(g, x, y, w, 2, 'g'); box(g, x + 2, y + 1, w - 4, 3, 'G'); box(g, x, y + 3, w, 2, 'g'); };
      beam(47, 35, 15); beam(49, 30, 13); beam(46, 25, 15);
      face(g, 64, 26, 'tiger');
      return g;
    },
    build: () => {
      const g = sky(40); sun(g, 10, 9, 4); cloud(g, 58, 3); ground(g, 40);
      for (let y = 8; y < 40; y++) { set(g, 24, y, 'o'); set(g, 27, y, 'o'); if (y % 3 === 0) line(g, 24, y, 27, y + 2, 'Y'); }
      fill(g, 16, 6, 36, 2, 'y'); fill(g, 16, 6, 36, 1, 'o'); fill(g, 16, 8, 36, 1, 'o'); fill(g, 17, 4, 6, 2, 'G'); box(g, 24, 3, 4, 3, 'y');
      line(g, 44, 9, 44, 19, 'o'); box(g, 36, 19, 17, 3, 'A'); fill(g, 37, 20, 15, 1, 'a');
      box(g, 52, 16, 22, 24, 'C'); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) box(g, 54 + c * 5, 18 + r * 5, 4, 4, 'k');
      line(g, 52, 16, 74, 39, 'G'); line(g, 74, 16, 52, 39, 'G');
      face(g, 4, 26, 'dog'); fill(g, 7, 27, 8, 2, 'y'); fill(g, 6, 29, 10, 1, 'Y'); fill(g, 7, 27, 8, 1, 'o');
      return g;
    },
    chip: () => {
      const g = sky(44); backdrop(g, 40, 23, 20); floor(g, 44);
      for (let i = 0; i < 6; i++) { fill(g, 27 + i * 5, 5, 2, 4, 'g'); fill(g, 27 + i * 5, 37, 2, 4, 'g'); fill(g, 21, 11 + i * 5, 4, 2, 'g'); fill(g, 55, 11 + i * 5, 4, 2, 'g'); }
      box(g, 24, 8, 32, 30, 'D'); box(g, 31, 15, 18, 16, 'M'); fill(g, 32, 16, 16, 1, 'L');
      line(g, 34, 19, 46, 19, 'y'); line(g, 34, 23, 40, 23, 'y'); line(g, 40, 23, 40, 28, 'y'); line(g, 43, 23, 46, 23, 'y'); line(g, 43, 23, 43, 28, 'y');
      set(g, 34, 19, 'w'); set(g, 46, 23, 'w'); set(g, 40, 28, 'w');
      sparkle(g, 60, 8); sparkle(g, 17, 32);
      face(g, 63, 31, 'owl');
      return g;
    },
    devices: () => {
      const g = sky(42); backdrop(g, 46, 20, 18); floor(g, 42);
      box(g, 12, 12, 30, 20, 'D'); box(g, 14, 14, 26, 16, 'b'); fill(g, 15, 15, 24, 2, 's'); fill(g, 16, 24, 3, 4, 'y'); fill(g, 21, 21, 3, 7, 'm'); fill(g, 26, 18, 3, 10, 'a');
      poly(g, [[8, 32], [46, 32], [50, 37], [4, 37]], 'g'); fill(g, 22, 33, 10, 2, 'G');
      box(g, 48, 18, 12, 21, 'e'); box(g, 49, 20, 10, 16, 'k'); fill(g, 51, 22, 6, 3, 'm'); fill(g, 51, 27, 6, 1, 'G'); fill(g, 51, 30, 4, 1, 'G'); set(g, 54, 37, 'w');
      face(g, 63, 28, 'cat');
      return g;
    },
    aircon: () => {
      const g = sky(40); sun(g, 10, 9, 5); ground(g, 40);
      box(g, 22, 3, 40, 37, 'c'); for (let y = 6; y < 40; y += 4) fill(g, 23, y, 38, 1, 'C');
      box(g, 46, 22, 12, 12, 'k'); fill(g, 51, 23, 1, 10, 'o'); fill(g, 47, 27, 10, 1, 'o');
      box(g, 26, 7, 26, 10, 'w'); for (let y = 12; y < 16; y += 2) fill(g, 28, y, 22, 1, 'g'); fill(g, 27, 8, 24, 1, 'l'); set(g, 48, 10, 'm'); set(g, 46, 10, 'r');
      for (let i = 0; i < 3; i++) { const x = 31 + i * 7; line(g, x, 19, x - 2, 22, 'b'); line(g, x - 2, 22, x, 25, 'b'); line(g, x, 25, x - 2, 28, 'b'); }
      box(g, 8, 21, 6, 18, 'w'); fill(g, 10, 27, 2, 10, 'r'); disc(g, 11, 37, 3.4, 'r');
      for (let i = 0; i < 4; i++) set(g, 15, 24 + i * 3, 'o');
      face(g, 64, 26, 'penguin'); fill(g, 76, 27, 1, 2, 's'); set(g, 77, 29, 's');
      return g;
    },
    car: () => {
      const g = sky(34); cloud(g, 6, 5); sun(g, 66, 8, 4);
      ellipse(g, 14, 36, 22, 9, 'L'); ellipse(g, 60, 37, 26, 10, 'L');
      fill(g, 0, 34, W, 16, 'D'); fill(g, 0, 34, W, 1, 'o'); fill(g, 0, 44, W, 1, 'G'); for (let x = 2; x < W; x += 10) fill(g, x, 39, 5, 1, 'w');
      poly(g, [[16, 22], [22, 15], [42, 15], [50, 22]], 'k'); fill(g, 32, 15, 1, 8, 'o');
      box(g, 10, 22, 48, 11, 'b'); fill(g, 11, 23, 46, 2, 's'); fill(g, 54, 25, 3, 2, 'y'); fill(g, 11, 26, 2, 2, 'r'); fill(g, 30, 27, 6, 1, 'B');
      disc(g, 21, 33, 4.2, 'e'); disc(g, 21, 33, 1.8, 'g', null); disc(g, 47, 33, 4.2, 'e'); disc(g, 47, 33, 1.8, 'g', null);
      face(g, 64, 20, 'rabbit');
      return g;
    },
    shop: () => {
      const g = sky(42); backdrop(g, 28, 21, 18); floor(g, 42);
      box(g, 16, 4, 22, 36, 'e'); box(g, 18, 7, 18, 28, 'w'); fill(g, 24, 5, 6, 1, 'G'); disc(g, 27, 37, 1.3, 'g', null);
      poly(g, [[21, 16], [33, 16], [32, 29], [22, 29]], 'a'); line(g, 24, 16, 24, 12, 'o'); line(g, 30, 16, 30, 12, 'o'); line(g, 24, 12, 30, 12, 'o'); fill(g, 24, 20, 6, 1, 'A');
      box3(g, 42, 28, 14, 12, 'n', 'd', 'N'); fill(g, 48, 31, 3, 9, 'y');
      box3(g, 46, 17, 11, 11, 'n', 'd', 'N'); fill(g, 51, 20, 2, 8, 'y');
      sparkle(g, 40, 8, 'y'); sparkle(g, 12, 14, 'y');
      face(g, 63, 28, 'chick');
      return g;
    },
    game: () => {
      const g = sky(42); backdrop(g, 40, 18, 17, 'l'); floor(g, 42);
      box(g, 18, 3, 40, 26, 'e'); box(g, 20, 5, 36, 22, 'k'); fill(g, 21, 21, 34, 5, 'L'); fill(g, 21, 21, 34, 1, 'M');
      sprout(g, 28, 4, 'happy'); stamp(g, 46, 9, ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']);
      box(g, 32, 29, 12, 3, 'D');
      poly(g, [[18, 34], [58, 34], [62, 44], [56, 47], [49, 41], [27, 41], [20, 47], [14, 44]], 'v'); recolor(g, 46, 35, 17, 13, 'v', 'V');
      fill(g, 23, 37, 6, 2, 'e'); fill(g, 25, 35, 2, 6, 'e'); disc(g, 50, 37, 1.4, 'y', null); disc(g, 54, 37, 1.4, 'r', null); disc(g, 52, 39.5, 1.4, 'b', null);
      face(g, 64, 28, 'frog');
      return g;
    },
    bank: () => {
      const g = sky(41); cloud(g, 52, 4); sun(g, 10, 8, 4); ground(g, 41);
      poly(g, [[8, 15], [30, 5], [52, 15]], 'C'); disc(g, 30, 11, 2.4, 'y');
      box(g, 8, 15, 45, 3, 'w'); for (let i = 0; i < 5; i++) { box(g, 11 + i * 9, 18, 4, 17, 'w'); fill(g, 13 + i * 9, 19, 1, 15, 'g'); }
      fill(g, 10, 18, 42, 17, 'k'); for (let i = 0; i < 5; i++) { box(g, 11 + i * 9, 18, 4, 17, 'w'); fill(g, 13 + i * 9, 19, 1, 15, 'g'); }
      box(g, 6, 35, 49, 3, 'C'); box(g, 4, 38, 53, 3, 'C');
      for (let i = 0; i < 3; i++) { box(g, 58, 36 - i * 2, 9, 3, 'y'); fill(g, 59, 37 - i * 2, 7, 1, 'Y'); }
      face(g, 64, 21, 'pig');
      return g;
    },
    rate: () => {
      const g = sky(41); backdrop(g, 58, 14, 12); ground(g, 41);
      poly(g, [[6, 16], [24, 8], [42, 16]], 'l'); box(g, 6, 16, 37, 3, 'w'); fill(g, 8, 19, 33, 16, 'k');
      for (let i = 0; i < 4; i++) { box(g, 9 + i * 9, 19, 4, 16, 'w'); fill(g, 11 + i * 9, 20, 1, 14, 'g'); }
      box(g, 4, 35, 41, 3, 'C'); box(g, 2, 38, 45, 3, 'C');
      stamp(g, 50, 6, ['.ooo.......oo', 'oyyyo....ooo.', 'oyyyo...oo...', '.ooo...oo....', '......oo.....', '.....oo......', '....oo...ooo.', '...oo...oyyyo', '..oo....oyyyo', '.oo......ooo.'], { y: 'a' });
      stamp(g, 52, 20, ARROW_UP); stamp(g, 60, 20, ARROW_DN);
      face(g, 64, 27, 'owl');
      return g;
    },
    fx: () => {
      const g = sky(42); disc(g, 40, 22, 15, 's'); for (let y = 9; y < 37; y++) for (let x = 25; x < 56; x++) if (get(g, x, y) === 's' && ((x * 3 + y * 5) % 17 < 5 || (x > 30 && x < 38 && y > 14 && y < 24) || (x > 43 && x < 50 && y > 24 && y < 31))) set(g, x, y, 'L');
      floor(g, 42);
      coin(g, 17, 24, 9, WON); coin(g, 63, 24, 9, DOLLAR);
      line(g, 28, 14, 52, 14, 'o'); stamp(g, 50, 12, ['o..', 'oo.', 'ooo', 'oo.', 'o..']);
      line(g, 28, 34, 52, 34, 'o'); stamp(g, 27, 32, ['..o', '.oo', 'ooo', '.oo', '..o']);
      face(g, 33, 28, 'koala');
      return g;
    },
    trade: () => {
      const g = sky(30); sun(g, 12, 8, 4); cloud(g, 34, 3);
      for (let y = 4; y < 31; y++) { set(g, 71, y, 'o'); set(g, 74, y, 'o'); if (y % 3 === 0) line(g, 71, y, 74, y + 2, 'r'); }
      fill(g, 50, 4, 28, 2, 'r'); fill(g, 50, 4, 28, 1, 'o'); line(g, 55, 6, 55, 12, 'o'); box(g, 51, 12, 9, 4, 'y');
      waves(g, 32); box(g, 58, 30, 22, 4, 'C');
      poly(g, [[4, 28], [54, 28], [50, 36], [8, 36]], 'D'); fill(g, 6, 29, 46, 2, 'r'); recolor(g, 3, 28, 53, 2, 'D', 'r');
      const cols = ['a', 'm', 'b', 'y', 'A', 'm', 'b'];
      cols.forEach((c, i) => box(g, 8 + i * 6, 22, 6, 6, c)); [0, 1, 2, 3, 4].forEach(i => box(g, 11 + i * 6, 16, 6, 6, cols[(i + 3) % cols.length]));
      box(g, 47, 18, 6, 10, 'w'); fill(g, 48, 20, 4, 2, 'k');
      face(g, 58, 16, 'penguin');
      return g;
    },
    insure: () => {
      const g = sky(41); cloud(g, 2, 3); cloud(g, 60, 2); ground(g, 41);
      for (let i = 0; i < 16; i++) { const x = (i * 23 + 5) % 78, y = 6 + (i * 11) % 18; if (x > 14 && x < 66 && y > 4) continue; set(g, x, y, 'b'); set(g, x, y + 1, 'b'); }
      const inside = (x, y) => y <= 19 && ((x + 0.5 - 40) / 24) ** 2 + ((y + 0.5 - 19) / 12) ** 2 <= 1;
      shape(g, inside, 15, 6, 65, 19, 'm', 'o');
      for (let y = 8; y < 19; y++) for (let x = 16; x < 65; x++) if (get(g, x, y) === 'm' && Math.floor((x - 16) / 8) % 2 === 1) set(g, x, y, 'l');
      for (let i = 0; i < 6; i++) { const cx = 20 + i * 8; for (let x = cx - 4; x <= cx + 4; x++) { const yy = 19 + Math.round(Math.sqrt(Math.max(0, 16 - (x - cx) ** 2)) / 2); set(g, x, yy, 'o'); } }
      line(g, 40, 6, 40, 37, 'o'); set(g, 40, 5, 'o'); line(g, 40, 37, 42, 39, 'o'); set(g, 43, 38, 'o');
      poly(g, [[22, 29], [31, 21], [40, 29]], 'r'); box(g, 24, 29, 14, 11, 'c'); box(g, 29, 33, 4, 7, 'n'); box(g, 25, 31, 3, 3, 'k'); box(g, 34, 31, 3, 3, 'k');
      face(g, 46, 27, 'panda');
      return g;
    },
    pharma: () => {
      const g = sky(43); backdrop(g, 40, 21, 18); floor(g, 43);
      disc(g, 62, 11, 7, 'w'); fill(g, 61, 7, 3, 9, 'm'); fill(g, 58, 10, 9, 3, 'm');
      box(g, 12, 13, 18, 28, 'w'); box(g, 12, 8, 18, 6, 'm'); fill(g, 13, 9, 16, 1, 'L'); box(g, 14, 20, 14, 11, 'l'); fill(g, 16, 23, 10, 1, 'M'); fill(g, 16, 26, 7, 1, 'M'); recolor(g, 25, 14, 4, 26, 'w', 'g');
      const cap = (x, y, c) => { ellipse(g, x + 3, y + 2.5, 3.2, 2.6, c); ellipse(g, x + 10, y + 2.5, 3.2, 2.6, 'w'); fill(g, x + 3, y + 1, 7, 3, c); fill(g, x + 7, y + 1, 3, 3, 'w'); fill(g, x + 3, y, 7, 1, 'o'); fill(g, x + 3, y + 4, 7, 1, 'o'); set(g, x + 6, y + 1, 'o'); set(g, x + 6, y + 2, 'o'); set(g, x + 6, y + 3, 'o'); };
      cap(34, 24, 'a'); cap(40, 33, 'b'); cap(33, 37, 'm');
      disc(g, 53, 37, 2.6, 'y'); set(g, 52, 37, 'Y'); set(g, 53, 37, 'Y'); set(g, 54, 37, 'Y');
      face(g, 63, 30, 'bear');
      return g;
    },
    vaccine: () => {  // v6.2 도트 작업실에서 고친 그림: 바탕 격자 + 고양이 얼굴
      const g = VACCINE.map(r => [...r]);
      face(g, 59, 30, 'cat');
      return g;
    },
    market: () => {
      const g = sky(42); floor(g, 42);
      box(g, 6, 3, 56, 30, 'e'); box(g, 8, 5, 52, 26, 'D');
      for (let y = 9; y < 30; y += 5) for (let x = 10; x < 58; x += 2) set(g, x, y, 'G');
      const C = [[22, 4, 'b'], [20, 4, 'r'], [21, 5, 'b'], [17, 5, 'r'], [16, 3, 'r'], [17, 4, 'b'], [13, 5, 'r'], [11, 4, 'r'], [9, 5, 'r']];
      C.forEach(([y, h, c], i) => { const x = 12 + i * 5; fill(g, x + 1, y - 2, 1, h + 4, 'g'); fill(g, x, y, 3, h, c); });
      line(g, 11, 27, 22, 25, 'y'); line(g, 22, 25, 33, 21, 'y'); line(g, 33, 21, 44, 18, 'y'); line(g, 44, 18, 55, 9, 'y'); stamp(g, 52, 7, ['.yyy', '..yy', '.y.y', 'y...']);
      box(g, 30, 33, 8, 4, 'G');
      face(g, 46, 30, 'tiger'); face(g, 63, 30, 'rabbit');
      return g;
    },
  };

  /* ---------- 기사 → 장면 ---------- */
  const BY_SEC = { '국제유가': 'oil', '화학': 'chem', '철강': 'steel', '건설': 'build', '반도체': 'chip', '전자': 'devices', '자동차': 'car', '인터넷': 'shop', '인터넷·게임': 'shop', '게임': 'game', '게임·플랫폼': 'game', '금융': 'bank', '보험': 'insure', '제약·바이오': 'pharma', '제약': 'pharma', '건강': 'pharma', '경제': 'rate', '통화정책': 'rate', '환율': 'fx', '무역': 'trade' };
  function keyFor(item) {
    const t = (item.hd || '') + ' ' + (item.sub || '');
    if (item.ill && SCENES[item.ill]) return item.ill;
    if (/에어컨|폭염/.test(t)) return 'aircon';
    if (/예방주사|백신/.test(t)) return 'vaccine';
    if (/공사|건설|인프라/.test(t) && item.sec === '철강') return 'build';
    if (/관세/.test(t)) return 'trade';
    return BY_SEC[item.sec] || 'market';
  }

  /* ---------- 격자 → SVG (가로로 이어지는 같은 색은 한 사각형) ---------- */
  function toRects(g, unit) {
    let out = '';
    for (let y = 0; y < g.length; y++) {
      const row = g[y]; let x = 0;
      while (x < row.length) {
        const c = row[x]; let x2 = x + 1; while (x2 < row.length && row[x2] === c) x2++;
        const col = PAL[c] || (c && c[0] === '#' ? c : null);
        if (col) out += `<rect x="${x * unit}" y="${y * unit}" width="${(x2 - x) * unit}" height="${unit}" fill="${col}"/>`;
        x = x2;
      }
    }
    return out;
  }
  const cache = {};
  function build(k) {
    if (cache[k]) return cache[k];
    FACES = [];
    const body = toRects(SCENES[k](), U);
    // 정사각형 창(50칸): 첫 동물 얼굴은 꼭 담고, 다른 얼굴은 반쯤 잘리지 않게, 되도록 가운데로
    let sq = (W - H) / 2, best = -1e9;
    if (FACES.length) for (let x = 0; x <= W - H; x++) {
      let sc = -Math.abs(x - (W - H) / 2);
      FACES.forEach(([a, b], i) => {
        const inside = a >= x && b <= x + H, cut = !inside && b > x && a < x + H;
        sc += inside ? (i ? 40 : 1000) : cut ? -200 : 0;
      });
      if (sc > best) { best = sc; sq = x; }
    }
    return (cache[k] = { body, sq });
  }
  function svg(key, opts = {}) {
    const k = SCENES[key] ? key : 'market';
    const { body, sq } = build(k);
    const label = opts.label ? ` aria-label="${String(opts.label).replace(/"/g, '&quot;')}"` : ' aria-hidden="true"';
    const vb = opts.square ? `${sq * U} 0 ${H * U} ${H * U}` : `0 0 ${W * U} ${H * U}`;
    const par = opts.square ? 'xMidYMid slice' : (opts.crop ? 'xMidYMid slice' : 'xMidYMid meet');
    return `<svg class="ill pix-ill" viewBox="${vb}" preserveAspectRatio="${par}" shape-rendering="crispEdges" role="img"${label}>${body}</svg>`;
  }

  /* ---------- 시장 지표 아이콘 (16×16) ---------- */
  const ICONS = {
    rate: ['.ooo.........oo.', 'oaaao.......oo..', 'oaaao......oo...', '.ooo......oo....', '.........oo.....', '........oo......', '.......oo.......', '......oo........', '.....oo.........', '....oo..........', '...oo.....ooo...', '..oo.....oaaao..', '.oo......oaaao..', '..........ooo...', '................', '................'],
    fx: ['................', '..ooooo.........', '.oyyyyyo........', 'oyyYyYyyo.......', 'oyyYYYyyo.......', 'oyyYyYyyo.......', '.oyyyyyo..o.....', '..ooooo...oo....', '.......oooooo...', '..........oo....', '.....oooo.o.....', '....oLLLLo......', '...oLLMLLLo.....', '...oLMMMLLo.....', '....oLLMLo......', '.....oooo.......'],
    oil: ['.......o........', '......oeo.......', '.....oeeeo......', '.....oeeeo......', '....oeeeeeo.....', '...oeweeeeeo....', '...oeweeeeeo....', '...oeeeeeeeo....', '....oeeeeeo.....', '.....ooooo......', '................', '..oooooooooooo..', '..oAAAAAAAAAAo..', '..ooooooooooooo.', '..oAAAAAAAAAAo..', '..oooooooooooo..'],
    cpi: ['..........rr....', '.........rrrr...', '........rrrrrr..', '..........rr....', '..o.......rr....', '..oo......rr....', '...oooooooooooo.', '...oyyyyyyyyyyo.', '...oyaayyaayyyo.', '...oyyyyyyyyyyo.', '....oyyyyyyyyo..', '....oyaayyaayo..', '.....oooooooo...', '.....oo....oo...', '....oeeo..oeeo..', '.....oo....oo...'],
  };
  function icon(kind, size = 44) {
    const rows = ICONS[kind] || ICONS.rate, g = rows.map(r => [...r]);
    return `<svg class="pix" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${toRects(g, 1)}</svg>`;
  }
  const mount = () => {};
  return { mount, svg, keyFor, icon, keys: Object.keys(SCENES) };
})();
