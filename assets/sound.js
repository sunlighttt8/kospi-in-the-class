/* =============================================================================
   코스피 인 더 클래스 — 효과음 (Web Audio로 합성, 외부 파일 없음)
   진행자 화면은 기본 켜짐, 학생 폰은 기본 꺼짐(교실 소음 방지). 상단 스피커 버튼으로 전환.
   ============================================================================= */
const SOUND = (() => {
  let ctx = null, master = null;
  const KEY = role => 'kitc_sound_' + (role || 'x');
  let role = null, on = false;
  function setRole(r) { role = r; const v = localStorage.getItem(KEY(r)); on = v == null ? r === 'host' : v === '1'; }
  function enabled() { return on; }
  function toggle() { on = !on; try { localStorage.setItem(KEY(role), on ? '1' : '0'); } catch (e) {} if (on) { ensure(); pop(); } return on; }
  function ensure() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (on) ensure(); }, { passive: true }));
  function tone(freq, t0, dur, { type = 'sine', gain = 0.3, attack = 0.005, glide = null } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const play = fn => { if (!on || !ensure()) return; try { fn(ctx.currentTime + 0.01); } catch (e) {} };
  /* 장 시작/마감 종: 금속성 배음 */
  const bell = (open = true) => play(t => { const f = open ? 880 : 587; [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(f * m, t, 2.2 - i * 0.4, { gain: 0.22 / (i + 1) })); if (open) [1, 2.76].forEach((m, i) => tone(f * m, t + 0.32, 1.6, { gain: 0.14 / (i + 1) })); });
  const tick = (hi = false) => play(t => tone(hi ? 1320 : 990, t, 0.07, { type: 'square', gain: 0.07 }));
  const pop = () => play(t => tone(620, t, 0.12, { type: 'triangle', gain: 0.22, glide: 980 }));
  const coin = () => play(t => { tone(988, t, 0.1, { type: 'square', gain: 0.08 }); tone(1319, t + 0.08, 0.35, { type: 'square', gain: 0.08 }); });
  const thud = () => play(t => tone(180, t, 0.35, { type: 'sine', gain: 0.35, glide: 70 }));
  const alarm = () => play(t => { for (let i = 0; i < 3; i++) { tone(880, t + i * 0.36, 0.17, { type: 'sawtooth', gain: 0.08 }); tone(660, t + i * 0.36 + 0.18, 0.17, { type: 'sawtooth', gain: 0.08 }); } });
  const fanfare = () => play(t => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, 0.5, { type: 'triangle', gain: 0.18 })); tone(1047, t + 0.6, 1.2, { type: 'triangle', gain: 0.16 }); tone(1319, t + 0.6, 1.2, { type: 'sine', gain: 0.1 }); });
  const whoosh = () => play(t => tone(300, t, 0.4, { type: 'sine', gain: 0.12, glide: 1200 }));
  return { setRole, enabled, toggle, bell, tick, pop, coin, thud, alarm, fanfare, whoosh };
})();
