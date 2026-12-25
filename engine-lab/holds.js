// Extras that are held down while driving: 2-step, rolling anti-lag, nitrous and the hybrid Boost. Eco is a switch.
{
const L = Lab, $ = L.$, $$ = q => [...document.querySelectorAll(q)], box = $('holds');
let key = '', last = '';
const wanted = S => [S.step2 || S.roll ? 'step' : '', S.nos !== 'off' ? 'nos' : '', S.hybrid !== 'none' ? 'push' : '', S.hybrid !== 'none' ? 'eco' : ''].filter(Boolean);
const NAME = { step: '2-step', nos: 'Nitrous', push: 'Boost', eco: 'Eco' };
const down = {}, set = (b, v) => { const k = b.dataset.h; if (!!down[k] === v) return; down[k] = v; b.classList.toggle('down', v);
  if (!v) return L.send({ [k]: 0 }); const S = L.S, moving = L.st.v > 2.5 && L.st.gear;
  if (k === 'step' && moving && !S.roll) L.toast('Stop the car to use 2-step'); if (k === 'step' && !moving && !S.step2) L.toast('Get moving, then hold Roll'); if (k === 'nos' && L.on && !(L.st.thr > .35)) L.toast('Hold the gas too, for more power'); if (k === 'push' && !L.st.gear) L.toast('Put the car in gear to use Boost');
  L.power().then(() => { if (down[k]) L.send({ [k]: 1 }); }); };
const letGo = () => box.querySelectorAll('[data-h]').forEach(b => set(b, false));
function render(S) { const w = wanted(S), k = w.join(); box.hidden = !w.length; document.body.classList.toggle('has-holds', !!w.length); document.body.classList.toggle('two-rows', w.length > 2); if (k !== key) { letGo(); key = k; last = ''; box.innerHTML = w.map(x => x === 'eco' ? '<button data-eco aria-pressed="false"><b>Eco</b></button>' : `<button data-h="${x}" class="${x}"><b>${NAME[x]}</b><i><u></u></i></button>`).join(''); }
  const e = box.querySelector('[data-eco]'); if (e) e.setAttribute('aria-pressed', S.hmode === 'eco'); }
box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-h]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(b, true); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, e => { const b = e.target.closest('[data-h]'); if (b) set(b, false); });
box.addEventListener('contextmenu', e => e.preventDefault());
// Enter or Space holds a button too
for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => { const b = e.target.closest('[data-h]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); set(b, t === 'keydown'); } });
addEventListener('blur', letGo); $('tabs').addEventListener('click', letGo);
box.addEventListener('click', e => { if (!e.target.closest('[data-eco]')) return; L.S.hmode = L.S.hmode === 'eco' ? 'normal' : 'eco'; L.apply(); L.toast(L.S.hmode === 'eco' ? 'Eco on: softer gas, more electric' : 'Eco off'); });
// the button says Roll once the car moves. The bars show what is left in the bottle and the battery
const tick = L.tick; L.tick = (dt, t) => { tick(dt, t); if (box.hidden) return; const st = L.st, S = L.S, moving = st.v > 2.5 && st.gear, name = S.roll && (moving || !S.step2) && st.hold !== 'two' ? 'Roll' : '2-step', full = Math.round((st.bottle ?? 1) * 50), soc = Math.round((st.soc ?? .7) * 50), k = [name, full, soc, st.hold, st.nos, st.push].join(); if (k === last) return; last = k;
  const q = s => box.querySelector(s), step = q('.step'), nos = q('.nos'), push = q('.push'); if (step) { step.firstChild.textContent = name; step.classList.toggle('live', !!st.hold); step.lastChild.firstChild.style.width = st.hold ? '100%' : '0'; } if (nos) { nos.lastChild.firstChild.style.width = full * 2 + '%'; nos.classList.toggle('live', !!st.nos); } if (push) { push.lastChild.firstChild.style.width = soc * 2 + '%'; push.classList.toggle('live', !!st.push); } };

$$('[data-x]').forEach(i => i.onchange = () => { const k = i.dataset.x, S = L.S; if (k === 'nos') S.nos = i.checked ? 'big' : 'off'; else if (k === 'hybrid') S.hybrid = i.checked ? 'full' : 'none'; else S[k] = i.checked; L.apply(); });
$('twoAt').oninput = e => { L.S.twoAt = +e.target.value; L.apply(); }; $('nosz').onchange = e => { L.S.nos = e.target.value; L.apply(); };
const was = L.values; L.values = S => { was(S); $$('[data-x]').forEach(i => { const k = i.dataset.x; i.checked = k === 'nos' || k === 'hybrid' ? S[k] !== 'none' && S[k] !== 'off' : !!S[k]; }); const red = L.redline(), diesel = S.fuel === 'diesel', turbo = EngineAir[S.air].n;
  $('twoAt').value = S.twoAt; $('twoAt').style.setProperty('--v', (S.twoAt - 35) / 50); $('twoo').textContent = (Math.round(red * S.twoAt / 5000) * 50).toLocaleString('en-GB') + ' rpm'; $('ftwo').hidden = !S.step2; $('fnos').hidden = S.nos === 'off'; if (S.nos !== 'off') $('nosz').value = S.nos;
  const on = [S.step2 && '2-step', S.roll && 'Rolling anti-lag', S.nos !== 'off' && 'Nitrous', S.als && 'Rally anti-lag', S.flat && 'Flat shift', S.hybrid !== 'none' && 'Electric motor'].filter(Boolean); $('v-pExtra').textContent = on.length > 2 ? on.length + ' fitted' : on.join(', ') || 'None fitted';
  $('xnote').textContent = [!turbo && (S.roll || S.als) ? 'This engine has no turbo, so anti-lag has no pressure to build.' : '', diesel && (S.step2 || S.roll || S.als) ? 'A diesel has no spark, so there are no bangs.' : ''].filter(Boolean).join(' '); render(S); };
L.values(L.S);
}
