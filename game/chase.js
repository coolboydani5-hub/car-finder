// Cat and mouse, and the police chase. Only the rules: where the other cars are, who wins, and when. game.js draws and speaks for it.
// Distances are metres, speeds are metres per second. z is how far a car is in front of you (minus = behind you).
(G => {
'use strict';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, rnd = (a, b) => a + Math.random() * (b - a);
// five stars. pace: their speed as a part of the best speed your car has shown. far: how far they may get away. time: seconds to last
const RIVAL = { pace: [.7, .76, .82, .87, .92], easy: [.8, .86, .9, .95, .98], far: [120, 105, 90, 78, 66], time: [20, 25, 30, 38, 45], pay: [300, 600, 1000, 1600, 2500] };
const POLICE = { pace: [.72, .78, .84, .89, .93], hold: [6.5, 5.5, 4.6, 4, 3.4], time: [25, 32, 40, 50, 60], pay: [400, 800, 1300, 2000, 3000], cars: [1, 1, 1, 2, 2], tail: [-38, -31, -25, -21, -18], ram: [0, 0, 1, 1, 1] };
const WHO = [{ id: 'raze', name: 'Raze', model: 'thunderjaw', color: '#c41f2f', skin: 'stripes' }, { id: 'shift', name: 'Shift', model: 'kitsune', color: '#2b2f38', skin: 'none' }, { id: 'ace', name: 'Ace', model: 'vespera', color: '#d6338a', skin: 'none' }, { id: 'glitch', name: 'Glitch', model: 'firecracker', color: '#1fa3b8', skin: 'none' }, { id: 'chai', name: 'Chai', model: 'naga', color: '#ef7a1a', skin: 'none' }];
let last = -1;

class Chase {
  // env: lanes, two, traffic, on(name, info), police (true) or rival
  constructor(kind, stars, env) {
    this.kind = kind; this.stars = stars; this.i = stars - 1; this.env = env; this.R = kind === 'rival' ? RIVAL : POLICE; this.t = 0; this.held = 0; this.lost = 0; this.meter = 0; this.over = false; this.result = ''; this.need = this.R.time[this.i]; this.pay = this.R.pay[this.i];
    if (kind === 'rival') { let n; do n = Math.random() * WHO.length | 0; while (n === last); last = n; this.who = WHO[n]; this.units = [this.unit(-32, env.lanes[env.two ? 0 : 1])]; this.step = 'come'; }
    else { this.who = { id: 'police', name: 'Police' }; this.units = [this.unit(260, 7.35)]; this.units[0].yaw = -.35; this.step = 'park'; }
  }
  unit(z, x) { return { x, z, v: 0, vx: 0, yaw: 0, w: 1.85, len: 4.6, beacon: 0, flash: 0, brake: false, ram: 0, next: rnd(5, 8), side: 1 }; }
  say(step, more) { this.env.on(this.kind, { step, who: this.who.id, ...more }); }
  answer(yes) { if (this.step !== 'offer') return; if (yes) { this.step = 'flash'; this.t = 0; this.say('flash'); } else { this.say('no'); this.leave(''); } }
  leave(result) { this.result = result; this.over = true; this.step = 'leave'; this.t = 0; }
  // the lane that is free at z: the traffic plan always keeps one. Then check real cars, because some of them change lane
  lane(u, ahead) {
    const T = this.env.traffic, L = this.env.lanes, z = u.z + ahead, f = T.free.find(f => z >= f.a && z < f.b), n = this.env.two ? 2 : 4; let best = 0, low = 1e9;
    for (let l = 0; l < n; l++) { let cost = Math.abs(L[l] - u.x) * .25 + (f && f.lanes.includes(l) ? 0 : 3); for (const c of T.cars) { if (Math.abs(c.x + c.vx * .4 - L[l]) > (c.w + 1.9) / 2) continue; const d = c.z - u.z; if (d > -7 && d < 34) cost += (d < 14 ? 14 : 6) + (c.on ? 6 : 0); } if (cost < low) { low = cost; best = l; } }
    return L[best];
  }
  drive(u, me, want, x, dt, pull = 8) {
    u.brake = want < u.v - 2.5; u.v += clamp(want - u.v, -13 * dt, pull * dt); u.v = Math.max(0, u.v); const go = clamp((x - u.x) * 2.6, -8.5, 8.5); u.vx += (go - u.vx) * Math.min(1, dt * 7); u.x += u.vx * dt; u.yaw = -u.vx * .024; u.z += (u.v - me.v) * dt;
    // it never drives through a slower car in front of it
    if (this.step === 'come' && u.z < -6) return;
    for (const c of this.env.traffic.cars) { const d = c.z - u.z, side = u.x - c.x, room = (c.w + u.w) / 2 - Math.abs(side); if (room > 0 && room < .9 && Math.abs(d) < (c.len + u.len) / 2 - .4) { u.x += Math.sign(side) * room; u.vx = 0; }
      if (d > 0 && d < (c.len + u.len) / 2 + .6 && Math.abs(c.x - u.x) < (c.w + u.w) / 2 - .02) { u.z = c.z - (c.len + u.len) / 2 - .6; u.v = Math.min(u.v, Math.max(0, c.v)); } }
  }
  // me: { x, v }. best: the best speed your car can hold. limit: the fastest speed the bend here allows
  update(dt, me, best, limit = 99) {
    this.t += dt; const u = this.units[0], i = this.i;
    if (this.kind === 'rival') {
      const ahead = this.lane(u, u.v * .5);
      if (this.step === 'come' || this.step === 'offer' || this.step === 'flash') {
        let x = ahead; if (u.z < 7 && Math.abs(x - me.x) < 2.6) { const L = this.env.lanes.slice(0, this.env.two ? 2 : 4).filter(l => Math.abs(l - me.x) > 2.6); x = L.sort((a, b) => Math.abs(a - u.x) - Math.abs(b - u.x))[0] ?? x; }
        this.drive(u, me, me.v + clamp((14 - u.z) * .55, -7, 15), x, dt, 16);
        if (this.step === 'come' && u.z > 9) { this.step = 'offer'; this.t = 0; this.say('offer'); } else if (this.step === 'offer' && this.t > 9) this.answer(false);
        if (this.step === 'flash') { u.flash = this.t > .55 && (this.t * 5 | 0) % 2 ? 1 : 0; if (this.t > 1.25) { this.step = 'go'; this.t = 0; u.flash = 0; this.say('start'); } }
      } else if (this.step === 'go') {
        const far = this.R.far[i]; let want = best * this.R.pace[i] * (1 + .035 * Math.sin(this.t * .9 + 1)); if (this.t < 2.2) want = Math.max(want, me.v + 9); if (i > 1 && this.t % 9 > 7.4) want += 5; if (u.z > far * .7) want *= this.R.easy[i]; if (u.z < 5 && u.z > -8) want = Math.max(want, me.v + 2.5); else if (u.z <= -8) want = Math.min(best * 1.02, me.v + 5);
        this.drive(u, me, Math.min(want, limit * 1.02), ahead, dt, 9);
        const out = u.z > far; if (out) { if (!this.lost) this.say('losing'); this.lost += dt; } else { this.lost = Math.max(0, this.lost - dt * .8); this.held += dt; }
        if (this.held >= this.need || u.z < -120) { this.say('win'); this.leave('win'); } else if (this.lost > 4) { this.say('lose'); this.leave('lose'); }
      } else { const want = this.result === 'win' ? me.v - 12 : me.v + 16; this.drive(u, me, Math.max(12, want), ahead, dt, 11); if (Math.abs(u.z) > 170 || this.t > 14) return false; }
      return true;
    }
    // the police
    if (this.step === 'park') { u.z -= me.v * dt; if (u.z < 3) { if (me.v < 31) { this.leave(''); return true; } this.step = 'spotted'; this.t = 0; u.beacon = 1; this.fast = me.v; this.say('spotted'); } return true; }
    if (this.step === 'spotted') { u.v += 13 * dt; u.z = Math.max(-75, u.z + (u.v - me.v) * dt); u.yaw += (0 - u.yaw) * dt * 3; u.x += (5.4 - u.x) * dt * 1.6; if (this.t > 1.8) { this.step = 'go'; this.t = 0; u.v = Math.max(u.v, me.v - 4); for (let n = 1; n < this.R.cars[i]; n++) { const q = this.unit(u.z - 28, this.env.lanes[0]); q.v = u.v; q.beacon = 1; q.side = -1; this.units.push(q); } this.say('start'); } return true; }
    if (this.step === 'go') {
      let near = false; this.units.forEach((q, n) => {
        const back = -7.2 - n * 6.5; let want = Math.min(Math.max(best * this.R.pace[i], q.z < this.R.tail[i] - n * 7 ? me.v + 7 : 0), me.v + clamp((back - q.z) * .5, -8, 14)), x = this.lane(q, q.v * .35); want = Math.min(Math.max(want, 8), Math.max(limit * 1.02, me.v));
        // from three stars they come beside you and push
        q.next -= dt; if (this.R.ram[i] && q.next < 0 && !q.ram && q.z > -13 && q.z < -4 && !this.units.some(o => o.ram)) { const s = me.x > 1 ? -1 : me.x < -1 ? 1 : q.side, tx = me.x + s * 2.3; if (tx > -6.2 && tx < 6.2 && !this.env.traffic.cars.some(c => Math.abs(c.x - tx) < 1.95 && c.z > -14 && c.z < 45)) { q.ram = 2.6; q.side = s; this.say('ram', { side: s }); } }
        if (q.ram) { q.ram -= dt; const tx = me.x + q.side * (q.z > -2.6 ? 1.55 : 2.35); want = me.v + clamp((-.4 - q.z) * 1.6, -4, 9); x = clamp(tx, -6.4, 6.4); if (q.ram <= 0 || this.env.traffic.cars.some(c => Math.abs(c.x - q.x) < 1.95 && c.z > 0 && c.z < 16)) { q.ram = 0; q.next = rnd(6, 10); } }
        else if (q.z > -5.4 && Math.abs(q.x - me.x) < 2) { want = me.v - 6; if (q.z < -2.5) q.z = Math.min(q.z, -5); }
        this.drive(q, me, want, x, dt, 10); q.z = Math.max(q.z, -140); if (q.z > -13 && q.z < 6) near = true;
      });
      const was = this.meter; this.meter = clamp(this.meter + (near ? dt / this.R.hold[i] * (me.v < 14 ? 3 : 1) : -dt / 3.5), 0, 1); if (was < .45 && this.meter >= .45) this.say('close'); this.held += dt;
      if (this.meter >= 1) { this.say('caught'); this.leave('caught'); } else if (this.held >= this.need) { this.say('win'); this.leave('win'); } return true;
    }
    for (const q of this.units) { if (this.result === 'win') q.beacon = Math.max(0, q.beacon - dt * .8); this.drive(q, me, Math.max(0, me.v - 14), q.x, dt); } return this.t < 6 && this.units.some(q => q.z > -120);
  }
  get gap() { return this.units.reduce((a, q) => Math.abs(q.z) < Math.abs(a) ? q.z : a, 999); }
  get far() { return this.R.far ? this.R.far[this.i] : 0; }
}
G.Chase = { Chase, RIVAL, POLICE, WHO };
})(typeof window === 'undefined' ? globalThis : window);
