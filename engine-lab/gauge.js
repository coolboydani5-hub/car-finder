// Real-looking gauges: a textured face (drawn once and kept), a needle with thickness and shadow, and glass on top.
// Also the needle's movement: a small weight on a spring, turned by a motor that can only push so hard.
(function (G) {
const TAU = Math.PI * 2, F = 'Barlow, Arial, sans-serif', SWEEP = 1.5 * Math.PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x, kept = new Map();
let q = 9; const rnd = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
// draw once on a hidden canvas, then stamp it
function keep(c, key, x, y, w, h, paint) {
  if (keep.off) { c.save(); c.translate(x, y); q = 9; paint(c); c.restore(); return; } // small pictures in Settings are drawn once, so nothing is kept
  const k = Math.max(.2, Math.hypot(c.getTransform().a, c.getTransform().b)), id = `${key}|${w.toFixed(1)}|${h.toFixed(1)}|${k.toFixed(2)}`; let cv = kept.get(id);
  if (!cv) { cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); const o = cv.getContext('2d'); o.scale(k, k); q = 9; paint(o); if (kept.size > 32) kept.delete(kept.keys().next().value); kept.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}
const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
const cone = (c, x, y, a, stops, flat) => { if (!c.createConicGradient) return flat; const g = c.createConicGradient(a, x, y); stops.forEach(([p, s]) => g.addColorStop(p, s)); return g; };
const grey = (v, a) => `rgba(${v},${v},${v},${a})`;
// surfaces. Each paints over the area w by h, centred on 0,0 when it is a face (R given)
const TEX = {
  grain(c, w, h) { for (let i = 0; i < w * h / 3; i++) { c.fillStyle = grey(rnd() < .5 ? 255 : 0, .05); c.fillRect(rnd() * w - w / 2, rnd() * h - h / 2, .8, .8); } },
  crinkle(c, w, h) { for (let i = 0; i < w * h / 5; i++) { const x = rnd() * w - w / 2, y = rnd() * h - h / 2, s = .7 + rnd() * 1.1; c.fillStyle = grey(0, .28); c.fillRect(x + .5, y + .6, s, s); c.fillStyle = grey(255, .1); c.fillRect(x, y, s, s); } },
  leather(c, w, h) { c.lineWidth = .7; for (let i = 0; i < w * h / 11; i++) { const x = rnd() * w - w / 2, y = rnd() * h - h / 2, s = 1.6 + rnd() * 1.7; c.strokeStyle = grey(0, .24); c.beginPath(); c.ellipse(x, y, s, s * .7, rnd() * 3, 0, 4.4); c.stroke(); c.strokeStyle = grey(255, .07); c.beginPath(); c.ellipse(x - .5, y - .6, s, s * .7, rnd() * 3, 3, 5.4); c.stroke(); } },
  brushed(c, w, h) { for (let y = -h / 2; y < h / 2; y += .7) for (let k = 0; k < 3; k++) { c.fillStyle = grey(rnd() < .5 ? 255 : 0, rnd() * .09); c.fillRect(rnd() * w - w / 2 - w * .2, y, w * (.1 + rnd() * .5), .7); } },
  carbon(c, w, h, R) { const s = R ? Math.max(3.4, R / 15) : 5; for (let i = -Math.ceil(w / 2 / s); i * s < w / 2; i++) for (let j = -Math.ceil(h / 2 / s); j * s < h / 2; j++) { const up = ((i + j) % 4 + 4) % 4 < 2, g = up ? c.createLinearGradient(i * s, 0, (i + 1) * s, 0) : c.createLinearGradient(0, j * s, 0, (j + 1) * s); g.addColorStop(0, '#0b0c0e'); g.addColorStop(.5, up ? '#33363c' : '#212328'); g.addColorStop(1, '#0b0c0e'); c.fillStyle = g; c.fillRect(i * s, j * s, s + .3, s + .3); } },
  perlage(c, w, h, R) { const s = R ? R / 6.5 : 13; for (let j = Math.ceil(h / 2 / s) + 1; j >= -Math.ceil(h / 2 / s) - 1; j--) for (let i = -Math.ceil(w / 2 / s) - 1; i * s < w / 2 + s; i++) { const x = (i + (j & 1) / 2) * s, y = j * s, r = s * .72; c.fillStyle = cone(c, x, y, .5, [[0, '#d9dce0'], [.13, '#8b9097'], [.27, '#e6e8eb'], [.5, '#91969d'], [.63, '#dfe2e5'], [.78, '#8a8f96'], [1, '#d9dce0']], '#b5b9bf'); ring(c, x, y, r); c.fill(); c.strokeStyle = grey(0, .16); c.lineWidth = .6; c.stroke(); } },
  sunburst(c, w, h, R) { const n = 96, st = []; for (let i = 0; i <= n; i++) st.push([i / n, grey(rnd() < .5 ? 255 : 0, rnd() * .1)]); st[n][1] = st[0][1]; c.fillStyle = cone(c, 0, 0, 0, st, 'transparent'); ring(c, 0, 0, R); c.fill(); c.fillStyle = cone(c, 0, 0, -.9, [[0, grey(255, .3)], [.1, grey(255, 0)], [.25, grey(0, .3)], [.4, grey(255, 0)], [.5, grey(255, .24)], [.6, grey(255, 0)], [.75, grey(0, .3)], [.9, grey(255, 0)], [1, grey(255, .3)]], 'transparent'); c.fill(); },
  guilloche(c, w, h, R) { c.lineWidth = .6; for (let k = 0; k < 40; k++) { for (const [d, col] of [[0, grey(0, .2)], [.5, grey(255, .3)]]) { c.strokeStyle = col; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24 * R, a = k / 40 * TAU + Math.sin(u / R * 7) * .16; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * u + d, Math.sin(a) * u + d); } c.stroke(); c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24 * R, a = k / 40 * TAU - Math.sin(u / R * 7) * .16; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * u + d, Math.sin(a) * u + d); } c.stroke(); } } },
  enamel(c, w, h, R) { const g = c.createRadialGradient(-R * .3, -R * .45, 0, 0, 0, R); g.addColorStop(0, grey(255, .34)); g.addColorStop(.5, grey(255, 0)); g.addColorStop(1, 'rgba(60,35,0,.16)'); c.fillStyle = g; ring(c, 0, 0, R); c.fill(); },
  wood(c, w, h) { for (let y = -h / 2; y < h / 2; y += 1.1) { c.strokeStyle = rnd() < .5 ? `rgba(40,16,4,${rnd() * .5})` : `rgba(255,190,120,${rnd() * .14})`; c.lineWidth = .5 + rnd() * 1.3; const p = rnd() * .6; c.beginPath(); for (let x = -w / 2; x <= w / 2 + 8; x += 8) c[x === -w / 2 ? 'moveTo' : 'lineTo'](x, y + Math.sin(x * .021 + y * .05) * 4 + Math.sin(x * .055 + p) * 1.3); c.stroke(); } }
};
// the board the dials sit in
function panel(c, w, h, tex, col, screws) { keep(c, `panel${tex}${col}${screws}`, 0, 0, w, h, o => { o.fillStyle = col; o.fillRect(0, 0, w, h); o.save(); o.translate(w / 2, h / 2); if (TEX[tex]) TEX[tex](o, w, h); o.restore(); let g = o.createLinearGradient(0, 0, 0, h); g.addColorStop(0, grey(255, .13)); g.addColorStop(.35, grey(0, 0)); g.addColorStop(1, grey(0, .36)); o.fillStyle = g; o.fillRect(0, 0, w, h);
  if (screws) for (const [x, y] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) screw(o, x, y, 5.4, x * .7 + y, screws !== 'hex'); }); }
