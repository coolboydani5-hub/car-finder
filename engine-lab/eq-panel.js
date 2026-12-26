// The Sound tuner panel in Settings: picture of the sound, five sliders, and the pitch finder
{
const L = Lab, $ = L.$, cv = $('eqPic'), panel = $('sEq'), nice = n => Math.round(n).toLocaleString('en-GB'), F0 = 40, F1 = 9000, at = u => F0 * Math.pow(F1 / F0, u), un = h => Math.log(h / F0) / Math.log(F1 / F0);
$('eqBands').innerHTML = Eq.BANDS.map((b, i) => `<div class="f"><label>${b.name}: <output id="eqo${i}"></output><input type="range" id="eq${i}" data-step="1" min="${Eq.LOW}" max="${Eq.MAX}" step="1" aria-label="${b.name}"></label><span class="hint">${b.say}. ${b.range}.</span></div>`).join('');
$('eqSets').innerHTML = Object.entries(Eq.PRESETS).map(([k, p]) => `<button data-eqset="${k}">${p[0]}</button>`).join('');
const same = (a, b) => a.every((v, i) => v === b[i]), which = () => Object.keys(Eq.PRESETS).find(k => same(Eq.PRESETS[k][1], Eq.get().v)), word = v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)} dB` : 'no change';
const fill = x => x.style.setProperty('--v', (x.value - x.min) / (x.max - x.min));
let hz = 1000, seek = false, play = 0, wasOn = false;
function show() { const s = Eq.get(), w = which(); s.v.forEach((v, i) => { $('eq' + i).value = v; fill($('eq' + i)); $('eqo' + i).textContent = word(v); }); document.querySelectorAll('[data-eqset]').forEach(b => b.setAttribute('aria-pressed', b.dataset.eqset === w)); $('v-sEq').textContent = (w ? Eq.PRESETS[w][0] : 'My own') + (s.cuts.length ? `, ${s.cuts.length} out` : '');
  $('eqHz').value = Math.round(un(hz) * 100); fill($('eqHz')); $('eqHzo').textContent = nice(hz) + ' Hz'; $('eqSeek').setAttribute('aria-pressed', seek); $('eqSeek').textContent = seek ? 'Pitch is loud now' : 'Make this pitch loud';
  const full = s.cuts.length >= Eq.SLOTS; $('eqCut').disabled = full; $('eqCut').textContent = full ? 'Four is the most' : `Take out ${nice(hz)} Hz`;
  $('eqCuts').innerHTML = s.cuts.map((h, i) => `<button data-uncut="${i}" aria-label="Put ${nice(h)} hertz back">${nice(h)} Hz<span>Put back</span></button>`).join(''); $('eqCutsF').hidden = !s.cuts.length; draw(); }
const setHz = h => { hz = Math.max(F0, Math.min(F1, h)); hz = hz < 1000 ? Math.round(hz) : Math.round(hz / 10) * 10; if (seek) Eq.find(hz); show(); };
Eq.BANDS.forEach((b, i) => { $('eq' + i).oninput = e => { const v = [...Eq.get().v]; v[i] = +e.target.value; Eq.put({ v }); show(); }; });
$('eqSets').onclick = e => { const b = e.target.closest('[data-eqset]'); if (b) { Eq.put({ v: [...Eq.PRESETS[b.dataset.eqset][1]] }); show(); } };
$('eqHz').oninput = e => setHz(at(e.target.value / 100));
$('eqSeek').onclick = () => { seek = !seek; Eq.find(seek ? hz : 0); if (seek && !play) start(); show(); };
$('eqCut').onclick = () => { const c = Eq.get().cuts; if (c.length >= Eq.SLOTS) return; seek = false; Eq.find(0); Eq.put({ cuts: [...c, hz] }); show(); };
$('eqCuts').onclick = e => { const b = e.target.closest('[data-uncut]'); if (b) { Eq.put({ cuts: Eq.get().cuts.filter((_, i) => i !== +b.dataset.uncut) }); show(); } };
$('eqReset').onclick = () => { stop(); Eq.put({ v: [...Eq.PRESETS.mellow[1]], cuts: [] }); show(); };
// the engine revs slowly up and down until it is stopped, so every pitch can be heard
async function start() { if (play) return; play = 1; label(); wasOn = L.on; await L.begin('now'); if (!play) return; L.send({ to: 0 }); const t0 = performance.now(); clearInterval(play); play = setInterval(() => { const u = (performance.now() - t0) / 9000 % 1; L.send({ slider: .06 + .84 * (.5 - .5 * Math.cos(u * 6.2832)) }); }, 60); }
function stop() { if (seek) { seek = false; Eq.find(0); } if (play) { clearInterval(play); play = 0; L.send({ slider: 0 }); if (!wasOn && L.on) $('start').click(); label(); } show(); }
const label = () => { $('eqPlay').textContent = play ? 'Stop the engine' : 'Play the engine'; $('eqPlay').setAttribute('aria-pressed', !!play); };
$('eqPlay').onclick = () => play ? stop() : start(); $('tabs').addEventListener('click', () => { if (play || seek) stop(); }); panel.addEventListener('toggle', () => { if (panel.open) { show(); loop(); } else if (play || seek) stop(); });
// picture: bars are the sound right now, the line is what the tuner does to it
let bins = null; const g = cv.getContext('2d'), db = (type, f0, q, gain, f) => { if (!gain) return 0; if (type === 'highshelf') return gain / (1 + Math.pow(f0 / f, 2.4)); const A = Math.pow(10, gain / 40), x = f / f0 - f0 / f, y = x * x * q * q; return 10 * Math.log10((y + A * A) / (y + 1 / (A * A))); };
const curve = f => { const s = Eq.get(); let v = 0; Eq.BANDS.forEach((b, i) => { v += db(b.type, b.hz, b.q, s.v[i], f); }); for (const h of s.cuts) v += db('peaking', h, Eq.CUT.q, Eq.CUT.gain, f); if (seek) v += db('peaking', hz, Eq.LIFT.q, Eq.LIFT.gain, f); return v; };
function draw() { const W = cv.clientWidth, H = cv.clientHeight; if (!W) return; const r = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); } g.setTransform(r, 0, 0, r, 0, 0);
  const C = getComputedStyle(cv), ink = C.getPropertyValue('--ink').trim() || '#111', soft = C.getPropertyValue('--soft').trim() || '#666', line = C.getPropertyValue('--line').trim() || '#ccc', X = f => un(f) * W, B = H - 24, Y = v => B * .42 - v * B * .022; g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(220,60,40,.13)'; g.fillRect(X(2000), 0, X(5000) - X(2000), B); // the zone people like least
  const w = Eq.last(); if (w && L.on && w.ctx.state === 'running') { bins = bins || new Float32Array(w.ear.frequencyBinCount); w.ear.getFloatFrequencyData(bins); const k = w.ctx.sampleRate / w.ear.fftSize; g.fillStyle = '#4d86ea'; for (let x = 0; x < W; x += 5) { const a = Math.floor(at(x / W) / k), z = Math.max(a, Math.ceil(at((x + 5) / W) / k)); let m = -140; for (let i = a; i <= z; i++) if (bins[i] > m) m = bins[i]; const h = Math.max(0, Math.min(1, (m + 100) / 75)) * B; g.fillRect(x, B - h, 3.5, h); } }
  g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke(); g.strokeStyle = ink; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (let x = 0; x <= W; x += 2) { const y = Math.max(3, Math.min(B - 2, Y(curve(at(x / W))))); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.strokeStyle = '#d3372c'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(hz), 0); g.lineTo(X(hz), B); g.stroke(); g.setLineDash([]);
  g.fillStyle = soft; g.font = `600 13px ${C.fontFamily}`; g.textBaseline = 'alphabetic'; for (const [f, t] of [[95, 'Boom'], [300, 'Body'], [870, 'Nasal'], [3100, 'Harsh'], [7000, 'Hiss']]) { g.textAlign = 'center'; g.fillText(t, Math.min(W - 16, X(f)), H - 6); } }
let last = 0, busy = false; function loop() { if (busy) return; busy = true; const f = t => { if (!panel.open || L.tab !== 'settings') { busy = false; return; } if (L.on && t - last > 45) { last = t; draw(); } requestAnimationFrame(f); }; requestAnimationFrame(f); }
$('tabs').addEventListener('click', () => setTimeout(() => { if (panel.open && L.tab === 'settings') { show(); loop(); } }, 50)); addEventListener('storage', () => show());
// tap or slide on the picture to choose a pitch
let held = null; cv.addEventListener('pointerdown', e => { held = e.pointerId; pick(e); }); cv.addEventListener('pointermove', e => { if (e.pointerId === held) pick(e); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { held = null; }); const pick = e => { const r = cv.getBoundingClientRect(); setHz(at(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)))); };
label(); show();
}
