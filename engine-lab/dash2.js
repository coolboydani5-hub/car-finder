// Six dashboards drawn after reference pictures. All are our own drawings, with no maker's names or badges.
{
const { dial, text, rrect, scale, N, V, mphScale, barScale, barText } = DashKit, panel = Gauge.panel, TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const gearOf = s => s.gear || 'N', heat = s => Math.max(0, Math.min(1, 82 * (s.temp ?? 1) / 90)), temp = s => Math.round(Units.val('temp', 8 + 82 * (s.temp ?? 1))), rpm10 = s => Math.round(s.rpm / 10) * 10;
// seven-segment digits, as on an old liquid crystal display. h is the digit height
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd', '-': 'g', N: 'efabc' };
function seg(c, str, right, y, h, on, off) {
  const w = h * .52, t = h * .12, gap = h * .2; let x = right - w;
  for (const ch of String(str).split('').reverse()) {
    if (ch === '.') { c.fillStyle = on; c.fillRect(x + w + gap * .25, y + h - t, t, t); continue; }
    const R = { a: [t * .6, 0, w - t * 1.2, t], d: [t * .6, h - t, w - t * 1.2, t], g: [t * .6, h / 2 - t / 2, w - t * 1.2, t], f: [0, t * .6, t, h / 2 - t], b: [w - t, t * .6, t, h / 2 - t], e: [0, h / 2 + t * .4, t, h / 2 - t], c: [w - t, h / 2 + t * .4, t, h / 2 - t] };
    for (const k in R) { c.fillStyle = (SEG[ch] || '').includes(k) ? on : off; c.fillRect(x + R[k][0], y + R[k][1], R[k][2], R[k][3]); }
    x -= w + gap;
  }
}
// the same digits, centred on x, in a window m digits wide
const segC = (c, str, x, y, h, on, off, m) => { const w = h * .52, W = m * w + (m - 1) * h * .2; seg(c, String(str).padStart(m, ' '), x + W / 2, y, h, on, off); };
const rev = s => { const k = scale(s.red); return { ...k, f: v => clamp(v / k.max, 0, 1), label: k.div === 100 ? '× 100' : '× 1000' }; };
// a fan of short bars for a small gauge
function fan(c, x, y, r, f, on, off) { for (let i = 0; i < 12; i++) { const a = Math.PI * (1.08 + i * .07); c.strokeStyle = i / 12 < f ? on : off; c.lineWidth = r * .22; c.beginPath(); c.arc(x, y, r, a, a + .048 * Math.PI); c.stroke(); } }

const ROADSTER = { name: 'Roadster', kind: 'd', bg: '#0a0806', draw(c, w, h, s) {
  const k = rev(s), cx = w / 2, rx = w * .29, top = h * .2, base = h * .72, P = f => { const a = Math.PI * (1.06 + .88 * f); return [cx + Math.cos(a) * rx / Math.cos(Math.PI * .06), base + Math.sin(a) * (base - top)]; };
  const band = (f0, f1, col, width) => { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = P(f0 + (f1 - f0) * i / 24); i ? c.lineTo(x, y - 2) : c.moveTo(x, y - 2); } c.stroke(); };
  band(0, 1, '#4a3305', h * .13); band(k.f(s.red), 1, '#5a1c08', h * .13);
  for (let i = 0; i < 60; i++) { const f = i / 60; if (f > k.f(s.rpm)) break; band(f, f + .011, f * k.max >= s.red ? '#ff4a1c' : '#ffb21f', h * .13); }
  const every = k.max / k.step > 10 ? 2 : 1; for (let v = 0; v <= k.max; v += k.step) { const [x, y] = P(v / k.max), big = (v / k.step) % every === 0; c.strokeStyle = v >= s.red ? '#ff6a3c' : '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + h * .07); c.lineTo(x, y + h * .11); c.stroke(); if (big) text(c, v / k.div, x, y + h * .19, Math.max(10, h * .095), v >= s.red ? '#ff6a3c' : '#fff'); }
  rrect(c, cx - w * .14, h * .47, w * .28, h * .36, 5, '#3a1b07'); segC(c, s.mph, cx, h * .505, h * .19, '#ff9a3c', '#4d2509', 3); text(c, 'mph', cx, h * .77, 11, '#ff9a3c', 'center', 600);
  text(c, `GEAR ${gearOf(s)}   ${rpm10(s)} rpm`, cx, h * .92, 12, '#ff9a3c');
  const side = (x, f, name, v) => { const r = Math.min(h * .17, w * .075); fan(c, x, h * .5, r, f, '#ffb21f', '#33250a'); text(c, v, x, h * .5, 14, '#fff'); text(c, name, x, h * .5 + 18, 12, '#cfc7b8', 'center', 600); };
  side(w * .095, heat(s), 'temp', temp(s) + '°'); side(w * .905, clamp(s.bar / Math.max(.1, s.boostMax), 0, 1), 'boost', barText(s)); } };

// the app's own dashboard: a climbing bar rev counter over three amber readouts
const OWN = { name: 'Race digital', kind: 'd', bg: '#0c0d10', draw(c, w, h, s) {
  const k = rev(s), on = '#ffb52e', off = '#2a210f', ink = '#e9e6dc', p = 12, bw = w - p * 2, n = 32, top = h * .08, base = h * .44, hot = s.rpm > s.red * .97 && s.t % .16 < .08;
  for (let i = 0; i < n; i++) { const f = (i + 1) / n, v = f * k.max, bh = (base - top) * (.24 + .76 * Math.sin(Math.min(1, f * 1.15) * Math.PI / 2)), red = v > s.red + 1; c.fillStyle = v - k.max / n / 2 <= s.rpm && s.rpm > k.max / n / 2 ? (red || hot ? '#ff4a36' : on) : red ? '#4a1712' : off; c.fillRect(p + i * bw / n, base - bh, bw / n * .78, bh); }
  const every = k.max / k.step > 10 ? 2 : 1, z = Math.max(11, Math.min(15, h * .1)); for (let v = 0; v <= k.max; v += k.step * every) text(c, v / k.div, p + v / k.max * bw, h * .505, z, ink, v === 0 ? 'left' : v === k.max ? 'right' : 'center', 600);
  const dh = Math.min(h * .25, w * .115) * (s.red >= 9000 ? .7 : .82), y = h * .585, one = dh * .52, wide = m => m * one + (m - 1) * dh * .2;
  const big = s.red >= 9000 ? 5 : 4, b = barText(s), nb = b < 0 ? 3 : 2, at = [.2, .5, .8];
  [[rpm10(s), big, 'rpm'], [s.mph, 3, 'mph'], [b, nb, 'bar']].forEach(([v, m, name], i) => { segC(c, v, w * at[i], y, dh, on, off, m); text(c, name, w * at[i], y + dh + z * .78, z, ink, 'center', 600); }); } };

// the clean one: three plain numbers and one bar, in the app's own colour
let clean = { key: '' }; const css = () => { const H = document.documentElement, key = [H.dataset.mode, H.dataset.colour, H.dataset.font].join(); if (clean.key !== key) { const g = getComputedStyle(H), v = n => g.getPropertyValue(n).trim(); clean = { key, dark: H.dataset.mode === 'dark', fa: v('--text') || 'sans-serif', a: v('--colour') || '#1d4ed8', b: v('--bright') || '#4f8cff' }; } return clean; };
const CLEAN = { name: 'Clean', kind: 'd', get bg() { return css().dark ? '#1e2127' : '#ffffff'; }, draw(c, w, h, s) {
  const T = css(), ink = T.dark ? '#f1f0ec' : '#1b1b19', soft = T.dark ? '#b6b8be' : '#56554f', off = T.dark ? '#363b45' : '#dfe2e8', offRed = T.dark ? '#6b2c28' : '#f3c3be', red = T.dark ? '#ff5a4a' : '#d02a1e', p = 18, hot = s.rpm > s.red * .93;
  const put = (t, x, y, z, col, wt, al = 'center') => { c.fillStyle = col; c.font = `${wt} ${z}px ${T.fa}`; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(t, x, y); }, pill = (x, y, bw, bh, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x, y, bw, bh, r) : c.rect(x, y, bw, bh); c.fill(); };
  const z = Math.min(92, h * .35, w * .112), l = Math.max(14, Math.min(22, h * .12)), n = Math.max(12, Math.min(16, h * .1)), bh = Math.min(34, Math.max(14, h * .145)), by = h - Math.max(8, h * .075) - n - 5 - bh, y = Math.max(z * .82, (by - z - l * 1.3) / 2 + z * .8);
  [[Math.round(s.rpm / 10) * 10, 'rpm', .2], [s.word || (s.gear ? s.gear : 'N'), 'gear', .5], [s.mph, Units.face('mph'), .8]].forEach(([v, name, x]) => { const up = name === 'gear' && hot && s.gear > 0 && !s.self; put(typeof v === 'number' ? v.toLocaleString('en-GB') : v, w * x, y, z, ink, 800);
    if (up) { pill(w * x - l * 3, y + l * .32, l * 6, l * 1.45, l * .72, red); put('Change up', w * x, y + l * 1.36, l * .95, T.dark ? '#16181c' : '#fff', 800); } else put(name, w * x, y + l * 1.3, l, soft, 600); });
  // rev bar: slim leaning blocks that light from left to right, with the thousands marked underneath
  const max = s.red * 1.06, bw = w - p * 2, N = Math.max(24, Math.round(bw / 8.5)), step = bw / N, lean = bh * .28, grad = c.createLinearGradient(p, 0, p + bw, 0); grad.addColorStop(0, T.a); grad.addColorStop(.85, T.b);
  c.save(); c.beginPath(); c.roundRect ? c.roundRect(p, by, bw, bh, 5) : c.rect(p, by, bw, bh); c.clip();
  for (let i = 0; i < N; i++) { const v = (i + .5) / N * max, zone = v > s.red * .93, on = Math.max(0, Math.min(1, (s.rpm / max * N - i))), x = p + i * step; c.beginPath(); c.moveTo(x + lean, by); c.lineTo(x + step - 2.2 + lean, by); c.lineTo(x + step - 2.2 - lean * .2, by + bh); c.lineTo(x - lean * .2, by + bh); c.closePath(); c.fillStyle = zone ? offRed : off; c.fill(); if (on) { c.globalAlpha = on; c.fillStyle = zone || hot ? red : grad; c.fill(); c.globalAlpha = 1; } }
  c.restore();
  const every = [250, 500, 1000, 2000, 5000].find(e => max / e <= 9) || 5000; for (let v = 0; v <= max; v += every) { const x = p + v / max * bw, t = String(v / 1000), at = v ? x : p; put(t, Math.min(at, w - p - 6), by + bh + n + 3, n, v > s.red * .93 ? red : soft, 600, v ? 'center' : 'left'); }
} };

