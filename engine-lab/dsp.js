// Engine sound, made from scratch. No recordings: every bang is worked out from the firing angles.
// Chain: firing pulse per cylinder -> header length -> bank pipe (delay line) -> crossover -> silencer -> listening place.
// Boost, gearbox and car run in the same loop, so what you hear and what the dials say always agree.
(function (G) {
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, TAU = Math.PI * 2;
class LP { constructor() { this.y = 0; this.k = 1; } f(hz, fs) { this.k = 1 - Math.exp(-TAU * Math.min(hz, fs * .45) / fs); return this; } p(x) { return this.y += this.k * (x - this.y); } }
class Peak { constructor() { this.a = this.b = this.c = this.d = 0; } set(f, q, fs) { const w = TAU * f / fs, al = Math.sin(w) / (2 * q), n = 1 + al; this.g = al / n; this.a1 = -2 * Math.cos(w) / n; this.a2 = (1 - al) / n; return this; }
  p(x) { const y = this.g * (x - this.b) - this.a1 * this.c - this.a2 * this.d; this.b = this.a; this.a = x; this.d = this.c; this.c = y; return y; } }
class Delay { constructor(n) { this.n = n; this.d = new Float32Array(n); this.i = 0; } put(x) { this.d[this.i] = x; this.i = (this.i + 1) % this.n; } get(k) { return this.d[(this.i - 1 - k + this.n * 2) % this.n]; } getF(k) { const i = Math.floor(k), a = this.get(i); return a + (this.get(i + 1) - a) * (k - i); } }
// real = the new sound model. c.real === false plays the earlier one, so the two can be compared by ear

// Boost layouts. th = share of the rev range where it wakes up, tau = spool time in seconds, hz = top whistle pitch
const AIR = {
  none: { n: 0 }, single: { n: 1, t: [{ th: .4, tau: .6, hz: 1900 }] }, twinscroll: { n: 1, t: [{ th: .31, tau: .42, hz: 2100 }] },
  vgt: { n: 1, t: [{ th: .2, tau: .34, hz: 1800, soft: .6 }] }, twin: { n: 2, t: [{ th: .3, tau: .32, hz: 2500 }, { th: .3, tau: .34, hz: 2580 }] },
  sequential: { n: 2, seq: 1, t: [{ th: .17, tau: .2, hz: 2900 }, { th: .4, tau: .45, hz: 1700 }] },
  // two turbos of equal size: one works alone, then the other joins and both run (Supra, RX-7)
  twinseq: { n: 2, seq: 1, add: 1, t: [{ th: .2, tau: .24, hz: 2450 }, { th: .3, tau: .28, hz: 2530 }] },
  compound: { n: 2, comp: 1, t: [{ th: .2, tau: .28, hz: 2700 }, { th: .42, tau: .95, hz: 1250 }] },
  // four turbos in two pairs of equal size. Each entry here stands for one pair. quad: all four from the start. quadseq: one pair always runs, the other joins later
  quad: { n: 2, four: 1, t: [{ th: .29, tau: .42, hz: 2250 }, { th: .29, tau: .44, hz: 2330 }] },
  quadseq: { n: 2, four: 1, seq: 1, add: 1, t: [{ th: .2, tau: .3, hz: 2150 }, { th: .3, tau: .3, hz: 2230 }] },
  sc: { n: 0, sc: 1 }, twincharge: { n: 1, sc: 1, hand: 1, t: [{ th: .38, tau: .5, hz: 2000 }] } };
// turbo too big for the engine: how much air the engine takes at no revs. The lower, the wider the rev range that surges
const SURGE = { mild: .17, bad: .08 };
// lag above 1 = a bigger turbo: it wakes up later and spools slower
const airOf = c => { const A = AIR[c.air] || AIR.none, k = (c.lag || 1) * (SURGE[c.surge] ? .82 : 1); return k === 1 || !A.t ? A : { ...A, t: A.t.map(t => ({ ...t, th: t.th * k, tau: t.tau * k * 1.15, hz: t.hz / k })) }; };
// The turbo sucking air in. Measured compressors make mostly broadband rush, not a note: it starts near 4 kHz and reaches
// about 6 kHz at 80,000 rpm and 13 kHz at 140,000 rpm. Below that is the breath of the filter and intake pipe. The wheel's own
// note (once per turn) is quiet and wavers. An airbox takes off the top and most of the level.
class Suck {
  constructor(fs, k) { this.fs = fs; this.k = 11 + k * 97; this.ph = this.slow = this.gust = 0; this.lv = [0, 0, 0]; const L = () => new LP(); this.a = L(); this.g1 = L().f(5, fs); this.g2 = L().f(38, fs); this.h1 = L().f(3700, fs); this.h2 = L().f(3700, fs); this.t1 = L(); this.t2 = L(); this.box = L(); this.p1 = new Peak(); this.p2 = new Peak(); this.p3 = new Peak(); this.nt = new Peak(); }
  set(hz, sp, flow, thr, open) { const fs = this.fs, top = 150 * Math.pow(hz / 1900, .8), kr = top * (.16 + .84 * Math.pow(sp, .75)), up = clamp(6000 + (kr - 80) * 117, 3900, 14000), f = kr * 1000 / 60, s = kr / 150; // kr = wheel speed in thousands of rpm
    this.f = f; this.a.f(1500 + 1900 * flow, fs); this.p1.set(330 + 60 * flow, 1.5, fs); this.p2.set(930 + 170 * flow, 1.7, fs); this.p3.set(1650 + 500 * flow, 1.4, fs); this.nt.set(Math.min(f, fs * .4), 9, fs); this.t1.f(up, fs); this.t2.f(up, fs); this.box.f(open ? 16000 : 1100, fs);
    const g = open ? 1 : .5; this.lv = [g * .62 * Math.pow(flow, 1.25), g * 1.05 * s * s * (.35 + .65 * thr) * (1.15 - .5 * flow), g * (.3 + .7 * thr) * sp]; }
  next(whine) { this.k = (this.k * 1664525 + 1013904223) >>> 0; const n = this.k / 2147483648 - 1, fs = this.fs, gust = 1 + 9 * this.g1.p(n) + 2.2 * this.g2.p(n);
    const air = this.a.p(n), breath = this.p1.p(air) * 1.5 + this.p2.p(air) * 1.25 + this.p3.p(air) + air * .18; let hi = n - this.h1.p(n); hi -= this.h2.p(hi); hi = this.t2.p(this.t1.p(hi));
    this.ph = (this.ph + this.f * (1 + .25 * this.g2.y) / fs) % 1; const note = (this.nt.p(n) * .24 + .011 * Math.sin(this.ph * TAU)) * whine;
    return this.box.p((breath * this.lv[0] + hi * this.lv[1] * .4) * Math.max(.3, gust) + note * this.lv[2]); }
}
// Staged turbos. Before the change-over a little exhaust spins the waiting turbo up while its air is let out through a relief
// valve: a soft, rising breath. Then the valves swing over. The pressure dips for a moment and the second wheel pulls its full
// gulp of air: a whoosh that opens up from low to high and settles. All of it is filtered noise. Times and levels are my own settings.
class Woosh {
  constructor(fs) { this.fs = fs; this.on = false; this.t = this.amt = this.wait = this.n = 0; this.a = new Peak(); this.b = new Peak(); this.c = new Peak(); this.v = new Peak(); this.top = new LP().f(7000, fs); this.gu = new LP().f(9, fs); this.tune(0, 0); }
  hit(amt, up) { this.on = true; this.t = 0; this.amt = amt; this.up = up; }
  tune(k, w) { const fs = this.fs; this.a.set(300 + 620 * k, .9, fs); this.b.set(760 + 1500 * k, 1, fs); this.c.set(1900 + 2900 * k, .9, fs); this.v.set(900 + 2100 * w, .8, fs); }
  next(nz, wait) { const fs = this.fs, t = this.t; this.wait += (wait - this.wait) * 14 / fs; const open = this.on ? 1 - Math.exp(-t / .16) : 0;
    if (!(this.n++ & 31)) this.tune(this.up ? open : 1 - open, this.wait);
    const n = this.top.p(nz), gust = 1 + 5 * this.gu.p(nz); let out = this.v.p(n) * this.wait * .3;
    if (this.on) { const env = (1 - Math.exp(-t / .07)) * (Math.exp(-t / .34) + .22 * Math.exp(-t / 1.1)); out += (this.a.p(n) * 1.5 + this.b.p(n) * 1.3 + this.c.p(n) * (.35 + .5 * open)) * env * this.amt * Math.max(.4, gust); this.t += 1 / fs; if (t > 3.5) this.on = false; }
    return out; }
}
// Fuel lighting in the hot exhaust. Every pop is built fresh, so no two are the same: its kind, size, pitch, length and place.
// snap = tiny lean crack, pop = short and round, bang = a hard pressure front with a tail, gurgle = soft and low. Mixes are my own settings.
const POPS = { burble: { gurgle: 6, pop: 3.4, snap: .6 }, crackle: { snap: 7, pop: 2.6, bang: .4 }, bangs: { pop: 3.4, snap: 3, bang: 3, gurgle: .6 }, hard: { bang: 6, pop: 3, snap: 1 } };
const KIND = { // length ms, pitch Hz, sharpness Q, attack ms, noise level, pressure front
  snap: [1.2, 4, 1900, 5600, .7, 1.8, .05, .2, 2.6, .8], pop: [4, 11, 420, 1300, .7, 2.2, .1, .8, 1.6, .9], bang: [14, 42, 150, 420, .6, 1.4, .1, .4, 2.1, 2.4], gurgle: [22, 55, 95, 250, .8, 2, 3, 9, 1.5, .3] };
class Pops {
  constructor(fs) { this.fs = fs; this.v = Array.from({ length: 12 }, () => ({ on: false, p: new Peak(), q: new Peak() })); this.o = [0, 0]; this.live = 0; }
  add(a, style, wait = 0, bias = 0) { const M = POPS[style] || POPS.hard, R = Math.random, ks = Object.keys(M); let s = 0; for (const k of ks) s += M[k]; let r = R() * s, kind = ks[0]; for (const k of ks) { r -= M[k]; if (r <= 0) { kind = k; break; } }
    const K = KIND[kind], mix = (i, u = R()) => K[i] * Math.pow(K[i + 1] / K[i], u), v = this.v.find(x => !x.on) || this.v[0], f = mix(2, clamp(R() + bias, 0, 1)), fs = this.fs;
    v.on = true; v.t = -wait; v.len = mix(0) / 1000; v.att = mix(6) / 1000; v.n = K[8]; v.hit = K[9] * (.5 + R()); v.sg = R() < .5 ? 1 : -.75; v.a = a * (.45 + 1.1 * R() * R() + .25 * R()); v.p.set(f, mix(4), fs); v.q.set(Math.min(f * (1.9 + 1.6 * R()), fs * .4), 1.2, fs); v.w = .3 + .7 * R(); v.side = R(); this.live++; return v.a; }
  next(nz) { let a = 0, b = 0, n = 0; for (const v of this.v) { if (!v.on) continue; n++; const t = v.t; v.t += 1 / this.fs; if (t < 0) continue;
      const e = (1 - Math.exp(-t / v.att)) * Math.exp(-t / v.len), front = (1 - t / (v.len * .5)) * Math.exp(-t / (v.len * .28)) * (1 - Math.exp(-t / Math.min(v.att, .0004))), y = ((v.p.p(nz) + v.w * v.q.p(nz)) * e * v.n * 2 + front * v.hit * v.sg) * v.a;
      a += y * (1 - .6 * v.side); b += y * (.4 + .6 * v.side); if (t > v.len * 8) v.on = false; }
    this.live = n; this.o[0] = a; this.o[1] = b; }
}
// A silencer box. An expansion chamber reflects sound at both ends, so it lets some notes through and holds others back.
// Glass wool soaks up high notes. A tuned side box (resonator) takes out one droning note. Sizes in metres are typical values of my own.
const CANS = { none: {}, reson: { notch: [125, .9, .85], wool: [3600, .6] }, glass: { wool: [2200, .5], ring: [230, .45, .7] }, glassb: { wool: [1300, .6], wool2: [2600, .5], ring: [230, .4, 1.7] }, cherry: { ring: [1150, 2.2, 1.5], ring2: [2700, 2, 1.6] },
  chamber: { rooms: [[.34, .66], [.23, .6]], ring: [135, 1, 1.1] }, turbo: { rooms: [[.46, .6], [.12, .5]], wool: [600, .85] }, baffle: { rooms: [[.4, .68], [.27, .62], [.17, .55]], wool: [800, .8] } };
class Can {
  constructor(fs) { this.fs = fs; this.w = new LP(); this.w2 = new LP(); this.r = new Peak(); this.k = new Peak(); this.r2 = new Peak(); this.rooms = []; this.C = {}; }
  set(type) { if (this.type === type) return; this.type = type; const C = this.C = CANS[type] || {}, fs = this.fs; this.rooms = (C.rooms || []).map(([m, r]) => { const n = Math.max(2, Math.round(m / 520 * fs)); return { n, r2: r * r, x: new Delay(n + 2), y: new Delay(2 * n + 2) }; }); if (C.wool) this.w.f(C.wool[0], fs); if (C.wool2) this.w2.f(C.wool2[0], fs); if (C.ring) this.r.set(C.ring[0], C.ring[1], fs); if (C.ring2) this.r2.set(C.ring2[0], C.ring2[1], fs); if (C.notch) this.k.set(C.notch[0], C.notch[1], fs); }
  p(x) { const C = this.C; if (C.notch) x -= C.notch[2] * this.k.p(x);
    for (const q of this.rooms) { const y = (1 - q.r2) * q.x.get(q.n - 1) + q.r2 * q.y.get(2 * q.n - 1); q.x.put(x); q.y.put(y); x = y; }
    if (C.wool) x += C.wool[1] * (this.w.p(x) - x); if (C.wool2) x += C.wool2[1] * (this.w2.p(x) - x); if (C.ring) { const y = x; x += C.ring[2] * this.r.p(y); if (C.ring2) x += C.ring2[2] * this.r2.p(y); } return x; }
}
// Straight-cut gears. Each pair of teeth meets across its whole width at once, so every tooth is a small knock. The knocks blend into a note:
// teeth on the gear x turns a second. Two pairs sing together: the gear you are in (its pitch jumps at each shift) and the final drive, which
// follows the road speed. Side notes one shaft turn apart make it rough, load makes it louder, and the casing rings at its own pitches.
// Tooth counts, levels and casing pitches are typical values of my own.
class Gears {
  constructor(fs) { this.fs = fs; this.p = [0, 0, 0, 0]; this.f = [0, 0, 0, 0]; this.lv = [0, 0]; this.ld = 0; this.c = [new Peak().set(1150, 2.2, fs), new Peak().set(2350, 2.6, fs), new Peak().set(3900, 2.4, fs)]; this.k = [new Peak().set(820, 7, fs), new Peak().set(1730, 9, fs), new Peak().set(3150, 8, fs)]; this.th = new Peak().set(140, 1.2, fs); this.hit = 0; this.next2 = -1; this.rat = 0; this.ch = 0; }
  // rpm = engine, G = overall ratio, load = -1 to 1 (below 0 the car pushes the engine)
  set(rpm, out, G, load, x) { const i = Math.max(1.02, G / 3.9), z = 48 / (1 + i), a = Math.max(0, out); this.f = [rpm / 60 * z, a / 60 * 13, rpm / 60, a / 60]; const L = .3 + .7 * Math.abs(load); this.lv = [L * Math.min(1, x * 1.35) * (load < 0 ? .75 : 1), L * Math.min(1, a / 3500)]; this.ld = load; }
  clack(a) { this.hit = a; this.next2 = .034; this.amp = a; }
  next(nz, slack) { const fs = this.fs, p = this.p, f = this.f, S = Math.sin; for (let i = 0; i < 4; i++) p[i] = (p[i] + f[i] / fs) % 1; let y = 0;
    for (let k = 0; k < 2; k++) { const lv = this.lv[k]; if (lv < .004) continue; const s = p[2 + k] * TAU, t = p[k] * TAU + .55 * S(s) + .2 * S(2 * s + 1), am = 1 + .32 * S(s + .7) + .14 * S(3 * s), hi = clamp(1 - f[k] * 2 / (fs * .4), 0, 1), back = this.ld < 0 ? 1.5 : 1;
      y += lv * am * (k ? .8 : 1) * (S(t) + .42 * back * hi * S(2 * t + .6) + .2 * back * hi * hi * S(3 * t + 1.1) + .16 * nz); }
    let o = y * .42 + this.c[0].p(y) * .75 + this.c[1].p(y) * .8 + this.c[2].p(y) * .5;
    // with no load the teeth float in their gaps and chatter
    if (slack > 0) { if (Math.random() < slack * 55 / fs) this.rat = .25 + .5 * Math.random(); } 
    if (this.next2 > 0 && (this.next2 -= 1 / fs) <= 0) this.hit = this.amp * (.75 + .4 * Math.random()); // the dogs let go, then the next set slams home
    const e = this.hit + this.rat * .55; if (e > .002 || this.ring > .002) { const n = nz * e; o += (this.k[0].p(n) * 1.5 + this.k[1].p(n) * 1.8 + this.k[2].p(n) * 1.3) * 3.2 + this.th.p(nz * this.hit) * 4; this.hit *= 1 - 260 / fs; this.rat *= 1 - 520 / fs; this.ring = Math.max(e, (this.ring || 0) * (1 - 25 / fs)); }
    return o; }
}
// Turbo flutter is compressor surge, worked out live (the Greitzer model). The throttle shuts, pressure is trapped in the
// charge pipe, and the air breaks back through the wheel, refills and breaks back again until the wheel has run down.
// q = flow through the wheel (below 0 = backwards), p = trapped pressure, u = wheel speed, rate = natural beat of pipe and air
// The sounds a gearbox is known for. family() sorts every box into a kind.
// twin = dual clutch, robot = automated single clutch, truck = the same with air, auto = torque converter, drag = race automatic, cvt, stick = manual, race = sequential
const family = b => !b ? '' : b.cvt ? 'cvt' : b.gap ? (b.ms > 350 ? 'truck' : 'robot') : b.slip ? (b.whine ? 'drag' : 'auto') : b.lift ? 'stick' : b.whine ? 'race' : 'twin';
// Shift burp: the spark is cut or very late for a moment while the clutches swap. The charge burns in the exhaust in a few rough, deep beats.
// Those beats come through the pipe one by one, slowing a little, which makes a "brrp" and not one bang. Level, beat rate and pitch are my own settings
class Burp {
  constructor(fs) { this.fs = fs; this.on = false; this.a = new Peak().set(135, 1.6, fs); this.b = new Peak().set(290, 2.2, fs); this.c = new Peak().set(720, 1.4, fs); this.lo = new LP().f(1900, fs); this.puff = this.gas = 0; }
  hit(amp, len) { this.on = true; this.t = this.ph = 0; this.amp = amp; this.len = len; this.hz = 78 + 26 * Math.random(); this.lean = 1; this.puff = 1; this.gas = 1; }
  next(nz) { const fs = this.fs, t = this.t += 1 / fs, u = t / this.len; this.ph += this.hz * this.lean * (1 - .3 * Math.min(1, u)) / fs;
    if (this.ph >= 1 && u < 1) { this.ph -= 1; this.lean = .8 + .4 * Math.random(); this.puff = this.gas = .6 + .55 * Math.random(); }
    this.puff *= 1 - 210 / fs; this.gas *= 1 - 150 / fs; const env = Math.min(1, t / .004) * (u < 1 ? 1 - .45 * u : .55 * Math.exp(-(t - this.len) / .03));
    if (t > this.len + .25) this.on = false; const s = this.puff * .8 + this.lo.p(nz) * this.gas * 1.5; return (s * .5 + this.a.p(s) * 1.9 + this.b.p(s) * 1.5 + this.c.p(nz * this.gas) * .8) * env * this.amp; }
}
// The mechanical side: clunks, gate clicks, pump hum, air valves, chain whine
// the starter motor: a small gear turns the big ring gear on the flywheel. Its note follows the engine, so it dips each time a cylinder squeezes
const CRANKS = { hybrid: { rpm: 950, dur: .5, teeth: 0, lv: .25 }, small: { rpm: 330, dur: .5, teeth: 96, lv: .8 }, race: { rpm: 290, dur: .6, teeth: 118, lv: 1 }, car: { rpm: 235, dur: .75, teeth: 132, lv: 1 }, diesel: { rpm: 205, dur: .95, teeth: 129, lv: 1.15 }, truck: { rpm: 145, dur: 1.3, teeth: 113, lv: 1.35 }, giant: { rpm: 85, dur: 1.9, teeth: 150, lv: 1.3 } };
const crankOf = c => CRANKS[c.hybrid === 'full' ? 'hybrid' : c.litres > 16 ? 'giant' : c.diesel ? (c.litres > 5.5 ? 'truck' : 'diesel') : c.litres < .9 ? 'small' : c.red > 8800 ? 'race' : 'car'];
// Switching the engine off. The spark or the fuel stops, but the heavy parts keep turning. Every squeeze of air slows them more, until one squeeze is too strong.
// Then the engine rocks back and forth and stands still. Hot metal ticks as it cools.
// T = seconds from idle to standing still, C = the lowest speed that still gets over a squeeze, thud = how hard it shakes, hz = pitch of the shake, sway = rocks a second
const STOPS = { hybrid: { T: .5, C: 170, thud: .25, hz: 74, sway: 6 }, small: { T: .5, C: 210, thud: .4, hz: 96, sway: 7.5 }, race: { T: .55, C: 210, thud: .65, hz: 82, sway: 7 }, car: { T: .95, C: 185, thud: .6, hz: 70, sway: 5.4 }, diesel: { T: 1.05, C: 235, thud: 1.75, hz: 60, sway: 4.8 }, truck: { T: 1.7, C: 170, thud: 2, hz: 50, sway: 3.6 }, giant: { T: 2.7, C: 95, thud: 1.2, hz: 45, sway: 2.7 } };
class Rest {
  constructor(fs) { this.fs = fs; this.on = false; this.a = new Peak(); this.b = new Peak(); this.puff = new LP().f(420, fs); this.puff2 = new LP().f(90, fs); this.air = new Peak().set(2100, .6, fs); this.air2 = new LP().f(5200, fs); this.key = new Peak().set(1900, 2.5, fs); this.ping = [0, 1, 2].map(() => ({ y1: 0, y2: 0, c: 0, d: 0 })); this.low = this.low2 = this.gas = this.click = this.hiss = this.hissTo = this.heat = this.hum = this.humP = this.live = 0; }
  begin(K, c, rpm, n, heat) { const S = STOPS[K], few = Math.pow(4 / Math.max(1, n), .3); this.S = S; this.on = true; this.rock = -1; this.base = rpm; this.t = 0; this.C = Math.min(S.C * few * (c.kind === 'wankel' ? .45 : 1), c.idle * .5); this.thud = S.thud * clamp(few, .55, 1.3) * (c.kind === 'wankel' ? .3 : 1) * ({ soft: .7, medium: 1, hard: 1.2, solid: 1.35 }[c.mount] || 1); this.a.set(S.hz, 2.2, this.fs); this.b.set(S.hz * 2.7, 1.6, this.fs); this.click = K === 'hybrid' ? .1 : .22; this.beats = 0; this.last = 1; this.heat = heat; this.next1 = 1.1 + Math.random(); this.truck = K === 'truck' ? .55 : 0; this.hum = K === 'hybrid' ? 1 : 0; this.humP = 0; this.T = S.T * ({ heavy: 1.3, stock: 1, light: .75, race: .55 }[c.fly] || 1); this.live = 1; }
  end() { this.on = false; this.rock = -1; this.truck = 0; this.heat = 0; this.hissTo = 0; this.live = 0; }
  // the turning part, 1 step of dt. turn = where the crank is, from 0 to 1 between two squeezes. Gives back the revs
  step(dt, turn, idle, tell) { this.t += dt; const S = this.S;
    if (this.rock < 0) { this.base = Math.max(0, this.base - idle / this.T * (.5 + .75 * this.base / idle) * dt); const sq = .5 + .5 * Math.cos(TAU * turn), C = this.C, near = clamp((idle * .95 - this.base) / (idle * .95 - C), 0, 1);
      if (sq > .5 && this.last <= .5 && near > .05) { const k = near * this.thud; this.low = Math.max(this.low, .5 * k); this.gas = Math.max(this.gas, .5 * near); if (k > .25) tell(k * .6); } this.last = sq;
      if (this.base <= C) { this.rock = 0; this.beats = 0; return 0; } return Math.sqrt(Math.max(400, this.base * this.base - C * C * sq)); }
    if (this.rock < 1.2) { this.rock += dt; const at = this.beats / (2 * S.sway); if (this.beats < 4 && this.rock >= at) { const k = this.thud * [1, .62, .3, .13][this.beats]; this.low = Math.max(this.low, k); this.gas = Math.max(this.gas, .35 * k); if (k > .15) tell(Math.min(1, k)); this.beats++; }
      if (this.truck && this.rock > this.truck) { this.truck = 0; this.hissTo = 1; } return 0; }
    // cooling: quick ticks at first, then slower and slower. Only after the engine has worked
    this.heat *= Math.exp(-dt / 11); if (this.heat > .06) { this.next1 -= dt; if (this.next1 <= 0) { this.next1 = (.12 + .5 * Math.random() + (Math.random() < .3 ? .6 : 0)) / Math.sqrt(this.heat); const p = this.ping[Math.random() * 3 | 0], f = 2100 + 2500 * Math.random(), q = Math.exp(-1 / ((.006 + .012 * Math.random()) * this.fs)); p.c = 2 * q * Math.cos(TAU * f / this.fs); p.d = q * q; p.y1 += Math.sin(TAU * f / this.fs) * (.012 + .03 * Math.random()) * (.4 + .6 * this.heat); } }
    else if (!this.hissTo && this.hiss < .001) this.on = false; return 0; }
  next(nz, nz2) { const fs = this.fs; let o = 0; this.low2 += (this.low - this.low2) * 420 / fs; this.low *= 1 - 26 / fs; this.gas *= 1 - 17 / fs; this.click *= 1 - 420 / fs;
    const n = this.puff.p(nz); o += (this.a.p(nz * this.low2) * 5 + this.b.p(nz2 * this.low2) * 1.5) + (n - this.puff2.p(n)) * this.gas * .55 + this.key.p(nz2 * this.click) * 1.6;
    if (this.hissTo || this.hiss > .001) { this.hiss += (this.hissTo - this.hiss) * (this.hissTo ? 70 : 5) / fs; if (this.hiss > .9) this.hissTo = 0; o += (this.air.p(nz) * .5 + this.air2.p(nz2) * .1) * this.hiss * .55; }
    if (this.hum > .002) { this.hum *= 1 - 4.5 / fs; this.humP = (this.humP + (70 + 130 * this.hum) / fs) % 1; o += Math.sin(this.humP * TAU) * this.hum * .03; }
    for (const p of this.ping) if (p.y1 || p.y2) { const y = p.c * p.y1 - p.d * p.y2; p.y2 = p.y1; p.y1 = Math.abs(y) < 1e-7 ? 0 : y; o += y; } return o; }
}
class Starter {
  constructor(fs) { const P = (f, q) => new Peak().set(f, q, fs); this.fs = fs; this.a = P(760, .8); this.b = P(2300, .9); this.th = P(105, 1.5); this.ck = [P(1250, 5), P(2650, 6)]; this.p = [0, 0, 0]; this.lv = this.to = this.hz = this.low = this.click = this.ld = this.load = this.again = this.m = 0; this.free = false; }
  // two knocks: the magnet throws the small gear forward, then the teeth drop in
  clack(a) { this.low = a; this.click = a * .8; this.again = .038; this.amp = a; this.m = 0; this.free = false; }
  // the small gear has a one-way clutch. While a cylinder squeezes, the motor pushes hard. Just after, the engine runs ahead, so the motor spins free and its note rises until the teeth load up again
  turn(rpm, w, teeth, lv, dt) { if (rpm > this.m) { this.m = Math.min(rpm * 1.12, this.m + (w * 1.45 - this.m) * dt / .13); this.free = rpm > this.m * 1.01; if (this.free) this.m = Math.max(this.m, rpm * .86); } else { if (this.free) this.click = Math.max(this.click, .16); this.free = false; this.m = rpm; }
    this.hz = this.m / 60 * (teeth || 24); this.to = lv; this.load = this.free ? .25 : 1; }
  set(hz, to) { this.hz = hz; this.to = to; this.load = .2; this.m = 0; }
  next(nz, nz2) { const fs = this.fs, p = this.p; let o = 0; this.lv += (this.to - this.lv) * (this.to > this.lv ? 60 : 9) / fs; this.ld += (this.load - this.ld) * 70 / fs;
    if (this.again > 0 && (this.again -= 1 / fs) <= 0) { this.click = this.amp; this.low = Math.max(this.low, this.amp * .6); }
    if (this.low > .001) this.low *= 1 - 48 / fs; if (this.click > .001) this.click *= 1 - 260 / fs; o += this.th.p(nz * this.low) * 4.5; const c = nz2 * this.click; o += (this.ck[0].p(c) * 1.5 + this.ck[1].p(c)) * 2.2;
    if (!this.to) this.hz *= 1 - 3.5 / fs; // switched off: the motor runs down
    if (this.lv > .002) { // teeth meeting, the motor's own whirr, and rough brush noise that comes and goes with each tooth. Under load it growls and gets brighter: rur, rur, rur
      p[0] = (p[0] + this.hz / fs) % 1; p[1] = (p[1] + this.hz * 1.37 / fs) % 1; p[2] = (p[2] + this.hz / 10 / fs) % 1; const t = p[0] * TAU, m = p[1] * TAU, s = Math.sin(t), L = this.ld, gate = .35 + .65 * Math.max(0, s), rough = 1 + .38 * L * Math.sin(p[2] * TAU) + .14 * L * Math.sin(2 * p[2] * TAU + 1);
      o += this.lv * (.42 + .58 * L) * rough * (.19 * s + .19 * L * Math.sin(2 * t + .6) + .13 * L * Math.sin(3 * t + 1.9) + .07 * L * Math.sin(4 * t + .3) + .08 * Math.sin(m + .7 * s) + (this.a.p(nz) * .8 + this.b.p(nz2) * .4 * L) * gate); }
    return o; }
}
// Superchargers. All are driven by the crank, so every note follows the revs exactly.
// Roots: two rotors with three lobes, about 2.1 turns for each crank turn. Each pocket opens suddenly to the pressure side and air rushes back in: six sharp puffs a turn.
// Screw: the air is squeezed inside first. Three lobes drive five, 2.36 turns for each crank turn. Harder edge, more overtones, a scream.
// Centrifugal: a fast wheel like a turbo's, about nine turns for each crank turn. Mostly rushing air and a whistle.
class Blower {
  constructor(fs) { const P = (f, q) => new Peak().set(f, q, fs); this.fs = fs; this.p = [0, 0, 0, 0]; this.lv = this.to = this.hz = this.push = this.ps = this.f1 = 0; this.n1 = P(1500, .7); this.n2 = P(4200, .7); this.a = new Float32Array(9); this.lp = new LP().f(5000, fs); this.type = 'roots'; }
  set(type, rpm, ratio, load, x, on, fire, tone = 1) { this.type = type; const r = rpm / 60, cen = type === 'centrifugal'; this.turn = r * (ratio || (cen ? 9 : type === 'screw' ? 2.36 : 2.1)) * tone; /* tone below 1 = a deeper note, for one car */ this.lobes = cen ? 1 : type === 'screw' ? 3 : 6; this.hz = this.turn * this.lobes; this.f1 = fire; this.push = load;
    // gas closed: the bypass lets the air go round in a circle, so it is nearly silent. Then it grows with speed and pressure
    this.to = on * (.1 + .9 * load) * Math.pow(Math.min(1.05, cen || !ratio ? x : x * ratio / 2.1), cen ? 1.7 : 1.1); // geared higher = louder at the same revs
    const top = this.fs * .4, tilt = type === 'screw' ? 1.05 : 1.45; for (let k = 1; k < 9; k++) this.a[k] = Math.pow(k, -(tilt + .9 * (1 - load))) * clamp((top - k * this.hz) / 1500, 0, 1) * (type === 'screw' && k === 2 ? 1.5 : 1);
    this.n1.set(clamp(cen ? 900 + 2200 * x : 500 + 1.4 * this.hz, 300, 6000), .7, this.fs); this.n2.set(clamp(cen ? 2600 + 4200 * x : 2.6 * this.hz + 900, 800, Math.min(9000, this.fs * .4)), .8, this.fs); }
  next(nz, nz2) { const fs = this.fs, p = this.p, S = Math.sin; this.lv += (this.to - this.lv) * 30 / fs; this.ps += (this.push - this.ps) * 30 / fs; const L = this.ps;
    p[0] = (p[0] + this.hz / fs) % 1; p[1] = (p[1] + this.turn / fs) % 1; p[2] = (p[2] + this.f1 / fs) % 1; const rot = p[1] * TAU, kick = S(p[2] * TAU); // the crank speeds up a touch at each firing, and the belt passes that on
    if (this.type === 'centrifugal') { p[3] = (p[3] + this.turn * 6 / fs) % 1; const f = this.turn * 6, hi = clamp((fs * .4 - f) / 2000, 0, 1) * (f > 9000 ? 9000 / f : 1); return this.lv * ((this.n1.p(nz) * .5 + this.n2.p(nz2) * .55) * (.5 + .5 * L) + .1 * hi * S(p[3] * TAU + .25 * S(rot) + .12 * kick) + .07 * S(rot + .1 * kick) + .03 * S(2 * rot)); }
    // no two lobes are quite the same, so the note has a grain that repeats once a turn
    const t = p[0] * TAU + .16 * S(rot + .4) + .09 * S(2 * rot + 1.3) + (.1 + .12 * L) * kick, am = 1 + .16 * S(rot) + .09 * S(2 * rot + .8) + .1 * L * kick; let y = 0; for (let k = 1; k < 9; k++) if (this.a[k] > .002) y += this.a[k] * S(k * t + k * k * .55);
    const puff = Math.pow(.5 + .5 * S(t), 3); return this.lv * am * (y * .3 + (this.n1.p(nz) * .5 + this.n2.p(nz2) * .3) * (.12 + (this.type === 'screw' ? .5 : .8) * L * puff)); }
}
class Works {
  constructor(fs) { const P = (f, q) => new Peak().set(f, q, fs); this.fs = fs; this.th = P(92, 1.6); this.kn = [P(640, 5), P(1480, 7), P(2900, 7)]; this.air = [P(3300, .8), P(6100, .9)]; this.low = this.click = this.hiss = this.psst = this.pump = this.pumpTo = this.hum = this.humTo = this.wait = this.wait2 = this.hz = this.hz2 = 0; this.p = [0, 0, 0]; this.end = 0; }
  // clunk = low thump, click = metal, wait = time until the second one (gear out, then gear in)
  clunk(low, click, wait = 0) { this.low = Math.max(this.low, low); this.click = click; if (wait) { this.wait = wait; this.again = [low * 1.25, click * 1.2]; } }
  puff(a, wait) { this.hiss = a; this.hs = 1; this.wait2 = wait; this.ag2 = a * .8; }
  shift(kind, up, load) { if (kind !== 'stick') return; /* boxes that shift by themselves make no noise of their own, only the burp in the exhaust */ const k = .55 + .45 * load; if (kind === 'stick') this.clunk(.25, .55, .15); else if (kind === 'robot') { this.clunk(1.1 * k, .5, .11); this.pumpTo = 1; this.end = 1.1; } else if (kind === 'truck') { this.clunk(1.2 * k, .45, .24); this.puff(1, .2); }
    else if (kind === 'auto') this.clunk((up ? .65 : .4) * k, 0); else if (kind === 'drag') this.clunk(1.2 * k, .5); }
  engage(kind) { if (kind !== 'stick') return; if (kind === 'auto' || kind === 'drag') this.clunk(.8, .12); else if (kind === 'cvt') this.clunk(.45, .08); else if (kind === 'robot') { this.clunk(.7, .6); this.pumpTo = 1; this.end = .9; } else if (kind === 'truck') { this.clunk(.8, .5); this.puff(.8, 0); } else if (kind === 'stick') this.clunk(.15, .7); }
  // hum = steady whine: hz and hz2 with one level
  set(hz, hz2, lv) { this.hz = hz; this.hz2 = hz2; this.humTo = lv; }
  next(nz, nz2) { const fs = this.fs, p = this.p, S = Math.sin; let o = 0;
    if (this.wait > 0 && (this.wait -= 1 / fs) <= 0) { this.low = this.again[0]; this.click = this.again[1]; }
    if (this.wait2 > 0 && (this.wait2 -= 1 / fs) <= 0) this.hiss = this.ag2;
    if (this.low > .001) { this.low *= 1 - 55 / fs; } o += this.th.p(nz * this.low) * 5.5;
    if (this.click > .001) this.click *= 1 - 330 / fs; const c = nz2 * this.click; o += (this.kn[0].p(c) * 1.5 + this.kn[1].p(c) * 1.6 + this.kn[2].p(c)) * 2.4;
    if (this.hiss > .001 || this.psst > .001) { this.psst += (this.hiss - this.psst) * 400 / fs; this.hiss *= 1 - 15 / fs; o += (this.air[0].p(nz) * .9 + this.air[1].p(nz2)) * this.psst * 1.1; }
    if (this.end > 0 && (this.end -= 1 / fs) <= 0) this.pumpTo = 0; this.pump += (this.pumpTo - this.pump) * 14 / fs;
    if (this.pump > .003) { const f = 245 + 55 * this.pump; p[2] = (p[2] + f / fs) % 1; const t = p[2] * TAU; o += this.pump * (.2 * S(t) + .16 * S(2 * t + .4) + .1 * S(3 * t + 1) + .07 * S(5 * t) + .05 * nz) * (1 + .25 * S(t / 1 * 1)); }
    this.hum += (this.humTo - this.hum) * 10 / fs;
    if (this.hum > .003) { for (let i = 0; i < 2; i++) p[i] = (p[i] + (i ? this.hz2 : this.hz) / fs) % 1; const a = p[0] * TAU, b = p[1] * TAU; o += this.hum * (.3 * S(a) + .1 * S(2 * a + .5) + .2 * S(b + .3 * S(a))); }
    return o; }
}
class Surge {
  constructor(fs) { this.fs = fs; this.on = false; this.k = 7; this.q = this.p = this.u = this.ph = 0; this.lo = new LP().f(240, fs); this.lo2 = new LP().f(240, fs); this.hp = new LP().f(45, fs); this.air = new LP().f(5200, fs); this.b1 = new Peak(); this.b2 = new Peak(); this.b3 = new Peak(); this.b1.set(520, 1.1, fs); this.b2.set(1350, .9, fs); this.b3.set(3100, .8, fs); }
  hit(boost, hz) { this.on = true; this.u = 1; this.q = .42; this.p = .62; this.amt = Math.min(1.25, .35 + .65 * boost); this.hz = hz; this.rate = 17 * Math.pow(hz / 1900, .55); this.lean = 1; this.t = 0; this.fade = 1; }
  next(nz, thr) { const fs = this.fs, W = .25, H = .2, B = 1.25, w0 = TAU * this.rate, u = this.u, x = this.q / Math.max(u, .2) / W - 1; this.t += 1 / fs;
    const head = u * u * (.3 + H * (1 + 1.5 * x - .5 * x * x * x)), was = this.q; // what the wheel can hold at this flow
    this.q = clamp(this.q + B * w0 * (head - this.p) / fs, -.6, .9); this.p = Math.max(0, this.p + w0 / B * (this.q - (.05 + .9 * thr) * Math.sqrt(this.p)) * this.lean / fs);
    if (was >= 0 && this.q < 0) { this.beat = this.fade > .02 ? Math.min(1, this.amt) * (.25 + .75 * u) : 0; this.k = (this.k * 1664525 + 1013904223) >>> 0; this.lean = .93 + .14 * this.k / 4294967296; } // no two beats are quite the same
    const back = Math.max(0, -this.q), fwd = Math.max(0, this.q); this.u -= u * (1.05 + 2.6 * back) / fs; if (thr > .12) this.fade *= 1 - 25 / fs;
    if (this.u < .3) this.fade *= 1 - 14 / fs; if (this.fade < .004 || this.t > 2.5) this.on = false;
    // the sound: rushing air (loudest while it blows backwards), the thump of the flow turning round, and the wheel's whistle dipping with it
    const jet = 5.2 * Math.pow(back, 1.4) + .5 * fwd * fwd, push = (this.q - was) * fs / w0, n = this.air.p(nz), chuff = (this.b1.p(n) * 1.5 + this.b2.p(n) * 1.15 + this.b3.p(n) * (.35 + 1.1 * back)) * jet;
    let th = this.lo2.p(this.lo.p(push)); th -= this.hp.p(th); this.ph = (this.ph + this.hz * u * (1 + .1 * this.q) / fs) % 1; const tone = Math.sin(this.ph * TAU) * .05 * (fwd + 1.6 * back);
    return (chuff + th * .5 + tone) * this.amt * this.fade * (.35 + .65 * u); }
  // surge with the foot down: the same loop, but the wheel is still being driven and the engine is the way out for the air.
  // Too little engine flow for the pressure (leak below about 0.6) and it breaks down into barks; enough flow and it settles by itself.
  load(nz, leak, u, level, hz) { const fs = this.fs, W = .25, H = .2, B = 1.45, w0 = TAU * 11.5 * Math.pow(hz / 1900, .5) * (this.lean || 1); if (!(this.p > .02)) { this.p = .62 * u * u; this.q = .5 * u; this.lvl = 0; }
    const x = this.q / u / W - 1, was = this.q, head = u * u * (.3 + H * (1 + 1.5 * x - .5 * x * x * x));
    this.q = clamp(this.q + (B * w0 * (head - this.p) + nz * .6) / fs, -.6, .9); this.p = Math.max(.03, this.p + w0 / B * (this.q - leak * Math.sqrt(this.p)) / fs);
    if (was >= 0 && this.q < 0) { this.k = (this.k * 1664525 + 1013904223) >>> 0; this.lean = .9 + .2 * this.k / 4294967296; }
    this.lvl += (level - this.lvl) * 12 / fs; this.rip = clamp(this.p / (.66 * u * u), .3, 1.2); const back = Math.max(0, -this.q), push = (this.q - was) * fs / w0, n = this.air.p(nz);
    const bark = (this.b1.p(n) * 2.3 + this.b2.p(n) * 1.5 + this.b3.p(n) * (.2 + .7 * back)) * 5.4 * Math.pow(back, 1.3); let th = this.lo2.p(this.lo.p(push)); th -= this.hp.p(th); return (bark + th * .8) * this.lvl; }
  rest() { this.p = this.q = 0; this.rip = 1; }
}
// ms, cut and crack are my own settings for the feel. Ratios are overall, first gear to top, times final drive.
const BOX = {
  neutral: null,
  hpat: { g: [13.4, 7.9, 5.35, 4.05, 3.2, 2.65], ms: 430, lift: 1, crack: 0, nm: 400, ui: 'gate' },
  seq: { g: [11.6, 8.3, 6.4, 5.1, 4.2, 3.6], ms: 60, crack: 1, whine: 1, nm: 700, ui: 'lever' },
  multi: { g: [10.2, 7.1, 5.0, 3.6], ms: 40, crack: 1.3, whine: 1, nm: 3000, ui: 'multi' },
  smg: { g: [13.2, 8.2, 5.9, 4.5, 3.6, 3.0], ms: 260, gap: 1, crack: .45, nm: 550, ui: 'paddle' },
  dq200: { g: [16.71, 10.09, 6.79, 5.03, 3.79, 3.09, 2.57], ms: 230, crack: .35, nm: 250, ui: 'paddle' },
  dq250: { g: [14.26, 8.44, 5.35, 3.71, 2.78, 2.30], ms: 170, crack: .8, nm: 350, ui: 'paddle' },
  dq381: { g: [16.36, 10.08, 6.48, 4.45, 3.39, 2.77, 2.33], ms: 155, crack: .75, nm: 420, ui: 'paddle' },
  dq500: { g: [14.46, 8.71, 5.79, 4.15, 3.20, 2.63, 2.19], ms: 140, crack: 1, nm: 600, ui: 'paddle' },
  // the ratios below are typical values of my own, not one maker's data
  man4: { g: [9.4, 7.0, 5.45, 3.73], ms: 470, lift: 1, crack: 0, nm: 600, ui: 'gate' },
  man6c: { g: [14.18, 8.72, 6.20, 4.43, 3.47, 2.95], ms: 400, lift: 1, crack: 0, nm: 450, ui: 'gate' },
  man6s: { g: [15.61, 9.22, 6.09, 4.59, 3.85, 3.36], ms: 400, lift: 1, crack: 0, nm: 450, ui: 'gate' },
  man5a: { g: [13.83, 8.23, 5.65, 4.24, 3.04], ms: 430, lift: 1, crack: 0, nm: 300, ui: 'gate' },
  man5lo: { g: [22.0, 13.1, 9.0, 6.75, 4.84], ms: 480, lift: 1, crack: 0, nm: 250, ui: 'gate' },
  dog5: { g: [12.1, 7.8, 5.75, 4.1, 3.25], ms: 380, lift: 1, crack: 0, nm: 300, ui: 'gate', dog: 1 },
  smg7: { g: [14.4, 9.6, 6.5, 5.0, 4.2, 3.6, 3.0], ms: 150, gap: 1, crack: .6, nm: 600, ui: 'paddle' },
  dct7: { g: [15.06, 9.24, 6.78, 5.29, 4.38, 3.79, 3.15], ms: 110, crack: .85, nm: 600, ui: 'paddle' },
  at5: { g: [11.58, 7.41, 4.81, 3.27, 2.73], ms: 320, slip: 1, crack: 0, nm: 450, ui: 'auto' },
  at6: { g: [13.14, 7.37, 4.79, 3.60, 2.73, 2.18], ms: 240, slip: 1, crack: 0, nm: 600, ui: 'auto' },
  at8s: { g: [15.75, 10.08, 6.75, 5.42, 4.14, 3.15, 2.59, 2.02], ms: 110, slip: 1, crack: .35, nm: 750, ui: 'auto' },
  cvt8: { g: [13.25], hi: 13.25, lo: 2.11, cvt: 1, ms: 150, crack: 0, nm: 400, ui: 'cvt', steps: [13.25, 8.9, 6.6, 5.1, 4.05, 3.3, 2.65, 2.11] },
  man5: { g: [13.9, 8.0, 5.4, 4.0, 3.2], ms: 430, lift: 1, crack: 0, nm: 250, ui: 'gate' },
  at4: { g: [10.2, 5.8, 3.7, 2.6], ms: 380, slip: 1, crack: 0, nm: 450, ui: 'auto' },
  at9: { g: [17.6, 10.9, 7.1, 5.3, 4.1, 3.2, 2.6, 2.2, 1.8], ms: 180, slip: 1, crack: 0, nm: 480, ui: 'auto' },
  pdk8: { g: [15.5, 10.2, 7.3, 5.6, 4.5, 3.7, 3.1, 2.6], ms: 90, crack: .8, nm: 800, ui: 'paddle' },
  lmdh: { g: [9.5, 7.3, 5.9, 4.9, 4.2, 3.6, 3.2], ms: 50, crack: 1, whine: 1, nm: 900, ui: 'paddle' },
  f1: { g: [12.5, 9.8, 8.0, 6.7, 5.7, 4.9, 4.3, 3.8], ms: 30, crack: 1, whine: 1, nm: 1000, ui: 'paddle' },
  bike: { g: [14.0, 10.0, 7.8, 6.4, 5.5, 4.9], ms: 60, crack: .9, whine: 1, nm: 200, ui: 'lever' },
  // strong ones. nm: man6x, dct7x, at8h and smg12 are published ratings, dct7h is the torque of the hypercar engine it is made for. The rest, and all ratios, are my own typical values
  man6x: { g: [9.9, 6.6, 4.85, 3.73, 2.98, 2.35], ms: 420, lift: 1, crack: 0, nm: 950, ui: 'gate' },
  man6z: { g: [10.6, 7.4, 5.6, 4.5, 3.73, 3.1], ms: 260, lift: 1, crack: 0, whine: 1, nm: 1600, ui: 'gate' },
  dct7x: { g: [14.6, 9.1, 6.3, 4.7, 3.7, 3.0, 2.5], ms: 100, crack: .9, nm: 900, ui: 'paddle' },
  dct7h: { g: [12.6, 8.2, 5.8, 4.5, 3.6, 3.0, 2.45], ms: 110, crack: 1, nm: 1600, ui: 'paddle' },
  at8h: { g: [13.66, 9.11, 6.09, 4.84, 3.74, 2.9, 2.44, 1.94], ms: 130, slip: 1, crack: .3, nm: 1000, ui: 'auto' },
  seqx: { g: [10.8, 7.9, 6.2, 5.0, 4.2, 3.6], ms: 55, crack: 1.1, whine: 1, nm: 1500, ui: 'lever' },
  at3d: { g: [10.2, 6.07, 4.1], ms: 80, slip: 1, crack: .8, whine: 1, nm: 3000, ui: 'auto' },
  at2d: { g: [7.2, 4.1], ms: 70, slip: 1, crack: .9, whine: 1, nm: 3500, ui: 'auto' },
  smg12: { g: [22, 17.2, 13.4, 10.5, 8.2, 6.4, 5.0, 3.9, 3.05, 2.4, 1.87, 1.46], ms: 380, gap: 1, crack: 0, nm: 2400, ui: 'paddle' },
  giant: { g: [9, 5.2, 3.3, 2.2], ms: 500, slip: 1, crack: 0, nm: 60000, ui: 'auto' },
  // ZF 8HP ratios with a 3.15 final drive
  tc: { g: [14.79, 9.86, 6.63, 5.25, 4.05, 3.15, 2.64, 2.10], ms: 200, slip: 1, crack: 0, nm: 700, ui: 'auto' },
  cvt: { g: [13.5], hi: 13.5, lo: 2.3, cvt: 1, ms: 170, crack: 0, nm: 250, ui: 'cvt', steps: [13.5, 8.6, 5.9, 4.4, 3.4, 2.75, 2.3] } };
// flywheel: how fast the revs rise (up), how much they are dragged down (drag), how long the throttle lingers
// after you lift (hang, seconds) and how lumpy the idle is (lump)
const FLY = { heavy: { up: .6, drag: .65, hang: .24, lump: .3 }, stock: { up: 1, drag: 1, hang: .06, lump: 1 }, light: { up: 1.55, drag: 1.35, hang: .03, lump: 2.2 }, race: { up: 2.4, drag: 1.8, hang: .015, lump: 4 } };
// engine mounts: how much engine shake reaches the body shell (body) and rattles the trim (rattle)
const MOUNT = { soft: { body: 0, rattle: 0 }, medium: { body: .16, rattle: 0 }, hard: { body: .65, rattle: .03 }, solid: { body: 1.5, rattle: .14 } };
// Three kinds of diesel. red and idle are shares of the petrol values, up = how fast it revs, thump = the push of each burn, knock = the clatter,
// size below 1 = a bigger, heavier block that rings lower. All my own settings
const DZ = { car: { red: .68, idle: 1, up: .5, fall: 1.2, thump: .85, knock: .62, size: 1, hunt: 3.6, wave: .024, early: .3, sharp: 1, ring: 1.5, spread: .12, top: 1250, jit: .06, gear: .5 },
  old: { red: .62, idle: 1, up: .45, fall: 1.15, thump: .85, knock: .95, size: 1.05, hunt: 2.8, wave: .028,  early: 0, sharp: .8, ring: 1.9, spread: .18, top: 1350, jit: .25, gear: 1 },
  truck: { red: .4, idle: .8, up: .4, fall: 1.15, thump: 1.15, knock: .8, size: .72, hunt: 2, wave: .022, early: .2, sharp: 1.1, ring: 2.3, spread: .15, top: 1150, jit: .12, gear: .9 } };
// Diesel burn. Nothing here has a pitch of its own: the push follows the crank, so it moves with the revs, and every knock is a short burst of noise
// with its own colour. Measured: combustion noise lies at about 500 to 3500 Hz and a real, bolted-up block hardly rings. Mix and spread are my own settings.
// hunt = slow waves a second at the rev limit, wave = how far the revs dip in each one (part of the limit)
// Metal ringing was heard in it, so the knock is a dull thud now: slow attack, nearly one colour, three filters that take the top off.
// Valve taps, intake note and most of the turbo whistle are left out on a diesel. Do not add sharp clicks or narrow filters here again
// sharp = attack of the knock in ms, ring = how long it lasts in ms, spread = how much the knocks differ, gear = noise of the gear train and pump
class Burn {
  constructor(fs) { this.fs = fs; this.v = Array.from({ length: 10 }, () => ({ on: 0, l1: 0, l2: 0, l3: 0, h1: 0, h2: 0, w: 0 })); this.q = []; this.s1 = this.s2 = this.s3 = 0; this.flow = 0; this.dc = new LP().f(24, fs); this.a = new LP().f(500, fs); this.b = new LP().f(900, fs); this.r1 = new LP().f(1500, fs); this.r2 = new LP().f(1500, fs); this.r3 = new LP().f(170, fs); this.g1 = new LP().f(1300, fs); this.g2 = new LP().f(500, fs); this.g3 = new LP().f(9, fs); this.kick = 0; this.i = 0; }
  set(D, litres, v) { this.D = D; this.z = D.size * clamp(Math.pow(2.5 / litres, .16), .62, 1.2) * v[1]; this.tone = v[2]; }
  // once per control step: the pulse lasts a share of a crank turn. More load opens the exhaust note up
  tune(rpm, load, boost, x) { const fs = this.fs, T = clamp(30 / (6 * Math.max(rpm, 200)), .0009, .0075), z = this.z; this.d1 = Math.exp(-1 / (T * fs)); this.d2 = Math.exp(-1 / (T * .3 * fs)); this.d3 = Math.exp(-1 / (T * 1.5 * fs));
    const open = (260 + 620 * load) * (.55 + .45 * z) * (1 - .15 * boost) * (.8 + .5 * x); this.a.f(open, fs); this.b.f(open * 1.7, fs); this.r1.f(open * 1.7, fs); this.r2.f(open * 2, fs); this.load = load; this.x = x; this.norm = Math.pow(.0040 / T, .35); }
  hit(push, tick, gap) { const D = this.D; if (this.q.length > 60) return; const late = 1 + Math.random() * D.jit * gap; if (D.early) { this.q.push([1, 0, tick * D.early]); this.q.push([late + gap, push, tick]); } else this.q.push([late, push, tick]); }
  knock(a, soft) { const D = this.D, fs = this.fs, R = Math.random; let v = this.v[0]; for (const q of this.v) { if (!q.on) { v = q; break; } if (q.e < v.e) v = q; } const c = Math.pow(2, (R() + R() - 1) * D.spread), z = Math.sqrt(this.z) * this.tone;
    v.on = 1; v.t = 0; v.a = a * (1 + (R() + R() - 1) * .35); v.e = 1; v.up = 1 - Math.exp(-1000 / (D.sharp * (soft ? 1.6 : 1) * fs)); v.dn = Math.exp(-1000 / (D.ring * (.75 + .5 * R()) * fs)); v.lo = Math.exp(-1000 / (D.ring * 3 * fs)); v.f = 1; v.g = 0;
    v.kl = 1 - Math.exp(-TAU * Math.min(D.top * z * c, fs * .4) / fs); v.kh = 1 - Math.exp(-TAU * 480 * z * c / fs); v.ks = 1 - Math.exp(-TAU * 330 * z * c / fs); }
  next(nz, nz2) { for (let i = this.q.length - 1; i >= 0; i--) { const h = this.q[i]; if (--h[0] <= 0) { this.s1 += h[1]; this.s2 += h[1]; this.flow += h[1]; if (h[2] > .01) this.knock(h[2], !h[1]); this.q.splice(i, 1); } }
    const p = (this.s1 - this.s2) * this.norm; this.s1 *= this.d1; this.s2 *= this.d2; this.flow *= this.d3; let t = this.b.p(this.a.p(p)); t -= this.dc.p(t); t = Math.tanh(t * 1.7);
    // gas tearing out of the port: rough noise that swells with each pulse. This is what a small speaker can play
    let n = this.r2.p(this.r1.p(nz)); n -= this.r3.p(n); const roar = n * Math.min(1.6, this.flow) * (.35 + .9 * this.load) * (1 + .8 * this.x);
    let k = 0; for (const v of this.v) { if (!v.on) continue; v.f *= v.dn; v.g += (v.f - v.g) * v.up; v.e *= v.lo; const m = (this.i++ & 1 ? nz : nz2), hard = m * v.g; v.l1 += v.kl * (hard - v.l1); v.l2 += v.kl * (v.l1 - v.l2); v.l3 += v.kl * (v.l2 - v.l3); v.h1 += v.kh * .6 * (v.l3 - v.h1); v.w += v.ks * (nz2 * v.e - v.w); k += ((v.l3 - v.h1) * 3.4 + v.w * 1.3) * v.a; if (v.e < .002) v.on = 0; }
    let g = this.g1.p(nz2); g -= this.g2.p(g); g *= 1 + 5 * this.g3.p(nz); // gears, pump and chain: a soft uneven rustle
    this.push = t * this.D.thump; this.clat = k * this.D.knock; return this.push * THUMP + roar * ROAR * this.D.thump + this.clat * CLAT + g * this.D.gear * (.3 + this.x) * GEARN; }
}
const THUMP = .95, CLAT = 1.5, ROAR = 1.6, GEARN = .05;
// Nitrous: extra power while the button is held, from a bottle that lasts about 10 s. Sizes are my own typical values
const BLOW = .45; // supercharger level in the mix
const STARTER = false; // the starter motor made by code is switched off. Short clips do that job now
// Starting clips (folder start/). Each one is the starter motor and the first bark. at = the second where the engine catches: from there the clip fades
// away and the engine below comes in. pre = lift of the quiet part before that, g = level next to the engine. Slower for big engines. My own settings
const CLIPS = { petrol: { at: .6, g: 1.15, pre: 1.2 }, v8: { at: .62, g: .9, pre: 4 }, diesel: { at: .68, g: 1.6, pre: 1.3 }, v10: { at: .38, g: .95, pre: 2.2 },
  motorbike: { at: .5, g: 1.2, pre: 1.5 }, 'straight-six': { at: .6, g: .85, pre: 4 }, v6: { at: .45, g: .95, pre: 3 }, boxer: { at: .2, g: .7, pre: 2 }, rotary: { at: .62, g: .65, pre: 1 }, v12: { at: .35, g: .95, pre: 1.6 }, truck: { at: 1.5, g: 1.2, pre: 1 }, plane: { at: .95, g: 1, pre: 1.3 }, 'cold-try': { at: 2.75, g: 1.35, pre: 1 }, 'cold-start': { at: 1.87, g: 1.25, pre: 1 } };
// which clip: app.js names it (c.clip), because it knows the shape of the engine. The second number is the speed it plays at
const clipOf = (c, n, ice, win) => { const k = crankOf(c); if (k === CRANKS.hybrid || !c.clip) return null; const big = k === CRANKS.giant ? .74 : k === CRANKS.truck ? .86 : 1;
  return ice ? [win ? 'cold-start' : 'cold-try', big * (win ? 1 : .96 + .08 * Math.random())] : [c.clip, (c.temp === 'cold' ? .93 : 1) * (k === CRANKS.giant && c.clip !== 'plane' ? .85 : 1)]; };
const CRANK = STARTER ? .5 : 0; // starter level in the mix
const NOS = { small: 75, big: 200, huge: 400 };
const HY = { assist: { kw: 12, nm: 120, J: 3e5, at: .6 }, full: { kw: 110, nm: 320, J: 1.4e6, at: .35 }, lemans: { kw: 50, nm: 220, J: 9e5, at: .35, cap: 500 } };
const motorNm = (h, rpm, engineNm) => { let t = Math.min(h.nm, h.kw * 9549 / Math.max(rpm, 1)); if (h.cap) t = Math.min(t, Math.max(0, h.cap * 9549 / Math.max(rpm, 1) - engineNm)); return t; };
// Base sound characters. size scales the pipe resonance, tone scales the top end, grit adds roughness
const VOICE = { natural: { size: 1, tone: 1, grit: 1, res: 1, rough: 1 }, deep: { size: .68, tone: .6, grit: .8, res: 1.35, rough: .8 }, raspy: { size: 1.35, tone: 1.7, grit: 2.4, res: .8, rough: 1.3 }, smooth: { size: .95, tone: .75, grit: .25, res: .9, rough: .25 }, wild: { size: 1.1, tone: 1.5, grit: 1.8, res: 1.2, rough: 3 } };
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const torqueShape = x => clamp(1.12 - 1.1 * (x - .62) * (x - .62) - Math.max(0, x - .93) * 2, .3, 1.12);
// Variable valve timing, my own simple model of the two common systems.
// 'phase' slides the cam a few degrees all the time: it fills in both ends of the torque curve and calms the idle.
// 'lift' has a small cam lobe for low revs and a big one for high revs, swapped at a set speed (c.vvtAt, a share of the rev limit).
// Each lobe has its own hump of torque, so the pull and the sound both step at the swap.
const smallCam = x => clamp(1.1 - 1.6 * (x - .42) * (x - .42) - Math.max(0, x - .93) * 2, .3, 1.12), bigCam = x => clamp(1.17 - 1.5 * (x - .85) * (x - .85) - Math.max(0, x - .97) * 2, .3, 1.2);
const vvtOf = c => c.two || c.kind === 'wankel' ? '' : c.vvt === 'phase' || c.vvt === 'lift' ? c.vvt : '';
const breathe = (c, x, cam) => { const v = vvtOf(c); if (!v) return torqueShape(x); if (v === 'phase') return torqueShape(x) + .1 * (1 - smooth(x, .1, .6)) + .05 * smooth(x, .65, .95); return smallCam(x) * (1 - cam) + bigCam(x) * cam; };
// Fast flutter, 'sututututu': a hiss, then a quick row of separate puffs that slows and fades as the wheel runs down.
// Each puff is a sharp tongue-like 't' followed by a short hollow 'u'. rate = puffs a second at the start
class Tutu { // soft puffs of air, one after another. Nothing here rings: each puff swells and fades, opens bright and closes dull, and they run into each other
  constructor(fs) { this.fs = fs; this.on = false; this.k = 77; this.l1 = new LP().f(2000, fs); this.l2 = new LP().f(3000, fs); this.hp = new LP().f(230, fs); this.th = new LP().f(130, fs); this.th2 = new LP().f(130, fs); this.dc = new LP().f(28, fs); this.i = 0; }
  hit(boost, rate) { this.on = true; this.t = 0; this.a = Math.min(1.2, .4 + .65 * boost); this.rate = rate || 21; this.len = .6 + .45 * Math.min(1.2, boost); this.ph = 0; this.v = .8; this.lean = 1; this.up = 0; this.beat = this.a0 = Math.min(1, this.a); }
  next(nz, thr) { const fs = this.fs; this.t += 1 / fs; const run = this.t / this.len; if (thr > .15) this.a *= 1 - 30 / fs; if (run > 1.15 || this.a < .004) { this.on = false; return 0; }
    this.ph += this.rate * (1 - .38 * Math.min(1, run)) * this.lean / fs;
    if (this.ph >= 1) { this.ph -= 1; this.k = (this.k * 1664525 + 1013904223) >>> 0; const q = this.k / 4294967296; this.lean = .93 + .14 * q; this.v = .82 + .3 * ((q * 7) % 1); this.beat = this.a > .02 ? this.a0 * (.25 + .75 * Math.pow(Math.max(0, 1 - run / 1.15), .8)) : 0; }
    const x = this.ph / .24, want = Math.pow(x * Math.exp(1 - x), 1.7) * this.v; this.up += (want - this.up) * 900 / fs; const e = this.up, left = Math.pow(Math.max(0, 1 - run / 1.15), .8);
    if (this.i++ % 16 === 0) { const f = 360 + 1750 * e * (.45 + .55 * left); this.l1.f(f, fs); this.l2.f(f * 1.7, fs); }
    let y = this.l2.p(this.l1.p(nz)); y -= this.hp.p(y); let w = this.th2.p(this.th.p(e)); w -= this.dc.p(w); // air, and the soft push of each puff
    return (y * (.12 + 1.65 * e) + w * .95) * this.a * left * Math.min(1, this.t * 16); }
}
const AIRCAP = globalThis.AIRCAP || .36; // turbo air noise: at most this share of the engine's own level
const TUT = 1.9;
const WORKS = .26, BURP = 1.5; // gearbox clunks and hums, and the shift burp in the exhaust
const COG = .19, POPL = 1, WOOSH = 1.25, BARK = 3.3, SUCK = .85, FLUT = 2.9; // level of the flutter against the engine
const wake = (t, flow) => clamp((flow - t.th * .55) / (t.th * .75), 0, 1);
const seqGate = (i, x, xc, add) => !i && add ? 1 : i ? clamp((x - xc + .1) / .1, 0, 1) : 1 - .75 * clamp((x - xc) / .08, 0, 1);
const scPart = (c, x) => c.sct === 'centrifugal' ? clamp(x * x * 1.05, 0, 1) : clamp(x / .22, 0, 1);
function mix(A, B, s, x, xc, sc) { let bar = 0;
  if (A.comp) { const r = Math.sqrt(1 + B) - 1; bar = (1 + r * s[0]) * (1 + r * s[1]) - 1; } else if (A.add) bar = B * clamp(s[0] * .82 + s[1] * .18, 0, 1); else if (A.seq) bar = B * clamp(s[0] * .8 * (x < xc ? 1 : .3) + s[1], 0, 1);
  else if (A.n === 2) bar = B * (s[0] + s[1]) / 2; else if (A.n) bar = B * s[0];
  return A.sc ? Math.max(bar, B * sc) : bar; }
const baseNm = c => (c.diesel ? 9e5 : 11.5e5) * (c.mep || 1) * c.litres / 1000 / (4 * Math.PI) * (c.cycle === 360 ? 1.5 : 1);
// full-throttle curve for the dyno graph: the same sums the live engine uses, once the turbos have settled
// Real engines: a curve that goes through the published peaks. pub = [power hp, from rpm, to rpm, torque Nm, from rpm, to rpm].
// Between the peaks it is a smooth join of my own, because makers seldom print the whole curve
const published = (pub, red, rpm, blown) => { const [hp, pa, pb, nm, ta, tb] = pub, K = 7120.9;
  if (rpm < ta) { const lo = red * .15, u = clamp((rpm - lo) / (ta - lo), 0, 1), r = blown ? .42 : .7; return nm * (r + (1 - r) * Math.sin(u * Math.PI / 2)); }
  if (rpm <= tb) return nm; if (rpm > pb) { const u = (rpm - pb) / red; return hp * (1 - 7 * u * u) * K / rpm; } if (rpm >= pa) return hp * K / rpm;
  const w = pa - tb, u = (rpm - tb) / w, p0 = nm * tb / K, m = Math.min(nm / K * w, 3 * (hp - p0)), u2 = u * u, u3 = u2 * u; // power leaves the torque peak with level torque and arrives flat at its own peak
  return Math.min(nm, Math.min(hp, (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * hp) * K / rpm); };
// how far the general engine model is from the published curve. Engines with two cam shapes get one table for each cam, held level past the change-over
const SHN = 170, fitShape = (c, pub) => { const two = vvtOf(c) === 'lift', at = c.vvtAt || .6, late = pub[4] > at * c.red, X = i => .15 + .85 * i / SHN;
  const one = (cam, dip) => curve({ ...c, shape: null, hybrid: 'none', ...(two ? { vvtAt: cam ? -1 : 9 } : {}) }, SHN).map(p => clamp(published(pub, c.red, p.rpm, c.air && c.air !== 'none') * (dip ? 1 - .09 * smooth(p.rpm / c.red, at - .3, at) : 1) / Math.max(p.nm, 1), .2, 5));
  if (!two) return [one(1)]; const s = one(0, late), b = one(1), k = Math.round((at - .15) / .85 * SHN); return [s.map((v, i) => X(i) > at ? s[k] : v), b.map((v, i) => X(i) < at ? b[k] : v)]; };
const trimAt = (c, x, cam = 1) => { if (!c.shape) return 1; const i = clamp((x - .15) / .85, 0, 1) * SHN, a = Math.floor(i), f = s => s[a] + ((s[a + 1] ?? s[a]) - s[a]) * (i - a), [s, b] = c.shape; return b ? f(s) * (1 - cam) + f(b) * cam : f(s); };
function curve(c, n = 60) { const A = airOf(c), xc = c.hand || .5; return Array.from({ length: n + 1 }, (_, i) => { const x = .15 + .85 * i / n, s = (A.t || []).map((t, k) => wake(t, x) * (A.seq ? seqGate(k, x, xc, A.add) : 1)), w = (A.hand ? 1 - clamp((x - xc) / .06 + .5, 0, 1) : c.clutch && c.scOut < 1 ? 1 - clamp((x - c.scOut) / .03 + .5, 0, 1) : 1) * (A.sc && c.clutch ? clamp((x - c.scIn) / .03 + .5, 0, 1) : 1), bar = mix(A, c.bar || 0, s, x, xc, A.sc ? w * scPart(c, x) : 0), gas = baseNm(c) * breathe(c, x, x >= (c.vvtAt || .6) ? 1 : 0) * trimAt(c, x, x >= (c.vvtAt || .6) ? 1 : 0) * (1 + bar * .85), h = HY[c.hybrid], nm = gas + (h ? motorNm(h, x * c.red, gas) : 0); return { rpm: x * c.red, nm, hp: nm * x * c.red / 7120.9, bar }; }); }

// Second order filter: low pass, high pass, bell or shelf
class BQ { constructor() { this.x1 = this.x2 = this.y1 = this.y2 = 0; this.b0 = 1; this.b1 = this.b2 = this.a1 = this.a2 = 0; }
  set(type, f, q, fs, db) { const w = TAU * Math.min(f, fs * .45) / fs, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, (db || 0) / 40); let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'bell') { b0 = 1 + al * A; b1 = a1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else { const k = 2 * Math.sqrt(A) * al, p = A + 1, m = A - 1; b0 = A * (p + m * c + k); b1 = -2 * A * (m + p * c); b2 = A * (p + m * c - k); a0 = p - m * c + k; a1 = 2 * (m - p * c); a2 = p - m * c - k; }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; return this; }
  p(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; } }
// A gentle compressor for one part of the sound. It only turns down what is above the level, so quiet and loud stay different
class Press { constructor(fs, level, ratio, attack, release) { this.lv = level; this.k = 1 - 1 / ratio; this.up = 1 - Math.exp(-1 / (attack * fs)); this.dn = 1 - Math.exp(-1 / (release * fs)); this.e = 0; this.g = 1; this.n = 0; }
  gain(v) { v = Math.abs(v); this.e += (v - this.e) * (v > this.e ? this.up : this.dn); if (++this.n > 15) { this.n = 0; this.g = this.e > this.lv ? Math.pow(this.lv / this.e, this.k) : 1; } return this.g; } }
// The mixing desk. The sound is split in three. Lows run down the centre, dry and firm. Mids carry the body, a little wide. Highs are de-essed and spread wide.
// Each part gets light compression, then a master tone, a small room and a soft ceiling.
const DR = { mix: .6, base: .8, load: 1.6 }, MIXP = { cut: .32, mud: 4, body: 4.8, low: 1.05, high: 1.95, punch: 1.6, room: .16 }, MIXD = { cut: .3, mud: 3, body: .8, low: 1.25, high: .6, punch: .15, room: .12 };
const LOWCUT = 150, HIGHCUT = 2100;
class Mix {
  constructor(fs) { const F = (t, f, q = .7071, db) => new BQ().set(t, f, q, fs, db); this.fs = fs;
    this.loA = F('lp', LOWCUT); this.loB = F('lp', LOWCUT); this.clear = F('hp', 28); this.clear2 = F('hp', 28);
    this.m = ['hp', 'hp', 'lp', 'lp'].map((t, i) => F(t, i < 2 ? LOWCUT : HIGHCUT)); this.s = ['hp', 'hp', 'lp', 'lp'].map((t, i) => F(t, i < 2 ? LOWCUT : HIGHCUT)); this.hm = [F('hp', HIGHCUT), F('hp', HIGHCUT)]; this.hs = [F('hp', HIGHCUT), F('hp', HIGHCUT)];
    this.phone = F('hp', 170); this.phoneTop = F('lp', 520); this.mud = F('bell', 270, .9); this.body = F('bell', 850, .7); this.bodyS = F('bell', 850, .7);
    this.essA = F('hp', 3000); this.essB = F('lp', 7500); this.ess = 0; this.essG = 1; this.near = 0; this.air = F('shelf', 7000, .7, -3); this.airS = F('shelf', 7000, .7, -3);
    this.pl = new Press(fs, .3, 1.8, .06, .16); this.pm = new Press(fs, .3, 1.6, .035, .14); this.ph = new Press(fs, .1, 1.8, .012, .09);
    this.fast = this.slow = 0; this.tone = -1; this.roomIn = F('hp', 320);
    const N = ms => Math.max(8, Math.round(ms * fs / 1000)); this.i = 0; this.tap = new Float32Array(8192); this.tn = [11.3, 17.9, 26.7, 38.1, 49.3].map(N); this.tail = [0, 1, 2, 3].map(() => new Float32Array(8192)); this.tl = [29.7, 37.1, 41.9, 47.3].map(N); this.d0 = this.d1 = this.d2 = this.d3 = 0; this.wide = new Float32Array(8192); this.wn = N(9); this.live = 1e-18; this.L = this.R = 0; }
  // fire = how many bangs a second. x = revs from 0 to 1. The low cut follows the engine, so there is never rumble below the note it plays
  tune(fire, x, load, o) { const key = Math.round(fire / 4) + Math.round(x * 40) * 1e4 + Math.round(load * 12) * 1e7; if (key === this.tone) return; this.tone = key; const fs = this.fs, top = clamp(x, 0, 1);
    const cut = clamp(fire * o.cut, 24, 125); this.clear.set('hp', cut, .75, fs); this.clear2.set('hp', cut * .8, .6, fs);
    this.mud.set('bell', 270, .9, fs, -o.mud * (.35 + .65 * top)); const b = o.body * (.35 + .65 * top) * (.5 + .5 * load); this.body.set('bell', 780 + 420 * top, .65, fs, b); this.bodyS.set('bell', 780 + 420 * top, .65, fs, b);
    this.low = o.low * (1 - .35 * top); this.high = o.high * (.6 + .4 * load); this.punch = o.punch * clamp(1.25 - fire / 260, 0, 1); }
  next(l, r) { const fs = this.fs, M = (l + r) * .5, S = (l - r) * .5;
    let lo = this.loB.p(this.loA.p(M)); const m = this.m, s = this.s; let mm = m[1].p(m[0].p(M)), ss = s[1].p(s[0].p(S)); let hm = this.hm[1].p(this.hm[0].p(mm)), hs = this.hs[1].p(this.hs[0].p(ss)); mm = m[3].p(m[2].p(mm)); ss = s[3].p(s[2].p(ss));
    // lows: centre only. A phone speaker cannot play them, so a trace of their overtones is added. The ear fills in the deep note
    lo = this.clear2.p(this.clear.p(lo)); lo *= this.pl.gain(lo) * this.low; const g = Math.tanh(lo * 3.2 + .35) - .3364, over = this.phoneTop.p(this.phone.p(g)) * .22;
    // mids: a sharper front on every bang while they are slow enough to hear one by one
    const v = Math.abs(mm) + Math.abs(lo) * .5; this.fast += (v - this.fast) * (v > this.fast ? 900 / fs : 120 / fs); this.slow += (v - this.slow) * 28 / fs; const hit = 1 + this.punch * clamp((this.fast - this.slow) / (this.slow + .02), -.25, 1);
    mm = this.body.p(this.mud.p(mm)); ss = this.bodyS.p(ss); let c = this.pm.gain(mm) * hit * (1 + (hit - 1) * .6); mm *= c; ss *= c * .55;
    // highs: the de-esser listens at 3,000 to 7,500 Hz and turns the highs down only when they stick out over the mids
    const e = Math.abs(this.essB.p(this.essA.p(hm))); this.ess += (e - this.ess) * (e > this.ess ? 500 / fs : 45 / fs); this.near += (Math.abs(mm) - this.near) * 40 / fs; const want = this.ess > this.near * .3 + .004 ? Math.pow((this.near * .3 + .004) / this.ess, .7) : 1; this.essG += (want - this.essG) * 250 / fs;
    c = this.ph.gain(hm) * this.essG * this.high * (1 + (hit - 1) * .6); hm = this.air.p(hm) * c; hs = this.airS.p(hs) * c * 1.5; const at = this.i = this.i + 1 & 8191, d = this.wide[at - this.wn & 8191]; this.wide[at] = hm; hs += d * .3;
    // a small room, highs and mids only. The lows stay dry
    this.live = -this.live; const t = this.tap, n = this.tn; t[at] = this.roomIn.p(mm + hm) + this.live; const e0 = .5 * t[at - n[0] & 8191], e1 = .42 * t[at - n[1] & 8191], e2 = .33 * t[at - n[2] & 8191], e3 = .25 * t[at - n[3] & 8191], e4 = .18 * t[at - n[4] & 8191], ea = e0 + e2 + e4, eb = e1 + e3, el = ea + eb * .45, er = eb + ea * .45;
    const T = this.tail, k = this.tl, o0 = T[0][at - k[0] & 8191], o1 = T[1][at - k[1] & 8191], o2 = T[2][at - k[2] & 8191], o3 = T[3][at - k[3] & 8191], h = (o0 + o1 + o2 + o3) * .5, inp = (el + er) * .35;
    this.d0 += (o0 - h - this.d0) * .38; this.d1 += (o1 - h - this.d1) * .38; this.d2 += (o2 - h - this.d2) * .38; this.d3 += (o3 - h - this.d3) * .38; T[0][at] = inp + this.d0 * .74; T[1][at] = inp + this.d1 * .74; T[2][at] = inp + this.d2 * .74; T[3][at] = inp + this.d3 * .74;
    const mid = lo + over + mm + hm, side = ss + hs, w = this.room; this.L = mid + side + w * (el * .55 + (o0 + o2) * .4); this.R = mid - side + w * (er * .55 + (o1 + o3) * .4); } }
// The sound studio: extra effects after the mixing desk. The sound is heard as six bands, two lows, two mids and two highs, and every effect has its own amount for each band.
// exp = dimension expander, echo, delay, ess = de-esser, noise = a soft noise that follows the engine. With everything at zero it does nothing and costs nothing.
const SIX = [45, 125, 360, 1150, 3200, 7500], USUAL = [.3, .5, .55, .45, .15, .06], LFO = .27;
class Studio {
  constructor(fs) { this.fs = fs; const B = q => SIX.map(f => new BQ().set('bp', f, q, fs)); this.ef = [B(.9), B(.9)]; this.sf = [[B(.8), B(.8)], [B(.8), B(.8)]]; this.env = new Float32Array(6); this.cut = new Float32Array(6); this.all = 0; this.duck = 0; this.tail = 0; this.n = 0; this.lfo = 0;
    this.want = { exp: new Float32Array(6), echo: new Float32Array(6), delay: new Float32Array(6), ess: new Float32Array(6) }; this.now = { exp: new Float32Array(6), echo: new Float32Array(6), delay: new Float32Array(6), ess: new Float32Array(6) }; this.live = []; this.on = false;
    this.room = new Float32Array(4096); this.ring = [new Float32Array(65536), new Float32Array(65536)]; this.pong = [new Float32Array(65536), new Float32Array(65536)]; this.i = 0; this.dark = [new LP().f(2400, fs), new LP().f(2400, fs)]; this.thin = [new LP().f(110, fs), new LP().f(110, fs)];
    this.te = this.teNow = .32 * fs; this.td = this.tdNow = .13 * fs; this.kind = 'brown'; this.amt = this.amtNow = 0; this.seed = 12345; this.br = 0; this.pk = [0, 0, 0, 0, 0, 0]; this.pv = [0, 0]; this.nh = [new BQ().set('hp', 5000, .7, fs), new BQ().set('hp', 5000, .7, fs)]; this.nl = new BQ().set('hp', 55, .7, fs); this.L = this.R = 0; }
  set(o) { const c = v => clamp(Number.isFinite(+v) ? +v : 0, 0, 1); for (const k in this.want) for (let i = 0; i < 6; i++) this.want[k][i] = c(o[k] && o[k][i]); if (o.te) this.te = clamp(+o.te || .32, .08, 1.2) * this.fs; if (o.td) this.td = clamp(+o.td || .13, .03, .6) * this.fs; this.kind = o.kind || 'brown'; this.amt = c(o.noise); this.on = true; }
  // slow part, once every 16 samples: glide the sliders, work out the de-esser, list the bands in use
  slow() { this.live.length = 0; this.rep = false; let any = this.amt > 0 || this.amtNow > 1e-4; for (let i = 0; i < 6; i++) { let send = 0, e = 0; for (const k in this.want) { const n = this.now[k], w = this.want[k][i]; n[i] += (w - n[i]) * .01; if (w === 0 && n[i] < .0005) n[i] = 0; if (k === 'ess') e = n[i]; else { send += n[i]; if (k !== 'exp' && n[i]) this.rep = true; } }
      if (e) { const ratio = this.env[i] / (this.all + 1e-4), top = USUAL[i] * (1.2 - .5 * e), g = ratio > top ? Math.max(.4, Math.pow(top / ratio, .3 + .5 * e)) : 1; this.cut[i] += (1 - g - this.cut[i]) * .06; } else this.cut[i] = 0;
      if (send) this.live.push(i); if (send || e) any = true; }
    this.amtNow += (this.amt - this.amtNow) * .01; this.teNow += (this.te - this.teNow) * .004; this.tdNow += (this.td - this.tdNow) * .004; this.lfo = (this.lfo + LFO * 16 / this.fs) % 1; const t = this.lfo < .5 ? this.lfo * 4 - 1 : 3 - this.lfo * 4; this.t1 = (.0091 + .0011 * t) * this.fs; this.t2 = (.0143 - .0013 * t) * this.fs; this.t3 = (.0217 + .0012 * t) * this.fs; this.t4 = (.0289 - .001 * t) * this.fs;
    this.send = this.live.length > 0; if (!any && this.tail < 1e-5) this.on = false; }
  at(b, d, m) { const p = this.i - d + m + 1, a = Math.floor(p), f = p - a; return b[a & m] * (1 - f) + b[a + 1 & m] * f; }
  hiss() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  pink(c) { const k = this.pk, w = this.hiss(); k[c] = .99765 * k[c] + w * .099046; k[c + 2] = .963 * k[c + 2] + w * .2965164; k[c + 4] = .57 * k[c + 4] + w * 1.0526913; return k[c] + k[c + 2] + k[c + 4] + w * .1848; }
  next(l, r) { this.L = l; this.R = r; if (!this.on) return; if (this.n++ % 16 === 0) this.slow(); const fs = this.fs, M = 65535, i = this.i = this.i + 1 & M, x = Math.abs(l) + Math.abs(r); this.all += (x - this.all) * 30 / fs; this.duck += (x - this.duck) * (x > this.duck ? 60 : 5) / fs; let L = l, R = r;
    for (let b = 0; b < 6; b++) if (this.now.ess[b]) { const p = this.ef[0][b].p(l), q = this.ef[1][b].p(r), e = Math.abs(p) + Math.abs(q), c = this.cut[b]; this.env[b] += (e - this.env[b]) * (e > this.env[b] ? 260 : 45) / fs; L -= p * c; R -= q * c; }
    let xm = 0, el = 0, er = 0, dl = 0; for (let j = 0; j < this.live.length; j++) { const b = this.live[j], N = this.now, m = this.sf[0][1][b].p(this.sf[0][0][b].p((L + R) * .5)); xm += m * N.exp[b]; dl += m * N.delay[b]; if (N.echo[b]) { const d = this.sf[1][1][b].p(this.sf[1][0][b].p((L - R) * .5)); el += (m + d) * N.echo[b]; er += (m - d) * N.echo[b]; } }
    if (this.send) {
      // dimension expander: slow moving short delays added to one side and taken from the other, so it gets wide but nothing is lost in one speaker
      this.room[i & 4095] = xm; const s = (this.at(this.room, this.t1, 4095) - this.at(this.room, this.t2, 4095)) * .75 + (this.at(this.room, this.t3, 4095) - this.at(this.room, this.t4, 4095)) * .45; L += s; R -= s; }
    if (this.rep || this.tail > 1e-5) {
      // echo: long repeats that get darker, like sound coming back from buildings. Delay: short clean repeats, left then right. Both step back while the engine is loud
      const hold = 1 - .5 * clamp(this.duck * 1.1, 0, 1), a = this.at(this.ring[0], this.teNow, M), b = this.at(this.ring[1], this.teNow * 1.07, M); let fa = this.dark[0].p(a), fb = this.dark[1].p(b); fa -= this.thin[0].p(fa); fb -= this.thin[1].p(fb); this.ring[0][i] = el + fb * .46; this.ring[1][i] = er + fa * .46;
      const u = this.at(this.pong[0], this.tdNow, M), v = this.at(this.pong[1], this.tdNow, M); this.pong[0][i] = dl + v * .3; this.pong[1][i] = u * .8; const wl = (a * .75 + (u + v * .2) * .7) * hold, wr = (b * .75 + (v + u * .2) * .7) * hold; L += wl; R += wr; const w = Math.abs(a) + Math.abs(b) + Math.abs(u) + Math.abs(v); this.tail += (w - this.tail) * (w > this.tail ? .01 : 3 / fs); }
    if (this.amtNow > 1e-4) { const g = this.amtNow * Math.sqrt(this.amtNow) * Math.min(1, this.all * 1.1); let p, q; if (this.kind === 'brown') { this.br = .985 * this.br + this.hiss() * .1; p = q = this.nl.p(this.br) * .62; } else if (this.kind === 'pink') { p = this.pink(0) * .11; q = this.pink(1) * .11; } else if (this.kind === 'white') { p = this.nh[0].p(this.hiss()) * .13; q = this.nh[1].p(this.hiss()) * .13; } else { const a = this.pink(0), b = this.pink(1); p = this.nh[0].p(a - this.pv[0]) * .13; q = this.nh[1].p(b - this.pv[1]) * .13; this.pv[0] = a; this.pv[1] = b; } L += p * g; R += q * g; }
    this.L = L; this.R = R; } }
class EngineSim {
  constructor(fs) {
    this.fs = fs; this.phase = 0; this.rpm = 0; this.on = false; this.gas = 0; this.slider = 0; this.thr = 0; this.v = 0; this.gear = 0; this.shift = null;
    this.spool = [0, 0]; this.scOn = 0; this.boost = 0; this.cut = false; this.w = [0, 0, 0, 0, 0, 0]; this.bov = 0; this.flut = 0; this.surge = new Surge(this.fs || 44100); this.press = new Surge(this.fs || 44100); this.press.rest(); this.tutu = new Tutu(this.fs || 44100); this.woosh = new Woosh(this.fs || 44100); this.both = false; this.flap = 0; this.dip = 0; this.cam = 0; this.camOn = false; this.bst = 0; this.barking = 0; this.suck = [0, 1].map(k => new Suck(this.fs || 44100, k)); this.rand = 1; this.seed = 7; this.vol = .8;
    this.pipe = [0, 1].map(() => ({ d: new Delay(4096), s: new Delay(1024), lp: new LP(), l1: new LP(), l2: new LP(), hp: new LP() }));
    this.cross = [new LP(), new LP(), new LP()]; this.body = [0, 1].map(() => [new Peak(), new Peak()]); this.dc = [new LP(), new LP()];
    this.nl = new LP(); this.nh = new LP(); this.wh = new Peak(); this.ind = new LP(); this.cab = [new LP(), new LP()]; this.rad = [new LP(), new LP()]; this.rv = [1557, 1867, 2339, 2903].map(n => new Delay(Math.round(n * 2.1 * fs / 48000)));
    this.jet = [new Peak(), new Peak()]; this.run1 = new Peak(); this.run2 = new Peak(); this.v1 = new Peak(); this.v2 = new Peak(); this.tk = 0; this.air1 = new LP(); this.Df = [0, 0]; this.last = [0, 0];
    this.temp = 1; this.pt = 0; this.shell = new LP(); this.rat = new Peak(); this.soc = .7; this.mot = 0; this.mw = [0, 0];
    this.airL = new LP().f(740, this.fs || 44100); this.engL = new LP().f(740, this.fs || 44100); this.kn = new Peak(); this.kn2 = new Peak(); this.burn = new Burn(this.fs || 44100); this.burn.kick = 0; this.lvl = .1; this.pops = 0; this.cogs = new Gears(this.fs || 44100); this.works = new Works(this.fs || 44100); this.blower = new Blower(this.fs || 44100); this.starter = new Starter(this.fs || 44100); this.rest = new Rest(this.fs || 44100); this.hot = 0; this.join = 1; this.clip = null; this.mix = new Mix(this.fs || 44100); this.studio = new Studio(this.fs || 44100); this.drv = 1; this.wet = .2; this.crk = null; this.fails = this.tries = this.need = this.rough = this.flare = this.purge = this.nosT = 0; this.burp = new Burp(this.fs || 44100); this.fizz = new Pops(this.fs || 44100); this.cans = [0, 1, 2, 3].map(() => new Can(this.fs || 44100)); this.run = false; this.launch = 0; this.boxSet = null; this.runTop = 0; this.airE = this.engE = 0; this.engH = .1; this.airG = 1; this.shot = 0;
    this.hold = ''; this.nos = this.push = this.elec = false; this.bottle = 1; this.gasOn = 0; this.gasP = new Peak(); this.gasP.set(5200, .7, fs); this.gasP2 = new Peak(); this.gasP2.set(Math.min(8800, fs * .4), .8, fs);
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  set(c) {
    const was = this.c; this.c = c;
    if (was && BOX[c.box] && BOX[c.box].cvt && this.boxSet === c.box && this.gear && !!was.steps !== !!c.steps) {
      const G = BOX[c.box].steps, w1 = this.v / (TAU * .316) * 60 * (this.regear || 1);
      if (c.steps) { let n = 1; while (n < G.length && w1 * G[n - 1] > Math.max(this.rpm, c.idle) * 1.08) n++; this.gear = n; }
      else { this.cv = G[this.gear - 1]; this.gear = 1; }
      this.shift = null;
    } const n = c.fires.length, V = VOICE[c.voice] || VOICE.natural; let q = ((c.seed || 1) * 2654435761) >>> 0; const rn = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }; rn(); const vs = [.86 + .28 * rn(), .88 + .24 * rn(), .85 + .3 * rn()]; this.V = V;
    this.cyl = c.fires.map((x, i) => ({ f: x.f, ex: x.ex, s1: 0, s2: 0, wait: -1, amp: 0, h: (c.uneq ? (i * 37 % 11) / 11 * .0035 : 0) + rn() * .0004 * V.rough, tr: 1 + (rn() - .5) * .16 * V.rough, k: 0, kv: .62 + .76 * rn() }));
    this.ev = [...this.cyl].sort((a, b) => a.f - b.f); { const t = [...new Set(this.ev.map(y => y.f))]; this.ev.forEach(y => { y.par = t.length % 2 ? 0 : t.indexOf(y.f) % 2 ? -1 : 1; }); this.beats = t.length; const two = this.cyl.some(y => y.ex) && this.cyl.some(y => !y.ex); this.banks = two ? .42 : .15; if (two) this.ev.forEach(y => { y.par = y.ex ? -1 : 1; }); } this.ptr = 0; while (this.ptr < n && this.ev[this.ptr].f <= this.phase) this.ptr++;
    if (this.ptr >= n) this.ptr = 0, this.phase = 0;
    this.n = n; this.air = airOf(c); this.box = BOX[c.box] || null;
    if (c.box !== this.boxSet) { this.boxSet = c.box; this.gear = 0; this.v = 0; this.shift = null; this.run = this.coast = false; }
    const s = { stock: [900, 1800, .36, .75], sport: [2400, 4200, .5, .9], straight: [6500, 8000, .62, 1], stubs: [8500, 9000, .16, 1.05], glass: [5200, 7000, .6, 1], cherry: [5600, 7600, .58, 1], chamber: [4300, 6400, .48, .95], turbo: [2300, 3900, .42, .85] }[c.sil] || [1500, 3000, .5, .9]; if (c.free > 1) { s[0] = Math.max(s[0], Math.min(8500, s[0] * c.free)); s[1] = Math.max(s[1], Math.min(9000, s[1] * c.free)); }
    const stub = c.sil === 'stubs', mid = stub ? 'none' : c.mid || 'none'; this.cans[0].set(mid); this.cans[1].set(mid); [2, 3].forEach(i => this.cans[i].set({ glass: 'glassb', cherry: 'cherry', chamber: 'chamber', turbo: 'turbo' }[c.sil] || 'none')); this.boxed = mid !== 'none' || this.cans[2].type !== 'none';
    this.loudBox = ({ stock: .8, turbo: 1, chamber: 1.1, sport: .95, glass: .93, cherry: 1.06, straight: 1.1, stubs: 1.1 }[c.sil] || 1) * { none: 1, reson: .95, glass: .95, cherry: .98, chamber: 1.1, baffle: 1.4 }[mid];
    this.sil = s; const L = (c.sil === 'stubs' ? .35 : 2.6) * vs[0] * (.6 + .4 / V.size); // metres of pipe
    this.D = [0, 1].map(b => Math.round(2 * (L * (b ? 1.04 : 1)) / 520 * this.fs)); this.S = [0, 1].map(b => Math.round(2 * (.62 + b * .03) / 560 * this.fs));
    this.pipe.forEach(p => { p.lp.f(s[1] * V.tone, this.fs); p.l1.f(s[0], this.fs); p.l2.f(s[0] * 1.6 * V.tone, this.fs); p.hp.f(35, this.fs); });
    this.cross[0].f(260, this.fs); this.cross[1].f(260, this.fs); const size = clamp(Math.pow(2.5 / c.litres, .28), .5, 1.5) * V.size;
    this.body.forEach((b, i) => { b[0].set(115 * vs[1] * size * (1 + i * .05), 1.6, this.fs); b[1].set(430 * vs[2] * size * (1 + i * .04), 1.3, this.fs); });
    this.dc.forEach(d => d.f(18, this.fs)); this.nl.f(900, this.fs); this.nh.f(3800, this.fs); this.ind.f(420, this.fs);
    this.cab.forEach(d => d.f(620, this.fs)); this.rad[0].f(2800, this.fs); this.rad[1].f(420, this.fs); this.wh.set(3400, .8, this.fs); this.kn.set(1500 * vs[2], 1.4, this.fs); this.kn2.set(3300 * vs[1], 1.8, this.fs);
    this.dz = c.diesel && c.real !== false ? DZ[c.dz] || DZ.truck : null; if (this.dz) { this.burn.set(this.dz, c.litres, vs); this.body.forEach((b, i) => b[0].set(82 * vs[1] * size * this.dz.size * (1 + i * .05), .7, this.fs)); }
    this.K = (c.red - c.idle) / c.revT * 1.25; this.regear = c.regear ? c.red / 6800 : 1;
    // torque: petrol about 11.5 bar mean pressure without boost, diesel 9. A two-stroke or Wankel fires more often per turn
    this.nm = baseNm(c);
    this.real = c.real !== false; this.echo = .78 * (c.ring == null ? .35 : c.ring); /* echo in the exhaust pipe. Strong echo makes fixed pitches near 171 and 280 Hz ring on every engine */ this.vvt = vvtOf(c); const vol = v => v == null ? 1 : v; this.vIn = vol(c.volIn); this.vStop = vol(c.volStop); this.vFl = vol(c.volFlut); this.vSt = vol(c.volStage); this.vGear = vol(c.volGear); this.vBox = vol(c.volBox); this.vCrank = vol(c.volStart); this.kin = this.real ? family(this.box) : ''; this.cog = !!(this.box && !this.box.cvt && (this.box.whine || c.straight));
    this.fly = FLY[c.fly] || FLY.stock; if (this.dz) this.fly = { ...this.fly, up: this.fly.up * (c.own ? 1 : this.dz.up), drag: this.fly.drag * this.dz.fall }; if (c.lump > 1) this.fly = { ...this.fly, lump: Math.max(this.fly.lump, Math.min(8, this.fly.lump * c.lump)) }; this.mnt = MOUNT[c.mount] || MOUNT.medium; this.shell.f(240, this.fs); this.rat.set(830, 7, this.fs);
    if (!was || was.temp !== c.temp) { this.temp = c.temp === 'cold' || c.temp === 'freeze' ? 0 : 1; this.tries = this.need = this.rough = 0; }
    // intake runner resonance: small engines ring higher than big ones
    const runHz = clamp(430 * Math.pow(Math.max(.05, n / c.litres) / 2, .3) * vs[1], 220, 900); this.run1.set(runHz, 1.3, this.fs); this.run2.set(runHz * 2.05, 1.5, this.fs); this.v1.set(2700 * vs[2], 1.1, this.fs); this.v2.set(5200 * vs[1], 1.3, this.fs);
    this.air1.f(5200, this.fs); this.runHz = runHz; this.camWas = -1;
  }
  // 'now' skips the starter motor, for the race and the 'Hear it' buttons
  start(now) { if (this.crk && !now) return; const c = this.c, ice = c.temp === 'freeze'; if (!this.on && (ice || c.temp === 'cold')) this.temp = 0; if (this.on) return;
    const lib = this.clips; if (now || (!STARTER && !ice && !(lib && lib[(clipOf(c, this.n) || [])[0]]))) { this.hush(); this.crk = null; this.on = true; this.rpm = Math.max(this.rpm, c.idle * .5); this.tries = 0; return; }
    if (ice && !this.need) this.need = 3 + (Math.random() * 2 | 0); if (ice) this.tries++; const K = crankOf(c), win = !ice || this.tries >= this.need;
    this.crk = { t: 0, K, win, ice, kick: 0, r: this.rpm, die: 0, back: 0, next: null, w: Math.min(K.rpm, c.idle * .62) * (ice ? .72 + .05 * Math.random() : c.temp === 'cold' ? .85 : 1), dur: ice ? (win ? 2.6 : 1.7 + .7 * Math.random()) : K.dur * (c.temp === 'cold' ? 1.7 : .9 + .25 * Math.random()), p: 0 }; this.starter.clack(.8);
    const w = lib && clipOf(c, this.n, ice, win), d = w && lib[w[0]]; this.clip = null; if (d) { const C = CLIPS[w[0]]; this.clip = { d, C, pos: 0, step: w[1] * d.rate / this.fs, k: 1, out: 0, on: d.rate * C.at }; this.crk.clip = 1; this.crk.dur = C.at / w[1]; } }
  // the clip goes silent quickly, for Stop and for a start without the starter motor
  hush() { if (this.clip) this.clip.out = 1; }
  // one sample of the clip. The engine's own sound (join) is quiet while the starter turns and comes up as the clip fades
  startClip() { const q = this.clip, i = q.pos | 0, f = q.pos - i, d = q.d, past = (q.pos - q.on) / d.rate; if (i + 1 >= d.l.length || q.k <= 0) { this.clip = null; return 0; } q.pos += q.step;
    if (q.out) q.k -= 1 / (.05 * this.fs); else if (past > .15 && !(this.crk && this.crk.clip)) q.k -= 1 / (.55 * this.fs);
    const g = q.C.g * (past < 0 ? 1 + (q.C.pre - 1) * Math.min(1, -past / .08) : 1) * q.k * this.vCrank; this.clipR = (d.r[i] + (d.r[i + 1] - d.r[i]) * f) * g; return (d.l[i] + (d.l[i + 1] - d.l[i]) * f) * g; }
  // turning over: slow each time a cylinder squeezes its air, faster just after. Cold cylinders fire now and then, and each one gives a push
  crank(dt) { const q = this.crk, c = this.c, n = this.n, K = q.K; q.t += dt; q.kick *= Math.exp(-dt / .16); this.rpm = q.r; // the starter holds the speed, not the free-running drag
    if (q.die) { q.die -= dt; q.p = q.clip ? 0 : .3 * Math.max(0, q.die); this.starter.set(this.starter.hz * Math.exp(-dt / .25), 0); this.rpm *= Math.exp(-dt / .2); if (!q.back && this.rpm < 40) { q.back = 1; this.starter.low = Math.max(this.starter.low, .35); } if (q.die <= 0) { this.crk = null; this.fails++; this.load = .03; } return; }
    const quiet = q.clip; const deep = clamp((q.ice ? 1.25 : 1.05) / Math.sqrt(n), .14, .75), sq = .5 + .5 * Math.cos(TAU * this.phase / c.cycle * n), left = q.dur - q.t;
    if (q.t > .09) { const want = (q.w * (1 - deep * sq) + q.kick) * (q.ice && !q.win ? 1 - .08 * q.t : 1); this.rpm += (want - this.rpm) * Math.min(1, dt / (q.ice ? .05 : .035)); this.rpm = Math.max(this.rpm, 8); }
    this.starter.turn(this.rpm, q.w, K.teeth, q.t > .09 ? K.lv : 0, dt);
    q.p = q.ice ? (q.t < .55 ? 0 : (q.win ? .22 + .3 * clamp((q.t - .6) / 1.2, 0, 1) + .25 * clamp(1 - left / .5, 0, 1) : .06 + .1 * Math.min(this.tries, 3) + (left < .5 ? .28 : 0))) : c.temp === 'cold' ? (left < .55 ? .3 : 0) : K === CRANKS.giant && left < .8 ? .3 : 0; if (quiet) q.p = 0;
    if (left > 0) return;
    this.starter.set(this.rpm / 60 * (K.teeth || 24), 0); if (!q.win) { q.die = .75; return; }
    this.crk = null; this.on = true; this.flare = 1; this.rough = q.ice ? 1 : 0; this.tries = this.need = 0; if (q.next) this.later = { t: q.ice ? 1.1 : .55, m: q.next }; }
  go(launch) { if (!this.box) return; this.run = true; this.gear = 1; this.v = 0; this.shift = null; this.launch = launch ? 1.5 : .05; this.start(true); }
  stopRun() { if (this.run) this.coast = true; this.run = false; this.launch = 0; }
  ratios() { return this.box.cvt && this.c.steps ? this.box.steps : this.box.g; }
  // bang of an upshift. Only gearboxes that swap clutches under power burp. A diesel has no spark to cut, so it does neither
  pop(a, T, thr, x) { if (this.c.diesel || !a) return; const soft = this.kin === 'twin' || this.kin === 'auto'; this.bang(soft ? a * .55 : a);
    if (soft && this.on) { const go = clamp((x - .25) / .45, 0, 1) * (.3 + .7 * thr); if (go > .05) this.burp.hit(a * go * (.75 + .35 * Math.min(1, this.boost)), clamp(T * .85 + .03, .09, .19)); } }
  change(d) { this.to(this.gear + d); }
  // how far down an automatic drops at once. On the gas or the brake it goes straight to the right gear, instead of one gear at a time
  drop(cmd, up) { const c = this.c, low = c.red * (.2 + (c.sport ? .16 : .06) + .4 * cmd + (this.brake ? .2 : 0)), top = c.red * Math.max(up / c.red * .92, this.brake ? .72 : 0); let n = this.gear; while (n > 1 && this.wheel(n) < low && this.wheel(n - 1) < top) n--; return n; }
  to(n) { const b = this.box; if (!b || this.shift || n === this.gear) return; const G = this.ratios(); if (n < 0 || n > G.length) return;
    if (n === 0) { this.gear = 0; return; }
    if (!this.gear) { if (this.wheel(n) <= this.c.red * 1.04) { this.gear = n; this.tell('shift', b.lift ? .5 : .3); } else this.deny = .7; return; }
    if (n < this.gear && this.wheel(n) > this.c.red * 1.04) { this.deny = .7; return; } // would over-rev
    const up = n > this.gear, ms = up ? b.ms : b.lift ? b.ms : b.ui === 'lever' || b.ui === 'multi' ? 110 : b.gap ? Math.max(b.ms * .8, 180) : clamp(b.ms * .75, 110, 260);
    this.shift = { t: 0, T: ms / 1000, from: this.rpm, to: n, up, bang: false }; this.tell('shift', b.whine || b.gap || (b.lift && this.c.flat) ? 1 : b.lift ? .75 : b.slip ? .4 : .6); }
  // moments a phone can answer with a vibration, made at the same instant as the sound: name, strength 0 to 1, when (seconds from now)
  tell(name, a = 1, wait = 0) { const q = this.cues || (this.cues = []); if (a > .03 && q.length < 12) q.push([name, Math.min(1, a), this.now + wait]); }
  heard() { const q = this.cues; if (!q || !q.length) return []; this.cues = []; return q.map(([n, a, t]) => [n, +a.toFixed(2), Math.round((t - this.now) * 1000)]); }
  wheel(g) { return this.v / (TAU * .316) * 60 * this.ratios()[g - 1] * this.regear; }
  bang(a, style = 'hard', wait = 0, bias = 0) { this.pops = Math.max(this.pops, a); if (this.real) this.fizz.add(a, style, wait, bias); this.bn = (this.bn || 0) + 1; this.ba = a; if (this.on && !this.cut) this.tell('bang', a, wait); }
  physics(dt) {
    this.now = (this.now || 0) + dt; const c = this.c, b = this.box; let thr, x = this.rpm / c.red, held = this.gas > .5;
    const F = this.fly, cold = 1 - this.temp, idle = Math.min(c.idle * (1 + .8 * cold) * (1 - .3 * this.rough), c.red * .4);
    if (this.later && (this.later.t -= dt) <= 0) { const m = this.later.m; this.later = null; if (this.on) this.msg(m); }
    if (this.on) this.temp = Math.min(1, this.temp + dt / 75 * (1 + 2.5 * (this.load || 0) * x));
    if (this.hold && (!this.on || (this.hold === 'roll' && !this.gear))) this.hold = '';
    this.retard = 0; let cutTorque = false, inGear = this.gear > 0 && b, foot = 0; if (this.ready > 0) this.ready -= dt;
    if (!this.on) thr = 0;
    else if (this.hold) thr = 1; // 2-step or rolling anti-lag: gas wide open, power cut by the spark
    else if (inGear && this.brake > .25 && this.v < .8 && !this.run && (held || this.slider > .12)) { // brake boosting: the car is held, the clutch or converter slips, the revs and the turbo build up
      foot = held ? 1 : this.slider; this.ready = 1.7; const tgt = idle + (c.red * (b.slip ? .45 : .62) - idle) * foot; thr = clamp((tgt - this.rpm) / (c.red * .07) + .16 + .1 * x, 0, 1); }
    else if (inGear) thr = this.run ? 1 : held ? 1 : this.slider;
    else if (held) thr = 1;
    else { const tgt = idle + (c.red * .995 - idle) * this.slider; thr = this.slider > .98 ? 1 : clamp((tgt - this.rpm) / (c.red * .07) + .16 + .1 * x, 0, 1); } // gas to the floor runs into the limiter
    const eco = HY[c.hybrid] && c.hmode === 'eco' && !this.push && !this.run && !this.hold; if (eco && inGear && thr < .95) thr *= .8;
    // full hybrid in Eco: with light gas and some battery the engine switches off and the motor drives alone
    this.elec = !!(eco && c.hybrid === 'full' && this.on && inGear && !this.shift && thr < (this.elec ? .4 : .3) && this.v < 30 && this.soc > (this.elec ? .12 : .2));
    const als = c.als && this.on && this.air.n && !c.diesel && thr < .1 && x > .35, roll = this.hold === 'roll';
    const cmd = foot || thr, lifted = this.pt - cmd > .4; this.pt = cmd; this.thr += (thr - this.thr) * Math.min(1, dt / (thr < this.thr && !inGear ? Math.max(F.hang, .012) : .035)); thr = this.thr;
    if (lifted && this.boost > .2 && !als && this.bov < .05 && !this.surge.on && !this.tutu.on && c.air !== 'sc' && this.air.n) { this.bov = clamp(this.boost, .3, 1.2); this.flut = 0; if (c.bov === 'flutter' && this.real) { this.surge.hit(this.bov, this.air.t[this.air.n - 1].hz); this.bov = 0; } else if (c.bov === 'fast') { this.tutu.hit(this.bov, c.flutHz); this.bov = 0; } else if (c.bov !== 'none') this.tell('blow', this.bov * Math.min(1, this.vFl)); }
    // rev limiter
    const lim = this.launch > 0 && this.run ? c.red * .55 : this.hold === 'two' ? c.red * (c.twoAt || .55) : c.red, waiting = this.launch > 0 && this.run, softly = c.lim === 'soft' || c.diesel, hyst = this.hold || waiting ? .045 : softly ? .006 : clamp((c.limDrop || 300) * (inGear ? .7 : 1) / lim, .01, .12); // how far the revs must drop before the power comes back
    if (this.rpm > lim) { if (!this.cut) { this.cut = true; if ((c.lim === 'spark' || this.hold || waiting) && !c.diesel && this.on) this.bang((waiting ? .5 : .75) + .35 * Math.random()); } } else if (this.rpm < lim * (1 - hyst)) { if (this.cut && !softly) this.kick = 1; this.cut = false; }
    this.kick = (this.kick || 0) * Math.exp(-dt / .03); // the first firings after a cut hit harder
    // in gear the shafts and mounts wind up and let go, so the engine jumps back and forth even though the car's speed hardly changes
    // bounce: the revs fall by the bounce size and climb back, at the chosen number of times a second (never quite even)
    const hard = !softly && !this.hold && !(this.launch > 0 && this.run) && this.on; if (this.cut && !this.wasCut) this.jit = .85 + .3 * Math.random(); if (this.cut && !this.wasCut && this.on && !softly) this.tell('limiter', this.hold ? .7 : 1); if (this.cut) this.rise = false; else if (this.wasCut && hard) this.rise = true; if (thr < .4) this.rise = false; this.wasCut = this.cut;
    const bounce = hard && (this.cut || this.rise) && thr >= .4, hop = 2 * (c.limRate || 14) * lim * hyst * (this.jit || 1) * dt, bobWas = this.bob || 0;
    this.bob = !inGear || this.shift ? 0 : this.cut && bounce ? Math.max(bobWas - hop, -lim * .14) : Math.min(0, bobWas + Math.max(hop, lim * dt));
    // a diesel has no spark to cut. The pump eases the fuel back and lets it in again, so the revs rise and fall in slow, soft waves. First dip is the biggest
    if (c.diesel && this.on && this.dz && !this.hold && !waiting && thr >= .4 && !this.shift && (this.gov ? this.rpm > lim * (1 - this.dz.wave * 3.2) : this.cut)) { const D = this.dz; if (!this.gov) { this.gov = 1; this.gp = 0; this.ga = 1.7; this.gj = 1; }
      this.gp += D.hunt * this.gj * dt; if (this.gp >= 1) { this.gp -= 1; this.gj = .88 + .24 * Math.random(); this.ga = .85 + .3 * Math.random(); } this.dipTo = D.wave * this.ga * (.5 - .5 * Math.cos(this.gp * TAU)); if (inGear) { this.cut = this.rpm - (this.bob || 0) > lim * .997; this.bob = -lim * this.dipTo * .8; } else this.cut = true; } else this.gov = 0;
    if (this.cut) cutTorque = true;
    if (roll) { this.miss = (this.miss || 0) - dt; if (this.miss < 0) { this.miss = .045 + .05 * Math.random(); if (!c.diesel) this.bang(.5 + .5 * Math.random()); } if (this.miss > .03) cutTorque = true; } // sparks are skipped, so the speed stays level while the turbo spins up
    if (als && Math.random() < 13 * dt) this.bang(.5 + .6 * Math.random());
    // boost
    const A = this.air, flow = clamp(x * (inGear ? .12 + .88 * thr : .5 + .5 * thr) * (thr < .06 ? .3 : 1), 0, 1.1), xc = c.hand || .5; let bar = 0, scw = A.sc ? 1 : 0;
    // supercharger to turbo: once the turbo has taken over it keeps the job through a gear change, and hands back only well below that speed
    if (A.hand) { if (x > xc) this.over2 = true; else if (x < xc - .2 || (thr < .1 && x < xc - .08)) this.over2 = false; scw = this.over2 ? 0 : 1; }
    // an electric clutch on the supercharger. It joins above scIn when the driver asks for power, and lets go at scOut.
    // With a turbo as well, it lets go early on light gas and stays in up to xc on full gas (Audi and VW 1.4 TSI: in at 1,500, out at 2,400, or 3,500 at the most)
    if (A.sc && c.clutch) { this.ask = thr > .15 ? .35 : (this.ask || 0) - dt; this.since = (this.since ?? 1) + dt; const j = !!this.joined, end = A.hand ? (thr > .6 ? xc : c.scIn + .45 * (xc - c.scIn)) : c.scOut >= 1 ? 9 : c.scOut, to = this.on && this.ask > 0 && x > c.scIn - (j ? .03 : 0) && x < end - (j ? 0 : .04);
      if (to !== j && this.since > .25) { this.joined = to; this.since = 0; if (this.on && this.real) this.works.clunk(to ? .16 : .05, to ? .5 : .32); } scw = this.joined ? 1 : 0; } else this.joined = false;
    this.scOn += (scw - this.scOn) * Math.min(1, dt / (c.clutch ? .09 : .06));
    // staged turbos: the valves open at xc and stay open through gear changes. They close when the revs are really low, or after the foot has been off the gas for half a second
    if (A.seq) { this.idleT = this.both && thr < .25 && !this.shift && x < xc - .07 ? (this.idleT || 0) + dt : 0; const to = this.both ? x > xc - .22 && this.idleT < .5 : x > xc; if (to !== this.both) { this.both = to; const push = Math.min(1.2, .45 + .6 * this.boost) * (.25 + .75 * thr); if (this.on && this.real && push > .2) { this.woosh.hit(push * (to ? 1 : .3), to); if (to) { this.dip = thr; this.tell('turbo', push); } } } } else this.both = false;
    this.flap += ((this.both ? 1 : 0) - this.flap) * Math.min(1, dt / .07); this.dip *= 1 - Math.min(1, dt / .13);
    for (let i = 0; i < A.n; i++) { const t = A.t[i]; const gate = !A.seq ? 1 : i ? (this.both ? 1 : .55 * clamp((x - xc + .17) / .15, 0, 1)) : this.both && !A.add ? .25 : 1;
      const tg = Math.max(wake(t, flow) * gate * (this.launch > 0 && this.run ? .75 : 1), (roll ? 1 : this.hold ? .75 : als ? .6 : .8 * foot) * gate); this.spool[i] += (tg - this.spool[i]) * Math.min(1, dt / (tg > this.spool[i] ? t.tau * (this.hold ? .6 : 1) : this.on ? .55 : 1.3)); }
    for (let i = A.n; i < 2; i++) this.spool[i] = 0;
    const sc = A.sc ? thr * this.scOn * scPart(c, x) : 0; bar = A.seq ? mix(A, c.bar || 0, [this.spool[0], this.spool[1] * this.flap], this.both ? 1 : 0, .5, sc) * (1 - .3 * this.dip) : mix(A, c.bar || 0, this.spool, x, xc, sc);
    this.bst += (bar * (A.sc && !A.n ? 1 : foot ? .2 + .7 * foot : inGear ? .15 + .85 * thr : thr < .06 ? .1 : .55 + .45 * thr) - this.bst) * Math.min(1, dt / .05);
    const sp1 = A.n ? this.spool[A.n - 1] : 0, loaded = SURGE[c.surge] && this.real && A.n && this.on && thr > .45 && sp1 > .3 && !this.surge.on; this.barking = loaded ? clamp((sp1 - .3) / .3, 0, 1) * Math.min(1.2, .45 + .55 * (c.bar || 0)) : 0; this.leak = loaded ? (SURGE[c.surge] + .76 * x) * (.4 + .6 * thr) : 1;
    this.boost = this.bst * (loaded ? this.press.rip : 1);
    // engine, gearbox, car
    if (this.vvt === 'lift') { const at = c.vvtAt || .6; if (this.camOn ? x < at - .03 : x > at) this.camOn = !this.camOn; } else this.camOn = false; // it swaps back a little lower, so it never flickers
    if (this.camOn && !this.camHit && this.on) this.tell('vtec', .5 + .5 * thr); this.camHit = this.camOn;
    this.cam += ((this.camOn && this.on ? 1 : 0) - this.cam) * Math.min(1, dt / .025);
    const wasGas = this.squirts, squirt = this.squirts = !!(this.nos && NOS[c.nos] && this.on && thr > .35 && x > .2 && !this.elec && this.bottle > 0); if (squirt && !wasGas) this.tell('nos', { small: .6, big: .8, huge: 1 }[c.nos] || .7); this.shot = 0; this.nosT = this.nos ? this.nosT + dt : this.nosT > 0 && this.nosT < .4 ? this.nosT + dt : 0; const vent = this.nosT > 0 && NOS[c.nos] && this.bottle > 0 && (!squirt || this.nosT < .7); this.purge += ((vent ? 1 : 0) - this.purge) * Math.min(1, dt / (vent ? .02 : .09)); this.gasOn += ((squirt ? 1 : 0) - this.gasOn) * Math.min(1, dt / .06); this.bottle = clamp(this.bottle + dt * (squirt ? -.1 : vent ? -.04 : this.nos ? 0 : .05), 0, 1);
    if (squirt && !cutTorque) this.shot = NOS[c.nos] * 7120.9 / Math.max(this.rpm, c.red * .3); const tq = breathe(c, x, this.cam) * trimAt(c, x, this.cam), pull = this.elec ? 0 : (cutTorque ? 0 : thr) * tq * (1 + this.boost * .85) + this.shot / this.nm;
    const drag = this.K * F.drag * (.16 + .6 * x) * (1 - thr * .85) * (c.over === 'fuelcut' ? 1.15 : 1);
    this.deny = Math.max(0, (this.deny || 0) - dt);
    if (inGear) {
      if (this.launch > 0) this.launch -= dt; this.runT = this.run ? (this.runT || 0) + dt : 0; if (this.runT > 24) { this.run = false; this.coast = true; }
      const R = this.ratios(), mass = 1450, auto = this.run || this.coast || c.auto, slipBox = b.slip, w1 = this.v / (TAU * .316) * 60 * this.regear, vary = b.cvt && !c.steps; let G = R[this.gear - 1] * this.regear, F = 0, F0 = 0;
      if (vary) { // CVT: pick the revs first, then slide the ratio to suit
        const want = Math.max(c.idle * 1.15, c.red * (.2 + .74 * Math.pow(thr, .8) * (c.sport ? 1 : .92))), g = clamp(want / Math.max(w1, 1), b.lo, b.hi); this.cv = (this.cv || b.hi) + (g - (this.cv || b.hi)) * Math.min(1, dt / .22); G = this.cv * this.regear; }
      if (this.brake && this.v > 0) F -= mass * 9 * this.brake;
      if (!this.shift) {
        const wr = vary ? w1 * this.cv : this.wheel(this.gear), holding = (this.run && this.launch > 0) || this.hold === 'two' || foot > 0; if (this.brake && !foot && F < 0) F0 = F;
        if (!holding) F += Math.min(this.nm * pull * G * .88 / .316 * (slipBox ? 1 + .9 * (1 - smooth(wr / c.red, .05, .42)) : 1), mass * (this.shot || this.ready > 0 ? 8.6 : 7));
        const lr = holding ? c.red : slipBox ? Math.max(c.idle, c.red * (.12 + .33 * thr)) : Math.max(c.idle, thr * c.red * .42, this.ready > 0 && this.v < 9 ? thr * c.red * .55 : 0);
        if (slipBox && !holding) { // torque converter: the engine runs ahead of the wheels until they catch up
          const lock = this.gear >= 3 ? .015 : .09, tgt = Math.max(wr * (1 + lock * thr), lr * (1 - .55 * smooth(wr / lr, 0, 1.4)) + wr * .55 * smooth(wr / lr, 0, 1.4)); this.rpm += (tgt - (this.rpm - bobWas)) * Math.min(1, dt / .13) + this.bob - bobWas; F -= (1 - thr) * this.nm * .1 * G / .316; }
        else if (holding || wr < lr) { this.rpm += (pull * this.K - (holding && cutTorque ? this.K * 1.1 : drag) + (this.rpm > lr && !holding ? -this.K * Math.max(1.2, pull * 1.15) : 0)) * dt; this.rpm = Math.max(this.rpm, c.idle * .9, wr); }
        else { this.rpm += (wr - (this.rpm - bobWas)) * Math.min(1, dt / .02) + this.bob - bobWas; F -= (cutTorque ? 1 : 1 - thr) * this.nm * .22 * G / .316; }
        if (auto && !vary && !holding && !roll) { const up = c.red * (this.run ? .97 : clamp((c.sport ? .62 : .36) + .62 * cmd, 0, .97));
          this.keep = this.brake ? 1.2 : Math.max(0, (this.keep || 0) - dt); if (this.gear < R.length && !(this.keep > 0 && cmd < .3 && wr < c.red * .9) && (slipBox ? this.rpm > up * 1.01 && wr > up * .85 : wr > up && this.rpm > up * .98)) this.change(1);
          else if (this.gear > 1) { const n = this.drop(cmd, up); if (n < this.gear) this.to(n); } }
        if (this.run && (vary ? this.cv <= b.lo * 1.02 : this.gear === R.length && this.rpm > c.red * .97)) { this.runTop += dt; if (this.runTop > .9) { this.run = false; this.coast = true; this.runTop = 0; } }
        if (this.run && !holding && F > 0 && F / mass < .35 + .4 * this.v * this.v / mass) { this.runTop += dt; if (this.runTop > 1.5) { this.run = false; this.coast = true; this.runTop = 0; } }
      } else {
        const S = this.shift, to = Math.max(c.idle, this.wheel(S.to)); S.t += dt; const u = clamp(S.t / S.T, 0, 1);
        if (S.up && b.lift && c.flat) { this.retard = 1; if (!S.bang && u > .1 && thr > .35) { S.bang = true; if (!c.diesel) this.bang(.75); } }
        else if (S.up && b.lift) this.thr = Math.min(this.thr, .05);
        else if (S.up && slipBox) { this.retard = .5; if (b.crack && !S.bang && u > .12 && thr > .35) { S.bang = true; this.pop(b.crack, S.T, thr, x); } F += Math.min(this.nm * tq * thr * G * .7 / .316, mass * 5); }
        else if (S.up) { this.retard = b.gap ? (u < .85 ? 1 : 0) : u < .6 ? 1 : 0; if (!b.gap) F += Math.min(this.nm * tq * thr * G * .55 / .316, mass * 4); if (!S.bang && u > .12 && thr > .35) { S.bang = true; this.pop(b.crack, S.T, thr, x); } }
        else if (!slipBox) this.thr = Math.max(this.thr, u < .7 ? .75 : .1);
        const e = u * u * (3 - 2 * u); this.rpm = S.from + (to - S.from) * e; if (u >= 1) { this.gear = S.to; this.shift = null; }
      }
      if (F0 && F > F0) F = F0 + (F - F0) * .15; // brakes are stronger than the engine
      if (roll) F = .34 * this.v * this.v + 180;
      const h = this.push && HY[c.hybrid] ? { ...HY[c.hybrid], kw: HY[c.hybrid].kw * 1.6, nm: HY[c.hybrid].nm * 1.6, cap: 0 } : HY[c.hybrid]; let want = 0;
      if (h && this.on) { const braking = this.brake && this.v > 1; if (braking || (thr < .08 && this.v > 3 && !this.shift)) want = -.6; else if (this.push && !this.hold && this.soc > .01) want = 1; else if (this.elec) want = Math.max(.12, thr * 2.2); else if (this.hold) want = 0; else if ((thr > (eco ? h.at * .5 : h.at) || (this.shift && this.shift.up && held)) && this.soc > .01) want = this.shift ? 1 : thr;
        if (want < 0 && this.soc >= .999) want = 0;
        const mr = this.elec ? Math.max(300, this.wheel(this.gear)) : this.rpm, t = want * motorNm(h, mr, want > 0 ? this.nm * pull : 0), W = t * mr * Math.PI / 30; if (!braking) F += t * G * .9 / .316; this.soc = clamp(this.soc - W * dt / h.J, 0, 1); }
      this.mot += (want - this.mot) * Math.min(1, dt / .06);
      this.v = Math.max(0, this.v + (F - .34 * this.v * this.v - (this.v > 0 ? 180 : 0) - (thr < .05 && !this.shift ? mass * .5 : 0)) / mass * dt);
    } else { if (this.gov) this.rpm += (lim * (1 - this.dipTo) - this.rpm) * Math.min(1, dt / .02); else if (bounce) this.rpm += this.cut ? -hop : hop; else this.rpm += (pull * this.K * F.up - (cutTorque ? drag + this.K * .55 * F.up : drag * (inGear ? 1 : F.up > 1 ? 1 : F.up))) * dt; this.v = Math.max(0, this.v - (this.brake ? 9 * this.brake : .6) * dt); this.mot *= Math.exp(-dt / .08); if (HY[c.hybrid] && this.on) this.soc = clamp(this.soc + dt * .012, 0, 1); }
    if (this.elec) this.rpm *= Math.exp(-dt / .12); // engine off
    if (this.on && this.rpm < idle * .92 && !inGear) this.rpm += (idle - this.rpm) * Math.min(1, dt / .12);
    if (this.on && !inGear && thr < .5 && this.rpm < idle * 1.35) { this.hunt = (this.hunt || 0) * .995 + this.rnd() * .1; this.rpm += this.hunt * idle * (.008 * F.lump * (this.vvt === 'phase' ? .4 : this.vvt ? .7 : 1) + .03 * cold) * dt * 30; }
    // just caught: the revs jump up, then settle. After a very cold start it stumbles for a while
    if (this.flare > .02) { this.flare *= Math.exp(-dt / .22); if (this.on && !inGear && thr < .5) this.rpm += Math.max(0, idle * (1 + 1.1 * this.flare) - this.rpm) * Math.min(1, dt / .07); }
    if (this.rough > .01) { this.rough *= Math.exp(-dt / 6); if (this.on && !inGear && thr < .5) { this.trip = (this.trip || 0) - dt; if (this.trip < -.35 - .5 * (1 - this.rough)) this.trip = .1 + .16 * Math.random(); if (this.trip > 0) this.rpm -= this.rpm * .3 * this.rough * dt / .13; } } else this.rough = 0;
    if (this.crk) { this.crank(dt); if (this.crk) this.crk.r = this.rpm; }
    if (this.on || this.crk) { if (this.rest.on) this.rest.end(); this.hot += ((this.on ? .25 + .75 * clamp(this.load * (.4 + x), 0, 1) : 0) * (this.temp < 1 ? .5 : 1) - this.hot) * dt / 9; }
    else if (this.rest.on) { const q = this.rest, turn = this.phase / c.cycle * this.n; this.rpm = Math.min(q.step(dt, turn, c.idle, k => this.tell('idle', clamp(k, .12, 1))), this.rpm + 400); }
    this.rpm = clamp(this.rpm, 0, c.red * 1.12); if (!this.on && !this.crk && this.rpm < (this.rest.on ? 15 : 60)) this.rpm = 0;
    // idle: one soft rock of the engine every two turns, felt when standing. Few cylinders, a lumpy cam, a diesel and stiff mounts rock more
    if (this.on && !this.elec && !this.hold && thr < .3 && this.v < 1.5 && this.rpm < idle * 1.5 && this.rpm > 60) { this.rock = (this.rock || 0) + this.rpm / 120 * dt; const every = this.rpm > 1500 ? 2 : 1; if (this.rock >= every) { this.rock %= every; this.tell('idle', clamp((1.5 / Math.sqrt(this.n) + (c.diesel ? .25 : 0) + (F.lump - 1) * .12) * ({ soft: .6, medium: .8, hard: 1, solid: 1.2 }[c.mount] || .8), .12, 1)); } } else this.rock = 0;
    if (this.on && !this.wasOn) this.tell('start', 1); this.wasOn = this.on; if (this.deny > 0 && !this.denied) this.tell('deny', 1); this.denied = this.deny > 0;
    // overrun: throttle shut, revs high
    const over = this.on && thr < .1 && x > .32 && !this.shift && !this.elec; this.over = over;
    if (over && !c.diesel && c.over !== 'fuelcut') { const R = Math.random, st = POPS[c.over] ? c.over : 'burble';
      // each time you lift off is different: how soon it starts, how busy, how deep, and how fast the fuel burns away
      if (!this.lift) this.lift = { t: 0, from: .05 + .22 * R(), rate: (.55 + R()) * { burble: 9, crackle: 13, bangs: 8 }[st], bias: (R() - .5) * .7, fade: .9 + 1.8 * R(), big: .8 + .5 * R() };
      const Q = this.lift; Q.t += dt; if (Q.t > Q.from && R() < Q.rate * (.25 + .75 * Math.exp(-(Q.t - Q.from) / Q.fade)) * (.5 + .8 * x) * dt) { // often a few come together, a few firings apart
        const beat = 60 / Math.max(this.rpm, 600) * (c.cycle / 360) / this.n, more = R(), n = more < .5 ? 1 : more < .78 ? 2 : more < .93 ? 3 : 5; let w = 0; for (let i = 0; i < n; i++) { this.bang({ burble: .24, crackle: .42, bangs: .8 }[st] * Q.big * (i ? .4 + .8 * R() : 1), st, w, Q.bias); w += beat * Math.ceil(R() * 4) * (.85 + .3 * R()); } } }
    if (!over) this.lift = null;
    this.load = !this.on ? .03 : cutTorque && (this.hold || (this.launch > 0 && this.run)) ? .55 : this.gov ? .42 - .3 * Math.sin(this.gp * TAU) : cutTorque ? (softly ? .5 : .04) : this.retard === 1 ? (this.box && this.box.gap ? .1 : .3) : this.retard ? .6 : over && c.over === 'fuelcut' ? .06 : .15 + .85 * thr;
    if (c.diesel && this.on && !cutTorque) this.load = Math.max(this.load, .3);
    // per-block sound settings
    const cyc = Math.max(this.rpm, 40) * 6 / c.cycle, T1 = clamp((c.cycle === 360 ? 22 : 30) / 360 * 60 / Math.max(this.rpm, 200), .0004, .0045);
    this.k1 = Math.exp(-1 / (T1 * this.fs)); this.k2 = Math.exp(-1 / (T1 * .16 * this.fs)); this.pg = 1.5 / Math.sqrt(1 + 7 * this.n * T1 * cyc);
    this.dp = this.rpm * 6 / this.fs; this.x = x; if (this.dz) this.burn.tune(this.rpm, clamp(this.load, 0, 1), Math.min(1, this.boost), clamp(x, 0, 1.1));
    // the big lobe lets the runners breathe: a higher, harder howl and a sharper bark from the exhaust. On the small lobe it is muffled
    if (this.vvt === 'lift' && Math.abs(this.cam - this.camWas) > .01) { this.camWas = this.cam; const h = this.runHz * (.92 + .3 * this.cam); this.run1.set(h, 1.3 + .4 * this.cam, this.fs); this.run2.set(h * 2.05, 1.5, this.fs); }
    if (this.cog) { const g = this.gear, S = this.shift, G = g ? this.ratios()[g - 1] : 8; this.cogs.set(g ? this.rpm : 0, g ? this.v / (TAU * .316) * 60 * 3.9 * this.regear : 0, G, S ? .15 : this.brake || this.thr < .08 ? -.45 : this.cut ? .2 : this.thr, this.x);
      if (S && !this.wasShift) this.cogs.clack(.9); else if (g && !this.wasGear) this.cogs.clack(.55); this.wasShift = !!S; this.wasGear = g; this.slack = this.on && this.kin !== 'stick' && (!g || (this.thr < .2 && this.x < .3)) ? .5 : 0; }
    if (this.kin) { const g = this.gear, S = this.shift, W = this.works, out = this.v / (TAU * .316) * 60, k = this.kin;
      if (S && !this.wasS) W.shift(k, S.up, this.thr); else if (g && !this.wasG && this.on) W.engage(k); this.wasS = !!S; this.wasG = g;
      // torque converter: the oil pump and the slipping oil whine, most while the engine runs ahead of the wheels. Chain CVT: the links hit the pulleys
      const slip = g && this.box.slip ? clamp(1 - this.wheel(g) / Math.max(this.rpm, 1), 0, 1) : 0, hz = this.rpm / 60;
      if (k !== 'old') W.set(hz, 0, 0); else if (k === 'auto' || k === 'drag') W.set(hz * 11, hz * 11 * (1 - .5 * slip), (k === 'drag' ? .5 : .38) * Math.min(1, this.x * 2) * (g ? .3 + .9 * slip * (.3 + .7 * this.thr) : .15));
      else if (k === 'cvt') W.set(hz * 22, Math.min(out / 60 * 55, 7000), g ? .45 * (.25 + .75 * this.thr) * Math.min(1, this.v / 6) : 0);
      else W.set(hz, 0, 0); }
    if (this.real && A.sc) this.blower.set(c.sct, this.rpm * (c.clutch ? .2 + .8 * this.scOn : 1), c.scRatio || c.turns, clamp(this.thr * (.35 + .65 * clamp(this.load, 0, 1)), 0, 1), x, this.scOn, this.rpm / 60 * this.n / (c.cycle / 360), c.scTone || 1);
    this.wh.set(2600 + 1500 * Math.min(1, this.boost), .8, this.fs);
    if (this.real) for (let k = 0; k < A.n; k++) this.suck[k].set(A.t[k].hz, this.spool[k], clamp(this.spool[k] * (.12 + .88 * this.thr) * (.55 + .45 * this.x), 0, 1), this.thr, c.filter !== 'box');
    if (this.real) { const o = this.dz ? MIXD : MIXP; this.drv = DR.base + DR.load * clamp(this.load, 0, 1) * (.4 + .6 * clamp(x, 0, 1)); this.wet = .12 + .88 * smooth(x, .15, .6); this.mix.room = o.room * (.35 + .65 * smooth(x, .1, .6)) * (c.ear === 'cabin' ? .5 : 1); this.mix.tune(this.rpm / 60 * this.n / (c.cycle / 360), x, clamp(this.load, 0, 1), o); }
    if (this.real) { this.jet[0].set(450 + 650 * clamp(x, 0, 1), .7, this.fs); this.jet[1].set(480 + 690 * clamp(x, 0, 1), .7, this.fs);
      for (let k = 0; k < 2; k++) { const want = this.D[k] * (1.07 - .14 * clamp(this.load, 0, 1)); this.Df[k] += ((want) - this.Df[k]) * (this.Df[k] ? .02 : 1); } }
  }
  process(L, R) {
    const c = this.c, fs = this.fs, N = L.length; if (!c) return; const s = this.sil, w = this.w, two = c.two, A = this.air, real = this.real;
    const turboMuf = A.n ? .72 : 1, tl = A.n ? .7 : 1; this.pipe.forEach(p => p.l1.f(s[0] * this.V.tone * (this.dz ? .42 : c.diesel ? .55 : 1) * tl * (.65 + .7 * (this.load || 0)), fs));
    for (let i = 0; i < N; i++) {
      if (i % 32 === 0) this.physics(32 / fs);
      this.phase += this.dp; 
      if (this.phase >= c.cycle) { while (this.ptr < this.n) this.fire(this.ev[this.ptr], (this.phase - this.ev[this.ptr++].f) / this.dp); this.phase -= c.cycle; this.ptr = 0; }
      while (this.ptr < this.n && this.ev[this.ptr].f <= this.phase) this.fire(this.ev[this.ptr], (this.phase - this.ev[this.ptr++].f) / this.dp);
      const nz = this.rnd(), nz2 = this.rnd(), ln = this.nl.p(nz); let b0 = 0, b1 = 0, flow = 0, knock = 0;
      for (let j = 0; j < this.n; j++) { const y = this.cyl[j]; if (real) { if (y.late) { y.s1 += y.late; y.s2 += y.late; y.late = 0; } if (y.wait >= 0) { if (y.wait < 1) { const q = y.amp * (1 - y.wait); y.s1 += q; y.s2 += q; y.late = y.amp - q; y.wait = -1; this.tk += .5 + .5 * this.rnd() * this.rnd(); } else y.wait--; } }
        else if (y.wait >= 0 && y.wait-- === 0) { y.s1 += y.amp; y.s2 += y.amp; }
        const p = y.s1 - y.s2; y.s1 *= this.k1; y.s2 *= this.k2; if (y.ex) b1 += p; else b0 += p; flow += p; if (y.k > 1e-4) { knock += y.k; y.k *= .9915; } }
      // unburnt fuel lighting in the exhaust
      if (this.fizz.live) { this.fizz.next(nz2); b0 += this.fizz.o[0] * POPL; b1 += this.fizz.o[1] * POPL; }
      if (this.burp.on) { const q = this.burp.next(nz2) * BURP * this.vBox; b0 += q; b1 += q * .85; }
      if (real) this.pops *= .9962; else if (this.pops > 1e-3) { const q = this.pops * (nz * .8 + ln * 1.6) * 2.2; b0 += q; b1 += q * .8; this.pops *= .9962 - .0006 * (48000 / fs - 1); }
      const g = this.pg;
      if (real) { // gas rushing out of the valves: noise that only sounds while gas is moving, and grows with the revs
        const xx = clamp(this.x, 0, 1.1), jk = (this.vvt === 'lift' ? .7 + .95 * this.cam : 1) * (.2 + .5 * xx * xx) * (.3 + .7 * this.load) * (.55 + .45 * this.V.grit);
        b0 = b0 * g; b1 = b1 * g; b0 += Math.abs(b0) * this.jet[0].p(nz) * jk; b1 += Math.abs(b1) * this.jet[1].p(nz2) * jk; }
      else { b0 = b0 * g * (1 + nz * .22 * this.load * this.V.grit); b1 = b1 * g * (1 + nz2 * .22 * this.load * this.V.grit); }
      const o = [b0, b1];
      for (let k = 0; k < 2; k++) { const P = this.pipe[k]; let y = o[k] - P.hp.p(o[k]);
        // a strong pressure wave travels faster than a weak one, which sharpens its front
        y = y - s[2] * (this.dz ? .1 : real ? this.echo : 1) * P.lp.p(real ? P.d.getF(clamp(this.Df[k] - this.last[k] * 5 * this.load, 2, 4090)) : P.d.get(this.D[k])); this.last[k] = clamp(y, -1.5, 1.5); P.d.put(y); const z = y - (real ? .09 : .32) * P.s.get(this.S[k]); P.s.put(z * .9); o[k] = z; }
      let a = o[0], b = o[1];
      if (c.pipe === 'x') { const m = (a + b) * .62; a = m + (a - b) * .1; b = m - (a - b) * .1; a -= .55 * this.cross[0].p(a); b -= .55 * this.cross[1].p(b); }
      else if (c.pipe === 'h') { const la = this.cross[0].p(a), lb = this.cross[1].p(b); a = a * .72 + lb * .75; b = b * .72 + la * .75; }
      else if (c.pipe === 'y' || c.pipe === 'one') { a = b = (a + b) * .72; }
      const P0 = this.pipe[0], P1 = this.pipe[1]; a = P0.l2.p(P0.l1.p(a)) ; b = P1.l2.p(P1.l1.p(b));
      if (this.boxed) { const Q = this.cans; a = Q[2].p(Q[0].p(a)); b = Q[3].p(Q[1].p(b)); }
      const bd = this.dz ? .1 : real ? .65 : 1; a = (a + bd * (1.5 * this.V.res * this.body[0][0].p(a) + .9 * this.body[0][1].p(a))) * s[3] * turboMuf; b = (b + bd * (1.5 * this.V.res * this.body[1][0].p(b) + .9 * this.body[1][1].p(b))) * s[3] * turboMuf;
      // intake roar, valve gear, diesel knock
      let intake, tick;
      if (real) { // induction howl: the intake runners ring harder as the throttle opens and the revs climb
        const src = flow * g * (1 + 1.4 * nz), open = this.dz ? 0 : this.thr * this.thr * (.15 + .85 * smooth(this.x, .3, .9));
        intake = this.ind.p(flow * g * ln * 3) * .3 * this.thr + (this.run1.p(src) + .45 * this.run2.p(src)) * .55 * open * (this.vvt === 'lift' ? .55 + 2.4 * this.cam : 1);
        // valve gear: a small metal tap for each valve event, not a steady hiss
        this.tk *= .93; const tap = this.tk * nz; tick = c.kind === 'wankel' || two || this.dz ? 0 : (.7 * this.v1.p(tap) + .2 * this.v2.p(tap)) * (.03 + .09 * this.x) * (1 + .3 * (1 - this.temp)); }
      else { intake = this.ind.p(flow * g * ln * 3) * .55 * this.thr; tick = c.kind === 'wankel' || two ? 0 : (nz - ln) * .012 * (.3 + this.x); }
      intake *= this.vIn; let m = intake + tick + (this.dz ? this.burn.next(nz, nz2) : c.diesel ? this.kn.p(knock * nz) * 9 + this.kn2.p(knock * nz2) * 6 : 0);
      // engine shake carried through the mounts into the body, louder from the driver's seat
      const M = this.mnt; if (M.body) { const shake = this.shell.p(flow * g); m += shake * M.body * (c.ear === 'cabin' ? 2.2 : 1) * .8; if (M.rattle) m += this.rat.p(Math.max(0, shake) * nz2) * M.rattle * 9 * (c.ear === 'cabin' ? 2 : 1); }
      // supercharger: two rotors with three lobes give six pulses a turn. Twin-screw is higher and cleaner. Centrifugal is a blade whistle
      if (real) { if (A.sc && (this.scOn > .01 || this.blower.lv > .002)) m += this.blower.next(nz, nz2) * BLOW * (c.scSoft || 1) * (c.whine == null ? 1 : c.whine); }
      else if (A.sc && this.scOn > .01) { const r = c.scRatio || (c.sct === 'centrifugal' ? 9 : 2.1), hz = this.rpm / 60 * r * (c.sct === 'roots' ? 6 : c.sct === 'screw' ? 8 : 12), want = this.scOn * (.18 + .82 * this.thr * (.3 + .7 * clamp(this.load, 0, 1))) * Math.pow(Math.min(1, this.x * 1.12), 1.35), lv = (this.wl = (this.wl || 0) + (want - (this.wl || 0)) * 45 / fs) * (c.whine == null ? 1 : c.whine);
        if (hz < fs * .42) { w[0] = (w[0] + hz / fs) % 1; const t = w[0] * TAU; m += lv * (c.sct === 'roots' ? .085 * (Math.sin(t) + .5 * Math.sin(2 * t) * (hz < fs * .2) + .25 * Math.sin(3 * t) * (hz < fs * .14)) : c.sct === 'screw' ? .075 * (Math.sin(t) + .22 * Math.sin(2 * t) * (hz < fs * .2)) : .05 * Math.sin(t)); }
        if (c.sct === 'centrifugal') { w[1] = (w[1] + hz / 4 / fs) % 1; m += lv * .045 * Math.sin(w[1] * TAU); } }
      const own = m; if (real) for (let k = 0; k < A.n; k++) m += this.suck[k].next((c.whine == null ? 1 : c.whine) * (this.dz ? .3 : 1)) * (this.dz ? .4 : 1) * SUCK * this.vIn / Math.sqrt(A.n);
      else for (let k = 0; k < A.n; k++) { const t = A.t[k], sp = this.spool[k]; w[2 + k] = (w[2 + k] + (260 + (t.hz - 260) * Math.pow(sp, .8)) / fs) % 1; m += (t.soft || 1) * .05 * sp * (.35 + .65 * this.thr) * (c.whine == null ? 1 : c.whine) * Math.sin(w[2 + k] * TAU); }
      if (A.n && !real) m += this.wh.p(nz2) * .11 * Math.min(1, this.boost) * (.3 + .7 * this.thr) * this.vIn;
      if (this.barking > 0) m += this.press.load(nz2, this.leak, .55 + .45 * this.spool[A.n - 1], this.barking, A.t[A.n - 1].hz) * BARK * this.vFl; else if (this.press.p) this.press.rest();
      if (A.seq && real) m += this.woosh.next(nz2, this.on ? this.spool[1] * (1 - this.flap) * this.thr : 0) * WOOSH * this.vSt;
      if (this.surge.on) { m += this.surge.next(nz, this.thr) * FLUT * this.vFl; if (this.surge.beat) { this.tell('flutter', this.surge.beat * Math.min(1, this.vFl)); this.surge.beat = 0; } }
      if (this.tutu.on) { m += this.tutu.next(nz, this.thr) * TUT * this.vFl; if (this.tutu.beat) { this.tell('flutter', this.tutu.beat * Math.min(1, this.vFl)); this.tutu.beat = 0; } }
      if (this.bov > .002 && c.bov !== 'none') { this.flut += 1 / fs; const ch = c.bov !== 'blow' ? Math.pow(Math.max(0, Math.sin(TAU * (26 - 14 * this.flut) * this.flut)), 2) * 1.6 : 1; m += this.wh.p(nz) * .7 * this.bov * ch * this.vFl; }
      this.bov *= 1 - (c.bov !== 'blow' ? 4.5 : 8) / fs;
      if (A.n) { const air = m - own, q = Math.abs(air - this.airL.p(air)); this.airE += (q - this.airE) * (q > this.airE ? 60 : 12) / fs; const cap = AIRCAP * this.engH; this.airG += (Math.min(1, cap / Math.max(this.airE, 1e-4)) - this.airG) * 90 / fs; m = own + air * this.airG; } // turbo air never covers the engine
      const cog = (this.cog ? this.cogs.next(nz, this.slack) * COG * this.vGear : 0) + (this.kin ? this.works.next(nz, nz2) * WORKS * this.vBox : 0); if (c.ear !== 'cabin') m += cog;
      if (this.gasOn > .003) m += (this.gasP.p(nz2) * .55 + this.gasP2.p(nz) * .3) * this.gasOn * .3; // nitrous hiss
      if (this.purge > .003) { this.pf = .9 * (this.pf || 0) + .1 * nz2; m += ((this.gasP.p(nz2) * .8 + this.gasP2.p(nz) * .6) * (1 + .5 * ln) + (nz - this.pf) * .1) * this.purge * .5; } // the purge jet, a sharp hiss
      if (this.starter.to || this.starter.lv > .002 || this.starter.low > .001) m += this.starter.next(nz, nz2) * CRANK * this.vCrank; if (this.rest.on) m += this.rest.next(nz, nz2) * this.vStop;
      const hy = HY[c.hybrid];
      if (hy && this.on) { const hz = this.gear && !this.elec ? this.rpm / 60 * 13 : this.v * 45, lv = (.12 + .88 * Math.abs(this.mot)) * Math.min(1, hz / 250) * (c.hybrid === 'assist' ? .5 : 1) * (c.whine == null ? 1 : c.whine);
        if (lv > .003) { // nearly silent: a soft low hover that rises a little with speed and slowly swells. No whine and no switching note
          const W = this.mw, f = 68 + 95 * Math.min(1, hz / 1800); W[0] = (W[0] + f / fs) % 1; W[1] = (W[1] + (f * 1.5 + .8) / fs) % 1; W[2] = ((W[2] || 0) + 1.7 / fs) % 1; this.air0 = (this.air0 || 0) + .035 * (nz - (this.air0 || 0));
          m += lv * (.85 + .15 * Math.sin(W[2] * TAU)) * (.016 * Math.sin(W[0] * TAU) + .006 * Math.sin(W[1] * TAU) + .03 * this.air0); } }
      // even out loudness gently so quiet and huge engines both fit
      const camUp = this.vvt === 'lift' ? .92 + .24 * this.cam : 1, raw = Math.abs(a) + Math.abs(b); this.lvl += (raw - this.lvl) * (raw > this.lvl ? .0004 : .00003); const ag = 1.25 / (.1 + this.lvl);
      a *= ag * (real ? .8 : 1); b *= ag * (real ? .8 : 1); if (real && !this.dz) { const k = this.drv, z = .32, n = Math.tanh(z * k); const u = DR.mix * this.wet; a = (1 - u) * a + u * (Math.tanh((a * .9 + z) * k) - n) / (k * .62); b = (1 - u) * b + u * (Math.tanh((b * .9 + z) * k) - n) / (k * .62); }
      const loud = (this.dz ? .85 : 1) * (.35 + .65 * clamp(this.load * .7 + this.x * .45, 0, 1)) * camUp * this.loudBox;
      let l = a * .82 + b * .34, r = b * .82 + a * .34; { const e = l * loud + own, q = Math.abs(e - this.engL.p(e)); this.engE += (q - this.engE) * 25 / fs; this.engH = Math.max(this.engE, this.engH * (1 - .55 / fs)); } l = l * loud + m; r = r * loud + m;
      { const to = this.crk && this.crk.clip ? 0 : 1; if (this.join !== to) this.join = to ? Math.min(1, this.join + 1 / (.2 * fs)) : Math.max(0, this.join - 1 / (.04 * fs)); if (this.join < 1) { const j = this.join * this.join * (3 - 2 * this.join); l *= j; r *= j; } this.cl = this.cr = 0; if (this.clip) { this.cl = this.startClip(); this.cr = this.clipR || 0; if (!real || c.ear !== 'outside') { l += this.cl; r += this.cr; this.cl = this.cr = 0; } } }
      l -= this.dc[0].p(l); r -= this.dc[1].p(r);
      if (c.ear === 'cabin') { l = this.cab[0].p(l) * 1.7 + l * .1; r = this.cab[1].p(r) * 1.7 + r * .1; l += cog * 2.1; r += cog * 2.1; }
      else if (c.ear === 'tunnel') { const q = (l + r) * .5, d = this.rv; let sum = 0; for (let k = 0; k < 4; k++) { const e = d[k].get(d[k].n - 1); sum += e; d[k].put(q * .5 + e * (.74 - k * .03)); } l = l * .75 + (d[0].get(9) * .1 + sum * .3); r = r * .75 + sum * .3; }
      else if (c.ear === 'radio') { let q = (l + r) * .7; q = this.rad[0].p(q); q -= this.rad[1].p(q); q = Math.tanh(q * 4) * .5 + nz * .006; l = r = q; }
      const run = this.rpm > 0 || this.elec || this.crk || this.clip || this.purge > .003 || this.starter.lv > .002 || this.studio.tail > .0005 || this.rest.on ? 1 : 0;
      if (real) { // round off only the tallest peaks, so loud high revs stay clean instead of buzzing
        const X = this.mix; X.next(l, r); l = X.L + this.cl; r = X.R + this.cr; if (this.studio.on) { const Z = this.studio; Z.next(l, r); l = Z.L; r = Z.R; }
        const p = Math.max(Math.abs(l), Math.abs(r)) * 1.2; this.top = Math.max(p, (this.top || 0) * (1 - 7 / fs)); const k = 1.2 * Math.min(1, 1.9 / Math.max(this.top, .01)); l = this.soft(l * k); r = this.soft(r * k); } else { l = Math.tanh(l * 1.15); r = Math.tanh(r * 1.15); }
      L[i] = l * this.vol * .9 * run; if (R) R[i] = r * this.vol * .9 * run;
    }
  }
  soft(v) { const a = Math.abs(v); return a < .6 ? v : Math.sign(v) * (.6 + .4 * Math.tanh((a - .6) / .4)); }
  fire(y, over) { const c = this.c, wob = 1 + this.rnd() * (.03 + .13 * (1 - this.load)); y.amp = (.14 + this.load * .86) * (1 + this.boost * .3 + this.gasOn * .25) * y.tr * wob; if (this.cut && (this.hold || (this.launch > 0 && this.run))) y.amp *= .6; else if (this.cut && c.lim !== 'soft' && !c.diesel) y.amp *= .25; else if (this.kick > .02) y.amp *= 1 + .35 * this.kick;
    if (this.real && !c.diesel) y.amp *= 1 + y.par * this.banks * smooth(this.rpm / 60 * this.beats / (c.cycle / 360), 90, 300);
    const q = this.crk, hit = q && Math.random() < q.p; if (hit) { y.amp = (.5 + .5 * Math.random()) * y.tr; q.kick = Math.min(q.kick + this.c.idle * (.16 + .2 * Math.random()) / Math.sqrt(this.n / 4), this.c.idle * .55); }
    if (this.rough && this.on && Math.random() < .28 * this.rough) y.amp *= .45; // a cylinder that did not light
    if (this.temp < 1) { const cold = 1 - this.temp; y.amp *= 1 + this.rnd() * .22 * cold; if (this.rnd() > 1 - .07 * cold) y.amp *= .6; }
    // exhaust valve opens about 130 degrees after the bang (sooner on a two-stroke or Wankel)
    const after = ((c.cycle === 360 ? 95 : 130) / Math.max(this.rpm, 100) / 6 + y.h) * this.fs;
    if (this.real) { // exact timing between samples, plus the small cycle to cycle scatter of real combustion
      const cold = 1 - this.temp, scatter = (.1 + .75 * (1 - this.load)) * (1 + 1.4 * cold) * (1 + .15 * (this.fly.lump - 1) * (1 - this.load)) * this.V.rough * (this.rnd() + this.rnd()) / 6 / Math.max(this.rpm, 100) * this.fs; y.wait = clamp(after + scatter - clamp(over || 0, 0, 1), 0, 20000); }
    else y.wait = Math.max(0, Math.round(after) % 20000); if (this.dz) { const l = this.load, boost = Math.min(1, this.boost); if (this.on || hit) this.burn.hit((.5 + .5 * l) * (1 + .3 * boost) * y.tr * (1 + this.rnd() * .06), (.62 + .38 * l) * (1 - .4 * boost * l) * (1 - .3 * this.x) * y.kv * (.82 + .18 * this.rnd()) * (1 + .2 * (1 - this.temp)), 7 / Math.max(this.rpm, 100) / 6 * this.fs); }
    else if (c.diesel) y.k = (.55 + .45 * this.load) * (1 - .35 * this.x) * (.8 + .2 * this.rnd()); }
  // ped = where the driver's foot is. Unlike the throttle it does not dip in a gear change or at the rev limit
  state() { return { cue: this.heard(), rpm: this.rpm, shot: this.shot || 0, joined: !!this.joined, thr: this.thr, ped: !this.on ? 0 : this.run || this.hold || this.gas > .5 ? 1 : this.slider, boost: this.boost, sp: this.spool.slice(), sc: this.air && this.air.sc ? this.scOn : 0, gear: this.gear, v: this.v, ratio: this.box && this.box.cvt && !this.c.steps ? this.cv || this.box.hi : 0, deny: this.deny > 0, cut: this.cut, shift: !!this.shift, run: this.run, launch: this.run && this.launch > 0, pop: this.pops, bn: this.bn || 0, ba: this.ba || 0, nm: this.nm * (1 + this.boost * .85), over: !!this.over, cam: this.cam, both: this.both, soc: this.soc, mot: this.mot, hold: this.hold || '', ev: !!this.elec, bottle: this.bottle, nos: this.gasOn > .3, purge: this.purge, crank: !!this.crk, fails: this.fails, tries: this.tries, rough: this.rough, push: !!this.push && Math.abs(this.mot) > .1, temp: this.temp }; }
  // one button does both jobs: standing still it is the 2-step, on the move it is rolling anti-lag
  stepButton(v) { const c = this.c, still = !this.gear || !this.box || this.v < 2.5; this.hold = !v || !c || this.run ? '' : still ? (c.step2 ? 'two' : '') : c.roll && !this.shift ? 'roll' : ''; }
  msg(m) { if (m.studio) this.studio.set(m.studio); if (this.crk && !m.start && !m.stop && (m.to || m.change)) { this.crk.next = m; return; } if (m.clips) this.clips = { ...this.clips, ...m.clips }; if (m.stop) { this.hush(); this.crk = this.later = null; this.starter.set(this.starter.hz, 0); this.rough = 0; }
    if (m.step != null) this.stepButton(m.step); if (m.nos != null) this.nos = !!m.nos; if (m.push != null) this.push = !!m.push; if (m.set) this.set(m.set); if (m.reset) { this.soc = .9; this.gear = 0; this.v = 0; this.shift = null; this.run = this.coast = false; this.launch = 0; } if (m.gas != null) { this.gas = m.gas; if (m.gas) this.coast = false; } if (m.slider != null) { this.slider = m.slider; if (m.slider > .03) this.coast = false; } if (m.brake != null) { this.brake = m.brake; if (m.brake) { this.stopRun(); this.hold = ''; } } if (m.vol != null) this.vol = m.vol; if (m.start) this.start(m.start === 'now'); if (m.stop) { if (this.on && this.real && !this.elec && this.rpm > 100) this.rest.begin(Object.keys(CRANKS).find(k => CRANKS[k] === crankOf(this.c)), this.c, this.rpm, this.n, this.hot); this.on = false; this.run = this.coast = false; this.gear = 0; this.shift = null; } if (m.go) this.go(m.launch); if (m.stopRun) this.stopRun(); if (m.change) { this.run = this.coast = false; this.change(m.change); } if (m.to != null) { this.run = this.coast = false; this.to(m.to); } }
}
G.EngineSim = EngineSim; G.EngineNos = NOS; G.EngineBox = BOX; G.EngineBoxKind = family; G.EngineDiesel = DZ; G.EngineAir = AIR; G.EngineVoice = VOICE; G.engineCurve = curve; G.engineShape = fitShape;
if (typeof registerProcessor === 'function') registerProcessor('engine-lab', class extends AudioWorkletProcessor {
  constructor() { super(); this.s = new EngineSim(sampleRate); this.k = 0; this.port.onmessage = e => this.s.msg(e.data); }
  process(_, o) { const [l, r] = o[0]; this.s.process(l, r); if (++this.k % 12 === 0 || (this.s.cues && this.s.cues.length)) this.port.postMessage(this.s.state()); return true; } });
})(globalThis);
