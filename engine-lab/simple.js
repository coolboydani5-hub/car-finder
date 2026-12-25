// Simple mode: the famous car list, the easy choices, and 'Build your own', which asks one question at a time.
{
const L = Lab, $ = L.$, $$ = q => [...document.querySelectorAll(q)], draw = Engines.draw, cap = s => s && s[0].toUpperCase() + s.slice(1);
const all = Object.entries(Famous), year = c => +(c.name.match(/\b(19|20)\d\d\b/) || [9999])[0];
// one group for each brand, A to Z, oldest first inside it
const list = () => [...new Set(all.map(([, c]) => c.make))].sort((a, b) => a.localeCompare(b)).map(m => `<optgroup label="${m}">${all.filter(([, c]) => c.make === m).sort((a, b) => year(a[1]) - year(b[1])).map(([id, c]) => `<option value="${id}">${m} ${c.name}</option>`).join('')}</optgroup>`).join('');
$('car').innerHTML = '<option value="">Choose a car or diesel engine</option>' + list();
$('car').onchange = e => { if (!e.target.value) { e.target.value = L.S.car; return; } L.loadCar(e.target.value); L.apply(); };
$$('[data-easy]').forEach(b => b.onclick = () => { L.S.easy = b.dataset.easy === '1'; L.S.mode = 'D'; L.apply(); });
$$('[data-loud]').forEach(b => b.onclick = () => { L.S.sil = b.dataset.loud; L.apply(); });

// ---- the questions. Small line pictures, all drawn here
const pic = d => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const pump = c => pic(`<path d="M9 42V10a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v32M5 42h28M29 24h4a3 3 0 0 1 3 3v7a3 3 0 0 0 6 0V19l-6-6"/><path d="M14 12h10v8H14z" fill="${c}"/>`);
const sound = n => pic('<path d="M7 19v10h7l10 8V11l-10 8z"/>' + ['M30 19c3 3 3 7 0 10', 'M35 14c6 6 6 14 0 20', 'M40 9c9 9 9 21 0 30'].slice(0, n).map(d => `<path d="${d}"/>`).join(''));
const PIC = { none: pic('<path d="M6 16h22a6 6 0 1 0-6-6M6 25h32a6 6 0 1 1-6 6M6 34h16a5 5 0 1 1-5 5"/>'), turbo: pic('<path d="M24 41a17 17 0 1 1 17-17V7h-9"/><circle cx="24" cy="24" r="4"/><path d="M24 20c0-4 3-6 6-5M28 24c4 0 6 3 5 6M24 28c0 4-3 6-6 5M20 24c-4 0-6-3-5-6"/>'), twin: pic('<path d="M14 33a9 9 0 1 1 9-9V10h-5M34 40a9 9 0 1 1 9-9V17h-5"/><circle cx="14" cy="24" r="2"/><circle cx="34" cy="31" r="2"/>'), sc: pic('<rect x="4" y="11" width="40" height="26" rx="13"/><path d="M17 16v16M31 24m-8 0h16"/><circle cx="17" cy="24" r="2"/>'),
  self: pic('<path d="M24 7v10M24 31v10M7 24h10M31 24h10"/><circle cx="24" cy="24" r="18"/><path d="M19 30l5-13 5 13M21 26h6"/>'), paddle: pic('<path d="M16 8C6 18 6 30 16 40M32 8c10 10 10 22 0 32M11 24h6M31 24h6M34 21v6"/>'), stick: pic('<circle cx="24" cy="11" r="6"/><path d="M24 17v14M12 41l3-10h18l3 10z"/>') };
const SHAPES = { 3: [['i3', 0, 'In a row', 'Small and light, with a warm growl.']], 4: [['i4', 0, 'In a row', 'The most common car engine.'], ['f4', 0, 'Lying flat', 'Also called a boxer. A rally car rumble.']], 5: [['i5', 0, 'In a row', 'A rare, warbling sound.']],
  6: [['i6', 0, 'In a row', 'Very smooth.'], ['v6', 0, 'In a V', 'Two rows of 3. Short, so it fits most cars.'], ['f6', 0, 'Lying flat', 'Also called a boxer. A raspy howl.']], 8: [['v8', 0, 'In a V, deep rumble', 'The American muscle car sound.'], ['v8', 1, 'In a V, high scream', 'The Italian supercar sound.']], 10: [['v10', 0, 'In a V', 'A loud, high howl.']], 12: [['v12', 0, 'In a V', 'As smooth as it gets.'], ['f12', 0, 'Lying flat', 'Low and wide, like an old race car.']] };
const COUNT = [[3, 'Small cars'], [4, 'Most cars'], [5, 'Rare'], [6, 'Fast and smooth'], [8, 'Deep and strong'], [10, 'Supercars'], [12, 'The most special']];
const Q = [
  { k: 'fuel', name: 'Fuel', ask: 'What does it run on?', help: 'Fuel is what the engine burns.', opts: () => [['petrol', 'Petrol', 'Spins fast. Sounds sharp.', pump('#2e9e5b')], ['diesel', 'Diesel', 'Spins slowly. Sounds deep.', pump('currentColor')]] },
  { k: 'n', name: 'Cylinders', ask: 'How many cylinders?', help: 'Fuel burns inside the cylinders. More cylinders make a smoother, richer sound.', opts: () => COUNT.map(([n, t]) => [n, String(n), t, draw(SHAPES[n][0][0], 'top', 0)]) },
  { k: 'shape', name: 'Shape', ask: 'How should they be lined up?', help: 'This picture is the engine seen from the front.', skip: a => SHAPES[a.n].length < 2, opts: a => SHAPES[a.n].map(([id, c, t, d], i) => [i, t, d, draw(id, 'end', c)]) },
  { k: 'air', name: 'Extra air', ask: 'Do you want extra air?', help: 'More air burns more fuel, so you get more power.', opts: a => [['none', 'No, keep it natural', 'Clean sound. Car fans call it NA.', PIC.none], ['single', 'Turbo', 'A fan spun by the exhaust. It whistles.', PIC.turbo], ['twin', 'Two turbos', 'Two smaller fans. They wake up faster.', PIC.twin], ...(a.fuel === 'diesel' ? [] : [['sc', 'Supercharger', 'A pump turned by the engine. It whines.', PIC.sc]])] },
  { k: 'loud', name: 'Loudness', ask: 'How loud should it be?', help: 'The exhaust pipe sets how loud it is.', opts: () => [['stock', 'Quiet', 'Kind to the neighbours.', sound(1)], ['sport', 'Sporty', 'You can hear it coming.', sound(2)], ['straight', 'Very loud', 'Nothing in the pipe to quiet it.', sound(3)]] },
  { k: 'gear', name: 'Gears', ask: 'Who changes gear?', help: 'Gears let the car go slow and fast.', opts: () => [['self', 'The car does it', 'Easiest. Just press Gas.', PIC.self], ['paddle', 'Me, with paddles', 'Two buttons behind the wheel.', PIC.paddle], ['stick', 'Me, with a gear stick', 'Move the stick yourself.', PIC.stick]] }];
let a = {}, i = 0, back = false; const quiz = $('quiz'), steps = () => Q.filter(q => !(a.n && q.skip && q.skip(a)));
const shape = () => SHAPES[a.n][a.shape || 0];
function make() {
  const [eng, crank, label] = shape(), diesel = a.fuel === 'diesel', kind = label.startsWith('In a V') ? 'V' + a.n : label === 'Lying flat' ? 'flat-' + a.n : 'straight-' + a.n;
  Object.assign(L.S, L.natural(eng), { nick: `My ${{ none: '', single: 'turbo ', twin: 'twin-turbo ', sc: 'supercharged ' }[a.air]}${diesel ? 'diesel ' : ''}${kind}`, crank, fuel: a.fuel, dz: 'car', voice: 'natural', over: diesel ? 'fuelcut' : 'burble', bov: diesel ? 'none' : 'fast', surge: 'off', hybrid: 'none', filter: 'open', pipe: 'sep', regear: true, air: a.air, sct: 'roots', bar: a.air === 'sc' ? 7 : diesel ? 13 : a.air === 'twin' ? 11 : 9, sil: a.loud, easy: a.gear === 'self', box: { self: 'at8s', paddle: 'dct7', stick: 'hpat' }[a.gear], mode: 'D' });
  L.apply();
}
function ask() {
  const S = steps(), q = S[i]; document.body.classList.toggle('asking', !quiz.hidden); $('buildTitle').textContent = !quiz.hidden ? 'Build your own' : L.S.detail ? 'Build the engine' : 'Pick your car'; if (quiz.hidden) return; $('build').scrollTop = 0;
  if (!q) { make(); quiz.innerHTML = `<h2 tabindex="-1">Your engine is ready</h2><p class="big">${L.S.nick}</p><p>${cap(L.words())}. About ${Units.say('power', Math.round(L.hp() / 10) * 10)}.</p><div class="shot">${draw(L.S.eng, 'top', L.S.crank)}</div><p class="hint">Tap an answer to change it.</p><div class="answers">${S.map((s, j) => `<button data-go="${j}"><span>${s.name}</span><b>${s.opts(a).find(o => o[0] === a[s.k])[1]}</b></button>`).join('')}</div><button class="wide" data-learn>Learn about this engine</button><div class="nav"><button data-again>Start again</button><button data-close>Done</button></div>`; }
  else quiz.innerHTML = `<div class="steps" aria-hidden="true">${S.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><p class="hint">Question ${i + 1} of ${S.length}</p><h2 tabindex="-1">${q.ask}</h2><p>${q.help}</p><div class="opts ${q.k}">${q.opts(a).map(o => `<button data-v="${o[0]}" aria-pressed="${a[q.k] === o[0]}"><i>${o[3]}</i><span><b>${o[1]}</b><span>${o[2]}</span></span></button>`).join('')}</div><div class="nav"><button data-back>${i ? 'Back' : 'Close'}</button><button data-any>Pick for me</button></div>`;
  $('goDrive').hidden = !!q; quiz.querySelector('h2').focus({ preventScroll: true });
}
const close = () => { quiz.hidden = true; $('goDrive').hidden = false; ask(); $('build').scrollTop = 0; };
const answer = v => { const q = steps()[i]; a[q.k] = v; if (q.k === 'n') delete a.shape; if (a.fuel === 'diesel' && a.air === 'sc') a.air = 'single'; if (back) { const open = steps().findIndex(s => !(s.k in a)); i = open < 0 ? steps().length : open; if (open < 0) back = false; } else i++; ask(); };
$('quizBtn').onclick = () => { a = {}; i = 0; back = false; quiz.hidden = false; ask(); };
quiz.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('v' in d) answer(steps()[i].opts(a).find(o => String(o[0]) === d.v)[0]); else if ('any' in d) { const o = steps()[i].opts(a); answer(o[Math.floor(Math.random() * o.length)][0]); }
  else if ('go' in d) { i = +d.go; back = true; ask(); } else if ('again' in d) $('quizBtn').onclick(); else if ('learn' in d) learn(); else if ('close' in d) close(); else if (back) { i = steps().length; back = false; ask(); } else if (i) { i--; ask(); } else close(); };