// a real screw: a countersunk hole, a domed head with a bevelled edge, and a slot or a six-sided socket cut into it
function screw(o, x, y, r, a, slot) {
  o.save(); o.translate(x, y); let g = o.createLinearGradient(0, -r * 1.4, 0, r * 1.4); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.55, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(255,255,255,.5)'); o.fillStyle = g; ring(o, 0, 0, r * 1.36); o.fill(); o.fillStyle = '#0a0b0d'; ring(o, 0, 0, r * 1.2); o.fill();
  o.fillStyle = 'rgba(0,0,0,.6)'; ring(o, r * .1, r * .2, r * 1.03); o.fill();
  g = o.createLinearGradient(-r * .7, -r, r * .7, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#8d929a'); g.addColorStop(1, '#2c2f35'); o.fillStyle = g; ring(o, 0, 0, r); o.fill(); // the bevel
  o.fillStyle = cone(o, 0, 0, -.9, [[0, '#f3f5f7'], [.14, '#9da2aa'], [.3, '#d5d8dd'], [.46, '#7d828b'], [.62, '#c2c6cc'], [.8, '#6e737c'], [1, '#f3f5f7']], '#b4b8bf'); ring(o, 0, 0, r * .84); o.fill();
  g = o.createRadialGradient(-r * .32, -r * .42, 0, 0, 0, r * .9); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.4, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); o.fillStyle = g; ring(o, 0, 0, r * .84); o.fill();
  const cutout = () => { o.beginPath(); if (slot) o.rect(-r * .72, -r * .15, r * 1.44, r * .3); else for (let i = 0; i < 6; i++) o[i ? 'lineTo' : 'moveTo'](Math.cos(i * TAU / 6) * r * .47, Math.sin(i * TAU / 6) * r * .47); o.closePath(); };
  o.save(); o.translate(r * .05, r * .1); o.rotate(a); o.fillStyle = 'rgba(255,255,255,.8)'; cutout(); o.fill(); o.restore(); o.rotate(a); g = o.createLinearGradient(Math.sin(a) * -r * .4, Math.cos(a) * -r * .4, Math.sin(a) * r * .4, Math.cos(a) * r * .4); g.addColorStop(0, '#000'); g.addColorStop(1, '#3b3e45'); o.fillStyle = g; cutout(); o.fill(); o.restore();
}
// a round shift light: chrome ring, coloured glass, and a glow when it is lit
function lamp(c, x, y, r, col, on) { const m = r * 2.6; keep(c, `lamp${col}${on}`, x - m, y - m, m * 2, m * 2, o => { o.translate(m, m);
  if (on) { const k = o.createRadialGradient(0, 0, r * .6, 0, 0, m); k.addColorStop(0, col); k.addColorStop(1, 'transparent'); o.globalAlpha = .55; o.fillStyle = k; ring(o, 0, 0, m); o.fill(); o.globalAlpha = 1; }
  let g = o.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#f4f5f7'); g.addColorStop(.5, '#6a6f78'); g.addColorStop(1, '#25272c'); o.fillStyle = g; ring(o, 0, 0, r); o.fill(); o.fillStyle = '#08090a'; ring(o, 0, 0, r * .82); o.fill();
  o.fillStyle = col; o.globalAlpha = on ? 1 : .26; ring(o, 0, 0, r * .74); o.fill(); o.globalAlpha = 1; g = o.createRadialGradient(0, r * .1, 0, 0, 0, r * .76); g.addColorStop(0, on ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.1)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); o.fillStyle = g; ring(o, 0, 0, r * .76); o.fill();
  o.fillStyle = `rgba(255,255,255,${on ? .8 : .42})`; o.beginPath(); o.ellipse(-r * .16, -r * .38, r * .34, r * .17, -.35, 0, TAU); o.fill(); }); }
