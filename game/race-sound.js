// Race sound: radio stations, the crowd and two commentators. The race calls RaceSound.on(name, info) at each moment.
// The radio list is in race-sound/radio.json. All voices are in voices.mp3 and all crowd and place sounds in sounds.mp3.
// voices.json and sounds.json say where each one starts. Who made each recording: race-sound/CREDITS.md
(() => {
'use strict';
const DIR = 'race-sound/', KEY = 'car-app-race-sound', clamp = (x, a, b) => x < a ? a : x > b ? b : x, wait = {}, json = f => wait[f] ||= fetch(DIR + f).then(r => { if (!r.ok) throw Error(f); return r.json(); }), bytes = f => wait[f] ||= fetch(DIR + f).then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); });
const set = { station: '', music: 50, crowd: 60, voice: 80, musicOn: true, crowdOn: true, voiceOn: true }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY))); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch {} };
let ctx, own = false, G, stations = [], moment = 'menu', where = 'strip', wetRoad = false, lobby = '', muted = false, talking = false, hidden = false;

// ---- the mixer
function use(c) {
  if (c === ctx) return; const at = song && song.now(); stopSong(0); hush(0); cast = null; loops = {}; bedNow = ''; if (own && ctx) ctx.close(); ctx = c; own = false; decoded.clear();
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, filter = (type, f, q, db) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (db) b.gain.value = db; return b; };
  G = { out: gain(muted ? 0 : 1), music: gain(0), crowd: gain(0), voice: gain(0), cast: gain(0), duck: gain(1), talk: gain(0), roar: gain(0), bed: gain(0), hits: gain(1), room: gain(0) }; G.out.connect(ctx.destination);
  // the engine keeps the low notes: the music gives way there
  const low = filter('lowshelf', 190, 0, -7), mid = filter('peaking', 420, .8, -3); G.music.connect(low).connect(mid).connect(G.duck).connect(G.out);
  for (const k of ['talk', 'roar', 'bed', 'hits']) G[k].connect(G.crowd); G.crowd.connect(G.out);
  // an echo only where there are walls: the tunnel, and a little between the city towers
  const hall = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c2 = 0; c2 < 2; c2++) { const d = ir.getChannelData(c2); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-4.5 * i / n * 1.3); } hall.buffer = ir; G.crowd.connect(G.room).connect(hall).connect(G.out);
  G.cast.connect(G.out);
  // the commentators speak through loudspeakers, so the lowest notes go. No echo: every word must be clear
  const a = filter('highpass', 170), p = filter('peaking', 2600, .8, 3), press = ctx.createDynamicsCompressor(); press.threshold.value = -20; press.ratio.value = 3; G.voice.connect(a).connect(p).connect(press).connect(G.out);
  mix(0); if (at != null && set.musicOn) play(at);
}
const glide = (g, v, t = .35) => { if (g) g.gain.setTargetAtTime(v, ctx.currentTime, t / 3 || .001); };
// how loud each part is at each moment. The engine is the star, so the music drops when the race runs
// radio, crowd talking, crowd roaring, place, commentators
const LEVEL = { menu: [.8, 0, 0, 0, 1], pit: [.55, .6, 0, 1, 1], warm: [.45, .5, .25, .7, 1.1], line: [.36, .6, .12, 1, 1.1], go: [.62, .15, .8, .45, 1.5], end: [.5, .5, .5, .7, 1.1] };
// size: how big the crowd is. room: how much echo. roar: which roar. spots: single sounds and how often (seconds)
const BIG = 'roar-big', SMALL = 'roar-small', PLACE = {
  strip: { size: 1, room: 0, roar: BIG, spots: ['airhorn-far', 'whistle-1', 'airhorn-far'], every: 9 },
  street: { size: .7, room: .05, roar: SMALL, spots: ['dog', 'carhorn-1', 'siren', 'dog-far'], every: 7 },
  city: { size: .7, room: .1, roar: SMALL, spots: ['siren', 'carhorn-2', 'carhorn-1', 'siren'], every: 7 },
  docks: { size: .65, room: 0, roar: SMALL, spots: ['gull-1', 'gull-2', 'gull-3', 'ship-2', 'clang-2', 'crane'], every: 5 },
  works: { size: .65, room: .04, roar: SMALL, spots: ['clang-1', 'clang-2', 'steam', 'beep', 'crane'], every: 4.5 },
  tunnel: { size: .75, room: .34, roar: SMALL, spots: ['drip-1', 'drip-2', 'drip-1', 'traintop'], every: 2.6 },
  open: { size: .6, room: 0, roar: SMALL, spots: ['dog-far', 'carhorn-2'], every: 11 },
  bridge: { size: .6, room: 0, roar: SMALL, spots: ['foghorn', 'ship-1', 'gull-1', 'foghorn'], every: 8 },
  farm: { size: .5, room: 0, roar: SMALL, spots: ['cow-1', 'cow-2', 'cow-3', 'cow-far', 'sheep-1', 'sheep-2', 'lamb', 'goat', 'horse', 'hens-1', 'hens-2', 'goose', 'pig', 'pig-2', 'rooster', 'dog-far'], every: 2.2, loud: 1.5 },
  sand: { size: .7, room: 0, roar: SMALL, spots: ['carhorn-1', 'airhorn-far'], every: 9 },
  dune: { size: .9, room: 0, roar: BIG, spots: ['firework', 'carhorn-2', 'airhorn-far', 'carhorn-1'], every: 6 },
  runway: { size: .8, room: 0, roar: BIG, spots: ['jet-1', 'jet-2', 'beep'], every: 13 },
  rail: { size: .7, room: .06, roar: SMALL, spots: ['bell', 'steamwhistle', 'trainpass', 'steam'], every: 8 } }, here = () => PLACE[where] || PLACE.street;
