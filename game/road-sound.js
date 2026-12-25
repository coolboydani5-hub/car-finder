// Road sound: what a tunnel does to the car's sound, the police siren and radio, and the sounds of a chase.
// Connect the engine to RoadSound.out(ctx). Then call tunnel(0 to 1), siren({ m, side, v }) and on(name, info).
// The echo, the siren, the drums and the clicks are made here. The voices are computer voices in road-sound/ (see CREDITS.md).
(() => {
'use strict';
const HERE = new URL('road-sound/', document.currentScript?.src || location.href).href;
let ctx, G, inside = -1, muted = false, hidden = false, sir = null, skid = null, drum = null, talk = null, pack, idx, asked = 0;
const glide = (p, v, t = .1) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, Math.max(.005, t / 3)); };
const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7, db = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; return n; };
const make = (seconds, f, ch = 1) => { const n = Math.floor(seconds * ctx.sampleRate), b = ctx.createBuffer(ch, n, ctx.sampleRate); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); f(d, n, ctx.sampleRate, c); } return b; };

// ---- the tunnel. Walls 9 metres away on each side send the sound back after about 0.05 seconds, again and again, and the hard concrete keeps it going
function echo() {
  return make(2.2, (d, n, sr, c) => {
    let low = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = .55 - .43 * Math.min(1, t / 1.4); low += k * (Math.random() * 2 - 1 - low); d[i] = low * Math.exp(-t * 3.1) * Math.min(1, t / .06) * .5; }
    for (let k = 1; k < 9; k++) for (const [far, g] of [[17.8, 1], [12.2, .7]]) { const at = Math.floor((far * k / 343 + (c ? .0031 : 0) * (k % 2 ? 1 : -1) + .004) * sr); for (let j = 0; j < 40 && at + j < n; j++) d[at + j] += g * .72 ** k * (1 - j / 40) * (k % 2 ? 1 : -1) * .5; }
  }, 2);
}
function use(c) {
  if (c === ctx) return; ctx = c; inside = -1; sir = skid = drum = talk = null;
  G = { car: gain(1), dry: gain(1), send: gain(0), wet: gain(.8), fx: gain(1), siren: gain(0), drum: gain(0), voice: gain(1) };
  const body = G.body = filter('peaking', 210, .8, 0), hall = ctx.createConvolver(); hall.buffer = echo();
  // outside, the car goes straight through with no change at all
  G.car.connect(body).connect(G.dry).connect(ctx.destination); G.car.connect(G.send); G.send.connect(filter('highpass', 110)).connect(hall).connect(filter('lowpass', 4200)).connect(G.wet).connect(ctx.destination);
  G.fx.connect(ctx.destination); G.voice.connect(G.fx); G.drum.connect(G.fx); G.siren.connect(G.fx); G.siren.connect(G.send);
}
function out(c) { try { use(c); return G.car; } catch (e) { console.warn('Road sound:', e); return c.destination; } }
function tunnel(x) { if (!ctx) return; x = Math.max(0, Math.min(1, +x || 0)); if (Math.abs(x - inside) < .01 && !(x === 0 && inside)) return; inside = x; glide(G.send.gain, x, .25); glide(G.dry.gain, 1 - .2 * x, .25); glide(G.body.gain, 5 * x, .25); }

// ---- the siren: two notes that slide up and down. Slow and long when far away, quick when close. The pitch shifts with the speed between the cars
const shape = p => { const s = Math.sin(p); return Math.tanh(2.2 * s + .7 * Math.sin(2 * p) + .35 * Math.sin(3 * p)) * .5; };
const slide = (T, up) => make(T, (d, n, sr) => { let p = 0; const lo = 620, hi = 1480; let cyc = 0; for (let i = 0; i < n; i++) cyc += 2 * Math.PI * f(i / n) / sr; const fix = Math.round(cyc / (2 * Math.PI)) * 2 * Math.PI / cyc; for (let i = 0; i < n; i++) { p += 2 * Math.PI * f(i / n) / sr * fix; d[i] = shape(p); } function f(u) { const x = u < up ? 1 - (1 - u / up) ** 2 : (1 - (u - up) / (1 - up)) ** 2; return lo + (hi - lo) * x; } });
function siren(o) {
  if (!ctx) return; if (!o || muted || hidden) { if (sir) { const s = sir; sir = null; glide(G.siren.gain, 0, .5); setTimeout(() => s.src.forEach(x => { try { x.stop(); } catch {} }), 700); } return; }
  if (!sir) { const tone = filter('lowpass', 3500), horn = filter('peaking', 1300, 1, 5), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), a = gain(1), b = gain(0); const src = [[slide(4.6, .45), a], [slide(.36, .5), b]].map(([buf, g]) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(g).connect(horn); s.start(); return s; }); horn.connect(tone).connect(pan).connect(G.siren); sir = { src, a, b, tone, pan }; }
  const m = Math.max(0, Math.abs(+o.m || 0)), v = Math.max(-60, Math.min(60, +o.v || 0)), near = m < 22 ? 1 : m > 34 ? 0 : (34 - m) / 12;
  glide(G.siren.gain, .3 / (1 + m / 22), .2); glide(sir.a.gain, 1 - near, .3); glide(sir.b.gain, near, .3); glide(sir.tone.frequency, 900 + 4200 / (1 + m / 40), .2); if (sir.pan.pan) glide(sir.pan.pan, Math.max(-.8, Math.min(.8, +o.side || 0)), .2); sir.src.forEach(s => glide(s.playbackRate, 343 / (343 - v), .2));
}

