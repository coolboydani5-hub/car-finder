// Traffic that never traps you. Loaded in the page before game.js, and on its own by the tests.
// All cars going your way hold one shared speed, so the pattern of cars does not close up.
// A free path is planned through the pattern first. Cars are only placed outside it.
(function (G) {
const FLOW = 27, ONCOMING = -25, SEE = 420;
const rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, t) => a + (b - a) * t;

// ---- the route: open road first, then waves. Every wave has a new place, and ends with a cool down
const ORDER = ['street', 'tunnel', 'hood', 'open', 'city'], NAMES = { open: 'Open road', street: 'High street', tunnel: 'Tunnel', hood: 'Neighbourhood', city: 'Skyscraper city' };
// one to five stars. load: how full the road is. swap: how much room you get to change lane. turn: how often a car moves across in front of you
// curve: how tight the bends are (1 / radius in metres). push: how hard a bend pulls you to the outside. pay: money for the run. hurt: damage from a hit
const STARS = [{ load: .5, swap: 1.25, turn: 0, curve: 1 / 1000, push: .4, pay: 1, hurt: .7 }, { load: .72, swap: 1.1, turn: .012, curve: 1 / 760, push: .6, pay: 1.25, hurt: .85 }, { load: .9, swap: 1, turn: .03, curve: 1 / 580, push: .8, pay: 1.5, hurt: 1 }, { load: 1, swap: .9, turn: .05, curve: 1 / 470, push: .92, pay: 2, hurt: 1.15 }, { load: 1.1, swap: .82, turn: .08, curve: 1 / 390, push: 1, pay: 2.5, hurt: 1.3 }];
class Route {
  constructor(stars = 3) { this.S = STARS[stars - 1]; this.legs = [{ place: 'open', wave: 0, from: -400, busy: -400, to: 450 }]; this.turns = [{ from: -1e9, c: 0 }, { from: 380, c: 0 }]; }
  // bends: the road is cut into pieces. Each piece has one curve. c is 1 / radius, plus is to the right
  bends(dist) {
    while (this.turns[this.turns.length - 1].from < dist + 1500) { const last = this.turns[this.turns.length - 1]; let at = last.from + rnd(90, 260); const side = Math.random() < .5 ? -1 : 1, c = this.S.curve * rnd(.55, 1), add = (k, l) => { this.turns.push({ from: at, c: side * c * k }); at += l; };
      add(.5, 40); add(1, rnd(90, 210)); add(.5, 40); if (Math.random() < .4) { add(-.5, 40); add(-.9, rnd(80, 170)); add(-.45, 40); } add(0, 0); }
    while (this.turns.length > 1 && this.turns[1].from < dist - 60) this.turns.shift();
  }
  curve(d) { let c = 0; for (const t of this.turns) { if (t.from > d) break; c = t.c; } return c; }
  // for the picture: the curve here, then the next four changes and how far away they are
  shape(d, out) { let c = this.curve(d), n = 1; out.fill(0); out[0] = c; for (const t of this.turns) if (t.from > d && n < 9) { out[n++] = t.c - c; out[n++] = t.from - d; c = t.c; } return out; }
  fill(dist) {
    this.bends(dist);
    while (this.legs[this.legs.length - 1].to < dist + 2500) { const last = this.legs[this.legs.length - 1], wave = last.wave + 1, place = ORDER[(wave - 1) % ORDER.length], long = place === 'tunnel' ? 1000 : 1300 + Math.min(500, wave * 60); this.legs.push({ place, wave, from: last.to, busy: last.to + long, to: last.to + long + (place === 'tunnel' ? 350 : 500) }); }
    while (this.legs[0].to < dist - 120) this.legs.shift();
  }
  at(d) { return this.legs.find(l => d < l.to) || this.legs[this.legs.length - 1]; }
  // how full the road is: 0 is nearly empty, 1 is the fullest. The open road in the middle is always light
  load(d) { const l = this.at(d); if (!l.wave || d > l.busy) return 0; return Math.min(1, (.42 + l.wave * .07) * this.S.load) * (l.place === 'open' ? .5 : 1); }
}

class Traffic {
  constructor({ two, shape, kinds, mass, lanes, route }) { Object.assign(this, { two, shape, kinds, mass, lanes, route }); this.S = route.S || STARS[2]; this.cars = []; this.t = 0; this.restart(110); }
  restart(z) { this.edge = z; this.path = this.two ? 1 : 1 + (Math.random() * 2 | 0); this.free = [{ a: -60, b: z + 40, lanes: [0, 1, 2, 3] }]; this.next = [z, z, z, z]; this.come = [z, z + 40]; }
  // plan the next piece of the free path, then fill the other lanes beside it
  plan(load) {
    const last = this.two ? 1 : 3, a = this.free[this.free.length - 1].b, hold = rnd(45, mix(130, 80, load)), swap = mix(62, 44, load) * this.S.swap;
    this.free.push({ a, b: a + hold, lanes: [this.path] });
    let to = this.path + (Math.random() < .5 ? -1 : 1); if (to < 0) to = 1; if (to > last) to = last - 1;
    this.free.push({ a: a + hold, b: a + hold + swap, lanes: [this.path, to] }); this.path = to;
  }
  taken(lane, a, b) { return this.free.find(f => f.lanes.includes(lane) && a < f.b && b > f.a); }
  add(lane, z, on, load) {
    const type = Math.random() < (this.two ? .08 : .12) ? 'lorry' : this.kinds[Math.random() * this.kinds.length | 0], [w, len] = this.shape[type];
    const c = { lane, x: this.lanes[lane] + rnd(-.18, .18), z, slot: z, on, type, len, w, m: this.mass[type] || 1400, vx: 0, yaw: 0, spin: 0, cool: 0, v: on ? ONCOMING : FLOW, sway: rnd(0, 6), off: rnd(-.18, .18), col: ['#aab2bd', '#e8eaee', '#2f64b0', '#3f7d57', '#c08a22', '#5d4a8c', '#22252b', '#8f1f24'][Math.random() * 8 | 0], done: false, gap: 99, hit: false, rel: z };
    this.cars.push(c); return c;
  }
  // dist: metres driven. v: your speed. x: where you are across the road
  step(dt, v, dist, x) {
    this.t += dt; const flow = (FLOW - v) * dt; this.edge += flow; for (const f of this.free) { f.a += flow; f.b += flow; } for (let i = 0; i < 4; i++) this.next[i] += flow; this.come = this.come.map(z => z + (ONCOMING - v) * dt);
    while (this.free.length && this.free[0].b < -80) this.free.shift();
    // if you stop, the traffic drives on. Start a fresh pattern ahead of you
    if (this.edge > SEE + 220) { this.cars = this.cars.filter(c => c.z < SEE); this.restart(SEE); }
    // you meet a car further along the road than where it is now, because it is moving too
    const meet = z => dist + z * Math.min(3, Math.max(20, v) / Math.max(8, v - FLOW)), load = z => this.route.load(meet(z));
    while (this.edge < SEE) { const upto = this.edge + 30; while (this.free[this.free.length - 1].b < upto + 60) this.plan(load(this.edge));
      for (let lane = 0; lane < (this.two ? 2 : 4); lane++) while (this.next[lane] < upto) {
        const z = this.next[lane], q = load(z), c = this.add(lane, z + 5, false, q), a = c.z - c.len / 2 - 5, b = c.z + c.len / 2 + 5, block = this.taken(lane, a, b);
        // in quieter waves two lanes stay open side by side, not just one
        const beside = this.cars.filter(o => o !== c && !o.on && Math.abs(o.z - c.z) < 15).length, most = q > .75 ? 3 : 2;
        if (block || beside >= most) { this.cars.pop(); this.next[lane] = block ? Math.max(z + 4, block.b + rnd(0, 12)) : z + rnd(8, 20); continue; }
        this.next[lane] = b + (q ? rnd(mix(26, 9, q), mix(95, 38, q)) : rnd(150, 420)); }
      this.edge = upto; }
    if (this.two) this.come.forEach((z, i) => { while (this.come[i] < SEE) { const q = load(this.come[i]); if (!this.cars.some(o => o.on && Math.abs(o.z - this.come[i]) < 14)) this.add(2 + i, this.come[i], true, q); this.come[i] += q ? rnd(mix(60, 30, q), mix(170, 90, q)) : rnd(200, 420); } });
    for (const c of this.cars) {
      const s = c.on ? -1 : 1; c.slot += ((c.on ? ONCOMING : FLOW) - v) * dt; if (c.wreck) continue;
      // each car sways a little around its own place, so the road looks alive
      const want = c.slot + Math.sin(this.t * .5 + c.sway) * 1.6; let goal = (c.on ? ONCOMING : FLOW) + Math.max(-5, Math.min(5, (want - c.z) * .7));
      // a car behind you slows down for you
      if (!c.on && c.z < 0 && Math.abs(c.x - x) < 2.3) { const room = -c.z - (c.len + 4.6) / 2; if (room < 5 + Math.max(0, c.v - v) * 1.6) goal = Math.min(goal, Math.max(0, v - 1.5)); }
      c.v += Math.max(-13 * dt, Math.min((c.on ? 5 : 5) * dt, goal - c.v));
      // now and then a car far ahead changes lane, but never into the free path
      if (!c.on && !this.two && c.type !== 'lorry' && c.z > 130 && c.z < 260 && Math.random() < dt * .02) { const l = c.lane + (Math.random() < .5 ? -1 : 1); if (l >= 0 && l < 4 && !this.taken(l, c.slot - 12, c.slot + 12) && !this.cars.some(o => o !== c && o.lane === l && Math.abs(o.z - c.z) < 18)) c.lane = l; }
    }
    // a car beside the free path moves into it, and shows its indicator first. The lane that it leaves is then free, so you are never shut in
    if (!this.two && this.S.turn && Math.random() < dt * this.S.turn * 6 && !this.cars.some(c => c.sig)) { const c = this.cars.find(c => !c.on && !c.wreck && c.type !== 'lorry' && c.z > 75 && c.z < 135 && !this.taken(c.lane, c.z - 6, c.z + 6)); if (c) { const f = this.free.find(f => c.z > f.a && c.z < f.b), to = f && f.lanes.length === 1 ? f.lanes[0] : -1; if (Math.abs(to - c.lane) === 1 && !this.cars.some(o => o !== c && !o.on && (o.lane === c.lane || o.lane === to) && Math.abs(o.z - c.z) < 26)) { c.sig = Math.sign(to - c.lane); c.sigT = 1.4; c.to = to; } } }
    for (const c of this.cars) if (c.sig && (c.sigT -= dt) < 0) { if (c.to >= 0) { c.lane = c.to; c.to = -1; c.sigT = 1.2; } else c.sig = 0; }
    this.cars = this.cars.filter(c => c.z > -45);
  }
}
G.TrafficPlan = { Route, Traffic, FLOW, NAMES, STARS };
})(typeof window === 'undefined' ? globalThis : window);