const CURVE = { name: 'Rising curve', kind: 'd', bg: '#0a0c04', draw(c, w, h, s) {
  const k = rev(s), on = '#e8f24a', dim = '#2b3009', amber = '#ffc21f';
  const box = (x, bw) => { c.strokeStyle = '#5b6118'; c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(x, 5, bw, h - 10, 14) : c.rect(x, 5, bw, h - 10); c.stroke(); };
  // speed: a swept column of bars on the left
  box(5, w * .32); const n = 22; for (let i = 0; i < n; i++) { const f = i / (n - 1), y = h - 14 - f * (h - 30), x = 14 + Math.pow(f, 1.8) * w * .19; c.fillStyle = f * 160 <= s.raw.mph && s.mph > 0 ? on : dim; c.fillRect(x, y, w * .07, Math.max(2, (h - 30) / n - 2)); }
  segC(c, s.mph, w * .235, h * .64, h * .15, on, dim, 3); text(c, 'mph', w * .235, h * .88, 12, on, 'center', 600);
  // revs: a curve that climbs and rolls over on the right
  box(w * .68 - 5, w * .32); const m = 30, x0 = w * .69, bw = w * .275 / m; for (let i = 0; i < m; i++) { const f = (i + 1) / m, top = h * (.82 - .64 * Math.sin(Math.min(1, f * 1.2) * Math.PI / 2) + (f > .83 ? (f - .83) * .8 : 0)), v = f * k.max; c.fillStyle = v - k.max / m / 2 <= s.rpm ? (v > s.red ? '#ff3b1f' : f > .65 ? amber : on) : v > s.red ? '#3a1206' : dim; c.fillRect(x0 + i * bw, top, bw * .65, h * .18); }
  const rv = Math.round(s.rpm / k.div * (k.div === 100 ? 1 : 10)) / (k.div === 100 ? 1 : 10); segC(c, k.div === 100 ? rv : rv.toFixed(1), w * .875, h * .64, h * .15, on, dim, rv >= 10 && k.div !== 100 ? 3 : 2); text(c, 'rpm ' + k.label, w * .845, h * .88, 12, on, 'center', 600);
  const mid = (y, label, val) => { rrect(c, w * .355, y, w * .29, h * .26, 4, '#14170a'); seg(c, val, w * .625, y + h * .05, h * .16, amber, '#2e2606'); text(c, label, w * .375, y + h * .13, 12, on, 'left', 600); };
  mid(h * .06, '°C', temp(s)); mid(h * .37, 'bar', barText(s)); mid(h * .68, 'gear', gearOf(s)); } };

