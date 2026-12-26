// Vibration, shared by the race and the Engine lab. Every buzz supports something you hear or see, at the same moment.
// Buzz.play(name, strength 0 to 1, delay in ms) is a short one. A weak one never cuts off a strong one. An unknown name does nothing.
// Buzz.hum(revs, strength) is the idle: call it every frame. Strength is 0 to 1.
// Buzz.rev(x, load) turns the revs into vibration: call it every frame. x is the revs from 0 to 1 (red line), load is the gas from 0 to 1. Higher revs shake faster and harder.
// Inside the app, Phone.buzz(json) gets [[milliseconds, strength 0 to 255], ...]. In a browser it uses navigator.vibrate, which has no strength.
(G => {
'use strict';
const KEY = 'car-app-buzz'; let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
const phone = () => { for (const w of [G, G.parent, G.top]) try { if (w && w.Phone && typeof w.Phone.buzz === 'function') return w.Phone; } catch {} return null; };
// a strength of 0 is a pause
const KINDS = {
  tap: [[12, 90]], idle: [[10, 110]], start: [[60, 170], [40, 0], [60, 170], [40, 0], [90, 230]], deny: [[24, 170], [40, 0], [24, 170]], flutter: [[16, 170]], nos: [[40, 255], [120, 150], [120, 110]], count: [[22, 130]], amber: [[28, 150]], green: [[90, 255]], red: [[160, 230], [70, 0], [160, 230]],
  shift: [[34, 220]], shiftgood: [[24, 255], [26, 0], [14, 170]], shiftbad: [[60, 140], [40, 0], [60, 110]],
  launch: [[70, 255], [20, 120], [90, 200], [20, 90], [80, 130]], land: [[60, 255], [40, 0], [30, 140]],
  turbo: [[16, 170], [20, 0], [16, 150], [22, 0], [16, 130], [26, 0], [16, 105], [32, 0], [16, 80]], blow: [[70, 120], [50, 60]],
  vtec: [[30, 130], [30, 190], [70, 255]], nitrous: [[40, 255], [120, 150], [120, 110]], limiter: [[24, 210]] /* one hit for each cut */,
  bang: [[26, 255]], bigbang: [[45, 255], [30, 0], [30, 170]], broken: [[220, 255], [60, 0], [120, 200], [60, 0], [200, 120]],
  win: [[60, 180], [70, 0], [60, 210], [70, 0], [160, 255]], lose: [[220, 110]], good: [[30, 160], [50, 0], [30, 200]] };
const RANK = { idle: 0, tap: 1, flutter: 2, start: 4, deny: 4, nos: 5, turbo: 2, blow: 2, bang: 2, limiter: 2, bigbang: 3, count: 3, amber: 4, shift: 4, shiftgood: 4, shiftbad: 4, vtec: 5, nitrous: 5, land: 5, good: 5, launch: 7, green: 8, red: 9, win: 9, lose: 9, broken: 10 };
const soon = new Set(); let until = 0, rank = 0, next = 0, humming = false; const now = () => performance.now();
function send(list, plain) { const p = phone(); try { if (p) return p.buzz(JSON.stringify(list)); if (!navigator.vibrate) return; if (!list.length) return navigator.vibrate(0);
  // no strength here: a weak buzz becomes a shorter one
  const out = []; let gap = 0; for (const [ms, a] of list) { if (!a) { if (out.length) out.push(ms); else gap += ms; continue; } const t = Math.max(10, Math.round(plain ? ms : ms * Math.min(1, .25 + a / 300))); /* under about 10 ms many motors hardly move */ if (out.length % 2) { out[out.length - 1] += t; } else out.push(t); } navigator.vibrate(out); } catch {} }
function play(name, strength = 1, delay = 0) {
  const k = Object.prototype.hasOwnProperty.call(KINDS, name) && KINDS[name]; if (!on || !k || G.document && document.hidden) return; if (delay > 4) { const id = setTimeout(() => { soon.delete(id); play(name, strength); }, delay); soon.add(id); return; }
  const t = now(), r = RANK[name] ?? 1, v = Math.max(.15, Math.min(1, strength)); if (t < until && r < rank) return; send(v === 1 ? k : k.map(([ms, a]) => a ? [Math.max(6, Math.round(ms * (.6 + .4 * v))), Math.round(a * (.35 + .65 * v))] : [ms, 0])); humming = false; rank = r; until = t + k.reduce((s, x) => s + x[0], 0); next = until + 60;
}
// the idle: one soft pulse for each beat of the engine, slowed down so that the hand can feel it
function hum(revs, strength) {
  const t = now(); if (!on || strength < .05) { if (humming) stop(); return; } if (t < until || t < next) return;
  const beat = Math.max(62, 60000 / Math.max(400, revs) * (revs > 2200 ? 3 : 1)), a = Math.round(40 + 130 * Math.min(1, strength)), list = []; for (let ms = 0; ms < 420; ms += beat) list.push([Math.round(8 + 10 * strength), a], [Math.round(beat - 8 - 10 * strength), 0]); send(list); humming = true; next = t + list.reduce((s, x) => s + x[0], 0);
}
// revving: slow single knocks at low revs, closer and closer together, then one strong buzz near the red line. It eases off when the revs stand still, so a long run does not numb the hand
let wasX = 0, still = 0, lastT = 0; const IN = .2;
function rev(x, load = 1) {
  const t = now(), dt = Math.min(.1, (t - lastT) / 1000); lastT = t; if (!on) return; if (!(x > IN)) { still = 0; wasX = x || 0; if (humming === 'rev') stop(); return; }
  still = Math.abs(x - wasX) > .05 ? 0 : still + dt; if (!still) wasX = x; if (t < until || t < next) return;
  const u = Math.min(1, (x - IN) / (1 - IN)), power = Math.pow(u, 1.25) * (.55 + .45 * Math.max(0, Math.min(1, load))), ease = 1 - .5 * Math.max(0, Math.min(1, (still - 2.5) / 3)), a = Math.round((48 + 207 * power) * ease), beat = 120 - 72 * u, hit = beat * (.2 + .62 * power * ease), list = [];
  for (let ms = 0; ms < 230; ms += beat) list.push([Math.max(9, Math.round(hit)), a], [Math.max(3, Math.round(beat - hit)), 0]); send(list, true); humming = 'rev'; rank = 0; next = t + list.reduce((s, q) => s + q[0], 0) - 6;
}
function stop() { soon.forEach(clearTimeout); soon.clear(); humming = false; until = next = 0; send([]); }
G.Buzz = { play, hum, rev, stop, kinds: Object.keys(KINDS), get can() { const p = phone(); try { if (p && p.buzzKind) return p.buzzKind() !== 'none'; } catch {} return !!(p || navigator.vibrate); }, set(v) { this.on = v; }, get on() { return on; }, set on(v) { on = v !== 'off' && !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} if (!on) stop(); } };
G.addEventListener && G.addEventListener('storage', e => { if (e.key === KEY) { on = e.newValue !== 'off'; if (!on) stop(); } });
G.document && document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})(globalThis);