// ---- single sounds
const play = (buf, v = 1, wait = 0, to = G.fx) => { const s = ctx.createBufferSource(), g = gain(v); s.buffer = buf; s.connect(g).connect(to); s.start(ctx.currentTime + wait); return s; }, kept = {}, once = (k, f) => { if (kept.ctx !== ctx) { for (const x in kept) delete kept[x]; kept.ctx = ctx; } return kept[k] ||= f(); };
const thud = () => once('thud', () => make(.5, (d, n, sr) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += 2 * Math.PI * (46 + 90 * Math.exp(-t * 26)) / sr; d[i] = Math.tanh(1.6 * Math.sin(p)) * Math.exp(-t * 8) * .8; } }));
const click = () => once('click', () => make(.06, (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 420) * .5 + Math.sin(2 * Math.PI * 2100 * t) * Math.exp(-t * 260) * .3; } }));
const squelch = () => once('squelch', () => make(.11, (d, n) => { for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * .22 * Math.min(1, (n - i) / 300); }));
const notes = (list, gap, len) => make(gap * (list.length - 1) + len, (d, n, sr) => list.forEach((f, k) => { if (!f) return; const at = Math.floor(gap * k * sr); for (let i = 0; at + i < n; i++) { const t = i / sr, e = Math.min(1, t / .006) * Math.exp(-t * 3.6 / len); for (const q of [1, 1.5, 2.005]) d[at + i] += Math.tanh(2 * Math.sin(2 * Math.PI * f * q * t)) * e * .11; } }));
const won = () => once('won', () => notes([220, 0, 277.2, 330, 440], .11, .9)), lost = () => once('lost', () => notes([330, 277.2, 220, 164.8], .17, 1)), alarm = () => once('alarm', () => notes([440, 0, 440, 587.3], .09, .45));
const crunch = () => once('crunch', () => make(.45, (d, n, sr) => { let low = 0; for (let i = 0; i < n; i++) { const t = i / sr; low += .35 * (Math.random() * 2 - 1 - low); d[i] = low * Math.exp(-t * 14) * 1.1 + [410, 733, 1190].reduce((a, f, k) => a + Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (18 + 9 * k)) * .12, 0); } }));
// tyres that slide: rubber that sticks and slips, so a rough tone with noise in it. k = how much, 0 to 1
function tyres(k) { k = Math.max(0, Math.min(1, +k || 0)); if (!skid) { if (!k) return; const s = ctx.createBufferSource(), tone = filter('peaking', 1050, 2.5, 9), g = gain(0); s.buffer = once('skid', () => make(2, (d, n, sr) => { let p = 0, w = 0, low = 0; const f = i => 900 + 70 * Math.sin(2 * Math.PI * 3 * i / n) + 35 * Math.sin(2 * Math.PI * 11 * i / n); let c = 0; for (let i = 0; i < n; i++) c += f(i) / sr; const fix = Math.round(c) / c; for (let i = 0; i < n; i++) { p += 2 * Math.PI * f(i) / sr * fix; w += .002 * (Math.random() * 2 - 1 - w); low += .3 * (Math.random() * 2 - 1 - low); d[i] = (Math.tanh(3 * Math.sin(p + 9 * w)) * .12 + low * .5) * (.75 + .25 * Math.sin(2 * Math.PI * 46 * i / n)); } })); s.loop = true; s.connect(filter('highpass', 500)).connect(tone).connect(g); g.connect(G.fx); g.connect(G.send); s.start(); skid = { s, g }; } glide(skid.g.gain, muted || hidden ? 0 : .32 * k ** 1.3, .12); glide(skid.s.playbackRate, .88 + .24 * k, .2); }
// drums under a chase: they get louder when it is close
function drums(v) { if (!v) { if (drum) { const d = drum; drum = null; glide(G.drum.gain, 0, .4); setTimeout(() => { try { d.stop(); } catch {} }, 700); } return; }
  if (!drum) { const T = 60 / 132 * 4, beat = once('beat', () => make(T, (d, n, sr) => { const th = thud().getChannelData(0); [[0, 1], [.75, .5], [1.5, .7], [2, 1], [2.75, .5], [3.25, .45], [3.5, .8]].forEach(([b, g]) => { const at = Math.floor(b / 4 * n); for (let i = 0; i < th.length; i++) d[(at + i) % n] += th[i] * g * .7; }); for (let b = 0; b < 8; b++) { const at = Math.floor(b / 8 * n); for (let i = 0; i < sr * .03; i++) d[at + i] += (Math.random() * 2 - 1) * Math.exp(-i / sr * 190) * (b % 2 ? .16 : .08); } })); drum = ctx.createBufferSource(); drum.buffer = beat; drum.loop = true; drum.connect(G.drum); drum.start(); } glide(G.drum.gain, v, .5); }