const REDLCD = { name: 'Red LCD', kind: 'd', bg: '#0b0605', draw(c, w, h, s) {
  const k = rev(s), red = '#ff3018', amber = '#ffc21f', off = '#3d0d07';
  rrect(c, w * .35, 6, w * .3, h * .33, 3, '#c9210f'); segC(c, s.mph, w / 2, 6 + h * .05, h * .23, '#ffd13a', '#d8331c', 3); text(c, 'mph', w / 2, h * .46, 13, amber, 'center', 600);
  // rev wedge: flat along the bottom, then ramps up towards the red line
  const x0 = w * .13, x1 = w * .87, base = h * .88, topAt = f => f < .55 ? base - h * .09 : base - h * .09 - (f - .55) / .45 * h * .34, n = 56;
  for (let i = 0; i < n; i++) { const f = i / n, v = f * k.max, x = x0 + f * (x1 - x0), t = topAt(f); c.fillStyle = v < s.rpm ? (f < .14 ? amber : red) : off; c.fillRect(x, t, (x1 - x0) / n - 1, base - t); }
  const every = k.max / k.step > 10 ? 2 : 1; for (let v = 0; v <= k.max; v += k.step * every) { const f = v / k.max, x = x0 + f * (x1 - x0); text(c, v / k.div, x, topAt(f) - 9, 11, amber); }
  text(c, `gear ${gearOf(s)}   rpm ${k.label}`, w / 2, h - 8, 12, '#ffd13a');
  const col = (x, f, label, val) => { for (let i = 0; i < 6; i++) { c.fillStyle = (5 - i) / 6 < f ? (i < 2 ? red : amber) : off; c.fillRect(x, 14 + i * h * .1, w * .045, h * .085); } text(c, label, x + w * .022, h * .75, 12, amber, 'center', 600); text(c, val, x + w * .022, h * .87, 12, '#ffd13a'); };
  col(w * .03, heat(s), 'temp', temp(s)); col(w * .925, clamp(s.bar / Math.max(.1, s.boostMax), 0, 1), 'boost', barText(s)); } };