function mix(t = .5) {
  if (!ctx) return; let [m, talk, roar, bed, say2] = LEVEL[moment]; if (moment === 'menu' && lobby === 'meet') { talk = .3; bed = .5; } const k = here(), c = set.crowdOn ? (set.crowd / 60) ** 1.6 : 0;
  glide(G.music, set.musicOn ? (set.music / 50) ** 1.6 * m : 0, t); glide(G.crowd, c, t); glide(G.voice, set.voiceOn ? (set.voice / 80) ** 1.6 * 1.25 * say2 : 0, t); glide(G.cast, set.voiceOn ? (set.voice / 80) ** 1.6 * 1.3 : 0, t); glide(G.talk, talk * k.size, t); glide(G.roar, roar * k.size, t); glide(G.bed, bed * 1.3, t); glide(G.room, k.room, t); glide(G.out, muted ? 0 : 1, .05);
}
const decoded = new Map(); // short sounds only. Songs are not kept, because they are large
// one line or sound out of a packed file. Some storage adds a tag at the front of an mp3, so count from the end of the file
const cutout = (pack, idx, at, n) => { const from = pack.byteLength - idx._size + at; return pack.slice(from, from + n); };
async function sound(name) { if (!decoded.has(name)) { const c = ctx; decoded.set(name, Promise.all([json('sounds.json'), bytes('sounds.mp3')]).then(([idx, pack]) => { if (!idx[name]) throw Error('no sound ' + name); const [o, n] = idx[name]; return c.decodeAudioData(cutout(pack, idx, o, n)); })); } return decoded.get(name); }

