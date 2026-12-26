// Turns a saved Engine lab build, or a friend's .englab recipe, into an engine the games can run.
// It makes the same settings as the Engine lab's own app.js, so your engine sounds and pulls the same here.
(function (G) {
const PLAIN = { eng: 'i4', size: 100, car: '', crank: 0, order: 0, fuel: 'petrol', dz: 'car', red: 100, lim: 'fuel', limDrop: 300, limRate: 14, over: 'burble', air: 'none', sct: 'roots', bar: 8, hand: 50, clutch: false, scIn: 30, scOut: 75, bov: 'blow', pipe: 'sep', sil: 'sport', mid: 'none', uneq: false, box: 'dq250', straight: false, regear: true, voice: 'natural', seed: 1, hybrid: 'none', step2: false, twoAt: 55, roll: false, als: false, flat: false, nos: 'off', hmode: 'normal', fly: 'stock', mount: 'medium', stage: 0, filter: 'open', surge: 'off', vvt: 'off', vvtAt: 62, flut: 21,
  ear: 'outside', real: true, whine: 100, volIn: 100, volFlut: 100, volStage: 100, volGear: 100, volBox: 100, volStart: 100 };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), top = (o, k) => Math.max(...engineCurve(o, 200).map(p => p[k])), cars = {}, alone = {};
// a famous car has its own size, rev limit and power. A named engine on its own is scaled to its published power
function fitCar(id, e) {
  const c = Famous[id]; if (!cars[id]) { const o = { litres: c.L, red: c.red, cycle: e.cycle, two: !!e.two, kind: e.kind || '', diesel: c.fuel === 'diesel', dz: c.dz, mep: 1, air: c.air, sct: c.sct || 'roots', scRatio: c.sct === 'centrifugal' ? e.scRatio : 0, bar: (c.bar || 0) / 10, hand: (c.hand || 50) / 100, clutch: !!c.clutch, scIn: (c.scIn || 30) / 100, scOut: (c.scOut || 75) / 100, vvt: c.vvt || 'off', vvtAt: (c.vvtAt || 62) / 100, hybrid: 'none', over: 'burble' }; o.mep = c.pub ? c.pub[3] / top(o, 'nm') : c.hp / top(o, 'hp'); cars[id] = { mep: o.mep, shape: c.pub ? engineShape(o, c.pub) : null }; }
  return { ...e, L: c.L, red: c.red, ...(c.idle ? { idle: c.idle } : {}), ...cars[id] };
}
function fitOwn(e) {
  if (!e.realHp) return e;
  if (!alone[e.id]) { const o = { litres: e.L, red: e.red, cycle: e.cycle, two: !!e.two, kind: e.kind || '', diesel: !!e.diesel, own: !!e.diesel, dz: 'truck', mep: 1, air: e.sc ? 'sc' : e.boost || 'none', sct: e.sc || 'roots', scRatio: e.sc === 'centrifugal' ? e.scRatio : 0, bar: (e.bar || 8) / 10, hand: .5, vvt: 'off', vvtAt: .62, hybrid: 'none', over: 'burble' }; o.mep = e.pub ? e.pub[3] / top(o, 'nm') : e.realHp / top(o, 'hp'); alone[e.id] = { mep: o.mep, shape: e.pub ? engineShape(o, e.pub) : null }; }
  return { ...e, ...alone[e.id] };
}
// bored out or sleeved down: a bigger engine revs a little lower, by the cube root. Same sum as the Engine lab
const resize = (e, size) => { if (!(size >= 80 && size <= 120) || size === 100) return e; const k = size / 100; return { ...e, L: e.L * k, red: Math.round(e.red * Math.pow(k, -1 / 3) / 50) * 50 }; };
// only values of the right kind get through, because a recipe can come from another phone
function clean(b) {
  const S = { ...PLAIN }; if (!b || typeof b !== 'object' || !Engines.list.some(e => e.id === b.eng)) return null;
  for (const k in PLAIN) if (own(b, k) && typeof b[k] === typeof PLAIN[k] && (typeof b[k] !== 'number' || Number.isFinite(b[k]))) S[k] = b[k];
  const lim = (k, a, z) => { S[k] = Math.max(a, Math.min(z, S[k])); }; lim('red', 60, 140); lim('bar', 0, 40); lim('stage', 0, 3); lim('hand', 25, 85); lim('scIn', 5, 95); lim('scOut', 10, 100); lim('limDrop', 50, 1500); lim('limRate', 2, 40); lim('twoAt', 20, 95); lim('vvtAt', 20, 95); lim('flut', 5, 60); lim('crank', 0, 20); lim('order', 0, 20);
  if (!(S.size >= 80 && S.size <= 120)) S.size = 100;
  S.stage = Math.round(S.stage); S.crank = Math.round(S.crank); S.order = Math.round(S.order);
  if (!own(EngineBox, S.box) || !EngineBox[S.box]) S.box = 'dq250'; if (S.air !== 'none' && !own(EngineAir, S.air)) S.air = 'none'; if (!own(EngineDiesel, S.dz)) S.dz = 'car'; if (!own(G.Famous || {}, S.car) || Famous[S.car].eng !== S.eng) S.car = '';
  return S;
}
// stage: the garage's engine stage. nos: the garage's nitrous. The better of the two counts, they never add up
function cfg(b, { stage = 0, nos = 0, auto = false } = {}) {
  const S = clean(b); let E = Engines.build(S.eng, S.crank, S.order); E = resize(S.car ? fitCar(S.car, E) : fitOwn(E), S.size);
  const cd = S.car && Famous[S.car], diesel = S.fuel === 'diesel', add = diesel && !E.diesel, red = Math.round(E.red * S.red / 100 * (add && !(cd && cd.fuel === 'diesel') ? EngineDiesel[S.dz].red : 1) / 50) * 50, cvt = !!EngineBox[S.box].cvt, size = ['off', 'small', 'big', 'huge'];
  const c = Stages.apply({ fires: E.live.map(c => ({ f: c.fire, ex: c.bank ? 1 : 0 })), cycle: E.cycle, two: !!E.two, kind: E.kind || '', diesel, dz: S.dz, own: !!E.diesel, idle: Math.min(E.idle * (add ? EngineDiesel[S.dz].idle : 1), red * .4), red, litres: E.L, revT: E.revT, uneq: S.uneq, air: S.air, sct: S.sct, scRatio: S.sct === 'centrifugal' ? E.scRatio : 0,
    bar: S.bar / 10, hand: S.hand / 100, clutch: S.clutch, scIn: S.scIn / 100, scOut: S.scOut / 100, turns: cd && cd.turns || 0, scTone: cd && cd.scTone || 1, scSoft: cd && cd.scSoft || 1, bov: S.bov, filter: S.filter, surge: S.surge, pipe: S.pipe, sil: S.sil, mid: S.mid, lim: S.lim, limDrop: S.limDrop, limRate: S.limRate, over: S.over, ear: S.ear, box: S.box, regear: true, step2: false, twoAt: S.twoAt / 100, roll: false, als: S.als, flat: S.flat, nos: size[Math.max(nos, size.indexOf(S.nos))], hmode: 'normal', whine: S.whine / 100, volIn: S.volIn / 100, volFlut: S.volFlut / 100, volStage: S.volStage / 100, volGear: S.volGear / 100, volBox: S.volBox / 100, volStart: S.volStart / 100, straight: S.straight, vvt: S.vvt, vvtAt: S.vvtAt / 100, flutHz: S.flut, voice: S.voice, seed: S.seed, real: true, hybrid: S.hybrid, mep: E.mep || 1, shape: E.shape || null, fly: S.fly, mount: S.mount, temp: 'warm', auto: auto || cvt, sport: true, steps: false }, Math.max(stage, S.stage));
  if (G.StartSound) c.clip = StartSound.clip(S.eng, c); return tune(c);
}
// where to change up: the revs at which the next gear starts to pull harder. And the best revs to leave the line
function tune(c) {
  const P = engineCurve(c, 120), box = EngineBox[c.box], g = box.cvt ? box.steps : box.g, k = c.red / 6800, at = r => { const x = Math.max(0, Math.min(1, (r / c.red - .15) / .85)) * 120, i = Math.min(119, x | 0); return P[i].nm + (P[i + 1].nm - P[i].nm) * (x - i); };
  c.best = g.slice(0, -1).map((G0, i) => { for (let x = .6; x < .95; x += .005) if (at(x * c.red) * G0 <= at(x * c.red * g[i + 1] / G0) * g[i + 1]) return x; return .95; });
  c.hp = Math.round(Math.max(...P.map(p => p.hp))); c.peak = Math.round(Math.max(...P.map(p => p.nm)));
  const push = c.peak * g[0] * k * .88 / .316 / 1450 / 7; c.push = push; c.leave = Math.max(.42, Math.min(.68, .74 - .13 * push)); return c;
}
// a .englab file from a friend. Gives { name, build } or { bad: why }
function recipe(text) {
  let o; try { if (text.length > 8192) throw 0; o = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return { bad: 'This file is not an engine recipe, or it is damaged.' }; }
  const build = o && o.format === 'englab' && clean(o.build); if (!build) return { bad: 'This is not an engine recipe that this game can use.' };
  const name = String(typeof o.name === 'string' ? o.name : '').replace(/[\p{C}\p{Zl}\p{Zp}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 30) || 'A friend’s engine'; return { name, build };
}
// what this engine feels like in the hand, from its own firing order (for Buzz.rev). A bang after a long gap in its own exhaust hits harder. The same sum as in engine-lab/vibe.js
function feel(c) {
  const all = c.fires.slice().sort((a, b) => a.f - b.f), n = all.length; if (!n) return { f: 2, pat: [1], knock: 0, push: 0 };
  const gap = n > 1 ? all.map((x, i) => { const mine = all.filter(y => y.ex === x.ex), k = mine.indexOf(x), own = mine.length > 1 ? (x.f - mine[(k + mine.length - 1) % mine.length].f + c.cycle) % c.cycle || c.cycle : c.cycle, near = (x.f - all[(i + n - 1) % n].f + c.cycle) % c.cycle; return own / c.cycle * mine.length + near / c.cycle * n; }) : [1];
  const hi = Math.max(...gap), lo = Math.min(...gap); return { f: Math.max(.5, n / (c.cycle / 360)), pat: hi - lo < .1 ? [1] : gap.map(g => 1 - Math.min(.75, 1.3 * (hi - lo) / hi) * (hi - g) / (hi - lo)), knock: c.diesel ? 1 : 0, push: 0 };
}
G.Build = { feel, clean, cfg, recipe, resize };
})(globalThis);
