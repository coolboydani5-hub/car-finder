// Sound studio settings: six bands of the sound, a level and four effects for each band, a noise, and up to four pitches taken out.
// Eq.wire(ctx, out, post) gives the node to connect a sound to. post sends the effects to the engine sound (dsp.js, message "studio"). Any page of the app can use it.
{
const KEY = 'car-app-eq', MAX = 6, LOW = -12, SLOTS = 4;
const BANDS = [
  { id: 'll', name: 'Low lows', hz: 45, q: .9, range: '20 to 80 Hz', say: 'Rumble you feel' },
  { id: 'hl', name: 'High lows', hz: 125, q: .9, range: '80 to 200 Hz', say: 'Deep thump' },
  { id: 'lm', name: 'Low mids', hz: 360, q: .9, range: '200 to 650 Hz', say: 'Body of the engine' },
  { id: 'hm', name: 'High mids', hz: 1150, q: .9, range: '650 to 2,000 Hz', say: 'The scream' },
  { id: 'lh', name: 'Low highs', hz: 3200, q: .9, range: '2,000 to 5,000 Hz', say: 'Rasp and bite' },
  { id: 'hh', name: 'High highs', hz: 6500, q: .7, shelf: true, range: 'Above 5,000 Hz', say: 'Air and hiss' }];
const FX = ['exp', 'echo', 'delay', 'ess'], NOISES = ['brown', 'pink', 'white', 'blue'], O = [0, 0, 0, 0, 0, 0];
const P = (name, say, v, exp, echo, delay, ess, kind, noise, te, td) => ({ name, say, s: { v, exp, echo, delay, ess, kind, noise, te: te || 320, td: td || 130 } });
const PRESETS = {
  clean: P('Clean', 'No effects', O, O, O, O, O, 'brown', 0),
  roomy: P('Roomy', 'Wide and soft', O, [0, 10, 30, 55, 60, 60], O, O, [0, 0, 0, 15, 30, 30], 'brown', 35),
  warm: P('Warm', 'Deep and calm', [1, 2, 1, -2, -4, -6], [0, 5, 20, 30, 30, 20], O, O, [0, 0, 0, 25, 40, 40], 'brown', 55),
  mellow: P('Mellow', 'Nothing sharp', [0, 0, 1, -1, -4, -5], [0, 5, 20, 35, 35, 30], O, O, [0, 0, 0, 25, 50, 50], 'brown', 25),
  bright: P('Bright', 'More air on top', [0, 0, -1, 1, 3, 3], [0, 0, 20, 45, 65, 70], O, O, [0, 0, 0, 10, 35, 35], 'white', 25),
  street: P('City street', 'Echo off buildings', O, [0, 0, 20, 40, 45, 45], [0, 0, 25, 40, 35, 25], O, [0, 0, 0, 15, 30, 30], 'pink', 20, 380),
  garage: P('Garage', 'Close hard walls', [0, 1, 0, 0, -1, -2], [0, 10, 40, 60, 60, 50], O, [0, 0, 35, 45, 35, 20], [0, 0, 0, 20, 30, 30], 'brown', 30, 320, 70) };
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : 0)), six = (a, d, lo, hi) => O.map((_, i) => Math.round(clamp(Array.isArray(a) ? a[i] : d[i], lo, hi)));
// an older saved setting had five bands and no effects
const clean = s => { const D = PRESETS.roomy.s, o = s && Array.isArray(s.v) && s.v.length === 5 ? { ...s, v: [s.v[0], s.v[0], s.v[1], s.v[2], s.v[3], s.v[4]] } : s || {}, r = { v: six(o.v, D.v, LOW, MAX) }; for (const k of FX) r[k] = six(o[k], D[k], 0, 100);
  r.kind = NOISES.includes(o.kind) ? o.kind : D.kind; r.noise = Math.round(clamp(o.noise ?? D.noise, 0, 100)); r.te = Math.round(clamp(o.te ?? D.te, 120, 900)); r.td = Math.round(clamp(o.td ?? D.td, 40, 500)); r.cuts = (Array.isArray(o.cuts) ? o.cuts : []).slice(0, SLOTS).map(h => Math.round(clamp(h, 40, 9000))); return r; };
let kept = null; const read = () => { try { const t = localStorage.getItem(KEY); if (t) return clean(JSON.parse(t)); } catch {} return kept || clean(null); };
let set = read(), hunt = 0; const wires = [];
const CUT = { q: 4.5, gain: -11 }, LIFT = { q: 6, gain: 11 };
const effects = () => { const p = a => a.map(x => x / 100); return { exp: p(set.exp), echo: p(set.echo), delay: p(set.delay), ess: p(set.ess), kind: set.kind, noise: set.noise / 100, te: set.te / 1000, td: set.td / 1000 }; };
function tune(w, fast) { const t = w.ctx.currentTime, go = (p, v) => p.setTargetAtTime(v, t, fast ? .001 : .03);
  BANDS.forEach((b, i) => go(w.bands[i].gain, set.v[i])); w.cuts.forEach((f, i) => { const h = set.cuts[i]; if (h) f.frequency.setTargetAtTime(h, t, .01); go(f.gain, h ? CUT.gain : 0); });
  if (hunt) go(w.hunt.frequency, hunt); go(w.hunt.gain, hunt ? LIFT.gain : 0); go(w.pre.gain, Math.pow(10, -(Math.max(0, ...set.v) * .6 + (hunt ? 6 : 0)) / 20)); if (w.post) w.post({ studio: effects() }); }
function wire(ctx, out, post) { const F = (type, hz, q) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = Math.min(hz, ctx.sampleRate * .45); f.Q.value = q; f.gain.value = 0; return f; };
  const w = { ctx, post, pre: ctx.createGain(), bands: BANDS.map(b => F(b.shelf ? 'highshelf' : 'peaking', b.hz, b.q)), cuts: Array.from({ length: SLOTS }, () => F('peaking', 1000, CUT.q)), hunt: F('peaking', 1000, LIFT.q), ear: ctx.createAnalyser() };
  w.ear.fftSize = 4096; w.ear.smoothingTimeConstant = .7; const line = [w.pre, ...w.bands, ...w.cuts, w.hunt]; line.reduce((a, b) => (a.connect(b), b)); w.hunt.connect(out); w.hunt.connect(w.ear); tune(w, true); wires.push(w); return w.pre; }
const save = () => { kept = set; try { localStorage.setItem(KEY, JSON.stringify(set)); } catch {} wires.forEach(w => tune(w)); };
globalThis.Eq = { wire, effects, BANDS, FX, NOISES, PRESETS, SLOTS, LOW, MAX, CUT, LIFT, get: () => set, get hunt() { return hunt; }, last: () => wires[wires.length - 1],
  put(s) { set = clean({ ...set, ...s }); save(); }, find(hz) { hunt = hz ? clamp(hz, 40, 9000) : 0; wires.forEach(w => tune(w)); } };
addEventListener('storage', e => { if (e.key === KEY) { set = read(); wires.forEach(w => tune(w)); } });
}