// ---- radio. One song is in memory at a time. A song repeats with a soft join, then the next one on that station plays
let song = null, turn = 0; const place = {};
const station = () => stations.find(s => s.id === set.station) || stations[0];
function stopSong(t = .4) { turn++; if (!song) return; const s = song; song = null; clearTimeout(s.timer); if (ctx && t) { s.g.gain.cancelScheduledValues(ctx.currentTime); s.g.gain.setTargetAtTime(0, ctx.currentTime, t / 3); s.src.stop(ctx.currentTime + t * 1.5); } else try { s.src.stop(); } catch {} }
async function play(from = 0) {
  if (!ctx || !set.musicOn || hidden) return; await ready; const s = station(); if (!s) return; stopSong(); const me = turn, i = (place[s.id] ||= 0) % s.songs.length, t = s.songs[i]; let buf;
  try { const r = await fetch(DIR + t.file); if (!r.ok) throw 0; buf = await ctx.decodeAudioData(await r.arrayBuffer()); } catch { if (me === turn) now('This song could not load.'); return; } if (me !== turn || !set.musicOn || hidden) return;
  const src = ctx.createBufferSource(), g = ctx.createGain(), at = ctx.currentTime + .02, off = from < buf.duration - 3 ? from : 0; src.buffer = buf; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + .3); g.gain.setValueAtTime(1, at + buf.duration - off - 1.6); g.gain.linearRampToValueAtTime(0, at + buf.duration - off); src.connect(g).connect(G.music); src.start(at, off);
  song = { src, g, now: () => off + ctx.currentTime - at, timer: 0 }; src.onended = () => { if (song && song.src === src) { song = null; place[s.id]++; play(); } }; now(`Now playing: ${t.title}`);
}
let line2 = null; const now = t => { if (line2) line2.textContent = t; };
function tune(id, spoken = true) { set.station = id; set.musicOn = true; keep(); draw(); if (!ctx) mine(); mix(.1); play().then(() => { if (spoken && !quiet()) say('id-' + id, { rank: 1, ttl: 1 }); }); }
function mine() { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = new C(); c.resume(); use(c); own = true; }

