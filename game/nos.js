// Game-only additions on top of the Engine lab model: nitrous, better brakes, rolling start and wind noise.
// dsp.js is not changed. Loaded after it, both in the audio worklet and in the page.
(function (G) {
class RunSim extends G.EngineSim {
  set(c) { super.set(c); this.nm0 = this.nm; }
  msg(m) {
    if (m.nos != null) this.nos = m.nos;
    if (m.grip != null) this.grip = m.grip;
    if (m.dens != null) this.dens = m.dens;
    if (m.scrub != null) this.scrub = m.scrub; // tyres that slide in a bend slow the car
    super.msg(m);
    if (m.vset != null) this.v = Math.max(0, m.vset);
    if (m.crash) { this.cr = Math.max(this.cr || 0, m.crash); this.ct = 0; }
    if (m.scrape != null) this.sc_ = m.scrape;
    if (m.echo != null) this.ec = m.echo;
    if (m.roll) { const R = this.ratios(); let n = 1; this.v = m.roll; while (n < R.length && this.wheel(n) > this.c.red * .6) n++; this.gear = n; this.rpm = this.wheel(n); this.shift = null; }
  }
  physics(dt) {
    this.nm = this.nm0 * (this.nos ? 1.35 : 1);
    const v0 = this.v; super.physics(dt); if (this.dens && this.v > v0) this.v = v0 + (this.v - v0) * this.dens; // cold air pulls harder, hot air less
    if (this.scrub) this.v = Math.max(0, this.v - this.scrub * dt);
    if (this.brake) this.v = Math.max(0, this.v - (this.grip || 0) * dt);
    else if (this.nos && this.v < 100) this.v += 3.5 * dt;
  }
  process(L, R) {
    super.process(L, R);
    const wind = Math.min(1, this.v / 80) ** 2 * .16 * this.vol, hiss = this.nos ? .07 * this.vol : 0;
    let a = this.wa || 0, b = this.wb || 0, p = this.wp || 0;
    for (let i = 0; i < L.length; i++) {
      const n = Math.random() * 2 - 1; a += (n - a) * .07; b += (a - b) * .5;
      const s = b * wind * 2.4 + (n - p) * hiss; p = n; L[i] += s; if (R) R[i] += s;
    }
    this.wa = a; this.wb = b; this.wp = p;
    if (this.cr > .004 || this.sc_) {
      const fs = this.fs, M = this.metal || (this.metal = [[311, .5, 9], [523, .36, 12], [877, .3, 15], [1430, .22, 19], [2210, .16, 26]].map(([f, g, d]) => ({ f, g, d, p: Math.random() * 6 })));
      let lo = this.cl || 0, gr = this.cg || 0;
      for (let i = 0; i < L.length; i++) { const t = this.ct = (this.ct || 0) + 1 / fs, n = Math.random() * 2 - 1, k = this.cr || 0; let y = 0;
        if (k > .004) { lo += (n - lo) * .035; const crunch = Math.exp(-t * 7) * (.5 + .5 * Math.sign(Math.sin(t * 190 + 5 * Math.sin(t * 61)))); y = lo * 5 * Math.exp(-t * 6) + n * .55 * crunch + Math.sin(6.283 * (52 - 18 * Math.min(1, t * 6)) * t) * .8 * Math.exp(-t * 9); for (const q of M) y += Math.sin(6.283 * q.f * t + q.p) * q.g * .4 * Math.exp(-t * q.d * .5); if (t > .25) y += (Math.random() < .0011 ? n * 2.2 : 0) * Math.exp(-(t - .25) * 2.4); y *= k; if (t > 2.2) this.cr = 0; }
        if (this.sc_) { gr += (n - gr) * .3; y += (n - gr) * .16 * this.sc_ * (.6 + .4 * Math.sin(t * 410)); }
        y = Math.tanh(y * 1.2) * this.vol * 1.3; L[i] = L[i] * (1 - .4 * Math.min(1, k)) + y; if (R) R[i] = R[i] * (1 - .4 * Math.min(1, k)) + y; }
      this.cl = lo; this.cg = gr;
    }
    // tunnel: the sound bounces between the walls, left to right and back
    this.en = (this.en || 0) + ((this.ec || 0) - (this.en || 0)) * .02;
    if (this.en > .004 && R) {
      const n = Math.round(this.fs * .061), A = this.ea || (this.ea = new Float32Array(n)), B = this.eb || (this.eb = new Float32Array(Math.round(this.fs * .083))); let i1 = this.i1 || 0, i2 = this.i2 || 0, f1 = this.f1 || 0, f2 = this.f2 || 0;
      for (let i = 0; i < L.length; i++) { f1 += (A[i1] - f1) * .32; f2 += (B[i2] - f2) * .32; A[i1] = L[i] * .7 + f2 * .62; B[i2] = R[i] * .7 + f1 * .62; L[i] += f1 * .55 * this.en; R[i] += f2 * .55 * this.en; if (++i1 >= A.length) i1 = 0; if (++i2 >= B.length) i2 = 0; }
      this.i1 = i1; this.i2 = i2; this.f1 = f1; this.f2 = f2;
    }
  }
}
G.RunSim = RunSim;
if (typeof registerProcessor === 'function') registerProcessor('traffic-run', class extends AudioWorkletProcessor {
  constructor() { super(); this.s = new RunSim(sampleRate); this.k = 0; this.port.onmessage = e => this.s.msg(e.data); }
  process(_, o) { const [l, r] = o[0]; this.s.process(l, r); if (++this.k % 12 === 0) this.port.postMessage(this.s.state()); return true; } });
})(globalThis);