const tachScale = (s, extra) => { const k = scale(s.red); return { min: 0, max: k.max, step: k.step, val: N(s, 'rpm'), vel: V(s, 'rpm'), red: s.red, fmt: v => v / k.div, label: k.div === 100 ? 'rpm × 100' : 'rpm × 1000', every: k.max / k.step > 10 ? 2 : 0, ...extra }; };
const speed = (s, extra) => ({ ...mphScale(200, 20), every: 2, sub: 2, val: N(s, 'mph'), vel: V(s, 'mph'), label: 'mph', ...extra });
const tempDial = (s, extra) => ({ min: 0, max: Units.unit('temp') === '°F' ? 240 : 120, step: Units.unit('temp') === '°F' ? 120 : 60, val: s.n ? Units.val('temp', 8 + 82 * s.n.temp) : temp(s), label: '°C', ...extra });
const boost = (s, extra) => ({ ...barScale(s), val: N(s, 'bar'), vel: V(s, 'bar'), label: 'boost', ...extra });
const lcd = (c, x, y, bw, bh, str, col, back) => { rrect(c, x - bw / 2, y - bh / 2, bw, bh, 3, back); text(c, str, x, y + 1, bh * .68, col); };

const AMBER = { name: 'Amber night', kind: 'a', bg: '#0d0a08', feel: 'sport', draw(c, w, h, s) {
  const R = Math.min(h * .475, w * .23), r = Math.min(h * .13, w * .07), o = { tex: 'grain', face: '#0b0806', rim: 'gun', ink: '#ffd25a', needle: '#ff3a1c', ring: '#ff9d14' }; panel(c, w, h, 'grain', '#15110d');
  dial(c, R + 5, h / 2, R, tachScale(s, o)); dial(c, w - R - 5, h / 2, R, speed(s, o)); if (r > 16) dial(c, w / 2, r + 6, r, tempDial(s, o));
  const bw = Math.max(48, w - R * 4 - 24); lcd(c, w / 2, h - 38, bw, 22, `gear ${gearOf(s)}`, '#1a0d00', '#d9861a'); lcd(c, w / 2, h - 15, bw, 18, `${rpm10(s)}`, '#1a0d00', '#b96f12'); } };