// ---- the crowd and the place. Loops run all the time. Whistles, screams and place sounds come at random moments, from the left or the right
let loops = {}, bedNow = '', ticker = 0, nextShout = 0, nextSpot = 0, lastSpot = '', joints = [];
async function loop(name, bus) { const c = ctx; if (loops[bus] && loops[bus].name === name) return; const old = loops[bus], me = loops[bus] = { name }; try { const [idx, b] = [await json('sounds.json'), await sound(name)]; if (c !== ctx || loops[bus] !== me) return; const s = ctx.createBufferSource(), g = me.g = ctx.createGain(); me.s = s; s.buffer = b; s.loop = true; s.loopStart = .3; s.loopEnd = .3 + idx[name][2]; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(1, ctx.currentTime + .8); s.connect(g).connect(G[bus]); s.start(0, .3 + Math.random() * 8); if (old && old.s) { old.g.gain.setTargetAtTime(0, ctx.currentTime, .3); old.s.stop(ctx.currentTime + 1.5); if (old.name.startsWith('bed-')) decoded.delete(old.name); } } catch { if (loops[bus] === me) delete loops[bus]; } }
function scene() { if (!ctx) return; loop('talk', 'talk'); loop(here().roar, 'roar'); loop('bed-' + (PLACE[where] ? where : 'street'), 'bed'); if (wetRoad) { if (!G.wet) { G.wet = ctx.createGain(); G.wet.connect(G.bed); } G.wet.gain.value = 1; loop('bed-rain', 'wet'); } else if (G.wet) G.wet.gain.value = 0; if (!ticker) ticker = setInterval(tick, 200); }
async function hit(name, v = 1, o = {}) { if (!ctx || !set.crowdOn || muted || hidden) return; try { const b = await sound(name), s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = v; s.buffer = b; s.playbackRate.value = (o.rate || 1) * (.96 + Math.random() * .08); let end = g; if (ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = o.pan ?? Math.random() * 1.5 - .75; g.connect(end); } s.connect(g); end.connect(G.hits); s.start(ctx.currentTime + (o.wait || 0)); return s; } catch {} }
const any = a => a[Math.floor(Math.random() * a.length)], cheer = (v = 1, wait = 0) => hit(here().roar === BIG ? 'cheer-big-' + any([1, 2, 3]) : 'cheer-small-' + any([1, 2, 3, 4]), v, { pan: Math.random() * .6 - .3, wait }), ooh = v => hit('ooh-' + any([1, 2, 3]), v, { pan: Math.random() * .4 - .2 });
const whistle = (v = .8, wait = 0) => hit('whistle-' + any([1, 2, 3, 4]), v, { wait }), scream = (v = .7, wait = 0) => hit('scream-' + any([1, 2, 3, 4]), v, { wait }), shout = (v = .8, wait = 0) => hit('shout-' + (1 + Math.floor(Math.random() * 14)), v, { wait, rate: .94 + Math.random() * .12 });
// how excited the crowd is: seconds between single voices
const BUSY = { pit: 3.2, warm: 2, line: 2.6, go: .75, end: 1.1 };
function tick() {
  if (!ctx || hidden || ctx.state !== 'running') return; const now = ctx.currentTime, gap = BUSY[moment], k = here(); if (!gap) return;
  if (now > nextShout) { nextShout = now + gap * (.5 + Math.random()) / (.5 + k.size / 2); const d = Math.random(), v = (.35 + Math.random() * .5) * (.6 + k.size * .4); if (!(moment === 'line' && still)) (moment === 'go' || moment === 'end' ? d < .36 ? whistle : d < .66 ? scream : shout : d < .34 ? whistle : d < .42 ? scream : shout)(v); }
  if (now > nextSpot) { if (nextSpot && moment !== 'go' && !still) { let n = any(k.spots); if (n === lastSpot) n = any(k.spots); lastSpot = n; hit(n, (.9 + Math.random() * .3) * (k.loud || 1)); } nextSpot = now + k.every * (.6 + Math.random() * .8); }
}
// The Bridge: the road has a joint every 25 metres, so the thumps come faster as the car gains speed
function thumps() { for (let n = 1; n <= 16; n++) hit('joint', .8, { pan: 0, wait: Math.sqrt(2 * 25 * n / 5) }).then(s => s && joints.push(s)); }
const noThumps = () => { joints.forEach(s => { try { s.stop(); } catch {} }); joints = []; };