const RIM = { chrome: ['#f7f8fa', '#5d6168'], dark: ['#6a6e76', '#131417'], brass: ['#ffe2a0', '#6b4513'], black: ['#3a3c41', '#08090a'], gun: ['#a4a8af', '#33363b'], neon: ['#7ff6ff', '#3b1a8f'], olive: ['#8d8a76', '#2b2a22'] };
const angle = o => { const a0 = o.a0 ?? .75 * Math.PI, a1 = o.a1 ?? 2.25 * Math.PI, slack = .012; return v => { const f = clamp((v - o.min) / (o.max - o.min), -slack, 1 + slack); return o.ccw ? a1 - f * (a1 - a0) : a0 + f * (a1 - a0); }; };
function face(c, r, o) {
  const A = angle(o), rim = RIM[o.rim] || RIM.chrome, ink = o.ink || '#fff', R = r * .885, small = r < 34; let g;
  c.fillStyle = grey(0, .4); ring(c, r * .02, r * .035, r * 1.015); c.fill(); // the dial stands off the panel
  g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, rim[0]); g.addColorStop(.5, rim[1]); g.addColorStop(1, rim[0]);
  c.fillStyle = cone(c, 0, 0, -2.4, [[0, rim[0]], [.09, rim[1]], [.2, rim[0]], [.33, rim[1]], [.5, rim[0]], [.6, rim[1]], [.72, rim[0]], [.86, rim[1]], [1, rim[0]]], g); ring(c, 0, 0, r); c.fill();
  c.lineWidth = Math.max(.6, r * .012); c.strokeStyle = grey(0, .65); ring(c, 0, 0, r * .995); c.stroke(); c.strokeStyle = grey(255, .4); ring(c, 0, 0, r * .965); c.stroke();
  g = c.createLinearGradient(-r * .5, -r, r * .5, r); g.addColorStop(0, '#000'); g.addColorStop(.55, '#26282c'); g.addColorStop(1, '#8d929a'); c.fillStyle = g; ring(c, 0, 0, r * .935); c.fill(); // the sloping wall down to the face
  c.save(); ring(c, 0, 0, R); c.clip(); c.fillStyle = o.face || '#0d0e10'; c.fillRect(-r, -r, r * 2, r * 2); if (TEX[o.tex]) TEX[o.tex](c, R * 2, R * 2, R);
  if (o.well) { c.fillStyle = grey(0, .4); ring(c, 0, 0, R * .5); c.fill(); c.strokeStyle = grey(255, .3); c.lineWidth = .8; ring(c, .4, .6, R * .5); c.stroke(); }
  g = c.createRadialGradient(r * .04, r * .07, R * .72, 0, 0, R); g.addColorStop(0, grey(0, 0)); g.addColorStop(1, grey(0, o.pale ? .34 : .62)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  const arc = (rad, a, b) => { c.beginPath(); c.arc(0, 0, rad, Math.min(a, b), Math.max(a, b)); };
  if (o.ring) { c.save(); c.shadowColor = o.ring; c.shadowBlur = r * .5; c.strokeStyle = o.ring; c.lineWidth = r * .06; arc(r * .83, A(o.min), A(o.max)); c.stroke(); c.stroke(); c.restore(); }
  if (o.red != null) { c.strokeStyle = '#d8231c'; c.lineWidth = r * .075; arc(r * .815, A(o.red), A(o.max)); c.stroke(); c.strokeStyle = grey(255, .28); c.lineWidth = r * .012; arc(r * .848, A(o.red), A(o.max)); c.stroke(); }
  const steps = Math.round((o.max - o.min) / o.step), sub = small ? 2 : o.sub || 5, line = (a, r0, r1, w, col, dx = 0) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(Math.cos(a) * r0 + dx, Math.sin(a) * r0 + dx * 1.3); c.lineTo(Math.cos(a) * r1 + dx, Math.sin(a) * r1 + dx * 1.3); c.stroke(); };
  if (o.glow) { c.shadowColor = ink; c.shadowBlur = r * .16; }
  for (let i = 0; i <= steps * sub; i++) { const big = i % sub === 0, v = o.min + i / sub * o.step, a = A(v), hot = o.red != null && v >= o.red - 1e-6, col = hot && !o.ring ? '#ff4335' : ink, w = big ? Math.max(1.6, r * .034) : Math.max(.7, r * .011), r1 = big ? r * .715 : r * .79; if (big) line(a, r * .86, r1, w, grey(0, .5), r * .012); line(a, r * .86, r1, w, col); if (big && !small && !o.glow) line(a - .006, r * .85, r1 + r * .01, w * .28, grey(255, .55)); }
  c.shadowBlur = 0; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const say = (t, x, y, z, col, wt) => { y += z * .35; c.font = `${wt} ${z}px ${o.serif ? 'Georgia, serif' : F}`; c.fillStyle = o.pale ? grey(255, .6) : grey(0, .7); c.fillText(t, x + r * .008, y + r * .014); c.fillStyle = col; c.fillText(t, x, y); };
  for (let i = 0; i <= steps; i += r < 26 ? steps : o.every || 1) { // tiny dials: only the two end numbers
    const v = o.min + i * o.step, a = A(v); say(o.fmt ? o.fmt(v) : v, Math.cos(a) * r * .565, Math.sin(a) * r * .565, Math.max(8, r * (steps / (o.every || 1) > 9 ? .15 : .175)), o.red != null && v >= o.red - 1e-6 ? (o.pale ? '#c4170f' : '#ff5a4c') : ink, 800); }
  if (o.label && r > (o.label.length > 8 ? 45 : 24)) say(o.label === 'boost' && Units.unit('boost') === 'psi' ? 'psi' : Units.face(o.label), 0, -r * .27, Math.max(7.5, r * .1), ink, 600);
  if (o.read != null) { const w = r * .5, h = r * .235, y = r * .635; c.fillStyle = grey(255, .22); c.beginPath(); c.roundRect ? c.roundRect(-w / 2 - .5, y - h / 2 + 1, w + 1, h, r * .05) : c.rect(-w / 2, y - h / 2, w, h); c.fill(); g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, '#000'); g.addColorStop(1, '#1d1f23'); c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(-w / 2, y - h / 2, w, h, r * .05) : c.rect(-w / 2, y - h / 2, w, h); c.fill(); }
}
// a solid needle standing above the face: it has a side wall you can see, two sloping sides that meet in a ridge, and a domed cap.
// The light always comes from the top left, so the bright side changes as the needle turns
function needle(c, x, y, r, a, o) {
  const col = o.needle || '#ff3b2f', L = r * .8, w = Math.max(1.7, r * .043), t = r * .25, k = Math.hypot(c.getTransform().a, c.getTransform().b), v = o.vel || 0, tall = Math.max(1, r * .03), tip = w * .3;
  const blade = side => { c.beginPath(); c.moveTo(L, 0); if (side >= 0) { c.lineTo(L - tip * 1.6, tip); c.lineTo(0, w); c.lineTo(-t * .5, w * 1.05); c.quadraticCurveTo(-t * .62, w * 2, -t, w * 1.75); } else c.lineTo(-t, 0); if (side <= 0) { c.lineTo(-t, -w * 1.75); c.quadraticCurveTo(-t * .62, -w * 2, -t * .5, -w * 1.05); c.lineTo(0, -w); c.lineTo(L - tip * 1.6, -tip); } else c.lineTo(-t, 0); c.closePath(); };
  const at = (dx, dy, f) => { c.save(); c.translate(x + dx, y + dy); c.rotate(a); f(); c.restore(); };
  // fast needles smear, as they do to the eye
  if (Math.abs(v) > 3) for (let i = 4; i > 0; i--) { c.save(); c.translate(x, y); c.rotate(a - clamp(v, -22, 22) * i * .0052); c.globalAlpha = .13; c.fillStyle = col; blade(0); c.fill(); c.restore(); }
  // the shadow on the face, well away from the needle because it stands high
  c.save(); c.shadowColor = o.glow ? col : 'rgba(0,0,0,.72)'; c.shadowBlur = r * (o.glow ? .2 : .055) * k; if (!o.glow) { c.shadowOffsetX = r * .055 * k; c.shadowOffsetY = r * .1 * k; } at(0, 0, () => { c.fillStyle = col; blade(0); c.fill(); }); c.restore();
  // the side wall, seen below the top edge
  const n = Math.max(2, Math.ceil(tall * k)); for (let i = n; i > 0; i--) at(tall * .45 * i / n, tall * i / n, () => { c.fillStyle = col; blade(0); c.fill(); c.fillStyle = grey(0, .5 + .22 * i / n); c.fill(); });
  // two slopes. n.l for each side with the light from the top left
  const lit = s => { const nx = Math.sin(a) * -s, ny = Math.cos(a) * s; return -(nx * .5 + ny * .86); };
  at(0, 0, () => { c.fillStyle = col; blade(0); c.fill();
    for (const s of [-1, 1]) { const b = lit(s), g = c.createLinearGradient(0, 0, 0, s * w); if (b > 0) { g.addColorStop(0, grey(255, .12 + .3 * b)); g.addColorStop(1, grey(255, .3 * b)); } else { g.addColorStop(0, grey(0, .16 - .22 * b)); g.addColorStop(1, grey(0, .26 - .4 * b)); } c.fillStyle = g; blade(s); c.fill(); }
    // light along the ridge, brightest part way out, and a thin bright rim on the lit edge
    let g = c.createLinearGradient(-t, 0, L, 0); g.addColorStop(0, grey(255, .1)); g.addColorStop(.45, grey(255, .55)); g.addColorStop(.72, grey(255, .95)); g.addColorStop(1, grey(255, .25)); c.strokeStyle = g; c.lineWidth = Math.max(.6, w * .2); c.beginPath(); c.moveTo(-t * .9, 0); c.lineTo(L * .97, 0); c.stroke();
    const s = lit(1) > 0 ? 1 : -1; c.strokeStyle = grey(255, .5 * Math.abs(lit(s))); c.lineWidth = Math.max(.5, w * .13); c.beginPath(); c.moveTo(0, s * w * .94); c.lineTo(L - tip * 2, s * tip * .9); c.stroke(); });
  // the cap: a shadow, a turned metal collar with height, then a polished dome
  const m = r * .3; keep(c, 'hub' + (o.hub || ''), x - m, y - m, m * 2, m * 2, g => { g.translate(m, m); const M = o.hub === 'metal', q = r * .155, h = r * .034; let p = g.createRadialGradient(r * .05, r * .09, q * .6, r * .05, r * .09, q * 1.35); p.addColorStop(0, grey(0, .7)); p.addColorStop(1, grey(0, 0)); g.fillStyle = p; ring(g, r * .05, r * .09, q * 1.35); g.fill();
    for (let i = 8; i >= 0; i--) { p = g.createLinearGradient(-q, 0, q, 0); const d = i ? .62 : 1, S = M ? [235, 120, 175, 70] : [120, 44, 78, 14]; [0, .35, .7, 1].forEach((u, z) => p.addColorStop(u, `rgb(${S[z] * d | 0},${S[z] * d | 0},${(S[z] + 5) * d | 0})`)); g.fillStyle = p; ring(g, h * .4 * i / 8, h * i / 8, q); g.fill(); }
    g.fillStyle = cone(g, 0, 0, -.9, [[0, grey(255, .55)], [.14, grey(0, .25)], [.3, grey(255, .3)], [.5, grey(0, .3)], [.63, grey(255, .4)], [.8, grey(0, .35)], [1, grey(255, .55)]], grey(255, .1)); ring(g, 0, 0, q); g.fill(); g.strokeStyle = grey(0, .55); g.lineWidth = Math.max(.6, r * .008); ring(g, 0, 0, q * .8); g.stroke();
    p = g.createRadialGradient(-q * .3, -q * .36, 0, 0, 0, q * .78); p.addColorStop(0, M ? '#ffffff' : '#a9afb9'); p.addColorStop(.35, M ? '#ced2d8' : '#4a4e56'); p.addColorStop(.8, M ? '#7d838c' : '#17191d'); p.addColorStop(1, M ? '#a9aeb6' : '#2d3036'); g.fillStyle = p; ring(g, 0, 0, q * .78); g.fill(); g.fillStyle = grey(255, M ? .9 : .55); g.beginPath(); g.ellipse(-q * .26, -q * .34, q * .2, q * .11, -.7, 0, TAU); g.fill(); });
}
const glass = (c, x, y, r) => keep(c, 'glass', x - r, y - r, r * 2, r * 2, g => { g.translate(r, r); const R = r * .885; g.save(); ring(g, 0, 0, R); g.clip(); let p = g.createLinearGradient(-R * .5, -R, R * .1, R * .15); p.addColorStop(0, grey(255, .17)); p.addColorStop(1, grey(255, .02)); g.fillStyle = p; g.beginPath(); g.arc(0, 0, R, Math.PI * .92, Math.PI * 1.78); g.quadraticCurveTo(-R * .05, -R * .42, -R * .97, R * .25); g.fill(); p = g.createRadialGradient(R * .35, R * .62, 0, R * .35, R * .62, R * .5); p.addColorStop(0, grey(255, .07)); p.addColorStop(1, grey(255, 0)); g.fillStyle = p; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); });
function dial(c, x, y, r, o) {
  const m = r * 1.08, key = 'face' + [o.min, o.max, o.step, o.every, o.sub, o.red, o.label && Units.face(o.label), o.face, o.tex, o.rim, o.ink, o.ring, o.glow, o.ccw, o.well, o.pale, o.serif, o.read != null, o.a0, o.a1, o.fmt ? o.fmt(o.max) : ''].join();
  keep(c, key, x - m, y - m, m * 2, m * 2, g => { g.translate(m, m); face(g, r, o); });
  if (o.under) o.under(c, x, y, r);
  if (o.read != null) { c.font = `800 ${r * .2}px ${F}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = o.readInk || '#ffd9a0'; c.fillText(o.read, x, y + r * .705); }
  needle(c, x, y, r, angle(o)(o.val), { ...o, vel: (o.vel || 0) * (o.ccw ? -1 : 1) }); glass(c, x, y, r);
}
// How each kind of gauge moves. w = natural speed of the spring, z = damping (below 1 it overshoots), push = the furthest the motor can pull ahead
const FEEL = { race: { w: 19, z: .5, push: .62 }, sport: { w: 14.5, z: .43, push: .55 }, gt: { w: 11.5, z: .52, push: .55 }, vintage: { w: 9, z: .33, push: .6, shiver: 2 }, speed: { w: 6.5, z: .8, push: .5 }, boost: { w: 16, z: .36, push: .5 }, slow: { w: 1.6, z: 1, push: .3 } };
class Needle { constructor() { this.x = 0; this.v = 0; }
  // to = where it should point, 0 to 1 of the scale. Works in radians so the feel is the same on every dial
  step(dt, to, feel, shake) { const f = FEEL[feel] || FEEL.sport, t = clamp(to, 0, 1.01) * SWEEP, n = Math.max(1, Math.ceil(dt * 500)), h = dt / n;
    for (let i = 0; i < n; i++) { const e = t - this.x; this.v += (f.w * f.w * f.push * Math.tanh(e / f.push) - 2 * f.z * f.w * this.v + (Math.random() - .5) * shake * (f.shiver || 1) / Math.sqrt(h) * .045) * h; this.x += this.v * h;
      if (this.x < -.05) { this.x = -.05; this.v = this.v < -.6 ? -this.v * .3 : 0; } else if (this.x > SWEEP + .055) { this.x = SWEEP + .055; this.v = this.v > .6 ? -this.v * .3 : 0; } } // it bounces off the end stops
    if (!isFinite(this.x)) this.x = this.v = 0; return this.x / SWEEP; } }
// the faces are kept as pictures, so draw them again once the lettering has loaded
if (document.fonts) Promise.all([600, 700, 800].map(w => document.fonts.load(`${w} 20px Barlow`))).then(() => kept.clear(), () => {});
G.Gauge = { screw, lamp, dial, panel, needle, glass, Needle, FEEL, RIM, keep };
})(globalThis);
