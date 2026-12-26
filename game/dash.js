// The dashboard: rev counter with the gear, speedometer, and the points as a mileage counter.
// Dash.draw(canvas, values, dt) draws only when something has changed.
(G => {
'use strict';
const A0 = Math.PI * .75, SWEEP = Math.PI * 1.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RED = '#ff4b33';
let names = ['At risk', 'Saved'], face, faceKey = '', drawn = '', shown = null;
const font = (size, weight = 800) => `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;

// where everything sits, in pixels. Dials are D wide
function plan(w, h) { const D = Math.min(h - 8, w * .435), y = h - D / 2 - 3; return { w, h, D, y, rev: D / 2 + 5, spd: w - D / 2 - 5, mid: w / 2 }; }
function dial(c, x, y, D, max, major, minor, label, red) {
  const R = D / 2, rim = c.createLinearGradient(x - R, y - R, x + R, y + R); rim.addColorStop(0, '#f3f5f8'); rim.addColorStop(.35, '#878d97'); rim.addColorStop(.6, '#d5d9df'); rim.addColorStop(1, '#565b64');
  c.fillStyle = rim; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); const g = c.createRadialGradient(x, y - R * .3, R * .1, x, y, R); g.addColorStop(0, '#23262c'); g.addColorStop(1, '#0b0c0f'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R - Math.max(2.5, D * .02), 0, 7); c.fill();
  if (red) { const n = 18, a = A0 + SWEEP * red / max, z = A0 + SWEEP; for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(232,48,30,${.35 + .65 * i / n})`; c.lineWidth = D * (.012 + .026 * i / n); c.beginPath(); c.arc(x, y, R * .895, a + (z - a) * i / n, a + (z - a) * (i + .78) / n); c.stroke(); } }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font(Math.max(10, D * .082), 600);
  for (let v = 0; v <= max + 1e-6; v += minor) { const big = Math.abs(v / major - Math.round(v / major)) < 1e-6, a = A0 + SWEEP * v / max, s = Math.sin(a), q = Math.cos(a), hot = red && v >= red; c.strokeStyle = hot ? '#ff8a78' : big ? '#fff' : '#9aa0aa'; c.lineWidth = big ? Math.max(2, D * .014) : 1.2; c.beginPath(); c.moveTo(x + q * R * .93, y + s * R * .93); c.lineTo(x + q * R * (big ? .82 : .87), y + s * R * (big ? .82 : .87)); c.stroke(); if (big) { c.fillStyle = hot ? '#ff9a8a' : '#f1f2f4'; if (v < max || max < 100 || red) c.fillText(label(v), x + q * R * .69, y + s * R * .69); } }
}
function windowFor(c, x, y, D, name) { // the dark window that the points sit in
  const w = D * .4, h = D * .13; c.fillStyle = '#000'; c.strokeStyle = '#5b616b'; c.lineWidth = 1; c.beginPath(); c.roundRect(x - w / 2, y + D * .265 - h / 2, w, h, 3); c.fill(); c.stroke();
  c.fillStyle = '#c3c7ce'; c.font = font(Math.max(10.5, D * .076), 600); c.fillText(name, x, y + D * .385);
}
function backing(p, red, dpr, sp) {
  face = document.createElement('canvas'); face.width = p.w * dpr; face.height = p.h * dpr; const c = face.getContext('2d'), R = p.D / 2 + 4; c.scale(dpr, dpr);
  // the hood over the dials
  const g = c.createLinearGradient(0, 0, 0, p.h); g.addColorStop(0, '#3a3d44'); g.addColorStop(.25, '#1d1f24'); g.addColorStop(1, '#121317'); c.fillStyle = g; c.beginPath(); c.moveTo(14, p.h); c.quadraticCurveTo(0, p.h, 0, p.h - 14); c.lineTo(0, p.y); c.arc(p.rev, p.y, Math.min(R, p.rev), Math.PI, Math.PI * 1.72); c.quadraticCurveTo(p.mid, p.y - R * .42, p.spd + Math.cos(Math.PI * 1.28) * R, p.y + Math.sin(Math.PI * 1.28) * R); c.arc(p.spd, p.y, Math.min(R, p.w - p.spd), Math.PI * 1.28, 0); c.lineTo(p.w, p.h - 14); c.quadraticCurveTo(p.w, p.h, p.w - 14, p.h); c.closePath(); c.fill();
  const max = Math.ceil((red + 400) / 1000) * 1000, by = max > 10000 ? 2000 : 1000; dial(c, p.rev, p.y, p.D, max, by, by / 2, v => String(v / 1000), red * .93); dial(c, p.spd, p.y, p.D, sp.max, sp.major, sp.minor, v => String(v), 0);
  windowFor(c, p.rev, p.y, p.D, names[0]); windowFor(c, p.spd, p.y, p.D, names[1]); return max;
}
let revMax = 8000; const MILES = { name: 'mph', k: 1, max: 200, major: 40, minor: 10 }; const whole = x => typeof x === 'string' ? x : Math.round(x);
function needle(c, x, y, D, part) {
  const a = A0 + SWEEP * clamp(part, 0, 1.01), q = Math.cos(a), s = Math.sin(a), R = D / 2, w = D * .02; c.save(); c.strokeStyle = '#ff3b1f40'; c.lineWidth = D * .035; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + q * R * .88, y + s * R * .88); c.lineTo(x + q * R * .52, y + s * R * .52); c.stroke(); c.fillStyle = RED; c.beginPath(); c.moveTo(x + q * R * .9, y + s * R * .9); c.lineTo(x + q * R * .5 - s * w, y + s * R * .5 + q * w); c.lineTo(x + q * R * .5 + s * w, y + s * R * .5 - q * w); c.closePath(); c.fill(); c.restore();
}
function counter(c, x, y, D, value, bright) { // six figures like a mileage counter. The zeros in front are dim
  const t = String(value), word = typeof value === 'string', digits = Math.max(6, t.length), size = Math.min(D * .1, D * .38 / digits / .6), step = D * .37 / digits; c.font = font(size, 800); const all = t.padStart(digits, '0');
  for (let i = 0; i < digits; i++) { c.fillStyle = i < digits - t.length || value === 0 || (word && /^[0.]+$/.test(all.slice(0, i + 1)) && all[i + 1] !== '.') ? '#62676f' : bright; c.fillText(all[i], x + (i - (digits - 1) / 2) * step, y + D * .269); }
}
let turn = null;
function draw(canvas, v, dt) {
  if (G.Pace && !v.fresh) { turn ||= Pace.dials(); if (dt) { dt = turn(dt); if (!dt) return; } }
  if (v.names) names = v.names; const sp = v.speed || MILES, w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const dpr = Math.min(devicePixelRatio || 1, 2.5), p = plan(w, h), key = [w, h, dpr, v.red, sp.name, document.body.className, getComputedStyle(document.body).fontFamily, document.fonts?.status].join();
  if (faceKey !== key) { faceKey = key; drawn = ''; canvas.width = w * dpr; canvas.height = h * dpr; revMax = backing(p, v.red, dpr, sp); }
  if (!shown || v.fresh) shown = { rpm: v.rpm, mph: v.mph, risk: v.risk, saved: v.saved };
  const ease = k => Math.min(1, dt * k); shown.rpm += (v.rpm - shown.rpm) * ease(22); shown.mph += (v.mph - shown.mph) * ease(18); for (const k of ['risk', 'saved']) { if (typeof v[k] === 'string') { shown[k] = v[k]; continue; } shown[k] += (v[k] - shown[k]) * ease(9); if (Math.abs(v[k] - shown[k]) < 1) shown[k] = v[k]; }
  const now = [shown.rpm / 12 | 0, (shown.mph * 5) | 0, Math.round(v.mph), whole(shown.risk), whole(shown.saved), v.gear, v.mult, v.health, v.top, v.topName, v.arcs && v.arcs.flat().join('/')].join(); if (now === drawn) return; drawn = now;
  const c = canvas.getContext('2d'), D = p.D; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(face, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle';
  const shift = v.rpm > v.red * .93, small = Math.max(10.5, D * .076); c.fillStyle = shift ? '#ff6a55' : '#fff'; c.font = font(D * .29); c.fillText(v.gear, p.rev, p.y - D * .055); c.fillStyle = '#fff'; c.font = font(D * .25); c.fillText(String(Math.round(v.mph * sp.k)), p.spd, p.y - D * .055);
  c.fillStyle = '#c3c7ce'; c.font = font(small, 600); c.fillText('gear', p.rev, p.y + D * .115); c.fillText(sp.name, p.spd, p.y + D * .115);
  // the green zone on the rev counter, given as parts of the rev limit: [from, to, colour]. It sits in its own groove, with soft light round it
  if (v.arcs && v.arcs.length) { const an = k => A0 + SWEEP * Math.max(0, Math.min(1, k * v.red / revMax)), ra = D * .447; c.lineCap = 'butt'; c.strokeStyle = '#000000b0'; c.lineWidth = D * .052; c.beginPath(); c.arc(p.rev, p.y, ra, an(.12), an(1)); c.stroke(); c.lineCap = 'round';
    for (const [a, b, col] of v.arcs) { c.save(); c.strokeStyle = col; c.globalAlpha = .22; c.lineWidth = D * .055; c.beginPath(); c.arc(p.rev, p.y, ra, an(a), an(b)); c.stroke(); c.globalAlpha = 1; c.lineWidth = D * .03; c.beginPath(); c.arc(p.rev, p.y, ra, an(a), an(b)); c.stroke(); c.restore(); } c.lineCap = 'butt'; }
  needle(c, p.rev, p.y, D, shown.rpm / revMax); needle(c, p.spd, p.y, D, shown.mph * sp.k / sp.max); counter(c, p.rev, p.y, D, whole(shown.risk), '#ffc861'); counter(c, p.spd, p.y, D, whole(shown.saved), '#7fe3a8');
  // between the dials: combo at the top, car health at the bottom like a fuel gauge
  const top = p.y - D * .29, base = p.h - small * .8 - 3; c.fillStyle = v.mult > 1 ? '#ffc861' : '#fff'; c.font = font(D * .125); c.fillText(v.top || 'x' + v.mult, p.mid, top); c.fillStyle = '#c3c7ce'; c.font = font(small, 600); c.fillText(v.top ? v.topName || 'warm' : 'combo', p.mid, top + D * .11);
  const hp = v.health, col = hp < 31 ? '#ff5a45' : hp < 66 ? '#ffb52e' : '#46c67f'; c.fillStyle = hp < 31 ? col : '#c3c7ce'; c.fillText(v.low || 'Car', p.mid, base - D * .105); c.fillStyle = col; c.font = font(small * 1.08); c.fillText(hp + '%', p.mid, base);
  const bw = Math.min(D * .1, 16), bh = D * .042; for (let i = 0; i < 5; i++) { c.fillStyle = hp > i * 20 ? col : '#3a3e46'; c.beginPath(); c.roundRect(p.mid - bw / 2, base - D * .2 - i * bh * 1.35, bw, bh, 1.5); c.fill(); }
}
G.Dash = { draw };
})(globalThis);