// ---- the commentators. A line always finishes. The next one waits for it, and is dropped if it would come too late to make sense
const MEMO = 'car-app-race-said'; let said = {}, row = 0; try { said = JSON.parse(localStorage.getItem(MEMO)) || {}; } catch {}
let voice = null, next = null, lastEnd = -9, still = false, wall = Infinity, busy = 0;
const quiet = () => still || talking || !!voice || !!cast;
function hush(t = .06) { next = null; busy++; const v = voice; voice = null; if (G) glide(G.duck, 1, .5); if (v) try { v.g.gain.setTargetAtTime(0, ctx.currentTime, t / 3 || .001); v.srcs.forEach(s => s.stop(ctx.currentTime + t * 2)); } catch {} }
const total = l => l.reduce((a, p) => a + p[2], 0) + (l.length - 1) * .28;
// use every line once before one comes back. The phone remembers it between races
function bag(key, all) { let old = said[key] || [], free = all.filter(i => !old.includes(i)); if (!free.length) { old = old.slice(-1); free = all.filter(i => !old.includes(i)); if (!free.length) free = all; } const i = any(free); said[key] = [...old, i]; try { localStorage.setItem(MEMO, JSON.stringify(said)); } catch {} return i; }
// pick a line that was not used lately, and that is short enough to finish in time
function pick(idx, key, room) {
  const all = (idx[key] || []).map((l, i) => i).filter(i => total(idx[key][i]) <= room); if (!all.length) return null; 
  return idx[key][bag(key, all)];
}
// rank: a more important line takes the waiting place. ttl: how many seconds it may wait. gap: silence it wants before it. then: a line that follows
function say(key, o = {}) {
  const { rank = 2, ttl = 2, gap = 0 } = o; if (!ctx || !set.voiceOn || muted || hidden) return; if (gap && (voice || ctx.currentTime - lastEnd < gap)) return; const job = { key, rank, until: ctx.currentTime + ttl, then: o.then };
  if (next && next.rank > rank && next.until > ctx.currentTime) return; next = job; pump();
}
async function pump() {
  if (!next || voice || !ctx) return; if (still) { next = null; return; } if (cast ? cast.at || next.rank < 3 : talking && next.rank < 3) return; const job = next, me = ++busy; let idx, pack; try { [idx, pack] = await Promise.all([json('voices.json'), bytes('voices.mp3')]); } catch { return; }
  if (me !== busy || voice || next !== job) return pump2(); next = null; if (ctx.currentTime > job.until) return; const l = pick(idx, job.key, wall - ctx.currentTime); if (!l) { if (job.then) job.then[0] && say(...job.then); return; }
  const v = voice = { srcs: [], key: job.key, rank: job.rank, text: l.map(p => p[3]).join(' / ') }; let bufs; try { bufs = await Promise.all(l.map(p => ctx.decodeAudioData(cutout(pack, idx, p[0], p[1])))); } catch { if (voice === v) voice = null; return; } if (voice !== v) return;
  const g = v.g = ctx.createGain(); g.connect(G.voice); let at = ctx.currentTime + .02; for (const b of bufs) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(g); s.start(at); at += b.duration + .22; v.srcs.push(s); } v.ends = at - .22; glide(G.duck, .42, .15);
  v.srcs.at(-1).onended = () => { if (voice !== v) return; voice = null; lastEnd = ctx.currentTime; v.done = true; glide(G.duck, 1, .6); RaceSound.log?.push([v.key, v.text]); if (job.then && !next) job.then[0] && say(...job.then); else setTimeout(pump, 120); };
}
const pump2 = () => { if (next && !voice) setTimeout(pump, 30); };
let facts = []; const fact = () => facts.length ? [facts.pop(), { rank: 1, ttl: 1.5 }] : undefined, some = p => Math.random() < p; let later = 0;
const after = (ms, f) => { clearTimeout(later); later = setTimeout(f, ms); };

// ---- the characters: a short sound when they come on screen, then the words you read. The commentators wait
let cast = null, lastFace = '';
function shut() { const c = cast; cast = null; if (!c) return; if (G) glide(G.duck, voice ? .42 : 1, .4); if (c.g) try { c.g.gain.setTargetAtTime(0, ctx.currentTime, .04); c.srcs.forEach(s => s.stop(ctx.currentTime + .25)); } catch {} setTimeout(pump, 200); }
async function face(who, text) {
  // the box closed: the character still finishes the sentence, unless you left the race
  if (!who && cast && moment !== 'menu' && !still && (!cast.at || cast.at - ctx.currentTime < 1.5)) { lastFace = ''; return; }
  shut(); if (!ctx || !who || !set.voiceOn || muted || hidden) { lastFace = ''; return; } const me = cast = { srcs: [], who, text }; let idx, pack; try { [idx, pack] = await Promise.all([json('cast.json'), bytes('cast.mp3')]); } catch { if (cast === me) cast = null; return; } if (cast !== me) return;
  const p = idx[who]; if (!p) { cast = null; return; } const parts = []; if (lastFace !== who || !p.say[text]) { const hi = bag('hi-' + who, p.hi.map((h, i) => i)); parts.push(p.hi[hi]); } if (p.say[text]) parts.push(p.say[text]); lastFace = who;
  let bufs; try { bufs = await Promise.all(parts.map(q => ctx.decodeAudioData(cutout(pack, idx, q[0], q[1])))); } catch { if (cast === me) cast = null; return; } if (cast !== me) return;
  // a commentator who is talking, or about to, finishes first
  for (let n = 0; n < 60 && (voice || next && next.rank > 2 && next.until > ctx.currentTime) && !(voice && voice.ends); n++) { await new Promise(r => setTimeout(r, 50)); if (cast !== me) return; }
  let at = me.at = ctx.currentTime + .15 + (voice ? Math.max(0, voice.ends - ctx.currentTime) : 0); const g = me.g = ctx.createGain(); g.connect(G.cast); for (const b of bufs) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(g); s.start(at); at += b.duration + .12; me.srcs.push(s); } glide(G.duck, .42, .15); me.srcs.at(-1).onended = () => { if (cast === me) { RaceSound.log?.push(['face-' + who, text]); shut(); } };
}

