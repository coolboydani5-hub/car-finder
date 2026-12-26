// Vibration. dsp.js says what happens and when, buzz.js moves the phone, and this file joins the two in time with the sound.
{
const L = Lab, $ = L.$, MOTOR = 20; // MOTOR = my estimate, in ms, of how long a phone's motor needs to get going
// ms = when the engine model makes the sound, late = how long the sound then takes to reach the speaker
L.feel = (cues, late) => { if (L.stick && L.on) L.stick(cues, late); if (!Buzz.can || !Buzz.on || document.hidden) return;
  for (const [name, a, ms] of cues) if (name === 'idle' ? L.S.buzzIdle && L.tab === 'drive' : L.on) Buzz.play(name, a, Math.max(0, ms + late - MOTOR)); };
// the engine turning its power into shaking: stronger and faster as the revs climb
let went = false; const run = () => { requestAnimationFrame(run); if (!Buzz.can || document.hidden) return; const s = L.st, go = L.on && L.S.buzzRev && L.tab === 'drive' && s && !s.ev; if (go) Buzz.rev(s.rpm / L.redline(), s.thr); else if (went) Buzz.rev(0); went = go; }; requestAnimationFrame(run);
const draw = () => { $('buzzRev').checked = L.S.buzzRev; $('fbuzzRev').hidden = !Buzz.on; $('buzzNo').hidden = Buzz.can; $('buzzYes').hidden = !Buzz.can; $('buzz').checked = Buzz.on; $('buzzIdle').checked = L.S.buzzIdle; $('fbuzzIdle').hidden = $('buzzTry').hidden = !Buzz.on; $('v-sBuzz').textContent = !Buzz.can ? 'Not on this phone' : !Buzz.on ? 'Off' : L.S.buzzIdle ? 'On' : 'On, not at idle'; };
$('buzz').onchange = e => { Buzz.set(e.target.checked); if (e.target.checked) Buzz.play('vtec'); draw(); };
$('buzzIdle').onchange = e => { L.S.buzzIdle = e.target.checked; L.save(); draw(); };
$('buzzRev').onchange = e => { L.S.buzzRev = e.target.checked; L.save(); draw(); };
L.buzzReset = () => Buzz.set(true);
// each button plays a short sample: when (ms) and how hard
const row = (n, gap, a = () => 1) => Array.from({ length: n }, (_, i) => [i * gap, a(i)]);
const TRY = { rev: [], idle: row(12, 145, () => .6), vtec: [[0, 1]], flutter: row(12, 52, i => 1 - i * .06), shift: [[0, .75]], limiter: row(12, 72), bang: [[0, .5], [90, .8], [260, .4], [340, 1], [620, .6]] };
let wait = []; $('buzzTry').onclick = e => { const b = e.target.closest('[data-feel]'); if (!b) return; wait.forEach(clearTimeout); Buzz.stop(); if (b.dataset.feel === 'rev') { for (let i = 0; i <= 120; i++) wait.push(setTimeout(() => Buzz.rev(i < 90 ? .2 + .8 * i / 90 : i < 105 ? 1 : i < 120 ? .7 : 0, 1), i * 25)); return; } wait = TRY[b.dataset.feel].map(([t, a]) => setTimeout(() => Buzz.play(b.dataset.feel, a), t)); };
for (const x of ['visibilitychange', 'pagehide']) addEventListener(x, () => { if (x === 'pagehide' || document.hidden) { wait.forEach(clearTimeout); Buzz.stop(); } });
$('start').addEventListener('click', () => { if (!L.on) Buzz.stop(); }); // after app.js has switched the engine off
const was = L.values; L.values = S => { was(S); draw(); }; draw();
}
