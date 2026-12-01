/* =============================================================================
   코스피 인 더 클래스 — 공통 UI 도구
   ============================================================================= */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(Number(n) || 0).toLocaleString('ko-KR');
const won = n => fmt(n) + '원';
const signed = n => (n > 0 ? '+' : n < 0 ? '-' : '') + fmt(Math.abs(n));
const signedWon = n => signed(n) + '원';
const cls = n => n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
const arw = n => n > 0 ? '▲' : n < 0 ? '▼' : '';
const pct = (n, d = 2) => (n > 0 ? '+' : '') + (Number(n) || 0).toFixed(d) + '%';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const coOf = k => COMPANIES.find(c => c.k === k);
const logo = (k, s = 40) => BRAND.logo(k, s);
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const SS = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
};
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- 토스트 ---------- */
function toast(msg, ms = 2200) {
  const box = $('toasts'); if (!box) return;
  while (box.children.length >= 2) box.firstChild.remove();
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
  box.appendChild(d); setTimeout(() => d.remove(), ms);
}

/* ---------- 오버레이(바텀시트·모달) ---------- */
function openOverlay(html, opt = {}) {
  closeOverlay(true);
  const root = $('overlay');
  const d = document.createElement('div');
  d.className = 'overlay' + (opt.center ? ' center' : '') + (opt.wide ? ' wide center' : '');
  d.dataset.kind = opt.kind || '';
  d.innerHTML = opt.raw ? html : `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opt.title || '')}">${opt.center || opt.wide ? '' : '<div class="grab"></div>'}${opt.title != null ? `<div class="sheet-h"><h3>${esc(opt.title)}</h3><button class="sheet-x" data-act="closeOverlay" aria-label="닫기">×</button></div>` : ''}${html}</div>`;
  d.addEventListener('click', e => { if (e.target === d && opt.dismiss !== false) closeOverlay(); });
  root.appendChild(d);
  OVERLAY = { el: d, kind: opt.kind || '', onClose: opt.onClose || null, arg: opt.arg };
  document.body.style.overflow = 'hidden';
  const f = d.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60);
  return d;
}
let OVERLAY = null;
function closeOverlay(silent) {
  const root = $('overlay'); if (!root) return;
  const prev = OVERLAY; OVERLAY = null;
  root.innerHTML = ''; document.body.style.overflow = '';
  if (prev && prev.onClose && !silent) prev.onClose();
}
/* 브라우저 confirm 대신 쓰는 확인창 (화면을 멈추지 않아 폴링이 계속됨) */
function ask(title, body, buttons = [{ label: '취소', value: false, style: 'line' }, { label: '확인', value: true, style: 'primary' }]) {
  return new Promise(resolve => {
    const id = 'ask' + Date.now();
    openOverlay(`<div class="col" style="gap:14px"><h2>${esc(title)}</h2>${body ? `<div class="muted t15" style="line-height:1.65">${body}</div>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap">${buttons.map((b, i) => `<button class="btn ${b.style || 'line'} grow" data-ask="${id}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`, { center: true, kind: 'ask', onClose: () => resolve(null) });
    OVERLAY.el.querySelectorAll(`[data-ask="${id}"]`).forEach(btn => btn.addEventListener('click', () => { const v = buttons[+btn.dataset.i].value; OVERLAY && (OVERLAY.onClose = null); closeOverlay(true); resolve(v); }));
  });
}
function notifyBox(title, body) { return ask(title, body, [{ label: '확인', value: true, style: 'primary' }]); }

/* ---------- 테마 ---------- */
const THEME_KEY = 'kitc_theme';
function applyTheme(forRole) {
  const pref = LS.get(THEME_KEY + '_' + (forRole || 'x'));
  const mode = pref === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode; document.body.dataset.theme = mode;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = mode === 'dark' ? '#08101F' : '#F1F3F6';
  document.body.classList.toggle('board', mode === 'dark' && forRole === 'host');
  return mode;
}
function toggleTheme(forRole) {
  const cur = document.body.dataset.theme === 'dark' ? 'dark' : 'light';
  LS.set(THEME_KEY + '_' + (forRole || 'x'), cur === 'dark' ? 'light' : 'dark');
  applyTheme(forRole);
}

/* ---------- 상단 바 ---------- */
function topbar(right, opt = {}) {
  return `<header class="topbar ${opt.narrow ? 'page-top' : ''}"><div class="in" ${opt.narrow ? 'style="max-width:480px"' : ''}>
    <button class="wordmark" data-act="${opt.home || 'home'}" style="background:none;border:0;cursor:pointer" aria-label="처음 화면">${BRAND.mark(30)}<span class="wm-text"><b>${opt.short ? '코스피 인 더 클래스' : '코스피 인 더 클래스'}</b>${opt.sub ? `<small>${esc(opt.sub)}</small>` : ''}</span></button>
    <div class="tb-right">${right || ''}</div></div></header>`;
}
const soundBtn = () => `<button class="icon-btn" data-act="toggleSound" aria-label="효과음 ${SOUND.enabled() ? '끄기' : '켜기'}" title="효과음">${SOUND.enabled() ? BRAND.ICON.soundOn(19) : BRAND.ICON.soundOff(19)}</button>`;
const themeBtn = role => `<button class="icon-btn" data-act="toggleTheme" data-arg="${role || ''}" aria-label="화면 밝기 바꾸기" title="밝게/어둡게">${document.body.dataset.theme === 'dark' ? BRAND.ICON.sun(19) : BRAND.ICON.moon(19)}</button>`;
const levelChip = code => { const L = LEVELS[code] || LEVELS.H; return `<span class="chip lv lv-${L.code}">${L.name}</span>`; };
const clockChip = (big) => `<span class="clock ${big ? 'big' : ''}" data-clock style="display:none"></span>`;

/* ---------- 가격 표시 ---------- */
function chgHtml(diff, pctv, opt = {}) {
  const c = cls(diff);
  return `<span class="${c} num" style="font-weight:800">${opt.noArrow ? '' : arw(diff)}${opt.noDiff ? '' : fmt(Math.abs(diff)) + ' '}${opt.paren ? '(' : ''}${pct(pctv)}${opt.paren ? ')' : ''}</span>`;
}

/* ---------- 이름 확인 (교실용 최소 필터) ---------- */
const BAD_WORDS = ['시발', '씨발', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '좆', '존나', 'ㅈㄴ', '개새', '새끼', 'ㅅㄲ', '미친놈', '미친년', '닥쳐', '꺼져', '엠창', '느금', '애미', '애비', 'fuck', 'shit', 'bitch'];
function nameProblem(name) {
  const n = String(name || '').trim();
  if (!n) return '이름을 입력해 주세요.';
  if (n.length > 14) return '이름은 14자까지 쓸 수 있어요.';
  const flat = n.toLowerCase().replace(/[\s\d_.\-~!@#$%^&*()+=?,'"`:;<>/\\|[\]{}]/g, '');
  if (BAD_WORDS.some(w => flat.includes(w))) return '수업에 어울리는 이름으로 바꿔 주세요.';
  return '';
}