// ---- the moments of a race
const DO = {
  unlock: c => { use(c); c.resume?.(); for (const f of ['voices', 'sounds']) { json(f + '.json').catch(() => { delete wait[f + '.json']; }); bytes(f + '.mp3').catch(() => { delete wait[f + '.mp3']; }); } if (!song) play(); },
  menu: () => { moment = 'menu'; still = false; wall = Infinity; noThumps(); }, menuscene: i => { lobby = i.id; if (lobby === 'meet' && ctx && moment === 'menu') { where = 'street'; wetRoad = false; scene(); } },
  pit: i => {
    moment = 'pit'; still = false; wall = Infinity; noThumps(); where = i.place || 'strip'; wetRoad = !!i.rain; scene(); if (ctx && !song) play(); cheer(.45); whistle(.7, 1.2);
    // things to say about this race. They fill the free moments before the start, because the characters talk first
    const name = 'rival-' + String(i.rival || '').toLowerCase().replace(/[^a-z]/g, ''), f = []; facts = []; json('voices.json').then(v => { const add = k => v[k] && f.push(k), m = i.machine || i.rivalMachine;
      if (m) add('machine-' + m); add(name); if (i.rain) add('rain'); if (i.kind === 'mission' || i.kind === 'story') add('mission'); if (i.kind === 'league') add('league'); add('chat'); f.sort(() => Math.random() - .5); add('place-' + where); if (some(.4) || !v['place-' + where]) add('pit'); facts = f; if (!talking) say(facts.pop(), { rank: 1, ttl: 3 }); }).catch(() => {});
  },
  show: () => { wall = ctx ? ctx.currentTime + 7.6 : Infinity; say('show', { rank: 3, ttl: 3, then: fact() }); }, showdone: i => { wall = Infinity; say('show-' + i.result, { rank: 3, ttl: 3 }); if (i.result === 'good') { cheer(.9); whistle(.9, .4); scream(.6, .7); } else if (i.result === 'low') hit('boo-1', .8, { pan: .1 }); else ooh(.8); },
  warmsoon: () => { moment = 'warm'; wall = Infinity; say('warmsoon', { rank: 3, ttl: 2, then: fact() }); }, warm: () => { moment = 'warm'; wall = ctx ? ctx.currentTime + 7.4 : Infinity; say('warm', { rank: 3, ttl: 5, then: some(.6) && fact() || ['warm-more', { rank: 1, ttl: 1.5 }] }); after(3400, () => { if (moment === 'warm') whistle(.7); }); },
  warmdone: i => { clearTimeout(later); wall = ctx ? ctx.currentTime + 4.9 : Infinity; const h = i.grade || (i.heat > .85 ? 'perfect' : i.heat > .45 ? 'good' : 'cold'); say('warm-' + h, { rank: 4, ttl: 2 }); if (h === 'perfect') { cheer(.6); scream(.5, .5); } },
  line: () => { moment = 'line'; clearTimeout(later); wall = ctx ? ctx.currentTime + 1.95 : Infinity; say('line', { rank: 4, ttl: .4 }); },
  count: i => { moment = 'line'; wall = Infinity; if (i.n > 5) return; say('count' + i.n, { rank: 9, ttl: .2 }); if (i.n === 1) after(900, () => { if (moment === 'line') { still = true; next = null; } }); },
  starter: i => { moment = 'line'; clearTimeout(later); if (i.step === 'ready') { wall = ctx ? ctx.currentTime + 1.6 : Infinity; whistle(.8, .2); } else if (i.step === 'go') { hit('airhorn', 1.1, { pan: 0 }); } else { still = true; next = null; shut(); } },
  go: () => { clearTimeout(later); still = false; wall = Infinity; moment = 'go'; cheer(.7); if (where === 'farm') { hit('hen-alarm', 1.6, { wait: .3 }); hit('goose', 1.3, { wait: .7 }); hit('hens-2', 1.4, { wait: 1.1 }); } if (where === 'bridge') { noThumps(); thumps(); } },
  launch: i => { clearTimeout(later); still = false; wall = Infinity; moment = 'go'; say('launch-' + i.how, { rank: 6, ttl: 1.2 }); if (i.how === 'perfect') { cheer(.7); scream(.6, .3); } if (i.how === 'foul') ooh(1); },
  shift: i => { if (i.how === 'good') return; if (some(i.how === 'perfect' ? .42 : .55)) say('shift-' + i.how, { rank: 2, ttl: .3, gap: 1.1 }); },
  wheelie: () => { say('wheelie', { rank: 5, ttl: 1 }); cheer(.6); scream(.7, .2); }, broken: () => { say('broken', { rank: 8, ttl: 2.5 }); ooh(1); },
  half: i => { const g = i.lead; say('half-' + (Math.abs(g) < 6 ? 'close' : g > 0 ? 'ahead' : 'behind'), { rank: 4, ttl: 1 }); if (ctx && moment === 'go') glide(G.roar, 1 * here().size, 1.5); },
  end: i => {
    moment = 'end'; still = false; wall = Infinity; noThumps(); row = i.won ? Math.max(1, row + 1) : Math.min(-1, row - 1); const close = i.gap && i.gap < .15, extra = i.won ? i.best ? 'win-best' : row >= 3 ? 'win-row' : '' : row <= -3 ? 'lose-row' : '';
    say(i.won ? close ? 'win-close' : 'win' : i.foul ? 'lose-foul' : close ? 'lose-close' : 'lose', { rank: 9, ttl: 4, then: extra ? [extra, { rank: 5, ttl: 2 }] : undefined });
    if (i.won) { cheer(1.1); cheer(.8, 2.2); whistle(1, .5); whistle(.8, 1.4); scream(.9, .2); scream(.7, 1.8); if (some(.6)) hit('airhorn-far', 1.2, { wait: 1 }); } else { ooh(1); cheer(.4, 1.5); } after(9000, () => { if (moment === 'end') { moment = 'menu'; mix(3); } });
  },
  quit: () => { moment = 'menu'; still = false; wall = Infinity; clearTimeout(later); next = null; noThumps(); },
  talk: i => { talking = !!i.on; if (!talking) pump(); }, mute: i => { muted = !!i.on; if (muted) { hush(); shut(); } }, face: i => { face(i.who, i.text); } };
