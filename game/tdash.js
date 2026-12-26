// The dashboard of the Traffic run. One solid panel across the bottom of the screen: two dials, a small display between them, a trip computer below, and room for the controls.
// Every word and number has its own place. Nothing is drawn over a number: the pointers are short and run outside the figures.
(G => {
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), A0 = Math.PI * .75, SWEEP = Math.PI * 1.5, INK = '#17131f';
let face, key = '', drawn = '', shown = null, revMax = 8000, body = 'sans-serif';
const font = (s, w = 800, f = body) => `${w} ${s}px ${f}`, NUM = '"Racing Sans One",';
const big = s => font(s, 400, NUM + body);
// text that always fits: it gets smaller before it can touch anything
function fit(c, t, x, y, max, size, f) { c.font = f(size); const w = c.measureText(t).width; if (w > max) c.font = f(size * max / w); c.fillText(t, x, y); }
function plan(w, h, pad, land) {
  const strip = Math.max(27, Math.min(32, w * .08)), D = Math.min(h - pad - strip - 17, w * .34), y = 8 + D / 2, edge = Math.max(8, (w - Math.min(w, 470)) / 2), rx = edge + D / 2 + 2; return { w, h, D, y, rev: rx, spd: w - rx, mid: w / 2, room: w - 2 * (rx + D / 2) - 12, strip, sy: y + D / 2 + 5, sx: edge, sw: w - edge * 2, land };
}
function shell(c, p) { // the panel: a curved hood over the dials, thick ink line, a light edge, and small dots like in a printed comic
  const R = p.D / 2 + 5, l = Math.max(2, p.rev - R), r = p.w - l, top = p.y - R + 3, dip = p.y - R * .62; c.beginPath();
  c.moveTo(-6, p.h + 9); c.lineTo(-6, p.y + 2); if (l > 14) { c.lineTo(l - 10, p.y - 4); } c.quadraticCurveTo(l, top - 1, p.rev, top); c.quadraticCurveTo(p.rev + R * .8, top, p.rev + R * .98, dip); c.quadraticCurveTo(p.mid, dip + 3, p.spd - R * .98, dip); c.quadraticCurveTo(p.spd - R * .8, top, p.spd, top); c.quadraticCurveTo(r, top - 1, l > 14 ? r + 10 : p.w + 6, l > 14 ? p.y - 4 : p.y + 2); c.lineTo(p.w + 6, p.y + 2); c.lineTo(p.w + 6, p.h + 9); c.closePath();
}
function dial(c, x, y, D, max, major, minor, label, red) {
  const R = D / 2; c.fillStyle = INK; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(x, y, R - 2.5, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, R - 6, 0, 7); c.fill(); const g = c.createRadialGradient(x, y - R * .4, R * .1, x, y, R); g.addColorStop(0, '#39304f'); g.addColorStop(1, '#1b1628'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R - 8, 0, 7); c.fill();
  c.lineCap = 'butt'; c.lineWidth = D * .06; c.strokeStyle = '#4b4263'; c.beginPath(); c.arc(x, y, R * .79, A0, A0 + SWEEP); c.stroke(); if (red) { c.strokeStyle = '#a3261a'; c.beginPath(); c.arc(x, y, R * .79, A0 + SWEEP * red / max, A0 + SWEEP); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; const size = Math.max(11.5, D * .1);
  for (let v = 0; v <= max + 1e-6; v += minor) { const M = Math.abs(v / major - Math.round(v / major)) < 1e-6, a = A0 + SWEEP * v / max, s = Math.sin(a), q = Math.cos(a), hot = red && v >= red; c.strokeStyle = hot ? '#ffd0c4' : '#fff'; c.lineWidth = M ? Math.max(1.8, D * .016) : 1; c.beginPath(); c.moveTo(x + q * R * .85, y + s * R * .85); c.lineTo(x + q * R * (M ? .73 : .79), y + s * R * (M ? .73 : .79)); c.stroke(); if (v === 0 || v === max || Math.abs(v - max / 2) < 1e-6) { c.fillStyle = hot ? '#ff9a8a' : '#e9e4f6'; c.font = font(size, 700); c.fillText(label(v), x + q * R * .595, y + s * R * .595); } }
}
function backing(p, red, dpr, sp) {
  face = document.createElement('canvas'); face.width = p.w * dpr; face.height = p.h * dpr; const c = face.getContext('2d'); c.scale(dpr, dpr);
  shell(c, p); const g = c.createLinearGradient(0, 0, 0, p.h); g.addColorStop(0, '#5b4d86'); g.addColorStop(.3, '#3b3160'); g.addColorStop(1, '#251e42'); c.fillStyle = g; c.fill(); c.save(); c.clip(); c.fillStyle = '#ffffff0d'; for (let y = 0, i = 0; y < p.h; y += 7, i++) for (let x = i % 2 ? 3.5 : 0; x < p.w; x += 7) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } c.restore();
  shell(c, p); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); shell(c, p); c.strokeStyle = '#8f7fc4'; c.lineWidth = 1.6; c.stroke();
  const max = Math.ceil((red + 400) / 1000) * 1000, by = max > 10000 ? 3000 : max > 6000 ? 2000 : 1000; dial(c, p.rev, p.y, p.D, max, by, by / 2, v => String(v / 1000), red * .93); dial(c, p.spd, p.y, p.D, sp.max, sp.major, sp.minor, v => String(v), 0);
  // the trip computer: two windows, each with a word on the left and a number on the right
  c.lineWidth = 3; c.strokeStyle = INK; for (const i of [0, 1]) { const w = (p.sw - 8) / 2, x = p.sx + i * (w + 8); c.fillStyle = '#120e1f'; c.beginPath(); c.roundRect(x, p.sy, w, p.strip - 3, 7); c.fill(); c.stroke(); }
  return max;
}
const pointer = (c, x, y, D, k, col) => { const a = A0 + SWEEP * clamp(k, 0, 1), q = Math.cos(a), s = Math.sin(a), R = D / 2, w = D * .032; c.beginPath(); c.moveTo(x + q * R * .92, y + s * R * .92); c.lineTo(x + q * R * .69 - s * w, y + s * R * .69 + q * w); c.lineTo(x + q * R * .69 + s * w, y + s * R * .69 - q * w); c.closePath(); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.fill(); };
const sweep = (c, x, y, D, k, col) => { if (k < .005) return; c.strokeStyle = col; c.lineWidth = D * .06; c.beginPath(); c.arc(x, y, D / 2 * .79, A0, A0 + SWEEP * clamp(k, 0, 1)); c.stroke(); };
const MILES = { name: 'mph', k: 1, max: 200, major: 40, minor: 20 }, KMH = { name: 'km/h', k: 1.609344, max: 320, major: 80, minor: 40 };
let turn = null;
function draw(canvas, v, dt) {
  if (G.Pace && !v.fresh) { turn ||= Pace.dials(); if (dt) { dt = turn(dt); if (!dt) return; } }
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const sp = v.kmh ? KMH : MILES, dpr = Math.min(devicePixelRatio || 1, 2.5), pad = v.pad || 0, k = [w, h, pad, dpr, v.red, sp.name, document.fonts && document.fonts.status, document.fonts && document.fonts.check('20px "Racing Sans One"')].join(), p = plan(w, h, pad);
  if (k !== key) { key = k; drawn = ''; body = getComputedStyle(document.body).fontFamily; document.fonts?.load('20px "Racing Sans One"').catch(() => {}); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); revMax = backing(p, v.red, dpr, sp); }
  if (!shown || v.fresh) shown = { rpm: v.rpm, mph: v.mph, risk: v.risk, saved: v.saved }; const ease = q => Math.min(1, dt * q); shown.rpm += (v.rpm - shown.rpm) * ease(22); shown.mph += (v.mph - shown.mph) * ease(18); for (const q of ['risk', 'saved']) { shown[q] += (v[q] - shown[q]) * ease(9); if (Math.abs(v[q] - shown[q]) < 1) shown[q] = v[q]; }
  const now = [shown.rpm / 20 | 0, shown.mph * 3 | 0, Math.round(shown.risk), Math.round(shown.saved), v.gear, v.mult, v.health].join(); if (now === drawn) return; drawn = now;
  const c = canvas.getContext('2d'), D = p.D, n = q => Math.round(q).toLocaleString('en-GB'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(face, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle';
  const hot = v.rpm > v.red * .93, rk = shown.rpm / revMax, mk = shown.mph * sp.k / sp.max; sweep(c, p.rev, p.y, D, rk, hot ? '#ff4d2e' : '#ffc917'); sweep(c, p.spd, p.y, D, mk, '#35bfd0'); pointer(c, p.rev, p.y, D, rk, '#fff'); pointer(c, p.spd, p.y, D, mk, '#fff');
  c.fillStyle = hot ? '#ff7a5f' : '#fff'; fit(c, v.gear, p.rev, p.y + D * .02, D * .4, D * .34, big); c.fillStyle = '#fff'; fit(c, String(Math.round(shown.mph * sp.k)), p.spd, p.y + D * .02, D * .39, D * .25, big);
  const small = Math.max(12, D * .1); c.fillStyle = '#cfc6ea'; fit(c, 'gear', p.rev, p.y + D * .37, D * .27, small, s => font(s, 700)); fit(c, sp.name, p.spd, p.y + D * .37, D * .27, small, s => font(s, 700));
  // between the dials: the combo, and the car like a fuel gauge
  const hp = v.health, col = hp < 31 ? '#ff5a45' : hp < 66 ? '#ffb52e' : '#58d68d', m = Math.max(40, p.room), y0 = p.y - D * .2; c.fillStyle = v.mult > 1 ? '#ffc917' : '#fff'; fit(c, '×' + v.mult, p.mid, y0, m, D * .23, big); c.fillStyle = '#cfc6ea'; fit(c, 'combo', p.mid, y0 + D * .165, m, small, s => font(s, 700));
  const by = p.y + D * .2, bw = Math.min(m, D * .62), bh = Math.max(9, D * .09); c.fillStyle = INK; c.beginPath(); c.roundRect(p.mid - bw / 2 - 2, by - 2, bw + 4, bh + 4, 5); c.fill(); c.fillStyle = '#4b4263'; c.beginPath(); c.roundRect(p.mid - bw / 2, by, bw, bh, 3); c.fill(); if (hp > 0) { c.fillStyle = col; c.beginPath(); c.roundRect(p.mid - bw / 2, by, Math.max(4, bw * hp / 100), bh, 3); c.fill(); } c.fillStyle = hp < 31 ? col : '#fff'; fit(c, `Car ${hp}%`, p.mid, by + bh + D * .1, m, small, s => font(s, 700));
  const half = (p.sw - 8) / 2, ty = p.sy + p.strip / 2 - 1; [['At risk', shown.risk, '#ffc917'], ['Saved', shown.saved, '#7fe3a8']].forEach(([t, q, hue], i) => { const x = p.sx + i * (half + 8), s = Math.min(15, half * .1); c.textAlign = 'left'; c.fillStyle = '#cfc6ea'; c.font = font(s, 700); c.fillText(t, x + 9, ty); const used = c.measureText(t).width + 18; c.textAlign = 'right'; c.fillStyle = q > 0 ? hue : '#8c83a8'; fit(c, n(q), x + half - 9, ty, half - used - 9, 19, big); });
}
G.TDash = { draw };
})(globalThis);
