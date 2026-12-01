/* =============================================================================
   코스피 인 더 클래스 — 신문 삽화 (동판화 느낌의 SVG)
   · 팔레트: 딥틸 선 + 하늘·살구·민트·크림 면, 빗금으로 명암
   · 장면은 320×200 격자. 기사 분야(sec)와 제목 낱말로 장면을 고릅니다.
   · 빗금 패턴은 문서에 한 번만 넣고(ILLUST.mount) 모든 삽화가 함께 씁니다.
   ============================================================================= */
const ILLUST = (() => {
  const T = '#224A45', SKY = '#A4D9F3', APR = '#FFB392', MINT = '#42B89E', MINTW = '#DDF4E8', CREAM = '#FFF6E8', W = '#FFFFFF';
  const H1 = 'url(#kh1)', H2 = 'url(#kh2)', HX = 'url(#khx)', HZ = 'url(#khz)', HV = 'url(#khv)';
  let uid = 0;
  const n = v => Math.round(v * 10) / 10;

  /* ---------- 빗금 패턴 (문서에 한 번) ---------- */
  function mount() {
    if (document.getElementById('kitc-ill-defs')) return;
    const d = document.createElement('div');
    d.innerHTML = `<svg id="kitc-ill-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
      <pattern id="kh1" patternUnits="userSpaceOnUse" width="4.2" height="4.2" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4.2" stroke="${T}" stroke-width="1.05"/></pattern>
      <pattern id="kh2" patternUnits="userSpaceOnUse" width="2.7" height="2.7" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="2.7" stroke="${T}" stroke-width="1.05"/></pattern>
      <pattern id="khx" patternUnits="userSpaceOnUse" width="3.6" height="3.6" patternTransform="rotate(45)"><path d="M0 0V3.6M0 0H3.6" stroke="${T}" stroke-width="0.9"/></pattern>
      <pattern id="khz" patternUnits="userSpaceOnUse" width="6" height="3.4"><line x1="0" y1="0.6" x2="6" y2="0.6" stroke="${T}" stroke-width="0.9"/></pattern>
      <pattern id="khv" patternUnits="userSpaceOnUse" width="3.2" height="6"><line x1="0.6" y1="0" x2="0.6" y2="6" stroke="${T}" stroke-width="0.95"/></pattern>
    </defs></svg>`;
    document.body.appendChild(d.firstElementChild);
  }

  /* ---------- 기본 도형 ---------- */
  const st = (w = 2.2) => `stroke="${T}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const rect = (x, y, w, h, fill = W, sw = 2.2, rx = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" ${st(sw)}/>`;
  const hatch = (x, y, w, h, p = H1, op = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${p}" opacity="${op}"/>`;
  const line = (x1, y1, x2, y2, sw = 2.2) => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" fill="none" ${st(sw)}/>`;
  const path = (d, fill = 'none', sw = 2.2) => `<path d="${d}" fill="${fill}" ${st(sw)}/>`;
  const circle = (cx, cy, r, fill = W, sw = 2.2) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" ${st(sw)}/>`;
  /* 구·원통의 그늘: 도형을 잘라 오른쪽 아래만 빗금 */
  function shadeCircle(cx, cy, r, p = H1) {
    const id = 'kc' + (++uid);
    return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx + r * 0.42}" cy="${cy + r * 0.42}" r="${r * 1.05}" fill="${p}" clip-path="url(#${id})"/>`;
  }
  function cylinder(x, y, w, h, opts = {}) {
    const ry = opts.ry != null ? opts.ry : w * 0.16, fill = opts.fill || W;
    let s = `<path d="M${n(x)} ${n(y)}V${n(y + h)}A${n(w / 2)} ${n(ry)} 0 0 0 ${n(x + w)} ${n(y + h)}V${n(y)}" fill="${fill}" ${st(opts.sw || 2.2)}/>`;
    s += `<path d="M${n(x + w * 0.62)} ${n(y + ry * 0.9)}V${n(y + h + ry * 0.92)}A${n(w / 2)} ${n(ry)} 0 0 0 ${n(x + w)} ${n(y + h)}V${n(y)}Z" fill="${opts.shade || H1}"/>`;
    (opts.bands || []).forEach(t => { const by = y + h * t; s += `<path d="M${n(x)} ${n(by)}A${n(w / 2)} ${n(ry)} 0 0 0 ${n(x + w)} ${n(by)}" fill="none" ${st(1.4)}/>`; });
    s += `<ellipse cx="${n(x + w / 2)}" cy="${n(y)}" rx="${n(w / 2)}" ry="${n(ry)}" fill="${opts.top || W}" ${st(opts.sw || 2.2)}/>`;
    return s;
  }
  /* 상자(사선 투영): 앞면 + 윗면 + 옆면(빗금) */
  function box(x, y, w, h, d = 12, opts = {}) {
    const dx = d, dy = -d * 0.6;
    let s = `<path d="M${n(x)} ${n(y)}l${n(dx)} ${n(dy)}h${n(w)}l${n(-dx)} ${n(-dy)}Z" fill="${opts.top || CREAM}" ${st(opts.sw || 2)}/>`;
    s += `<path d="M${n(x + w)} ${n(y)}l${n(dx)} ${n(dy)}v${n(h)}l${n(-dx)} ${n(-dy)}Z" fill="${W}" ${st(opts.sw || 2)}/><path d="M${n(x + w)} ${n(y)}l${n(dx)} ${n(dy)}v${n(h)}l${n(-dx)} ${n(-dy)}Z" fill="${H1}"/>`;
    s += rect(x, y, w, h, opts.fill || W, opts.sw || 2);
    if (opts.tape) s += `<path d="M${n(x + w / 2 - 5)} ${n(y)}h10v${n(h * 0.42)}h-10Z" fill="${opts.tape}" ${st(1.3)}/>`;
    return s;
  }
  function cloud(x, y, s = 1) {
    const d = `M${x} ${y}c${-14 * s} 0 ${-18 * s} ${-16 * s} ${-4 * s} ${-19 * s}c${2 * s} ${-12 * s} ${20 * s} ${-14 * s} ${25 * s} ${-4 * s}c${6 * s} ${-9 * s} ${24 * s} ${-6 * s} ${23 * s} ${6 * s}c${12 * s} ${0} ${13 * s} ${17 * s} 0 ${17 * s}Z`;
    let h = '';
    for (let i = 0; i < 3; i++) h += `<path d="M${n(x - 4 * s + i * 9 * s)} ${n(y - 3 * s)}h${n(14 * s)}" stroke="${T}" stroke-width="1" opacity=".55" stroke-linecap="round"/>`;
    return `<path d="${d}" fill="${W}" ${st(1.6)}/>${h}`;
  }
  const sun = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${APR}"/>`;
  const sky = (c = SKY) => `<rect width="320" height="200" fill="${c}"/>`;
  function ground(y, opts = {}) {
    return `<rect x="-2" y="${y}" width="324" height="${202 - y}" fill="${opts.fill || CREAM}" ${st(2)}/><rect x="0" y="${y + 3}" width="320" height="${197 - y}" fill="${HZ}" opacity="${opts.op || .35}"/>`;
  }
  const floor = (y) => `<rect x="-2" y="${y}" width="324" height="${202 - y}" fill="${CREAM}" ${st(2)}/><rect x="0" y="${y + 2}" width="320" height="10" fill="${HZ}" opacity=".45"/>`;
  const sparkle = (x, y, r = 5) => `<path d="M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}" ${st(1.6)}/>`;

  /* ---------- 장면 ---------- */
  const SCENES = {
    oil: () => sky() + sun(238, 112, 44) + cloud(70, 52, 1.1) + cloud(250, 38, .8) + ground(158) +
      // 펌프잭
      rect(34, 150, 150, 10, W) + hatch(34, 150, 150, 10, H2) +
      line(96, 150, 124, 74) + line(152, 150, 124, 74) + line(106, 124, 142, 124, 1.6) + line(101, 137, 147, 137, 1.6) +
      `<g transform="rotate(-8 124 74)">${rect(46, 68, 150, 12, W, 2.2, 2)}${hatch(46, 74, 150, 6, H2)}<path d="M196 62c18 4 24 22 16 44l-12-2c4-14 2-24-6-30Z" fill="${W}" ${st(2.2)}/><path d="M204 70c8 6 8 20 4 30l-6-1c2-10 2-18-2-24Z" fill="${H1}"/></g>` +
      circle(124, 74, 5.5, T) + circle(62, 124, 15, W) + shadeCircle(62, 124, 15, H2) + circle(62, 124, 4, T) + line(62, 124, 64, 84, 2.4) +
      line(211, 108, 211, 150, 2.2) + rect(203, 146, 16, 8, W, 1.8) +
      // 드럼통
      cylinder(238, 120, 26, 38, { bands: [.33, .66], shade: H2 }) + cylinder(270, 126, 26, 32, { bands: [.4, .75], shade: H2 }) + cylinder(254, 95, 24, 27, { bands: [.5], shade: H1 }),
    chem: () => sky() + sun(248, 70, 40) + cloud(160, 40, .9) + ground(162) +
      // 굴뚝 연기
      `<path d="M150 46c-8-4-6-14 4-14 2-8 16-8 18 0 10-2 14 10 6 14" fill="${W}" ${st(1.6)}/>` +
      rect(152, 54, 12, 108, W) + hatch(158, 54, 6, 108, H1) + `<path d="M152 70h12M152 92h12" ${st(1.4)}/>` +
      // 증류탑 2개
      cylinder(42, 46, 30, 116, { bands: [.18, .36, .54, .72, .88] }) + cylinder(84, 72, 24, 90, { bands: [.25, .5, .75] }) +
      `<path d="M46 50v108M50 50v108" ${st(1)} opacity=".7"/>` +
      // 둥근 탱크
      line(206, 128, 198, 162) + line(250, 128, 258, 162) + line(228, 130, 228, 162) + circle(228, 112, 30, W) + shadeCircle(228, 112, 30, H1) + `<path d="M198 112h60" ${st(1.3)}/>` +
      // 배관
      `<path d="M72 120h12M108 132h44M164 140h34" fill="none" ${st(3.2)}/><path d="M118 128v8M134 128v8M182 136v8" ${st(1.6)}/>`,
    steel: () => sky() + sun(236, 86, 38) + ground(164) +
      // 용광로
      `<path d="M40 164 48 70h44l8 94Z" fill="${W}" ${st(2.2)}/><path d="M74 70h18l8 94H82Z" fill="${H2}"/><path d="M44 110h52M42 136h56M46 88h48" ${st(1.4)}/>` +
      `<path d="M52 70l6-24h24l6 24" fill="${W}" ${st(2.2)}/>` + rect(60, 28, 20, 18, W) + hatch(70, 28, 10, 18, H1) +
      line(92, 60, 130, 40, 3) + line(130, 40, 130, 70, 3) +
      // 기울어진 래들 + 쇳물
      `<path d="M130 70c40 2 58 6 60 10" fill="none" stroke="${T}" stroke-width="1.6"/><g transform="rotate(-24 150 104)">${cylinder(128, 88, 44, 34, { ry: 6, top: APR })}</g>` +
      `<path d="M168 92c10 10 16 30 18 56" fill="none" stroke="${APR}" stroke-width="7" stroke-linecap="round"/><path d="M168 92c10 10 16 30 18 56" fill="none" ${st(1.2)}/>` +
      `<ellipse cx="188" cy="156" rx="22" ry="6" fill="${APR}" ${st(1.8)}/>` + `<circle cx="198" cy="118" r="2" fill="${APR}" ${st(1)}/><circle cx="206" cy="132" r="1.6" fill="${APR}" ${st(1)}/><circle cx="176" cy="128" r="1.4" fill="${APR}" ${st(1)}/>` +
      // H형강 더미
      [0, 1, 2].map(i => { const y = 170 + i * 0; return ''; }).join('') +
      `<g>${box(222, 150, 80, 8, 10)}${box(216, 162, 84, 8, 10)}${box(228, 138, 74, 8, 10)}</g>`,
    build: () => sky() + sun(70, 70, 34) + cloud(260, 46, .9) + ground(168) +
      // 타워 크레인
      rect(196, 40, 14, 128, W) + Array.from({ length: 8 }, (_, i) => `<path d="M196 ${46 + i * 15}l14 15M210 ${46 + i * 15}l-14 15" ${st(1.1)}/>`).join('') +
      rect(110, 32, 186, 10, W) + Array.from({ length: 12 }, (_, i) => `<path d="M${112 + i * 15} 32l7.5 10l7.5-10" fill="none" ${st(1.1)}/>`).join('') +
      rect(254, 42, 30, 14, W) + hatch(254, 42, 30, 14, H2) + `<path d="M203 40l-18-18h36Z" fill="${W}" ${st(1.8)}/>` +
      line(140, 42, 140, 92, 1.4) + `<path d="M134 92h12l-6 8Z" fill="${T}"/>` + rect(112, 100, 56, 7, W, 1.8) + hatch(112, 103, 56, 4, H2) +
      // 짓고 있는 건물
      `<path d="M30 168V92h80v76" fill="none" ${st(2.2)}/>` + [110, 128, 146].map(y => line(30, y, 110, y, 1.8)).join('') + [50, 70, 90].map(x => line(x, 92, x, 168, 1.6)).join('') +
      hatch(30, 146, 20, 22, H1) + hatch(70, 128, 20, 18, H1),
    chip: () => sky() + `<circle cx="160" cy="100" r="78" fill="${APR}"/>` + `<circle cx="160" cy="100" r="78" fill="${HZ}" opacity=".18"/>` +
      // 회로 선
      [[60, 52], [40, 100], [62, 150], [260, 54], [282, 102], [258, 152]].map(([x, y]) => { const sx = x < 160 ? 112 : 208; return `<path d="M${sx} ${y < 80 ? 80 : y > 120 ? 120 : y}H${(x + sx) / 2}L${x} ${y}" fill="none" ${st(1.5)}/>` + circle(x, y, 4, W, 1.6); }).join('') +
      // 칩
      rect(112, 52, 96, 96, W, 2.4, 6) + hatch(112, 128, 96, 20, H1, .9) +
      Array.from({ length: 6 }, (_, i) => `<path d="M${122 + i * 15} 52v-10M${122 + i * 15} 148v10M112 ${62 + i * 15}h-10M208 ${62 + i * 15}h10" ${st(2.4)}/>`).join('') +
      rect(132, 72, 56, 56, MINTW, 2, 3) + `<rect x="132" y="72" width="56" height="56" fill="${HX}" opacity=".5"/>` + rect(146, 86, 28, 28, W, 2, 2) + `<path d="M154 100h12M160 94v12" ${st(1.6)}/>`,
    devices: () => sky() + `<circle cx="200" cy="88" r="62" fill="${APR}"/>` + floor(160) +
      // 노트북
      `<path d="M58 154 74 66h132l-14 88Z" fill="${W}" ${st(2.2)}/><path d="M82 74h114l-11 72H70Z" fill="${MINTW}" ${st(1.6)}/>` +
      `<path d="M86 132 104 116l16 8 22-24 18 10 22-22" fill="none" ${st(2.4)}/><circle cx="182" cy="88" r="3.4" fill="${T}"/>` +
      `<path d="M40 154h168l-10 10H52Z" fill="${W}" ${st(2.2)}/><path d="M40 154h168l-10 10H52Z" fill="${H2}" opacity=".6"/>` +
      // 휴대폰
      rect(226, 76, 54, 94, W, 2.4, 9) + rect(232, 86, 42, 70, MINTW, 1.6, 3) + `<path d="M246 81h14" ${st(1.8)}/>` + hatch(266, 80, 10, 86, H1, .9) +
      `<path d="M238 140h30M238 128h20M238 116h26" ${st(2)}/>` + rect(238, 96, 18, 12, APR, 1.4, 2),
    aircon: () => sky() + sun(262, 62, 30) + `<path d="M262 18v10M262 96v10M218 62h10M296 62h10M231 31l7 7M286 86l7 7M293 31l-7 7M238 86l-7 7" ${st(1.8)}/>` +
      `<rect x="0" y="0" width="210" height="200" fill="${CREAM}" ${st(2)}/><rect x="0" y="0" width="210" height="200" fill="${HV}" opacity=".18"/>` +
      // 에어컨
      rect(26, 36, 160, 52, W, 2.4, 10) + hatch(26, 74, 160, 14, H1) + `<path d="M40 72h132M40 78h132" ${st(1.4)}/>` + circle(168, 50, 4, MINT, 1.4) +
      // 찬 바람
      [0, 1, 2, 3].map(i => `<path d="M${54 + i * 32} 98c-6 12 6 22 0 34s6 22 0 32" fill="none" stroke="${SKY}" stroke-width="5" stroke-linecap="round"/><path d="M${54 + i * 32} 98c-6 12 6 22 0 34s6 22 0 32" fill="none" ${st(1.1)}/>`).join('') +
      // 온도계
      rect(232, 112, 18, 64, W, 2, 9) + circle(241, 178, 12, APR, 2.2) + rect(237, 124, 8, 50, APR, 0) + `<path d="M250 126h6M250 140h6M250 154h6" ${st(1.4)}/>`,
    car: () => sky() + sun(244, 70, 36) + cloud(110, 44, .9) + ground(160) + `<path d="M0 182h320" stroke="${T}" stroke-width="2" stroke-dasharray="16 12"/>` +
      // 충전기
      rect(256, 96, 32, 64, W, 2.2, 5) + hatch(274, 96, 14, 64, H1) + rect(262, 104, 20, 14, MINTW, 1.4, 2) + `<path d="M272 108l-4 6h6l-4 6" fill="none" ${st(1.4)}/>` +
      `<path d="M262 132c-30 0-34 18-50 18" fill="none" ${st(2.2)}/>` +
      // SUV
      `<path d="M28 150v-26c0-6 4-10 10-11l22-3 20-22c3-3 7-5 12-5h62c6 0 10 2 13 6l16 21 24 3c6 1 9 5 9 11v26Z" fill="${W}" ${st(2.4)}/>` +
      `<path d="M70 110 88 90h30v20Z" fill="${SKY}" ${st(1.8)}/><path d="M126 90h28l14 20h-42Z" fill="${SKY}" ${st(1.8)}/>` + `<path d="M28 136h188" ${st(1.4)}/>` + hatch(28, 136, 188, 14, H2, .75) +
      [70, 176].map(x => circle(x, 152, 17, W) + shadeCircle(x, 152, 17, H2) + circle(x, 152, 7, MINTW, 1.8)).join(''),
    shop: () => sky() + `<circle cx="118" cy="96" r="66" fill="${APR}"/>` + floor(166) +
      // 휴대폰 + 장바구니
      rect(76, 30, 84, 136, W, 2.4, 12) + rect(84, 44, 68, 104, MINTW, 1.6, 4) + hatch(150, 34, 8, 128, H1, .9) +
      `<path d="M96 76h8l8 30h28l6-22h-38" fill="none" ${st(2.4)}/>` + circle(116, 116, 4, T, 0) + circle(136, 116, 4, T, 0) + `<path d="M96 132h44" ${st(2.2)}/>` +
      // 상자
      box(184, 128, 46, 38, 12, { tape: APR }) + box(240, 136, 40, 30, 10, { tape: APR }) + box(206, 92, 38, 34, 10, { tape: APR }) +
      // 위치 표시
      `<path d="M268 76c0-10 8-16 16-16s16 6 16 16c0 12-16 26-16 26s-16-14-16-26Z" fill="${W}" ${st(2)}/>` + circle(284, 76, 5, MINT, 1.6),
    game: () => sky() + `<circle cx="160" cy="84" r="70" fill="${APR}"/>` + floor(164) +
      // 모니터 + 픽셀 용
      rect(78, 30, 164, 106, W, 2.4, 6) + rect(88, 40, 144, 86, MINTW, 1.6, 2) + `<path d="M150 136h20l6 16h-32Z" fill="${W}" ${st(2)}/>` + hatch(224, 34, 14, 98, H1, .8) +
      (() => { const px = [[4, 0], [5, 0], [3, 1], [4, 1], [5, 1], [6, 1], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [1, 3], [2, 3], [4, 3], [5, 3], [7, 3], [8, 3], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [3, 5], [6, 5], [2, 6], [7, 6]];
        return px.map(([x, y]) => `<rect x="${124 + x * 8}" y="${52 + y * 8}" width="8" height="8" fill="${x === 4 && y === 3 ? APR : T}"/>`).join(''); })() +
      `<rect x="96" y="112" width="42" height="6" rx="3" fill="${MINT}" ${st(1.2)}/><rect x="180" y="112" width="42" height="6" rx="3" fill="${APR}" ${st(1.2)}/>` +
      // 게임 패드
      `<path d="M104 162c-14 0-18 22-6 26 8 2 12-6 18-10h88c6 4 10 12 18 10 12-4 8-26-6-26Z" fill="${W}" ${st(2.4)}/><path d="M118 168v12M112 174h12" ${st(2.4)}/>` + circle(200, 170, 3.6, APR, 1.4) + circle(210, 178, 3.6, MINT, 1.4) +
      sparkle(56, 60) + sparkle(270, 46, 6) + sparkle(276, 116, 4),
    bank: () => sky() + sun(252, 62, 34) + cloud(76, 40, .8) + ground(170) +
      // 은행 건물
      `<path d="M40 74 140 34l100 40Z" fill="${W}" ${st(2.4)}/><path d="M140 34l100 40H140Z" fill="${H1}"/>` + rect(46, 74, 188, 10, W) + `<path d="M126 64a14 14 0 0 1 28 0" fill="none" ${st(1.8)}/>` +
      [62, 98, 134, 170, 206].map(x => rect(x, 84, 14, 70, W, 2) + hatch(x + 8, 84, 6, 70, HV)).join('') +
      rect(40, 154, 200, 8, W) + rect(32, 162, 216, 8, W) + hatch(32, 162, 216, 8, H2, .8) +
      // 동전 탑
      [0, 1, 2, 3].map(i => `<ellipse cx="272" cy="${164 - i * 10}" rx="22" ry="7" fill="${APR}" ${st(2)}/>`).join('') + `<path d="M250 164v-30M294 164v-30" ${st(2)}/>` +
      `<text x="272" y="138" text-anchor="middle" font-family="'Noto Serif KR',serif" font-weight="900" font-size="12" fill="${T}">₩</text>`,
    rate: () => sky() + `<circle cx="96" cy="94" r="64" fill="${APR}"/>` + ground(166) +
      // 돔 건물
      `<path d="M30 166V100h132v66" fill="${W}" ${st(2.2)}/>` + `<path d="M60 100a36 30 0 0 1 72 0" fill="${W}" ${st(2.2)}/><path d="M96 70a36 30 0 0 1 36 30H96Z" fill="${H1}"/>` + rect(90, 58, 12, 12, W, 1.8) +
      [44, 72, 100, 128].map(x => rect(x, 116, 12, 50, W, 1.8) + hatch(x + 7, 116, 5, 50, HV)).join('') + rect(26, 104, 140, 8, W, 1.8) +
      // 큰 % 기호와 화살표
      `<circle cx="214" cy="68" r="15" fill="${W}" ${st(3)}/><circle cx="270" cy="128" r="15" fill="${W}" ${st(3)}/><path d="M286 52 198 144" ${st(6)}/><path d="M286 52 198 144" stroke="${W}" stroke-width="2"/>` +
      `<path d="M228 160v-40l-8 8m8-8 8 8" fill="none" ${st(2.4)}/><path d="M292 96v40l-8-8m8 8 8-8" fill="none" ${st(2.4)}/>`,
    fx: () => sky() + sun(252, 58, 30) + cloud(120, 40, .8) +
      `<rect x="-2" y="118" width="324" height="84" fill="${SKY}" ${st(2)}/><rect x="0" y="122" width="320" height="80" fill="${HZ}" opacity=".5"/>` +
      // 화물선 (수평선)
      `<path d="M190 118h96l-10 14h-78Z" fill="${W}" ${st(1.8)}/>` + [0, 1, 2, 3].map(i => rect(198 + i * 18, 104, 16, 14, i % 2 ? APR : MINTW, 1.4)).join('') +
      // 동전 두 개
      circle(84, 128, 46, APR, 2.6) + circle(84, 128, 36, 'none', 1.6) + shadeCircle(84, 128, 46, H1) + `<text x="84" y="146" text-anchor="middle" font-family="'Noto Serif KR',serif" font-weight="900" font-size="50" fill="${T}">₩</text>` +
      circle(156, 150, 36, W, 2.6) + circle(156, 150, 28, 'none', 1.6) + shadeCircle(156, 150, 36, H2) + `<text x="156" y="165" text-anchor="middle" font-family="'Noto Serif KR',serif" font-weight="900" font-size="40" fill="${T}">$</text>`,
    trade: () => sky() + sun(70, 60, 32) + cloud(220, 36, .8) +
      `<rect x="-2" y="140" width="324" height="62" fill="${SKY}" ${st(2)}/><rect x="0" y="144" width="320" height="58" fill="${HZ}" opacity=".5"/>` +
      // 컨테이너선
      `<path d="M30 140h236l-22 30H52Z" fill="${W}" ${st(2.4)}/><path d="M30 140h236l-22 30H52Z" fill="${H1}" opacity=".55"/>` +
      [[44, 116], [80, 116], [116, 116], [152, 116], [188, 116], [62, 92], [98, 92], [134, 92], [170, 92]].map(([x, y], i) => rect(x, y, 36, 24, [W, APR, MINTW, SKY][i % 4], 1.8) + `<path d="M${x + 9} ${y + 3}v18M${x + 18} ${y + 3}v18M${x + 27} ${y + 3}v18" ${st(1)}/>`).join('') +
      rect(226, 98, 26, 42, W, 2) + hatch(240, 98, 12, 42, H1) + rect(230, 104, 18, 8, SKY, 1.2) +
      // 항만 크레인
      `<path d="M276 140V44M300 140V44M276 44h-80M276 60h24" fill="none" ${st(2.4)}/>` + Array.from({ length: 5 }, (_, i) => `<path d="M276 ${60 + i * 16}l24 16M300 ${60 + i * 16}l-24 16" ${st(1)}/>`).join('') + line(214, 44, 214, 84, 1.4) + rect(204, 84, 20, 8, W, 1.6),
    insure: () => sky() + cloud(60, 44, .9) + cloud(276, 34, .8) +
      // 비
      Array.from({ length: 16 }, (_, i) => { const x = 14 + i * 19, y = 16 + (i % 4) * 22; return `<path d="M${x} ${y}l-4 10" stroke="${W}" stroke-width="2.2" stroke-linecap="round"/><path d="M${x + 4} ${y + 44}l-4 10" stroke="${T}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`; }).join('') +
      ground(166) +
      // 우산
      `<path d="M62 92c10-46 186-46 196 0-14-10-30-10-40 0-12-10-30-10-38 0-10-10-28-10-40 0-10-10-30-10-40 0Z" fill="${W}" ${st(2.4)}/>` +
      `<path d="M160 52c-10 10-18 26-18 40 8-6 16-6 18 0Z" fill="${APR}"/><path d="M160 52c26 6 46 20 58 40-12-10-30-10-38 0Z" fill="${H1}"/><path d="M160 52c-26 6-46 20-58 40 10-10 30-10 40 0Z" fill="${MINT}" opacity=".55"/>` +
      `<path d="M62 92c10-46 186-46 196 0" fill="none" ${st(2.4)}/>` + line(160, 40, 160, 52, 2.4) + line(160, 92, 160, 126, 2.4) +
      // 집
      `<path d="M120 166v-40l40-30 40 30v40Z" fill="${W}" ${st(2.4)}/><path d="M160 96l40 30v40h-40Z" fill="${H1}" opacity=".6"/>` + rect(150, 140, 20, 26, MINTW, 2) + rect(128, 132, 14, 12, SKY, 1.6),
    pharma: () => sky() + `<circle cx="168" cy="92" r="70" fill="${APR}"/>` + floor(164) +
      // 약병
      rect(54, 74, 64, 90, W, 2.4, 8) + rect(60, 58, 52, 18, W, 2.2, 3) + hatch(60, 58, 52, 18, H2) + rect(60, 96, 52, 42, MINTW, 1.6) + `<path d="M86 106v22M75 117h22" ${st(3.4)}/>` + hatch(104, 78, 12, 84, H1, .9) +
      // 플라스크
      `<path d="M168 40h28M174 40v40l-30 70c-2 6 2 14 10 14h56c8 0 12-8 10-14l-30-70V40" fill="${W}" ${st(2.4)}/><path d="M156 124h80l12 28c2 6-2 12-8 12h-88c-6 0-10-6-8-12Z" fill="${MINT}" opacity=".85"/><path d="M156 124h80" ${st(1.4)}/>` + circle(186, 140, 4, W, 1.2) + circle(204, 150, 3, W, 1.2) + circle(196, 108, 2.6, W, 1.2) +
      // 캡슐·알약
      `<g transform="rotate(-30 268 150)"><rect x="248" y="142" width="40" height="16" rx="8" fill="${W}" ${st(2)}/><path d="M268 142h12a8 8 0 0 1 0 16h-12Z" fill="${APR}" ${st(2)}/></g>` + `<ellipse cx="248" cy="164" rx="12" ry="5" fill="${W}" ${st(1.8)}/><ellipse cx="292" cy="160" rx="10" ry="4.5" fill="${SKY}" ${st(1.8)}/>`,
    vaccine: () => sky() + `<circle cx="146" cy="96" r="70" fill="${APR}"/>` + floor(166) +
      // 주사기
      `<g transform="rotate(-36 160 100)">${rect(96, 88, 124, 26, W, 2.4, 4)}${rect(96, 88, 70, 26, SKY, 2.2, 4)}${hatch(96, 104, 124, 10, H1, .7)}${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${118 + i * 16} 88v8" ${st(1.6)}/>`).join('')}${rect(220, 94, 26, 14, W, 2)}${line(246, 101, 280, 101, 2)}${rect(66, 96, 30, 10, W, 2)}${rect(58, 84, 10, 34, W, 2, 2)}</g>` +
      // 약병
      [[220, 128], [256, 136]].map(([x, y], i) => rect(x, y, 28, 38 - i * 6, W, 2.2, 4) + rect(x + 4, y - 10, 20, 10, i ? MINT : APR, 2) + rect(x, y + 12, 28, 12, MINTW, 1.4) + hatch(x + 18, y, 10, 38 - i * 6, H1, .8)).join('') +
      // 체온계
      `<g transform="rotate(20 60 130)">${rect(52, 96, 14, 62, W, 2, 7)}${rect(56, 112, 6, 40, APR, 0)}${circle(59, 158, 9, APR, 2)}</g>`,
    market: () => sky() + `<circle cx="244" cy="70" r="40" fill="${APR}"/>` + floor(170) +
      rect(36, 28, 248, 132, W, 2.4, 6) + hatch(36, 140, 248, 20, H1, .5) +
      [[60, 110, 92, 70], [86, 100, 120, 80], [112, 70, 104, 60], [138, 90, 120, 74], [164, 64, 98, 52], [190, 72, 104, 56], [216, 50, 86, 40], [242, 44, 74, 34]].map(([x, o, c, hi], i) => { const up = c < o; const top = Math.min(o, c), h = Math.abs(o - c) || 2; return line(x, hi - 6, x, Math.max(o, c) + 10, 1.6) + `<rect x="${x - 8}" y="${top}" width="16" height="${h}" fill="${up ? APR : SKY}" ${st(1.8)}/>`; }).join('') +
      `<path d="M52 120 78 104 104 86 130 98 156 72 182 78 208 54 236 50 264 40" fill="none" ${st(1.6)} stroke-dasharray="4 4"/>`,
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
  function svg(key, opts = {}) {
    const f = SCENES[key] || SCENES.market;
    const label = opts.label ? ` aria-label="${String(opts.label).replace(/"/g, '&quot;')}"` : ' aria-hidden="true"';
    return `<svg class="ill" viewBox="0 0 320 200" preserveAspectRatio="${opts.crop ? 'xMidYMid slice' : 'xMidYMid meet'}" role="img"${label}>${f()}</svg>`;
  }
  return { mount, svg, keyFor, keys: Object.keys(SCENES) };
})();
