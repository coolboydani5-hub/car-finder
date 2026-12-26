// Vibration. dsp.js says what happens and when, buzz.js moves the phone, and this file joins the two in time with the sound.
{
const L = Lab, $ = L.$, MOTOR = 20; // MOTOR = my estimate, in ms, of how long a phone's motor needs to get going
// ms = when the engine model makes the sound, late = how long the sound then takes to reach the speaker
L.feel = (cues, late) => { if (L.stick && L.on) L.stick(cues, late); if (!Buzz.can || !Buzz.on || document.hidden) return;
  for (const [name, a, ms] of cues) if (name === 'idle' ? L.S.buzzIdle && L.tab === 'drive' : L.on) Buzz.play(name, a, Math.max(0, ms + late - MOTOR)); };
// the engine turning its power into shaking: stronger and faster as the revs climb
/* what this engine feels like in the hand, taken from its own firing order. A bang after a long gap in its own exhaust hits harder */
let key = null, fuel = '', feelNow = {}; const feelOf = () => { if (L.E === key && L.S.fuel === fuel) return feelNow; key = L.E; fuel = L.S.fuel; const c = { fires: key.live.map(q => ({ f: q.fire, ex: q.bank ? 1 : 0 })), cycle: key.cycle, diesel: fuel === 'diesel' };
  const all = c.fires.slice().sort((a, b) => a.f - b.f), gap = c.fires.length > 1 ? all.map((x, i) => { const mine = all.filter(y => y.ex === x.ex), k = mine.indexOf(x), own = mine.length > 1 ? (x.f - mine[(k + mine.length - 1) % mine.length].f + c.cycle) % c.cycle || c.cycle : c.cycle, near = (x.f - all[(i + all.length - 1) % all.length].f + c.cycle) % c.cycle; return own / c.cycle * mine.length + near / c.cycle * all.length; }) : [1];
  const hi = Math.max(...gap), lo = Math.min(...gap), n = c.fires.length; return feelNow = { f: Math.max(.5, n / (c.cycle / 360)), pat: hi - lo < .1 ? [1] : gap.map(g => 1 - Math.min(.75, 1.3 * (hi - lo) / hi) * (hi - g) / (hi - lo)), knock: c.diesel ? 1 : 0, push: 0 }; };
L.feelOf = feelOf; let went = false; const run = () => { requestAnimationFrame(run); if (!Buzz.can || document.hidden) return; const s = L.st, go = L.on && L.S.buzzRev && L.tab === 'drive' && s && !s.ev; if (go) { const q = feelOf(); q.push = Math.min(1, .6 * Math.min(1, s.boost || 0) + (s.nos ? .6 : 0) + (L.S.vvt === 'lift' && s.cam > .5 ? .4 : 0)); Buzz.rev(s.rpm / L.redline(), s.thr, q); } else if (went) Buzz.rev(0); went = go; }; requestAnimationFrame(run);
const draw = () => { $('buzzRev').checked = L.S.buzzRev; $('fbuzzRev').hidden = !Buzz.on; $('buzzNo').hidden = Buzz.can; $('buzzYes').hidden = !Buzz.can; $('buzz').checked = Buzz.on; $('buzzIdle').checked = L.S.buzzIdle; $('fbuzzIdle').hidden = $('buzzTry').hidden = !Buzz.on; $('v-sBuzz').textContent = !Buzz.can ? 'Not on this phone' : !Buzz.on ? 'Off' : L.S.buzzIdle ? 'On' : 'On, not at idle'; };
$('buzz').onchange = e => { Buzz.set(e.target.checked); if (e.target.checked) Buzz.play('vtec'); draw(); };
$('buzzIdle').onchange = e => { L.S.buzzIdle = e.target.checked; L.save(); draw(); };
$('buzzRev').onchange = e => { L.S.buzzRev = e.target.checked; L.save(); draw(); };
L.buzzReset = () => Buzz.set(true);
// each button plays a short sample: when (ms) and how hard
const row = (n, gap, a = () => 1) => Array.from({ length: n }, (_, i) => [i * gap, a(i)]);
const TRY = { rev: [], idle: row(12, 145, () => .6), vtec: [[0, 1]], flutter: row(12, 52, i => 1 - i * .06), shift: [[0, .75]], limiter: row(12, 72), bang: [[0, .5], [90, .8], [260, .4], [340, 1], [620, .6]] };
let wait = []; $('buzzTry').onclick = e => { const b = e.target.closest('[data-feel]'); if (!b) return; wait.forEach(clearTimeout); Buzz.stop(); if (b.dataset.feel === 'rev') { for (let i = 0; i <= 120; i++) wait.push(setTimeout(() => Buzz.rev(i < 90 ? .2 + .8 * i / 90 : i < 105 ? 1 : i < 120 ? .7 : 0, 1, feelOf()), i * 25)); return; } wait = TRY[b.dataset.feel].map(([t, a]) => setTimeout(() => Buzz.play(b.dataset.feel, a), t)); };
for (const x of ['visibilitychange', 'pagehide']) addEventListener(x, () => { if (x === 'pagehide' || document.hidden) { wait.forEach(clearTimeout); Buzz.stop(); } });
$('start').addEventListener('click', () => { if (!L.on) Buzz.stop(); }); // after app.js has switched the engine off
const was = L.values; L.values = S => { was(S); draw(); }; draw();
}
