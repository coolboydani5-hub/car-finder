// Rev dials. One round counter, drawn large, in a choice of styles picked apart from the dashboard.
{
const TAU = Math.PI * 2, F = 'Barlow, Arial, sans-serif', clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const DIALS = [ // kind: all are analogue except Big digits. ccw = runs backwards
  { name: 'Black sport', panel: ['carbon', '#0c0d0f'], o: { tex: 'grain', face: '#101216', needle: '#ff3b2f' } },
  { name: 'White face', panel: ['grain', '#1d1e21'], o: { tex: 'enamel', face: '#f4f2ec', ink: '#141414', needle: '#d4201f', pale: 1 } },
  { name: 'Yellow racer', panel: ['carbon', '#111'], o: { tex: 'enamel', face: '#f7c600', ink: '#111', needle: '#15161a', pale: 1, rim: 'black' } },
  { name: 'Vintage cream', panel: ['wood', '#6e3718'], feel: 'vintage', o: { tex: 'enamel', face: '#efe2c0', ink: '#2e2010', needle: '#1c1c1c', rim: 'brass', serif: true, pale: 1, hub: 'metal' } },
  { name: 'Carbon orange', panel: ['grain', '#141518'], feel: 'race', o: { tex: 'carbon', face: '#141416', ink: '#f2f2f2', needle: '#ff8a1f', rim: 'gun' } },
  { name: 'Neon', panel: ['grain', '#07041a'], feel: 'race', o: { tex: '', face: '#080517', ink: '#7ff6ff', needle: '#ff3df0', rim: 'neon', glow: true } },
  { name: 'Warbird', panel: ['crinkle', '#2b2f25', true], feel: 'vintage', o: { tex: 'grain', face: '#10110e', ink: '#f0e8c6', needle: '#f3edd8', rim: 'olive' } },
  { name: 'Big digits', kind: 'd', bg: '#05070a', ink: '#e9f1ff', needle: '#ffd60a' },
  { name: 'Backwards blue', panel: ['leather', '#3a2415'], feel: 'gt', o: { ccw: 1, tex: 'sunburst', face: '#1b4fa8', needle: '#fff', hub: 'metal' } },
  { name: 'Backwards silver', panel: ['brushed', '#8d9198'], feel: 'gt', o: { ccw: 1, tex: 'guilloche', face: '#d5d7da', ink: '#17181b', needle: '#1f5fd0', pale: 1, hub: 'metal' } },
  { name: 'Engine turned', panel: ['leather', '#1c1b1b', 'hex'], feel: 'vintage', o: { tex: 'perlage', face: '#b5b9bf', ink: '#101113', needle: '#d3261b', pale: 1, rim: 'black' } }
];
const text = (c, s, x, y, size, col, weight = 800) => { s = Units.face(s); c.fillStyle = col; c.font = `${weight} ${size}px ${F}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y + size * .35); };
function draw(c, w, h, s, d, mini) {
  const red = s.red, unit = red <= 4000 ? 500 : 1000, max = Math.ceil(red * 1.12 / unit) * unit, step = max <= 4000 ? 500 : max <= 13000 ? 1000 : 2000, div = max <= 4000 ? 100 : 1000, side = !mini && w > h * 1.5, cx = w / 2, cy = h / 2, R = Math.max(10, Math.min(h * .485, w * (side ? .3 : .485)));
  const gear = String(s.gear || 'N'), label = div === 100 ? 'rpm × 100' : 'rpm × 1000';
  if (d.o) { Gauge.panel(c, w, h, ...d.panel); Gauge.dial(c, cx, cy, R, { min: 0, max, step, red, every: max / step > 10 ? 2 : 1, fmt: v => v / div, label, val: s.n ? s.n.rpm : s.rpm, vel: s.n ? s.n.v.rpm : 0, read: mini ? null : gear, ...d.o }); }
  else { const A = v => .75 * Math.PI + clamp(v, 0, max) / max * 1.5 * Math.PI, arc = (a, b, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, R * .82, a, b); c.stroke(); }; c.fillStyle = d.bg; c.fillRect(0, 0, w, h); arc(A(0), A(max), '#1b212b', R * .17); arc(A(red), A(max), '#5a1512', R * .17); arc(A(0), A(s.rpm), s.rpm > red * .92 ? '#ff3b30' : d.needle, R * .17); if (!mini) { text(c, Math.round(s.rpm / 10) * 10, cx, cy - R * .08, R * .4, d.ink); text(c, 'rpm', cx, cy + R * .2, R * .14, d.ink, 400); text(c, gear, cx, cy + R * .62, R * .34, d.needle); } }
  // plain numbers in small sunken windows either side
  if (side) { const x1 = (cx - R) / 2, x2 = w - x1, bw = Math.min(84, (cx - R) * .8), bh = h * .33, tile = (x, y, v, name) => { Gauge.keep(c, 'tile', x - bw / 2, y - bh / 2, bw, bh, g => { const p = g.createLinearGradient(0, 0, 0, bh); p.addColorStop(0, '#050506'); p.addColorStop(1, '#1b1d21'); g.fillStyle = p; g.beginPath(); g.roundRect ? g.roundRect(.5, .5, bw - 1, bh - 1, 10) : g.rect(0, 0, bw, bh); g.fill(); g.strokeStyle = '#ffffff30'; g.lineWidth = 1; g.stroke(); }); text(c, v, x, y - bh * .17, Math.min(28, bh * .46), '#fff'); text(c, name, x, y + bh * .25, Math.min(14, Math.max(11, bh * .24)), '#d3d5da', 600); };
    tile(x1, h * .29, s.mph, 'mph'); tile(x1, h * .71, Math.round(s.rpm / 10) * 10, 'rpm'); tile(x2, h * .29, DashKit.barText(s), 'boost bar'); tile(x2, h * .71, s.nm, 'Nm'); }
}
globalThis.Dials = { list: DIALS, draw(canvas, i, s, mini) { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const k = Math.min(devicePixelRatio || 1, mini ? 2 : 3); if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); } const c = canvas.getContext('2d'); if (!c) return; c.setTransform(k, 0, 0, k, 0, 0); draw(c, w, h, s, DIALS[i] || DIALS[0], mini); } };
}
