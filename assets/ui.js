/* =============================================================================
   코스피 인더 주머니 — 공통 UI 도구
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
const apct = (n, d = 2) => arw(Number(n) || 0) + Math.abs(Number(n) || 0).toFixed(d) + '%';   // ▲1.68% · ▼0.68% (기호 + 색으로 방향, 숫자는 절댓값)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const coOf = k => COMPANIES.find(c => c.k === k) || productOf(k);      // 회사 또는 ETF·채권
const assetsOf = keys => keys.map(coOf).filter(Boolean);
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
/* 받침에 맞는 조사: josa('한반도체', '이/가') → '한반도체가' · '이었/였' · '으로/로'도 */
const hasBatchim = w => { const ch = String(w || '').trim().replace(/[)\]'"’”]+$/, '').slice(-1), c = ch.charCodeAt(0); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28; return /[013678lmnLMN]$/.test(ch) ? 1 : 0; };
const josa = (w, pair, only) => { const [a, b] = pair.split('/'), j = hasBatchim(w); const p = pair === '으로/로' ? (j && j !== 8 ? a : b) : (j ? a : b); return only ? p : w + p; };
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- 토스트 ---------- */
function toast(msg, ms = 2200) {
  const box = $('toasts'); if (!box) return;
  while (box.children.length) box.firstChild.remove();  // 한 번에 하나만: 새 알림이 이전 알림을 바꿔요
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
  box.appendChild(d); setTimeout(() => d.remove(), ms);
}

/* ---------- 오버레이(바텀시트·모달) ---------- */
/* 오버레이(시트·창)
   · back: true 인 창은 브라우저 기록을 한 칸 쌓아, 휴대폰 뒤로 가기를 누르면 이 창만 닫혀요.
   · 창을 바꿔 열면 그 한 칸을 그대로 이어 씀(기록이 쌓이지 않게). */
let OV_HIST = false, OV_SKIP_POP = 0;
function openOverlay(html, opt = {}) {
  const keepHist = OV_HIST;
  closeOverlay(true, true);
  const root = $('overlay');
  const d = document.createElement('div');
  d.className = 'overlay' + (opt.center ? ' ov-center' : '') + (opt.wide ? ' ov-wide ov-center' : '');
  d.dataset.kind = opt.kind || '';
  d.innerHTML = opt.raw ? html : `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opt.title || '')}">${opt.center || opt.wide ? '' : '<div class="grab"></div>'}${opt.title != null ? `<div class="sheet-h"><h3>${esc(opt.title)}</h3><button class="sheet-x" data-act="closeOverlay" aria-label="닫기">×</button></div>` : ''}${html}</div>`;
  d.addEventListener('click', e => { if (e.target === d && opt.dismiss !== false) closeOverlay(); });
  root.appendChild(d);
  OVERLAY = { el: d, kind: opt.kind || '', onClose: opt.onClose || null, arg: opt.arg };
  if (opt.back && !keepHist) { try { history.pushState({ kitcOverlay: 1 }, ''); OV_HIST = true; } catch (e) {} }
  else if (!opt.back && keepHist) dropOverlayHist();
  document.body.style.overflow = 'hidden';
  const f = d.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60);
  return d;
}
let OVERLAY = null;
function dropOverlayHist() { if (!OV_HIST) return; OV_HIST = false; if (!(history.state && history.state.kitcOverlay)) return; OV_SKIP_POP++; try { history.back(); } catch (e) { OV_SKIP_POP--; } }
function closeOverlay(silent, replacing) {
  const root = $('overlay'); if (!root) return;
  const prev = OVERLAY; OVERLAY = null;
  root.innerHTML = ''; document.body.style.overflow = '';
  if (!replacing) dropOverlayHist();
  if (prev && prev.onClose && !silent) prev.onClose();
}
/* 휴대폰 뒤로 가기: 열린 창만 닫고 화면은 그대로 */
window.addEventListener('popstate', () => {
  if (OV_SKIP_POP) { OV_SKIP_POP--; return; }
  if (OV_HIST) { OV_HIST = false; if (OVERLAY) { const prev = OVERLAY; OVERLAY = null; $('overlay').innerHTML = ''; document.body.style.overflow = ''; if (prev.onClose) prev.onClose(); } }
});
/* 브라우저 confirm 대신 쓰는 확인창 (화면을 멈추지 않아 폴링이 계속됨) */
function ask(title, body, buttons = [{ label: '취소', value: false, style: 'line' }, { label: '확인', value: true, style: 'primary' }]) {
  return new Promise(resolve => {
    const id = 'ask' + Date.now();
    openOverlay(`<div class="ask col" style="gap:16px"><h2>${esc(title)}</h2>${body ? `<div class="body">${body}</div>` : ''}
      <div class="btns">${buttons.map((b, i) => `<button class="btn lg ${b.style || 'line'}" data-ask="${id}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`, { center: true, kind: 'ask', onClose: () => resolve(null) });
    OVERLAY.el.querySelectorAll(`[data-ask="${id}"]`).forEach(btn => btn.addEventListener('click', () => { const v = buttons[+btn.dataset.i].value; OVERLAY && (OVERLAY.onClose = null); closeOverlay(true); resolve(v); }));
  });
}
function notifyBox(title, body) { return ask(title, body, [{ label: '확인', value: true, style: 'primary' }]); }

/* ---------- 테마 (밝은 화면 한 가지) ---------- */
function applyTheme() {
  document.documentElement.dataset.theme = 'light'; document.body.dataset.theme = 'light';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#FFFFFF';
  return 'light';
}

/* ---------- QR · 복사 ---------- */
function qrSvg(text, alt) {
  if (!window.qrcode) return '<p class="faint t13">QR을 만들지 못했어요</p>';
  try { const t = qrcode(0, 'M'); t.addData(text); t.make(); return t.createSvgTag({ cellSize: 6, margin: 0, scalable: true, alt: alt || 'QR 코드' }); }
  catch (e) { return '<p class="faint t13">QR을 만들지 못했어요</p>'; }
}
async function copyText(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg || '복사했어요'); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(okMsg || '복사했어요'); } catch (e2) { toast('복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.', 3000); } ta.remove(); }
}