$('goDrive').addEventListener('click', () => { if (!quiz.hidden) close(); }); $$('[data-detail]').forEach(b => b.addEventListener('click', ask));

// Learn has a page about the engine you built. In the app both pages share one shell, which is told to open it
const learn = () => { L.save(); if (parent === window) { location.href = '../learn/index.html#my-engine'; return; } let same = false; try { same = parent.location.origin === location.origin; } catch {} if (same) parent.postMessage({ type: 'open-learn', topic: 'my-engine' }, location.origin); else L.toastAll('Open the Learn tab in the app to read about your engine.'); };
$('learnMine').onclick = learn;
// Detailed mode shows more facts about the same engine
const pickText = id => { const s = $(id), o = s.options[s.selectedIndex]; return o ? o.textContent.replace(/ \(.*\)$/, '') : ''; };
const extra = S => { const way = L.economy(31.3); return [['Torque', Units.say('torque', L.peakNm()), 'The twisting force that gets the car moving'], ['Size', L.E.L.toFixed(1) + ' litres', 'The space inside all the cylinders'], ...(S.air === 'none' ? [] : [['Boost', Units.say('boost', L.boostTop()), 'How hard the extra air is pushed in']]), ['Exhaust', pickText('sil'), 'The back box sets how loud it is'], ['Gearbox', pickText('box'), 'Turns the engine speed into road speed'], ...(way ? [['Fuel economy', Units.sayFuel(way.l100), 'Steady ' + Units.say('speed', 70) + ', estimated']] : [])]; };
const was = L.values; L.values = S => { was(S); $('car').value = S.car; $$('[data-easy]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.easy === '1') === !!S.easy)); $$('[data-loud]').forEach(b => b.setAttribute('aria-pressed', b.dataset.loud === S.sil));
  $('yours').textContent = S.car ? `${Famous[S.car].make} ${Famous[S.car].name}` : L.title(); const air = L.airWords(), rot = L.E.kind === 'wankel';
  $('facts').innerHTML = [['Engine', cap(L.words().split(',')[0]), rot ? 'Rotors spin round to make the power' : 'Each number in the top view is a cylinder, where fuel burns'], ['Extra air', cap(air) || 'None', air ? 'Pushes more air in, for more power' : 'It breathes by itself'], ['Fuel', S.fuel === 'diesel' ? 'Diesel' : 'Petrol', S.fuel === 'diesel' ? 'Deep sound, spins slowly' : 'Sharper sound, spins faster'], ['Power', Units.say('power', L.hp()), 'More power means a faster car'], ...(S.detail ? extra(S) : []), ['Top engine speed', L.redline().toLocaleString('en-GB') + ' rpm', 'How many times it turns in a minute']].map(([k, v, h]) => `<div><dt>${k}</dt><dd><b>${v}</b><span>${h}</span></dd></div>`).join(''); };
L.values(L.S); ask();
}