// ---- voices: the police on the radio, and the driver you chase. A line finishes before the next one starts
const load = () => pack ||= Promise.all([fetch(HERE + 'voices.json').then(r => r.json()), fetch(HERE + 'voices.mp3').then(r => r.arrayBuffer())]).then(([i, b]) => { idx = i; return b; }).catch(() => { pack = null; return null; }), last = {};
function hush() { asked++; const t = talk; talk = null; if (t) try { glide(t.g.gain, 0, .1); t.s.stop(ctx.currentTime + .15); } catch {} }
async function say(key, wait = 0) {
  if (!ctx || muted || hidden) return; const me = ++asked, b = await load(); if (!b || me !== asked) return; const all = idx[key]; if (!all) return; let i = Math.floor(Math.random() * all.length); if (all.length > 1 && i === last[key]) i = (i + 1) % all.length; last[key] = i; const [at, len, , radio] = all[i], from = b.byteLength - idx._size + at; let buf; try { buf = await ctx.decodeAudioData(b.slice(from, from + len)); } catch { return; }
  const until = ctx.currentTime + 3.5; while (talk && ctx.currentTime < until) { await new Promise(r => setTimeout(r, 60)); if (me !== asked) return; } if (talk || me !== asked || muted || hidden) return;
  const s = ctx.createBufferSource(), g = gain(radio ? .55 : 1.15), t = talk = { s, g }; s.buffer = buf; if (radio) { const w = ctx.createWaveShaper(); w.curve = Float32Array.from({ length: 257 }, (_, k) => Math.tanh((k / 128 - 1) * 2.6) / 1.5); s.connect(filter('highpass', 420, .9)).connect(w).connect(filter('lowpass', 2900, .9)).connect(g); play(squelch(), .7, wait, G.voice); play(squelch(), .6, wait + .12 + buf.duration, G.voice); } else s.connect(g); g.connect(G.voice); s.onended = () => { if (talk === t) talk = null; }; s.start(ctx.currentTime + wait + .12);
}
// ---- the moments
let rival = '', mode = '';
let calm = 0; const rush = () => { drums(.5); clearTimeout(calm); calm = setTimeout(() => { if (mode && drum) drums(.3); }, 6000); }; // loud for 6 seconds, then back
const end = () => { clearTimeout(calm); drums(0); mode = ''; }, who = k => k + (rival === 'raze' ? '-raze' : '');
const DO = {
  rival: i => { if (i.who !== undefined) rival = String(i.who || '').toLowerCase(); switch (i.step) {
    case 'offer': play(alarm(), .5); say(who('offer'), .3); break; case 'flash': play(click(), .8); play(click(), .5, .09); break;
    case 'start': mode = 'rival'; play(thud(), 1); drums(.3); say(who('go'), .2); break; case 'losing': rush(); say(who('losing')); break; case 'near': drums(.3); break;
    case 'win': end(); play(won(), .8); say(rival === 'raze' ? 'win-raze' : 'winr', .5); break; case 'lose': end(); play(lost(), .7); say(rival === 'raze' ? 'lose-raze' : 'loser', .5); break; case 'no': end(); hush(); } },
  police: i => { switch (i.step) {
    case 'spotted': play(alarm(), .5); say('spotted', .2); break; case 'start': mode = 'police'; play(thud(), 1); drums(.3); say('start', .2); break; case 'close': rush(); say('close'); break; case 'far': drums(.3); break;
    case 'ram': play(crunch(), .9); play(thud(), .9); break;
    case 'win': end(); siren(null); play(won(), .8); say('win', .6); break; case 'caught': end(); siren(null); play(lost(), .7); say('caught', .6); } },
  skid: i => tyres(i.k), quit: () => { tyres(0); end(); siren(null); hush(); tunnel(0); }, mute: i => { muted = !!i.on; if (muted) { tyres(0); siren(null); drums(0); hush(); } else if (mode) drums(.3); } };
function on(name, info) { if (!ctx) return; try { DO[name]?.(info || {}); } catch (e) { console.warn('Road sound:', e); } }
const away = h => { if (h === hidden || !ctx) return; hidden = h; if (h) { tyres(0); siren(null); drums(0); hush(); } else if (mode && !muted) drums(.3); };
document.addEventListener('visibilitychange', () => away(document.hidden)); addEventListener('message', e => { const t = e.source === parent && e.data && e.data.type; if (t === 'hidden') away(true); if (t === 'shown') away(document.hidden); });
window.RoadSound = { out, tunnel, siren, on, get state() { return { ctx, G, inside, mode, siren: !!sir, drums: !!drum, talking: !!talk }; } };
})();
