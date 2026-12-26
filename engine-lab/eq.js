// Sound tuner: five bands to mellow or lift the sound, and a finder that takes out one annoying pitch at a time.
// Eq.wire(ctx, out) gives the node to connect a sound to. It reads its own saved setting, so any page of the app can use it.
{
const KEY = 'car-app-eq', MAX = 6, LOW = -12, SLOTS = 4;
// The zones follow published listening tests. 2,000 to 5,000 Hz is where people find sounds most unpleasant
const BANDS = [
  { id: 'boom', name: 'Boom', hz: 100, q: .8, type: 'peaking', say: 'Drone and rumble', range: '50 to 180 Hz' },
  { id: 'body', name: 'Body', hz: 290, q: .9, type: 'peaking', say: 'Deep engine note', range: '180 to 500 Hz' },
  { id: 'nasal', name: 'Nasal', hz: 850, q: .9, type: 'peaking', say: 'Honk, like talking through a tube', range: '500 to 1,500 Hz' },
  { id: 'harsh', name: 'Harsh', hz: 3000, q: .75, type: 'peaking', say: 'Scrape, squeal and rasp', range: '1,500 to 5,500 Hz' },
  { id: 'hiss', name: 'Hiss', hz: 6500, q: .7, type: 'highshelf', say: 'Crisp, fizzy sounds', range: 'Above 5,500 Hz' }];
const PRESETS = { flat: ['Plain', [0, 0, 0, 0, 0]], mellow: ['Mellow', [0, 1, -1, -4, -5]], soft: ['Very mellow', [-1, 1, -3, -8, -10]], deep: ['Deep', [4, 2, -2, -3, -4]] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : 0)), clean = s => ({ v: BANDS.map((_, i) => Math.round(clamp(s?.v?.[i] ?? PRESETS.mellow[1][i], LOW, MAX))), cuts: (Array.isArray(s?.cuts) ? s.cuts : []).slice(0, SLOTS).map(h => Math.round(clamp(h, 40, 9000))) });
let kept = null; const read = () => { try { const t = localStorage.getItem(KEY); if (t) return clean(JSON.parse(t)); } catch {} return kept || clean(null); };
let set = read(), hunt = 0; const wires = [];
const CUT = { q: 4.5, gain: -11 }, LIFT = { q: 6, gain: 11 };
function tune(w, fast) { const t = w.ctx.currentTime, go = (p, v) => p.setTargetAtTime(v, t, fast ? .001 : .03);
  BANDS.forEach((b, i) => go(w.bands[i].gain, set.v[i])); w.cuts.forEach((f, i) => { const h = set.cuts[i]; if (h) f.frequency.setTargetAtTime(h, t, .01); go(f.gain, h ? CUT.gain : 0); });
  if (hunt) go(w.hunt.frequency, hunt); go(w.hunt.gain, hunt ? LIFT.gain : 0); go(w.pre.gain, Math.pow(10, -(Math.max(0, ...set.v) * .6 + (hunt ? 6 : 0)) / 20)); }
function wire(ctx, out) { const F = (type, hz, q) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = Math.min(hz, ctx.sampleRate * .45); f.Q.value = q; f.gain.value = 0; return f; };
  const w = { ctx, pre: ctx.createGain(), bands: BANDS.map(b => F(b.type, b.hz, b.q)), cuts: Array.from({ length: SLOTS }, () => F('peaking', 1000, CUT.q)), hunt: F('peaking', 1000, LIFT.q), ear: ctx.createAnalyser() };
  w.ear.fftSize = 4096; w.ear.smoothingTimeConstant = .75; const line = [w.pre, ...w.bands, ...w.cuts, w.hunt]; line.reduce((a, b) => (a.connect(b), b)); w.hunt.connect(out); w.hunt.connect(w.ear); tune(w, true); wires.push(w); return w.pre; }
const save = () => { kept = set; try { localStorage.setItem(KEY, JSON.stringify(set)); } catch {} wires.forEach(w => tune(w)); };
globalThis.Eq = { wire, BANDS, PRESETS, SLOTS, LOW, MAX, CUT, LIFT, get: () => set, get hunt() { return hunt; }, last: () => wires[wires.length - 1],
  put(s) { set = clean({ ...set, ...s }); save(); }, find(hz) { hunt = hz ? clamp(hz, 40, 9000) : 0; wires.forEach(w => tune(w)); } };
addEventListener('storage', e => { if (e.key === KEY) { set = read(); wires.forEach(w => tune(w)); } });
}
