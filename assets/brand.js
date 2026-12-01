/* =============================================================================
   코스피 인 더 클래스 — 브랜드 (게임 마크 · 가상 기업 10곳의 심볼)
   모든 심볼은 이 게임을 위해 새로 그린 오리지널 도형입니다. 48×48 격자, 흰 도형 + 기업 색 원.
   ============================================================================= */
const BRAND = (() => {
  const W = '#FFFFFF';
  /* 기업 심볼: c = 기업 색(구멍·눈 등 안쪽 디테일에 사용) */
  const GLYPH = {
    // 미래케미칼 — 벤젠 고리(육각형 + 원): 화학
    hwa: c => `<path d="M24 9.5 36.6 16.75v14.5L24 38.5 11.4 31.25v-14.5Z" fill="none" stroke="${W}" stroke-width="4.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="5.6" fill="none" stroke="${W}" stroke-width="3.2"/>`,
    // 든든생명 — 방패 속 하트: 지켜주는 보험
    life: c => `<path d="M24 8.5 36.5 13.2v9.6c0 8-5.4 13.6-12.5 16.7C16.9 36.4 11.5 30.8 11.5 22.8v-9.6Z" fill="${W}"/><path d="M24 30.2c-.4 0-.8-.2-1.1-.4-3.9-3-6-5.3-6-7.9 0-2.2 1.7-3.9 3.8-3.9 1.4 0 2.6.7 3.3 1.8.7-1.1 1.9-1.8 3.3-1.8 2.1 0 3.8 1.7 3.8 3.9 0 2.6-2.1 4.9-6 7.9-.3.2-.7.4-1.1.4Z" fill="${c}"/>`,
    // 꿀꿀은행 — 돼지 코 동전: 저금통
    bank: c => `<path d="M14.2 16.4 12.6 8.8l7.1 3.6ZM33.8 16.4l1.6-7.6-7.1 3.6Z" fill="${W}"/><circle cx="24" cy="25.5" r="13.2" fill="${W}"/><rect x="17.2" y="21.3" width="13.6" height="9.4" rx="4.7" fill="${c}"/><ellipse cx="21.6" cy="26" rx="1.55" ry="2.2" fill="${W}"/><ellipse cx="26.4" cy="26" rx="1.55" ry="2.2" fill="${W}"/>`,
    // 부릉모터스 — 운전대: 달리는 즐거움
    car: c => `<circle cx="24" cy="24" r="12.6" fill="none" stroke="${W}" stroke-width="4.2"/><path d="M12.4 22.2c3.4-1.6 7.3-2.4 11.6-2.4s8.2.8 11.6 2.4" fill="none" stroke="${W}" stroke-width="4.2" stroke-linecap="round"/><path d="M24 26.5V36" stroke="${W}" stroke-width="4.2" stroke-linecap="round"/><circle cx="24" cy="25.2" r="3.6" fill="${W}"/>`,
    // 튼튼제약 — 반쯤 찬 캡슐
    pharm: c => `<g transform="rotate(-45 24 24)"><rect x="17" y="8.5" width="14" height="31" rx="7" fill="none" stroke="${W}" stroke-width="3.4"/><path d="M17 24h14v8.5a7 7 0 0 1-14 0Z" fill="${W}"/></g>`,
    // 단단철강 — H형강 단면
    steel: c => `<path d="M12.5 11.5h23v6.2h-8.4v12.6h8.4v6.2h-23v-6.2h8.4V17.7h-8.4Z" fill="${W}"/>`,
    // 번쩍전자 — 번개
    elec: c => `<path d="M27.6 7.5 14.2 26.4h8.6L20 40.5l13.8-19.6h-8.8Z" fill="${W}" stroke="${W}" stroke-width="1.2" stroke-linejoin="round"/>`,
    // 와글넷 — 와글와글 말풍선
    net: c => `<path d="M14.5 11.5h19a5 5 0 0 1 5 5v10.2a5 5 0 0 1-5 5H22.2l-6.9 5.6v-5.6h-.8a5 5 0 0 1-5-5V16.5a5 5 0 0 1 5-5Z" fill="${W}"/><circle cx="18.2" cy="21.6" r="2.25" fill="${c}"/><circle cx="24" cy="21.6" r="2.25" fill="${c}"/><circle cx="29.8" cy="21.6" r="2.25" fill="${c}"/>`,
    // 똑똑칩 — 반도체 칩
    tech: c => `<rect x="14.5" y="14.5" width="19" height="19" rx="3.4" fill="${W}"/><rect x="19.6" y="19.6" width="8.8" height="8.8" rx="1.6" fill="${c}"/><path d="M19.5 9.5v4M24 9.5v4M28.5 9.5v4M19.5 34.5v4M24 34.5v4M28.5 34.5v4M9.5 19.5h4M9.5 24h4M9.5 28.5h4M34.5 19.5h4M34.5 24h4M34.5 28.5h4" stroke="${W}" stroke-width="2.6" stroke-linecap="round"/>`,
    // 말랑게임 — 말랑한 젤리 캐릭터
    telecom: c => `<path d="M24 10.5c8.3 0 12.6 6.2 13.4 13.8.8 7.7-4.6 13.2-13.4 13.2S9.8 32 10.6 24.3C11.4 16.7 15.7 10.5 24 10.5Z" fill="${W}"/><ellipse cx="19.6" cy="23.6" rx="2.2" ry="2.7" fill="${c}"/><ellipse cx="28.4" cy="23.6" rx="2.2" ry="2.7" fill="${c}"/><path d="M20.8 29.4c1.9 1.7 4.5 1.7 6.4 0" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round"/>`,
  };
  const byKey = {}; COMPANIES.forEach(c => { byKey[c.k] = c; });
  function logo(k, size = 40, extra = '') {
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
  };
  return { logo, mark, wordmark, favicon, GLYPH, ICON };
})();