const CHRONO = { name: 'Chronograph', kind: 'a', bg: '#1b1a18', feel: 'gt', draw(c, w, h, s) {
  const R = Math.min(h * .485, w * .215), r = Math.min(R * .8, (w / 2 - R) / 2 - 3), o = { tex: 'sunburst', face: '#24262b', rim: 'gun' }; panel(c, w, h, 'leather', '#241d18');
  dial(c, r + 4, h / 2, r, tachScale(s, { ...o, every: 2, label: '' })); dial(c, w - r - 4, h / 2, r, boost(s, { ...o, label: 'boost', read: barText(s) }));
  const sub = (g, x, y, q, val, max, label) => { const a = Math.PI * (.75 + 1.5 * clamp(val / max, 0, 1)); g.fillStyle = '#0006'; g.beginPath(); g.arc(x + .5, y + 1, q * 1.08, 0, TAU); g.fill(); const p = g.createLinearGradient(x, y - q, x, y + q); p.addColorStop(0, '#17181b'); p.addColorStop(1, '#494c53'); g.fillStyle = p; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); text(g, label, x, y + q * .55, Math.max(7, q * .5), '#e4e2dc', 'center', 600); g.save(); g.shadowColor = '#000a'; g.shadowBlur = 3; g.shadowOffsetY = 3; g.strokeStyle = '#fff'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * q * .2, y - Math.sin(a) * q * .2); g.lineTo(x + Math.cos(a) * q * .82, y + Math.sin(a) * q * .82); g.stroke(); g.restore(); };
  dial(c, w / 2, h / 2, R, speed(s, { ...o, face: '#1d1f23', label: '', read: gearOf(s), needle: '#ff5a2a', hub: 'metal', under(g, x, y, D) { Gauge.keep(g, 'silver', x - D * .46, y - D * .46, D * .92, D * .92, k => { k.translate(D * .46, D * .46); const p = k.createConicGradient ? k.createConicGradient(-.8, 0, 0) : null; if (p) [['#fbfbf9', 0], ['#a9aaa8', .12], ['#f2f2ef', .26], ['#9fa09f', .4], ['#f7f7f4', .5], ['#a7a8a7', .63], ['#efefec', .76], ['#a2a3a2', .9], ['#fbfbf9', 1]].forEach(([q, t]) => p.addColorStop(t, q)); k.fillStyle = '#0007'; k.beginPath(); k.arc(1, 2, D * .425, 0, TAU); k.fill(); k.fillStyle = p || '#d6d3ca'; k.beginPath(); k.arc(0, 0, D * .42, 0, TAU); k.fill(); k.strokeStyle = '#ffffffb0'; k.lineWidth = 1; k.stroke(); });
    const q = D * .15; sub(g, x, y - D * .245, q, N(s, 'nm'), Math.max(500 * Units.k('torque'), s.nm), 'Nm'); sub(g, x + D * .245, y, q, N(s, 'hp'), Math.max(200 * Units.k('power'), s.hp), 'hp'); sub(g, x, y + D * .245, q, temp(s), Units.val('temp', 120), '°C'); } })); } };