function on(name, info) { try { const f = DO[name]; if (!f) return; f(info || {}); mix(name === 'go' ? .9 : name === 'mute' ? .05 : .6); } catch (e) { console.warn('Race sound:', e); } }

// ---- the page goes away: silence. It comes back: the radio carries on
function away(h) { if (h === hidden) return; hidden = h; if (h) { const at = song && song.now(); stopSong(.05); hush(); shut(); away.at = at; if (ctx) { glide(G.out, 0, .05); } } else if (ctx) { if (own || away.at != null) ctx.resume?.(); mix(.1); if (away.at != null) play(away.at); } }
document.addEventListener('visibilitychange', () => away(document.hidden)); addEventListener('message', e => { const t = e.source === parent && e.data && e.data.type; if (t === 'hidden') away(true); if (t === 'shown') away(document.hidden); });

// ---- the settings card and the button in the race
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; }; let card, hud;
function draw() { if (!card) return; card.querySelectorAll('[data-station]').forEach(b => b.setAttribute('aria-pressed', set.musicOn && station() && b.dataset.station === station().id)); card.querySelectorAll('[data-part]').forEach(r => { const k = r.dataset.part, x = r.querySelector('input[type=checkbox]'), s = r.querySelector('input[type=range]'); x.checked = set[k + 'On']; s.value = set[k]; s.disabled = !set[k + 'On']; }); if (!set.musicOn) now('The radio is off.'); else if (!song) now(station() ? `${station().name}: ${station().style}` : ''); if (hud) hud.textContent = set.musicOn && station() ? station().name : 'Radio off'; }
function build() {
  card = document.getElementById('soundcard'); const top = document.querySelector('#hud .top'); if (!card) return; card.textContent = ''; card.classList.add('card', 'soundcard'); card.hidden = false;
  const pick = el('div', { className: 'stations', role: 'group', 'aria-label': 'Radio station' }); for (const s of stations) { const b = el('button', { type: 'button' }, el('b', { textContent: s.name }), el('small', { textContent: s.style })); b.dataset.station = s.id; b.onclick = () => tune(s.id); pick.append(b); }
  line2 = el('p', { className: 'playing', role: 'status' }); card.append(el('h2', { textContent: 'Radio and crowd' }), pick, line2);
  for (const [k, name] of [['music', 'Radio'], ['crowd', 'Crowd'], ['voice', 'Commentators']]) { const x = el('input', { type: 'checkbox', 'aria-label': name + ' on or off' }), s = el('input', { type: 'range', min: 5, max: 100, step: 5, 'aria-label': name + ' volume' }), r = el('div', { className: 'part' }, el('span', { textContent: name }), s, x); r.dataset.part = k;
    s.oninput = () => { set[k] = +s.value; keep(); mix(.05); }; x.onchange = () => { set[k + 'On'] = x.checked; keep(); if (k === 'music') { if (x.checked) { if (!ctx) mine(); play(); } else stopSong(); } if (k === 'voice' && !x.checked) hush(); mix(.1); draw(); }; card.append(r); }
  const d = el('details', {}, el('summary', { textContent: 'Music credits' })); for (const s of stations) for (const t of s.songs) d.append(el('p', {}, el('a', { href: t.page, target: '_blank', rel: 'noopener', textContent: t.title }), ` by ${t.by}. Licence: `, el('a', { href: t.licencePage, target: '_blank', rel: 'noopener', textContent: t.licence }), `. ${t.changed}.`)); d.append(el('p', { textContent: 'The crowd and place sounds are free recordings (CC0) from Freesound, shared in the FSD50K set, and sounds made for this game. The commentators and characters are computer voices, made with Chatterbox from recordings in the ' }, el('a', { href: 'https://datashare.ed.ac.uk/handle/10283/3443', target: '_blank', rel: 'noopener', textContent: 'VCTK set, University of Edinburgh' }), ' (licence CC BY 4.0).')); card.append(d);
  if (top && !hud && stations.length) { hud = el('button', { id: 'radiobtn', type: 'button', 'aria-label': 'Next radio station' }); hud.onclick = () => { const i = stations.indexOf(station()); if (!set.musicOn) tune(stations[0].id, false); else if (i === stations.length - 1) { set.musicOn = false; keep(); stopSong(); draw(); mix(.1); } else tune(stations[i + 1].id, false); }; top.prepend(hud); }
  draw();
}
const ready = json('radio.json').then(r => { stations = r.stations; }).catch(() => {}); const page = document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r)) : 0; Promise.all([ready, page]).then(build);
window.RaceSound = { on, tune, log: null, get state() { return { moment, set, where, still, next: next && next.key, loops: Object.values(loops).map(l => l.name), talking, hidden, song: !!song, voice: voice && voice.text, ctx, G }; } };
})();
