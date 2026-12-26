// The drag race: two cars on the Engine lab's own engine model, in step with each other, timed inside the model.
// Loaded after dsp.js, in the audio worklet and in the page.
(function (G) {
const M = 1450, FT = .3048, MARKS = [['60', 60 * FT], ['330', 330 * FT], ['660', 660 * FT], ['1000', 1000 * FT], ['1320', 1320 * FT], ['2640', 2640 * FT]];
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

class DragCar extends G.EngineSim {
  // not called ready(): the engine model keeps a number with that name, and it would replace this function after a brake boost
  prepare(o) { // heat: how warm the tyres are, 0 to 1. tyres: the garage level, 0 to 3
    const { key, ...rest } = o; this.msg({ reset: 1 }); this.start(!key); Object.assign(this, { ready: 0, heavy: 1, climb: 0, mud: 0, d: 0, gone: false, t0: 0, heat: 0, tyres: 0, slide: 0, kickT: 9, launch_: '', times: {}, speeds: {}, over_: 0, blown: false, grades: [], end: 0, finish: 0, bottle: 1, nos: false, dens: 1, nose: 0, noseV: 0, tremble: 0, thump: 0, ground: 1, perk: {}, foot: false, footT: 0, lag: 0, brake: 0 }, rest);
  }
  zone() { const n = this.gear; return n && this.c.best && !this.c.auto ? this.c.best[n - 1] || 0 : 0; }
  // brake boosting: first gear, brake on and gas on. The car stands still while the turbo builds pressure
  boosting(on) { if (this.gone || this.blown || !this.box || !!on === this.foot) return; this.foot = !!on; this.footT = 0; if (on) { this.msg({ to: 1 }); this.msg({ brake: 1 }); } else { this.msg({ brake: 0 }); this.gear = 0; this.shift = null; } }
  // the best revs to leave with. On the brake the engine cannot rev as high, because the gearbox is already pulling
  best() { return this.foot ? (this.box.slip ? .45 : .62) : this.c.leave; }
  // leave the line. The revs at that moment decide how well it goes
  leave(clock) {
    if (this.gone || this.blown) return; const x = this.rpm / this.c.red, off = x - this.best(), held = this.foot; this.lag = this.air.n ? clamp(1 - this.boost / (.6 * (this.c.bar || .5)), 0, 1) * (this.perk.lag || 1) : 0; this.gone = true; this.foot = false; if (held) this.msg({ brake: 0 }); this.t0 = clock; this.kickT = 0;
    this.launch_ = Math.abs(off) <= .05 ? 'perfect' : Math.abs(off) <= .11 ? 'good' : off < 0 ? 'slow' : 'spin'; this.msg({ slider: 0, gas: 1 }); if (!held || !this.gear) this.msg({ to: 1 });
  }
  up() {
    if (!this.gone || this.shift || this.finish || this.blown || this.c.auto) return ''; const best = this.zone(); if (!best) return '';
    const off = this.rpm / this.c.red - best, w = this.perk.zone || 1, how = Math.abs(off) <= .032 * w ? 'perfect' : off > -.11 && off < .035 ? 'good' : off < 0 ? 'early' : 'late'; this.change(1); if (!this.shift) return '';
    this.shift.T *= how === 'perfect' ? .6 : how === 'good' ? .85 : 1; this.grades.push(how); return how;
  }
  down() { if (this.gone && !this.shift && !this.finish && !this.blown && !this.c.auto && this.gear > 1) this.change(-1); }
  physics(dt) {
    this.tremble *= Math.exp(-dt / .12); this.thump *= Math.exp(-dt / .25); let rise = 0; const v0 = this.v, tank = this.bottle; super.physics(dt); if (!this.gone) { this.v = this.nose = 0; if (this.foot) this.footT += dt; return; }
    if (this.nos && this.shot) this.bottle = Math.max(0, this.bottle - .15 * dt / (this.perk.bottle || 1)); else this.bottle = Math.min(this.bottle, tank);
    this.kickT += dt; let a = (this.v - v0) / dt; const air = (.34 * v0 * v0 + 180) / M;
    if (this.on && this.gear && !this.shift && this.thr > .5 && !this.finish) {
      const g = this.ratios()[this.gear - 1] * this.regear, pull = this.nm * (1 + this.boost * .85) * this.thr * g * .88 / .316 / M / this.heavy, want = pull * this.dens + (this.shot || 0) * g * .88 / .316 / M / this.heavy, early = clamp(1 - this.kickT / 1.5, 0, 1);
      let grip = 7 * (.86 + .24 * this.heat + .05 * this.tyres) * this.ground * (this.kickT < 1.5 && this.perk.launch || 1); const wild = this.launch_ === 'spin' ? early : 0, over = clamp((want - (this.shot || 0) * g * .88 / .316 / M / this.heavy) / grip - 1.25, 0, 1);
      const slip = Math.max(wild, over * .6, this.nos && this.shot && want > grip * 1.05 ? .8 * clamp((42 - v0) / 12, 0, 1) : 0); this.slide += (slip - this.slide) * Math.min(1, dt / .08);
      // far more power than the tyres can hold: the car shakes, and with a good start the front wheels come up
      const load = clamp((want / grip - 1.35) / 2, 0, 1), hook = this.launch_ === 'perfect' ? 1 : this.launch_ === 'good' ? .8 : .3; rise = .2 * load * (this.gear > 1 ? .6 : hook) * clamp(1 - v0 / 34, 0, 1) * (.45 + .55 * this.heat); this.tremble = Math.max(this.tremble, load * clamp(1.15 - v0 / 60, .12, 1));
      if (this.heavy !== 1) a = want - air; else a += pull * (this.dens - 1); // cold air gives more power, hot air less
      if (a + air > (this.shot ? 8.4 : 7) - .2 || want > grip) a = Math.min(want, grip * (1 - .3 * this.slide)) - air;
      if (this.launch_ === 'spin' && early) a = Math.min(a, grip * (1 - .5 * early));
      if (early && this.lag) a *= 1 - .42 * this.lag * early; // a turbo with no pressure yet: the car leaves softly
      if (this.launch_ === 'slow' && early) a *= 1 - .55 * early; else if (this.launch_ === 'good' && early) a *= 1 - .1 * early;
    } else this.slide *= Math.exp(-dt / .1);
    // soft ground and a slope hold the car back. A weak engine still creeps up
    if (this.climb || this.mud) { a -= this.climb + this.mud * (1 + v0 / 40); if (v0 < 6 && this.on && this.thr > .5) a = Math.max(a, .9); }
    this.v = Math.max(0, v0 + a * dt); if (this.finish && this.v > 0) this.v = Math.max(0, this.v - 5 * dt);
    // the front of the car is a weight on a spring: it rises, falls at each gear change, and bounces when it lands
    this.noseV += (55 * (rise - this.nose) - 7 * this.noseV - (rise ? 0 : 1.2)) * dt; this.nose += this.noseV * dt; if (this.nose < 0) { this.nose = 0; if (this.noseV < -.12) this.thump = clamp(-this.noseV * 1.6, 0, 1); this.noseV *= -.3; }
    // too long on the rev limiter breaks the engine, except in top gear
    if (this.cut && !this.finish && this.gear < this.ratios().length && !this.c.auto) { this.over_ += dt; if (this.over_ > 2.6 * (this.perk.limit || 1)) { this.blown = true; this.bang(1.4, 'bangs'); this.msg({ stop: 1 }); } } else this.over_ = Math.max(0, this.over_ - dt * .5);
  }
  // distance and times. clock is 0 at the green light. Times run from the moment this car leaves
  time(clock, dt, length) {
    if (!this.gone) return; const was = this.d; this.d += this.v * dt;
    const mark = (at, name) => { if (was < at && this.d >= at) { this.times[name] = clock - this.t0 - (this.d - at) / Math.max(1, this.v); this.speeds[name] = this.v; } };
    for (const [n, at] of MARKS) if (at <= length + .01) mark(at, n);
    if (!this.finish && this.d >= length) { const over = (this.d - length) / Math.max(1, this.v); this.finish = clock - over; this.end = this.v; this.msg({ gas: 0, slider: 0, nos: 0 }); }
    if (!this.blown && this.v < 1 && this.finish) this.v = 0;
  }
  say() { return { d: this.d, v: this.v, gear: this.gear, rpm: this.rpm, red: this.c.red, gone: this.gone, react: this.t0, launch: this.launch_, slide: this.slide, heat: this.heat, times: this.times, speeds: this.speeds, blown: this.blown, hot: this.over_ / (this.perk.limit || 1), bn: this.bn || 0, ba: this.ba || 0, soot: this.c.diesel && this.on && !this.finish ? this.thr * (this.foot || this.gone ? 1 - .55 * clamp(this.boost / (.66 * (this.c.bar || .5)), 0, 1) : .5) : 0, finish: this.finish, end: this.end, bottle: this.bottle, shift: !!this.shift, grades: this.grades, zone: this.zone(), nosOn: !!(this.nos && this.shot), foot: this.foot, cam: this.vvt === 'lift' ? this.cam : 0, cut: this.cut, flut: !!(this.surge && this.surge.on || this.tutu && this.tutu.on), air: this.bov > .1 ? 1 : 0, press: this.air.n ? clamp(this.boost / (.66 * (this.c.bar || .5)), 0, 1) : 0, best: this.best(), lift: this.nose, shake: this.tremble, thump: this.thump }; }
}

class DragRace {
  constructor(fs) { this.fs = fs; this.me = new DragCar(fs); this.foe = new DragCar(fs); this.foe.bang = function (a) { this.bn = (this.bn || 0) + 1; this.ba = a; }; /* seen, but not heard */ this.phase = 'idle'; this.step = .5; this.clock = -9; this.length = 1320 * FT; this.vol = .6; this.ai = { react: .3, miss: .02, start: 0 }; }
  msg(m) {
    if (m.race) { const r = m.race; this.length = r.length; this.ai = r.ai; this.me.set(r.me); this.foe.set(r.foe); this.me.prepare({ key: r.key, tyres: r.tyres || 0, ground: r.surface || 1, dens: r.dens || 1, perk: r.perk || {}, heavy: r.heavy || 1, climb: r.climb || 0, mud: r.soft || 0 }); this.step = r.step || .5; this.horn = !!r.horn; this.foe.prepare({ heat: r.ai.heat, tyres: r.ai.tyres || 0, ground: r.foeSurface || r.surface || 1, dens: r.foeDens || 1, heavy: r.foeHeavy || 1, climb: r.climb || 0, mud: r.soft || 0 }); this.clock = -99; this.phase = 'warm'; this.burn = false; this.lit = 0; this.band = .5; this.t = 0; this.how = ''; this.n = 0; this.rest = false; return; }
    if (m.line) { this.phase = 'line'; this.clock = -(m.line); this.me.msg({ slider: 0 }); return; } // seconds until green
    if (m.burn != null) { this.burn = !!m.burn; return; }
    if (m.tone) { this.beep(m.tone); return; }
    if (m.warm != null) this.me.heat = m.warm;
    if (m.foot != null) { if (this.phase === 'line') this.me.boosting(m.foot); return; }
    // before the yellow lights nothing counts as a start. 'soft' (one button) never leaves before green
    if (m.leave) { if (this.phase !== 'line' || this.clock < -3 * this.step) return; if (m.leave === 'soft' && this.clock < 0) { if (this.clock < -.06) return; this.me.leave(0); } else this.me.leave(this.clock); if (this.me.t0 < 0) this.beep('red'); return; }
    if (m.up) { if (m.guard && (!this.me.zone() || this.me.rpm / this.me.c.red < this.me.zone() - .2)) return; const h = this.me.up(); if (h) { this.how = h; this.n++; } return; }
    if (m.down) { this.me.down(); return; }
    if (m.idle) { this.phase = 'idle'; this.notes = []; this.me.msg({ stop: 1 }); this.foe.msg({ stop: 1 }); this.me.gone = this.foe.gone = false; return; }
    if (m.gas != null && this.me.finish) return;
    this.me.msg(m);
  }
  tick(dt) {
    this.t += dt; const { me, foe, ai } = this; if (this.phase === 'idle') return;
    if (this.phase === 'warm') { // tyre warm-up: the band moves, and the tyres get hot while the revs are inside it
      this.band = .56 + .17 * Math.sin(this.t * 1.15) + .05 * Math.sin(this.t * 2.7); if (this.burn && Math.abs(me.rpm / me.c.red - this.band) < .085) me.heat = Math.min(1, me.heat + dt / 4.2 * (me.perk.warm || 1));
    }
    foe.slider = foe.gone ? foe.slider : clamp((foe.c.red * (foe.c.leave + ai.start) - foe.c.idle) / (foe.c.red * .995 - foe.c.idle), 0, 1);
    for (let i = 0; i < 4; i++) foe.physics(dt / 4); if (this.phase !== 'line') return; this.clock += dt;
    for (const [n, at] of [[1, -3], [2, -2], [3, -1], [4, 0]].map(x => [x[0], x[1] * this.step])) if (this.lit < n && this.clock >= at) { this.lit = n; if (!(me.gone && me.t0 < 0)) if (n < 4 || !this.horn) this.beep(n === 4 ? 'green' : this.horn ? 'step' : 'amber'); }
    if (!foe.gone && this.clock >= ai.react) foe.leave(this.clock);
    if (foe.gone && !foe.finish) { const z = foe.zone(); if (z && !foe.shift && foe.rpm / foe.c.red >= Math.min(.985, z + ai.miss * (foe.gear % 2 ? 1 : -1))) foe.up(); if (foe.c.nos !== 'off') foe.nos = foe.gear >= 3; }
    me.time(this.clock, dt, this.length); foe.time(this.clock, dt, this.length);
    // you are home and the rival is far behind: work out the rest of its run at once, so the slip has its time
    if (me.finish && !foe.finish && !foe.blown && !this.rest && this.clock - me.finish > 2) { this.rest = true; const keep = this.clock; for (let i = 0; i < 9000 && !foe.finish; i++) { const z = foe.zone(); if (z && !foe.shift && foe.rpm / foe.c.red >= Math.min(.985, z)) foe.up(); foe.physics(.004); this.clock += .004; foe.time(this.clock, .004, this.length); } this.clock = keep; }
  }
  // the sounds of the start lights: a relay clicks and a tone starts. Yellow is short and low, green is long and an octave higher, red is a rough buzz
  beep(kind) { const N = { count: [[392], .09, .3], step: [[330, 660], .16, .45], amber: [[523, 1046], .2, .5], green: [[1046, 1568, 2093], .75, .62], red: [[139, 147, 278], .7, .75], good: [[784, 1175], .28, .4] }[kind]; if (N) (this.notes ||= []).push({ f: N[0], T: N[1], a: N[2], t: 0, kind }); }
  bells(L, R) {
    const q = this.notes; if (!q || !q.length) return; const dt = 1 / this.fs, V = this.me.vol; for (let i = 0; i < L.length; i++) { let y = 0, duck = 0; for (const n of q) { const t = n.t += dt; if (t > n.T + .25) continue; const env = Math.min(1, t / .004) * (t < n.T ? 1 - .35 * t / n.T : .65 * Math.exp(-(t - n.T) / .05)); let v = 0; n.f.forEach((f, k) => { const p = Math.sin(6.28318 * f * t); v += (n.kind === 'red' ? Math.tanh(p * 4) : p + .18 * Math.sin(12.5664 * f * t)) / (1 + k * .9); }); v = v / 1.7 * env * n.a; if (n.kind !== 'count' && n.kind !== 'good' && t < .012) v += (Math.random() * 2 - 1) * .5 * Math.exp(-t / .003); y += v; duck = Math.max(duck, env); } this.dk = (this.dk || 0) + (duck - (this.dk || 0)) * .004; const g = 1 - .45 * this.dk; L[i] = Math.max(-1, Math.min(1, L[i] * g + y * V)); if (R) R[i] = Math.max(-1, Math.min(1, R[i] * g + y * V)); }
    this.notes = q.filter(n => n.t < n.T + .25);
  }
  process(L, R) {
    this.tick(L.length / this.fs); this.me.process(L, R);
    // tyres: a hiss that turns into a squeal, and the wind
    const s = this.phase === 'warm' && !this.burn ? 0 : this.phase === 'warm' ? clamp((this.me.rpm / this.me.c.red - .35) * 2, 0, 1) * .8 : this.me.slide, vol = this.me.vol * .5, wind = Math.min(1, this.me.v / 80) ** 2 * .16 * this.me.vol; let a = this.sa || 0, b = this.sb || 0, w = this.sw || 0; this.sl = (this.sl || 0) + (s - (this.sl || 0)) * .06;
    if (this.sl > .01 || wind > .001) for (let i = 0; i < L.length; i++) { const n = Math.random() * 2 - 1; a += .16 * (n - a - b); b += .16 * a; w += (n - w) * .07; const y = a * this.sl * vol + w * wind * 1.6; L[i] += y; if (R) R[i] += y; } this.sa = a; this.sb = b; this.sw = w; this.bells(L, R);
  }
  state() { return { ...this.me.state(), me: this.me.say(), foe: this.foe.say(), phase: this.phase, clock: this.clock, band: this.band, how: this.how, n: this.n }; }
}
G.DragRace = DragRace; G.DragCar = DragCar;
if (typeof registerProcessor === 'function') registerProcessor('drag-race', class extends AudioWorkletProcessor {
  constructor() { super(); this.s = new DragRace(sampleRate); this.k = 0; this.port.onmessage = e => { try { this.s.msg(e.data); } catch (x) { this.port.postMessage({ bad: String(x) }); } }; }
  process(_, o) { const [l, r] = o[0]; this.s.process(l, r); if (++this.k % 6 === 0 && this.s.me.c) this.port.postMessage(this.s.state()); return true; } });
})(globalThis);