/* ---------- 상단 바 ---------- */
function topbar(right, opt = {}) {
  const title = opt.title || '코스피 인더 주머니';
  return `<header class="topbar ${opt.narrow ? 'narrow' : ''}"><div class="in">
    <button class="wordmark" data-act="${opt.home || 'home'}" aria-label="${esc(opt.homeLabel || '처음 화면')}">${BRAND.mark(opt.markSize || 32)}<span class="wm-text"><b>${esc(title)}</b>${opt.sub ? `<small>${esc(opt.sub)}</small>` : ''}</span></button>
    <div class="tb-right">${right || ''}</div></div></header>`;
}
const soundBtn = () => `<button class="icon-btn" data-act="toggleSound" aria-label="효과음 ${SOUND.enabled() ? '끄기' : '켜기'}" title="효과음">${SOUND.enabled() ? BRAND.ICON.soundOn(19) : BRAND.ICON.soundOff(19)}</button>`;
const levelChip = code => { const L = LEVELS[code] || LEVELS.H; return `<span class="chip lv lv-${L.code}">${L.name}</span>`; };
const clockChip = (big) => `<span class="clock ${big ? 'big' : ''}" data-clock style="display:none"></span>`;

/* ---------- 가격 표시 ---------- */
function chgHtml(diff, pctv, opt = {}) {
  const c = cls(diff);
  if (opt.noDiff && !opt.noArrow) return `<span class="${c} num" style="font-weight:700">${apct(pctv)}</span>`;
  return `<span class="${c} num" style="font-weight:700">${opt.noArrow ? '' : arw(diff)}${opt.noDiff ? '' : fmt(Math.abs(diff)) + ' '}${opt.paren ? '(' : ''}${pct(pctv)}${opt.paren ? ')' : ''}</span>`;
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
