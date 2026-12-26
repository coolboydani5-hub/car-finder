// Steering for the Traffic run: a half wheel, a full wheel, arrows, or a slide of the thumb.
// The wheel turns with your thumb and goes back to the middle when you let go. One thumb steers, the other has gas, brake and gears.
// Steer.value(x, need) gives -1 (left) to 1 (right). x is where the car is, need is how much a bend pulls it.
(G => {
'use strict';
const $ = i => document.getElementById(i), clamp = (x, a, b) => x < a ? a : x > b ? b : x, KEY = 'car-app-steer', FEEL = 'car-app-steer-feel';
const read = (k, ok, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return ok.includes(v) ? v : d; } catch { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const STYLES = ['half', 'full', 'arrows', 'slide'], GAIN = { calm: 1.05, normal: 1.45, quick: 1.95 }, LOCK = { half: 78, full: 105 },
  // how fast the wheel goes back to the middle when you let go, how fast the car then stops moving sideways, and the same for the arrows
  BACK = { soft: [4.5, 9, 5.5], medium: [7, 11.5, 7.5], strong: [11, 14, 9.5] }, BKEY = 'car-app-steer-back';
let style = read(KEY, STYLES, 'half'), back = read(BKEY, Object.keys(BACK), 'soft'), feel = read(FEEL, Object.keys(GAIN), 'normal'), turn = 0, grab = null, slide = null, at = 0;
const box = $('wheelbox');
// the drawing: a thick rim with grips, three spokes, a yellow mark at the top, and a horn in the middle
box.innerHTML = '<svg viewBox="-104 -104 208 208" aria-hidden="true"><g id="wheelturn"><circle r="84" fill="none" stroke="#17131f" stroke-width="37"/><circle r="84" fill="none" stroke="#343945" stroke-width="27"/><path d="M-59 -59A84 84 0 0 1 59 -59" fill="none" stroke="#4b5262" stroke-width="8" stroke-linecap="round" transform="scale(1.05)"/><g fill="none" stroke-width="27" stroke="#ff4d2e"><path d="M-83 -14A84 84 0 0 0 -76 36M83 -14A84 84 0 0 1 76 36"/></g><path d="M-83.500 -14m-13 0h27M-76 36m-12 5l25 -11M83.500 -14m13 0h-27M76 36m12 5l-25 -11" stroke="#17131f" stroke-width="5"/><path d="M-70 -13L-26 -19L26 -19L70 -13L68 8L30 16L15 70L-15 70L-30 16L-68 8Z" fill="#c9ced8" stroke="#17131f" stroke-width="5" stroke-linejoin="round"/><path d="M-62 -6L-28 -11L28 -11L62 -6" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/><circle r="25" fill="#ffc917" stroke="#17131f" stroke-width="5"/><path d="M-11 6L0 -12L11 6L4 6L0 -1L-4 6Z" fill="#17131f"/><rect x="-9" y="-98.500" width="18" height="29" rx="3" fill="#ffc917" stroke="#17131f" stroke-width="5"/></g></svg>';
const spin = box.firstChild, // the whole drawing turns as one picture, so the phone does not draw it again
   hub = () => { const r = box.getBoundingClientRect(); return [r.left + r.width / 2, style === 'half' ? r.top + r.width / 2 : r.top + r.height / 2, r.width / 2]; };
box.addEventListener('pointerdown', e => { e.preventDefault(); if (grab) return; try { box.setPointerCapture(e.pointerId); } catch {} grab = { id: e.pointerId, x: e.clientX, y: e.clientY }; box.classList.add('on'); });
box.addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; const [cx, cy, R] = hub(), rx = e.clientX - cx, ry = e.clientY - cy, r = Math.max(R * .62, Math.hypot(rx, ry)), dx = e.clientX - grab.x, dy = e.clientY - grab.y;
  // how far the thumb went round the wheel. Below the middle of a half wheel, sideways still means sideways
  const k = Math.hypot(rx, ry) || 1, up = style === 'half' ? Math.max(.35, -ry / k) : -ry / k, side = rx / k; turn = clamp(turn + (dx * up + dy * side) / r * 57.3 * GAIN[feel], -LOCK[style], LOCK[style]); grab.x = e.clientX; grab.y = e.clientY; });
const drop = e => { if (grab && e.pointerId === grab.id) { grab = null; box.classList.remove('on'); } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, drop); box.addEventListener('contextmenu', e => e.preventDefault());
// slide: the car goes as far to the side as your thumb does, from where you first touch the picture
let live = () => false;
for (const road of [$('road'), $('slidepad')]) {
road.addEventListener('pointerdown', e => { if (style !== 'slide' || !live() || slide) return; e.preventDefault(); slide = { id: e.pointerId, x: e.clientX, from: at }; try { road.setPointerCapture(e.pointerId); } catch {} });
road.addEventListener('pointermove', e => { if (slide && e.pointerId === slide.id) slide.to = clamp(slide.from + (e.clientX - slide.x) / Math.min(innerWidth, 480) * 11 * GAIN[feel], -6.4, 6.4); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) road.addEventListener(t, e => { if (slide && e.pointerId === slide.id) slide = null; });
}
let drawn = null; const paint = a => { a = Math.round(a * 2) / 2; if (a !== drawn) { drawn = a; spin.style.transform = `rotate(${a}deg)`; } };
G.Steer = { STYLES, get style() { return style; }, set style(v) { if (!STYLES.includes(v)) return; style = v; keep(KEY, v); G.Steer.reset(); }, get feel() { return feel; }, set feel(v) { if (GAIN[v]) { feel = v; keep(FEEL, v); } }, get back() { return back; }, set back(v) { if (BACK[v]) { back = v; keep(BKEY, v); } }, get settle() { return BACK[back][1]; }, get release() { return BACK[back][2]; }, get wheel() { return style === 'half' || style === 'full'; }, get held() { return !!grab; }, set live(f) { live = f; },
  reset() { turn = 0; grab = slide = null; box.classList.remove('on'); paint(0); },
  // call it in every frame. dt moves the wheel back to the middle
  frame(dt, show) { if (style !== 'half' && style !== 'full') return; if (!grab) { turn *= Math.exp(-dt * BACK[back][0]); if (Math.abs(turn) < .3) turn = 0; } paint(show == null || grab || turn ? turn : show * LOCK[style]); },
  value(x, need = 0) { at = x; if (style === 'slide') { if (!slide || slide.to == null) return clamp(need, -1, 1); return clamp((slide.to - x) * .75 + need, -1, 1); } const k = turn / LOCK[style], a = Math.abs(k); return a < .02 ? 0 : Math.sign(k) * a ** 1.15; } };
})(globalThis);
