// Fuel economy, estimated from physics. Power needed at the wheels = rolling drag + air drag of an ordinary 1,450 kg car.
// Fuel burnt = (that power + the friction and pumping inside the engine) / how well the engine turns heat into work.
// Friction follows the usual textbook curve: it rises with engine size and with revs. The other numbers are typical values, not test results.
(function (G) {
const MASS = 1450, WHEEL = .316, TAU = Math.PI * 2;
// c = the build, box = gearbox, curve = full gas curve. ms = speed in metres a second. Gives litres for 100 km, and the revs and gear used
function steady(c, box, curve, ms) {
  const need = (180 + .34 * ms * ms) * ms / .91 + 500, turns = ms / (TAU * WHEEL) * 60, gear = c.regear ? c.red / 6800 : 1, low = Math.max(c.idle * 1.25, c.red * .12);
  const power = rpm => { let p = curve[0]; for (const q of curve) { if (q.rpm > rpm) break; p = q; } return p.hp * 745.7 * Math.min(1, rpm / curve[0].rpm); };
  let list = !box ? [Math.max(low, Math.min(c.red * .9, ms / 31 * c.red * .36))] : box.cvt && !c.steps ? [Math.min(turns * box.hi * gear, Math.max(low, turns * box.lo * gear))] : (box.cvt ? box.steps : box.g).map(g => turns * g * gear);
  let best = null; list.forEach((rpm, i) => { const slip = rpm < low, r = Math.max(rpm, low); if (r > c.red || (slip && i) || power(r) < need * 1.12) return; const f = burn(c, need, r); if (!best || f < best.f) best = { f, rpm: r, gear: i + 1 }; });
  if (!best) return null; return { l100: best.f / ms * 1e5, rpm: best.rpm, gear: best.gear, need };
}
// litres of fuel each second for a power (watts) at some revs
function burn(c, watts, rpm) { const n = rpm / 1000, two = c.cycle === 360 && c.kind !== 'wankel', vol = c.litres / 1000, rev = rpm / 60 / (two ? 1 : 2), full = 11e5 * (1 + (c.bar || 0) * .8), load = Math.min(1, watts / (vol * rev * full));
  const big = c.litres > 10 ? .55 : 1; /* slow engines with huge cylinders rub less for their size */ const rub = (.97 + .15 * n + .05 * n * n) * 1e5 * big, pump = c.diesel ? .12e5 : .6e5 * (1 - load) * big, drive = c.sc ? .25e5 : 0, good = c.kind === 'wankel' ? .31 : two ? (c.diesel ? .4 : .26) : c.diesel ? .445 : (c.bar && !c.sc ? .375 : .37) - .02 * Math.min(1, c.bar || 0);
  const rich = !c.diesel && load > .8 ? 1 + .6 * (load - .8) : 1; return (watts + (rub + pump + drive) * vol * rev) / good * rich / (c.diesel ? 35.8e6 : 32.2e6); }
// town: 30 mph between stops, a stop every 500 m, and a wait at each one. A hybrid gets part of the braking energy back and switches off at the stops
function town(c, box, curve) { const v = 13.4, s = steady(c, box, curve, v); if (!s) return null; const back = { assist: .3, full: .6, lemans: .5 }[c.hybrid] || 0, E = .5 * MASS * v * v * (1 - back) / .85, go = 9, wait = 12;
  const pull = burn(c, E / go + s.need * .6, Math.min(c.red * .6, Math.max(s.rpm * 1.5, c.idle * 2))) * go, cruise = s.l100 / 1e5 * (500 - v * go * .5), idle = back >= .5 ? 0 : burn(c, 700, c.idle) * wait; return { l100: (pull + cruise * (back >= .5 ? .8 : 1) + idle) / 500 * 1e5 }; }
G.Econ = { steady, town };
})(globalThis);
