// The Sound studio in Settings, and the live picture of the sound behind the 3D engine on Drive
{
const L = Lab, $ = L.$, cv = $('eqPic'), panel = $('sEq'), nice = n => Math.round(n).toLocaleString('en-GB'), F0 = 25, F1 = 12000, at = u => F0 * Math.pow(F1 / F0, u), un = h => Math.log(h / F0) / Math.log(F1 / F0), H0 = 40, H1 = 9000, hzAt = u => H0 * Math.pow(H1 / H0, u), hzUn = h => Math.log(h / H0) / Math.log(H1 / H0);
const EDGE = [F0, 80, 200, 650, 2000, 5000, F1], N = 6;
// what can be set for each band
const PARTS = {
  v: { name: 'Level', say: 'How loud each band is.', min: Eq.LOW, max: Eq.MAX, step: 1, word: v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)} dB` : 'no change' },
  exp: { name: 'Expander', say: 'Makes the sound wider and roomier. Keep the lows small, so they stay strong in the middle.' },
  echo: { name: 'Echo', say: 'Long repeats that get darker, like sound coming back from buildings.', time: ['te', 'Echo time', 120, 900, 20] },
  delay: { name: 'Delay', say: 'Short clean repeats, left then right.', time: ['td', 'Delay time', 40, 500, 10] },
  ess: { name: 'De-esser', say: 'Turns a band down only when it gets too sharp.' } };
for (const k of Eq.FX) Object.assign(PARTS[k], { min: 0, max: 100, step: 5, word: v => v ? v + '%' : 'off' });
const NOISE = { brown: ['Brown', 'Deep rumble. Adds warmth.'], pink: ['Pink', 'Like steady rain. Adds body.'], white: ['White', 'Airy hiss, high highs only. Adds brightness.'], blue: ['Blue', 'Thin sharp hiss, high highs only. Adds sparkle.'] };
$('eqFx').innerHTML = Object.entries(PARTS).map(([k, p]) => `<button data-part="${k}">${p.name}</button>`).join('');
$('eqBands').innerHTML = Eq.BANDS.map((b, i) => `<div class="f"><label><i class="key b${i}" aria-hidden="true"></i>${b.name}: <output id="eqo${i}"></output><input type="range" id="eq${i}" data-step="1" min="0" max="100" step="1" aria-label="${b.name}"></label><span class="hint">${b.say}. ${b.range}.</span></div>`).join('');
$('eqSets').innerHTML = Object.entries(Eq.PRESETS).filter(([k]) => k !== 'clean').map(([k, p]) => `<button data-eqset="${k}"><b>${p.name}</b><span>${p.say}</span></button>`).join('');
$('eqKinds').innerHTML = Object.entries(NOISE).map(([k, n]) => `<button data-kind="${k}">${n[0]}</button>`).join('');
const PICK = Object.keys(Eq.PRESETS), LIST = ['v', ...Eq.FX], same = (a, b) => LIST.every(k => a[k].every((v, i) => v === b[k][i])) && a.noise === b.noise && (!a.noise || a.kind === b.kind) && (!a.echo.some(Boolean) || a.te === b.te) && (!a.delay.some(Boolean) || a.td === b.td), which = () => PICK.find(k => same(Eq.PRESETS[k].s, Eq.get()));
const fill = x => x.style.setProperty('--v', (x.value - x.min) / (x.max - x.min));
let part = 'v', hz = 1000, seek = false, play = 0, wasOn = false, before = null;
const slide = (id, v) => { const x = $(id); x.value = v; fill(x); };
function show() { const s = Eq.get(), w = which(), p = PARTS[part]; $('eqFx').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.part === part); b.classList.toggle('used', s[b.dataset.part].some(Boolean)); }); $('eqSay').textContent = p.say;
  s[part].forEach((v, i) => { const x = $('eq' + i); x.min = p.min; x.max = p.max; x.dataset.step = p.step; slide('eq' + i, v); $('eqo' + i).textContent = p.word(v); });
  $('eqTimeF').hidden = !p.time; if (p.time) { const [k, name, lo, hi, st] = p.time, x = $('eqTime'); x.min = lo; x.max = hi; x.dataset.step = st; x.setAttribute('aria-label', name); $('eqTimeN').textContent = name; slide('eqTime', s[k]); $('eqTimeO').textContent = nice(s[k]) + ' ms'; }
  $('eqZero').textContent = part === 'v' ? 'Level: all to no change' : `${p.name}: all off`; $('eqZero').disabled = !s[part].some(Boolean);
  $('eqKinds').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === s.kind)); $('eqNsay').textContent = NOISE[s.kind][1]; slide('eqNoise', s.noise); $('eqNoiseO').textContent = s.noise ? s.noise + '%' : 'off';
  document.querySelectorAll('[data-eqset]').forEach(b => b.setAttribute('aria-pressed', b.dataset.eqset === w)); $('v-sEq').textContent = (w ? Eq.PRESETS[w].name : 'My own') + (s.cuts.length ? `, ${s.cuts.length} out` : ''); $('eqReset').disabled = w === 'clean' && !s.cuts.length; $('eqReset').textContent = $('eqReset').disabled ? 'The sound is clean' : 'Back to clean'; $('eqUndo').hidden = !before;
  slide('eqHz', Math.round(hzUn(hz) * 100)); $('eqHzo').textContent = nice(hz) + ' Hz'; $('eqSeek').setAttribute('aria-pressed', seek); $('eqSeek').textContent = seek ? 'Pitch is loud now' : 'Make this pitch loud';
  const full = s.cuts.length >= Eq.SLOTS; $('eqCut').disabled = full; $('eqCut').textContent = full ? 'Four is the most' : `Take out ${nice(hz)} Hz`;
  $('eqCuts').innerHTML = s.cuts.map((h, i) => `<button data-uncut="${i}" aria-label="Put ${nice(h)} hertz back">${nice(h)} Hz<span>Put back</span></button>`).join(''); $('eqCutsF').hidden = !s.cuts.length; draw(); }
const put = s => { before = null; Eq.put(s); show(); }, swap = s => { before = Eq.get(); Eq.put(s); show(); };
const setHz = h => { hz = Math.max(H0, Math.min(H1, h)); hz = hz < 1000 ? Math.round(hz) : Math.round(hz / 10) * 10; if (seek) Eq.find(hz); show(); };
Eq.BANDS.forEach((b, i) => { $('eq' + i).oninput = e => { const v = [...Eq.get()[part]]; v[i] = +e.target.value; put({ [part]: v }); }; });
$('eqFx').onclick = e => { const b = e.target.closest('[data-part]'); if (b) { part = b.dataset.part; show(); } };
$('eqTime').oninput = e => { const t = PARTS[part].time; if (t) put({ [t[0]]: +e.target.value }); };
$('eqZero').onclick = () => swap({ [part]: [0, 0, 0, 0, 0, 0] });
$('eqKinds').onclick = e => { const b = e.target.closest('[data-kind]'); if (b) put({ kind: b.dataset.kind, ...(Eq.get().noise ? {} : { noise: 30 }) }); };
$('eqNoise').oninput = e => put({ noise: +e.target.value });
$('eqSets').onclick = e => { const b = e.target.closest('[data-eqset]'); if (b) swap(Eq.PRESETS[b.dataset.eqset].s); };
$('eqReset').onclick = () => { if (seek) { seek = false; Eq.find(0); } swap({ ...Eq.PRESETS.clean.s, cuts: [] }); };
document.querySelectorAll('[data-back=all]').forEach(b => b.addEventListener('click', () => swap({ ...Eq.PRESETS.roomy.s, cuts: [] }))); // Undo in the studio brings the old sound back
$('eqUndo').onclick = () => { const s = before; before = null; if (s) Eq.put(s); show(); };
$('eqHz').oninput = e => setHz(hzAt(e.target.value / 100));
$('eqSeek').onclick = () => { seek = !seek; Eq.find(seek ? hz : 0); if (seek && !play) start(); show(); };
$('eqCut').onclick = () => { const c = Eq.get().cuts; if (c.length >= Eq.SLOTS) return; seek = false; Eq.find(0); put({ cuts: [...c, hz] }); };
$('eqCuts').onclick = e => { const b = e.target.closest('[data-uncut]'); if (b) put({ cuts: Eq.get().cuts.filter((_, i) => i !== +b.dataset.uncut) }); };
// the engine revs slowly up and down until it is stopped, so every pitch can be heard
async function start() { if (play) return; play = 1; label(); wasOn = L.on; await L.begin('now'); if (!play) return; L.send({ to: 0 }); const t0 = performance.now(); clearInterval(play); play = setInterval(() => { const u = (performance.now() - t0) / 9000 % 1; L.send({ slider: .06 + .84 * (.5 - .5 * Math.cos(u * 6.2832)) }); }, 60); }
function stop() { if (seek) { seek = false; Eq.find(0); } if (play) { clearInterval(play); play = 0; L.send({ slider: 0 }); if (!wasOn && L.on) $('start').click(); label(); } show(); }
const label = () => { $('eqPlay').textContent = play ? 'Stop the engine' : 'Play the engine'; $('eqPlay').setAttribute('aria-pressed', !!play); };
$('eqPlay').onclick = () => play ? stop() : start(); $('tabs').addEventListener('click', () => { if (play || seek) stop(); }); panel.addEventListener('toggle', () => { if (panel.open) { show(); loop(); } else if (play || seek) stop(); });

// ---- the live sound as bars, shared by both pictures. Each band has its own bars and its own colour
let bins = null; const HUE = ['#f2b200', '#f27a1a', '#e5484d', '#a855f7', '#3b82f6', '#14b8a6'];
const listen = () => { const w = Eq.last(); if (!w || !L.on || w.ctx.state !== 'running') return null; bins = bins || new Float32Array(w.ear.frequencyBinCount); w.ear.getFloatFrequencyData(bins); return w.ctx.sampleRate / w.ear.fftSize; };
// loudest point between two pitches, from 0 to 1. High pitches are always quieter, so they are lifted 3 dB an octave to fill the picture
const tall = (k, f0, f1) => { const a = Math.max(1, Math.floor(f0 / k)), z = Math.max(a, Math.ceil(f1 / k)); let m = -160; for (let i = a; i <= z && i < bins.length; i++) if (bins[i] > m) m = bins[i]; return Math.max(0, Math.min(1, (m + 3 * Math.log2(Math.max(f0, 40) / 200) + 82) / 62)); };
const db = (shelf, f0, q, gain, f) => { if (!gain) return 0; if (shelf) return gain / (1 + Math.pow(f0 / f, 2.4)); const A = Math.pow(10, gain / 40), x = f / f0 - f0 / f, y = x * x * q * q; return 10 * Math.log10((y + A * A) / (y + 1 / (A * A))); };
const curve = f => { const s = Eq.get(); let v = 0; Eq.BANDS.forEach((b, i) => { v += db(b.shelf, b.hz, b.q, s.v[i], f); }); for (const h of s.cuts) v += db(false, h, Eq.CUT.q, Eq.CUT.gain, f); if (seek) v += db(false, hz, Eq.LIFT.q, Eq.LIFT.gain, f); return v; };
const size = (c, g) => { const W = c.clientWidth, H = c.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); return [W, H]; };
const g = cv.getContext('2d'), bandOf = f => { let i = 0; while (i < N - 1 && f >= EDGE[i + 1]) i++; return i; };
function draw() { if (!cv.clientWidth) return; const [W, H] = size(cv, g), C = getComputedStyle(cv), ink = C.getPropertyValue('--ink').trim() || '#111', soft = C.getPropertyValue('--soft').trim() || '#666', line = C.getPropertyValue('--line').trim() || '#ccc', X = f => un(f) * W, B = H - 24, Y = v => B * .42 - v * B * .022;
  const k = listen(); if (k) for (let x = 0; x < W; x += 5) { const f = at(x / W), h = tall(k, f, at((x + 5) / W)) * B; g.fillStyle = HUE[bandOf(f)]; g.fillRect(x, B - h, 3.5, h); }
  g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < N; i++) { g.moveTo(X(EDGE[i]), 0); g.lineTo(X(EDGE[i]), H); } g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke(); g.strokeStyle = ink; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (let x = 0; x <= W; x += 2) { const y = Math.max(3, Math.min(B - 2, Y(curve(at(x / W))))); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  if ($('eqFind').open) { g.strokeStyle = '#d3372c'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(hz), 0); g.lineTo(X(hz), B); g.stroke(); g.setLineDash([]); }
  g.fillStyle = soft; g.font = `600 13px ${C.fontFamily}`; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; for (const [a, z, t] of [[0, 2, 'Lows'], [2, 4, 'Mids'], [4, 6, 'Highs']]) g.fillText(t, (X(EDGE[a]) + X(EDGE[z])) / 2, H - 6); }
let last = 0, busy = false; function loop() { if (busy) return; busy = true; const f = t => { if (!panel.open || L.tab !== 'settings') { busy = false; return; } if (L.on && t - last > 45) { last = t; draw(); } requestAnimationFrame(f); }; requestAnimationFrame(f); }
$('tabs').addEventListener('click', () => setTimeout(() => { if (panel.open && L.tab === 'settings') { show(); loop(); } }, 50)); addEventListener('storage', () => show()); $('eqFind').addEventListener('toggle', draw);
// with the pitch finder open, tap or slide on the picture to choose a pitch
let held = null; cv.addEventListener('pointerdown', e => { if (!$('eqFind').open) return; held = e.pointerId; pick(e); }); cv.addEventListener('pointermove', e => { if (e.pointerId === held) pick(e); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { held = null; }); const pick = e => { const r = cv.getBoundingClientRect(); setHz(at(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)))); };

// ---- Drive: the sound rises behind the 3D engine. Drawn 25 times a second, only while the engine runs
{
const c = $('live'), q = c.getContext('2d'), KEY = 'engine-lab-live', BARS = 4, h = new Float32Array(N * BARS); let shown = true, was = 0, drawn = false; try { shown = localStorage.getItem(KEY) !== '0'; } catch {}
const put = () => { $('liveOn').checked = shown; c.hidden = !shown; $('soundBtn').hidden = false; };
$('liveOn').onchange = e => { shown = e.target.checked; try { localStorage.setItem(KEY, shown ? '1' : '0'); } catch {} put(); };
$('soundBtn').onclick = () => { L.show('settings'); panel.open = true; show(); loop(); panel.scrollIntoView({ block: 'start' }); };
const paint = t => { requestAnimationFrame(paint); if (!shown || L.tab !== 'drive' || document.hidden || t - was < 39) return; const dt = Math.min(.1, (t - was) / 1000); was = t; const k = listen(); if (!k && !drawn) return;
  const [W, H] = size(c, q); if (!W) return; const w = (W - 24) / (N * BARS); drawn = false; q.fillStyle = getComputedStyle(c).color; // one faint colour, so the engine stays the star
  for (let b = 0; b < N; b++) for (let j = 0; j < BARS; j++) { const i = b * BARS + j, r = EDGE[b + 1] / EDGE[b], v = k ? tall(k, EDGE[b] * Math.pow(r, j / BARS), EDGE[b] * Math.pow(r, (j + 1) / BARS)) : 0; h[i] = v > h[i] ? h[i] + (v - h[i]) * .6 : Math.max(v, h[i] - 1.4 * dt); if (h[i] < .01) continue; drawn = true; const y = h[i] * H * .55; q.fillRect(12 + i * w + w * .17, H - y, w * .66, y); } };
put(); requestAnimationFrame(paint);
}
label(); show();
}