// speed runs the usual way, revs run backwards, so the two needles rise towards each other
const SILVER = { name: 'Silver GT, revs backwards', kind: 'a', bg: '#8f8b84', feel: 'gt', draw(c, w, h, s) {
  const R = Math.min(h * .48, w * .24), o = { tex: 'sunburst', face: '#62656b', rim: 'chrome', needle: '#f7f5ee', hub: 'metal', well: 1, readInk: '#ffb03a' }, gap = Math.max(4, w / 2 - R * 2 - 4) / 3, x1 = w / 2 - R - gap, x2 = w / 2 + R + gap; panel(c, w, h, 'brushed', '#a9adb3');
  dial(c, x1, h / 2, R, speed(s, { ...o, read: s.mph })); dial(c, x2, h / 2, R, tachScale(s, { ...o, ccw: 1, read: gearOf(s) }));
  const side = (w - (x2 - x1) - R * 2) / 2; if (side > 58) { const q = Math.min(side / 2 - 3, h * .22); dial(c, q + 4, h - q - 6, q, { ...tempDial(s, o), well: 0, every: 2 }); dial(c, w - q - 4, h - q - 6, q, { ...boost(s, o), well: 0, every: 3, label: 'bar' }); } } };

const RACER = { name: 'Engine-turned racer', kind: 'a', bg: '#9a9ea5', feel: 'vintage', draw(c, w, h, s) {
  const R = Math.min(h * .485, w * .205), r = Math.min(R * .8, (w / 2 - R) / 2 - 4), o = { tex: 'crinkle', face: '#15161a', rim: 'black', ink: '#fbf7ea', needle: '#ff5626' }; panel(c, w, h, 'perlage', '#a9adb3', 'hex');
  dial(c, r + 5, h / 2, r, speed(s, { ...o, ...mphScale(200, 40), every: 1, read: s.mph })); dial(c, w - r - 5, h / 2, r, boost(s, { ...o, ccw: 1, read: barText(s) })); dial(c, w / 2, h / 2, R, tachScale(s, { ...o, read: gearOf(s) })); } };
const TOURER = { name: 'Walnut tourer, revs backwards', kind: 'a', bg: '#5a2d14', feel: 'vintage', draw(c, w, h, s) {
  const R = Math.min(h * .475, w * .235), r = Math.min(h * .22, (w - R * 4) * .42), o = { tex: 'enamel', face: '#f3e8cd', rim: 'brass', ink: '#2c2013', needle: '#8c1a12', pale: 1, serif: true, hub: 'metal', readInk: '#f3e8cd' }; panel(c, w, h, 'wood', '#6e3718');
  dial(c, R + 6, h / 2, R, speed(s, { ...o, read: s.mph })); dial(c, w - R - 6, h / 2, R, tachScale(s, { ...o, ccw: 1, read: gearOf(s) })); if (r > 15) { dial(c, w / 2, h * .26, r, tempDial(s, o)); dial(c, w / 2, h * .74, r, boost(s, { ...o, every: 3 })); } } };

const L = Dash.list; // kind: d = digital, a = analogue
['d', 'a', 'd', 'd', 'd', 'a'].forEach((k, i) => L[i].kind = k);
L.push(ROADSTER, CURVE, REDLCD, AMBER, CHRONO, SILVER, OWN, CLEAN, RACER, TOURER);
}
