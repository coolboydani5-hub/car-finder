// Six dashboards, drawn on a canvas. Layouts are inspired by well-known clusters; no artwork is copied.
(function (G) {
const TAU = Math.PI * 2, F = 'Barlow, Arial, sans-serif', clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const text = (c, s, x, y, size, col, align = 'center', w = 800) => { s = Units.face(s); c.fillStyle = col; c.font = `${w} ${size}px ${F}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y + size * .35); };
// a number and its unit side by side, centred together on x
const pair = (c, v, unit, x, y, z, u, col, dim) => { unit = Units.face(unit); c.font = `800 ${z}px ${F}`; const a = c.measureText(v).width; c.font = `600 ${u}px ${F}`; const b = c.measureText(unit).width, g = u * .4, x0 = x - (a + g + b) / 2; text(c, v, x0, y, z, col, 'left'); text(c, unit, x0 + a + g, y + z * .35 - u * .35, u, dim, 'left', 600); };
const scale = red => { const max = Math.ceil(red * 1.12 / (red <= 4000 ? 500 : 1000)) * (red <= 4000 ? 500 : 1000), step = max <= 4000 ? 500 : max <= 13000 ? 1000 : 2000, div = max <= 4000 ? 100 : 1000; return { max, step, div }; };
const rrect = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fillStyle = fill; c.fill(); };
const dial = Gauge.dial, N = (s, k) => s.n ? s.n[k] : s[k], V = (s, k) => s.n ? s.n.v[k] : 0; // N = where the needle is, V = how fast it is turning
const tach = (s, o) => { const k = scale(s.red); return { min: 0, max: k.max, step: k.step, val: N(s, 'rpm'), vel: V(s, 'rpm'), red: s.red, fmt: v => v / k.div, label: k.div === 100 ? 'rpm × 100' : 'rpm × 1000', every: k.max / k.step > 10 ? 2 : 0, ...o }; };
// the same dial in other units: km/h runs to 320 where mph runs to 200, and psi has 15 where bar has 1
const mphScale = (max, step) => { const m = Units.unit('speed') === 'mph' ? 1 : 1.6; return { min: 0, max: max * m, step: step * (m === 1 ? 1 : 2) }; }, barScale = s => { const m = Units.unit('boost') === 'psi' ? 15 : 1; return { min: -m, max: Math.max(2, Math.ceil(s.raw.boostMax)) * m, step: m }; };
const barText = s => s.bar.toFixed(Units.unit('boost') === 'psi' ? 0 : 1);
const G2 = s => s.gear ? s.gear : 'N';

const DASHES = [
  { name: 'Race', bg: '#05070a', draw(c, w, h, s) { const n = 12, f = (s.rpm / s.red - .55) / .43;
      for (let i = 0; i < n; i++) { const on = i < f * n, col = i < 5 ? '#31d158' : i < 9 ? '#ffd60a' : '#ff3b30'; const all = s.rpm > s.red * .975; Gauge.lamp(c, 10 + (w - 20) * (i + .5) / n, 14, Math.min(9, w / n * .36), all ? '#3d7bff' : col, all ? s.t % .16 < .08 : on); }
      const bw = w - 20, x = s.rpm / s.max; rrect(c, 10, 28, bw, h * .16, 5, '#14181f'); rrect(c, 10, 28, Math.max(0, bw * clamp(x, 0, 1)), h * .16, 5, s.rpm > s.red * .94 ? '#ff3b30' : '#e8ecf2'); c.fillStyle = '#ff3b30'; c.fillRect(10 + bw * s.red / s.max, 28, 3, h * .16);
      const y = 34 + h * .16, hh = h - y - 8, mid = w * .34; rrect(c, w / 2 - mid / 2, y, mid, hh, 10, '#10141b'); text(c, G2(s), w / 2, y + hh / 2 + 2, Math.min(hh * .86, 110), '#ffd60a');
      const cell = (x0, y0, label, val) => { rrect(c, x0, y0, (w - mid) / 2 - 16, hh / 2 - 4, 8, '#10141b'); text(c, label, x0 + 8, y0 + 11, 12, '#8d99ab', 'left', 400); text(c, val, x0 + (w - mid) / 2 - 24, y0 + hh / 4 + 5, Math.min(30, hh * .24), '#fff', 'right'); };
      cell(10, y, 'rpm', Math.round(s.rpm / 10) * 10); cell(10, y + hh / 2 + 2, 'mph', s.mph); cell(w / 2 + mid / 2 + 6, y, 'boost bar', barText(s)); cell(w / 2 + mid / 2 + 6, y + hh / 2 + 2, 'Nm', s.nm); } },
  { name: 'Three dials', bg: '#101113', feel: 'sport', draw(c, w, h, s) { const R = Math.min(h * .485, w * .205), r = Math.min(R * .8, (w / 2 - R) / 2 - 3), o = { tex: 'grain', face: '#0d0e11', rim: 'chrome', hub: '' }; Gauge.panel(c, w, h, 'carbon', '#0c0d0f');
      dial(c, r + 4, h / 2, r, { ...o, ...mphScale(200, 40), val: N(s, 'mph'), vel: V(s, 'mph'), label: 'mph', read: s.mph });
      dial(c, w - r - 4, h / 2, r, { ...o, ...barScale(s), val: N(s, 'bar'), vel: V(s, 'bar'), label: 'boost', read: barText(s) });
      dial(c, w / 2, h / 2, R, tach(s, { ...o, label: s.red > 4000 ? 'rpm × 1000' : 'rpm × 100', read: G2(s) })); } },
  { name: 'Arc', bg: '#090806', draw(c, w, h, s) { const n = 44, cx = w / 2, cy = h * 1.05, R = Math.min(w * .42, h * .96), a0 = Math.PI * 1.08, a1 = Math.PI * 1.92, k = scale(s.red);
      for (let i = 0; i < n; i++) { const v = i / n * k.max, a = a0 + (a1 - a0) * i / n, on = s.rpm > v, rz = v >= s.red; c.strokeStyle = on ? (rz ? '#ff2d20' : '#ff9a1f') : rz ? '#4a1512' : '#2a2318'; c.lineWidth = R * .19; c.beginPath(); c.arc(cx, cy, R * .86, a, a + (a1 - a0) / n * .72); c.stroke(); }
      for (let v = 0; v <= k.max; v += k.step * (k.max / k.step > 10 ? 2 : 1)) { const a = a0 + (a1 - a0) * v / k.max; text(c, v / k.div, cx + Math.cos(a) * R * .66, cy + Math.sin(a) * R * .66, 13, '#ffcf8a'); }
      text(c, s.mph, cx, h * .67, h * .23, '#ffb03a'); text(c, 'mph', cx, h * .83, 13, '#ffcf8a', 'center', 400); for (const [x, v, name] of [[w * .085, G2(s), 'gear'], [w * .915, barText(s), 'bar']]) { text(c, v, x, h * .17, Math.min(32, h * .2), '#fff'); text(c, name, x, h * .17 + Math.min(32, h * .2) * .5 + 10, 13, '#ffcf8a', 'center', 400); } text(c, Math.round(s.rpm / 10) * 10 + ' rpm', cx, h - 12, 13, '#ffcf8a'); } },
  { name: 'Halo', bg: '#0b0b0d', draw(c, w, h, s) { const cx = w / 2, cy = h / 2 + 3, R = Math.min(h * .47, w * .3), k = scale(s.red), a0 = .75 * Math.PI, A = v => a0 + v / k.max * 1.5 * Math.PI, hot = s.rpm > s.red * .92, col = hot ? '#ff2d20' : '#e9f1ff';
      c.lineCap = 'butt'; c.strokeStyle = '#23252b'; c.lineWidth = R * .13; c.beginPath(); c.arc(cx, cy, R * .92, a0, A(k.max)); c.stroke(); c.strokeStyle = '#7a1512'; c.beginPath(); c.arc(cx, cy, R * .92, A(s.red), A(k.max)); c.stroke();
      c.save(); c.shadowColor = col; c.shadowBlur = 16; c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, R * .92, a0, A(clamp(s.rpm, 0, k.max))); c.stroke(); c.restore();
      for (let v = 0; v <= k.max; v += k.step * (k.max / k.step > 10 ? 2 : 1)) text(c, v / k.div, cx + Math.cos(A(v)) * R * .71, cy + Math.sin(A(v)) * R * .71, Math.max(10, R * .13), '#aab0bd');
      text(c, G2(s), cx, cy - 2, R * .6, hot ? '#ff6a5e' : '#fff'); text(c, Math.round(s.rpm / 10) * 10, cx, cy + R * .42, R * .2, '#cfd6e4');
      const side = (x, al, a, av, b, bv) => { text(c, av, x, h * .24, 28, '#fff', al); text(c, a, x, h * .24 + 21, 12, '#8d94a3', al, 400); text(c, bv, x, h * .66, 28, '#fff', al); text(c, b, x, h * .66 + 21, 12, '#8d94a3', al, 400); };
      side(12, 'left', 'mph', s.mph, 'Nm', s.nm); side(w - 12, 'right', 'boost bar', barText(s), 'hp', s.hp); } },
  { name: 'Eighties', bg: '#120800', draw(c, w, h, s) { const n = 30, k = scale(s.red), base = h * .6; c.strokeStyle = '#3a1c00'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(5, 5, w - 10, h - 10, 15) : c.rect(5, 5, w - 10, h - 10); c.stroke();
      for (let i = 0; i < n; i++) { const v = (i + 1) / n * k.max, t = i / (n - 1), bh = base * (.18 + .62 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2)), bw = (w - 30) / n; c.fillStyle = s.rpm >= v - k.max / n / 2 ? (v > s.red ? '#ff3b1f' : '#ffa21a') : v > s.red ? '#3f1105' : '#331c02'; c.fillRect(15 + i * bw, base - bh, bw * .7, bh); }
      for (let v = k.step; v <= k.max; v += k.step * (k.max / k.step > 10 ? 2 : 1)) text(c, v / k.div, 15 + v / k.max * (w - 30) - 4, base + 11, 12, '#c8761a');
      const y = h * .83, z = h * .19, u = Math.max(12, h * .085); pair(c, s.mph, 'mph', w * .19, y, z, u, '#ffb02a', '#e08a25'); pair(c, G2(s), 'gear', w * .5, y, z, u, '#ffb02a', '#e08a25'); pair(c, barText(s), 'bar', w * .81, y, z, u, '#ffb02a', '#e08a25'); } },
  { name: 'Warbird', bg: '#23261f', feel: 'vintage', draw(c, w, h, s) { const r = Math.min(h * .455, w * .162), o = { tex: 'grain', face: '#10110e', rim: 'olive', ink: '#f0e8c6', needle: '#f3edd8', readInk: '#f0e8c6' }, lb = (s.n ? s.n.bar : s.bar) * 14.5 / Units.k('boost'); Gauge.panel(c, w, h, 'crinkle', '#2b2f25', true);
      dial(c, w / 6 + 4, h / 2, r, { ...o, ...mphScale(400, 80), val: N(s, 'mph'), vel: V(s, 'mph') / 2, label: 'mph', read: s.mph }); dial(c, w / 2, h / 2, r, tach(s, { ...o, read: G2(s) }));
      dial(c, w * 5 / 6 - 4, h / 2, r, { ...o, min: -8, max: Math.max(24, Math.ceil(s.raw.boostMax * 14.5 / 8) * 8), step: 8, val: lb, vel: V(s, 'bar'), label: 'boost lb', read: (s.raw.bar > .03 ? '+' : '') + (s.raw.bar * 14.5).toFixed(0) }); } }
];
G.DashKit = { dial, text, rrect, scale, N, V, mphScale, barScale, barText };
G.Dash = { list: DASHES, draw(canvas, i, s, mini) { const d = DASHES[i] || DASHES[0], cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
  // a preview is drawn as a full size dashboard, then shrunk
  const w = mini ? 370 : cw, h = mini ? 150 : ch, k = Math.min(devicePixelRatio || 1, mini ? 2 : 3) * (mini ? cw / w : 1); if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); } const c = canvas.getContext('2d'); if (!c) return; c.setTransform(k, 0, 0, k, 0, 0); rrect(c, 0, 0, w, h, 0, d.bg); d.draw(c, w, h, { ...s, max: scale(s.red).max }); } };
})(globalThis);
