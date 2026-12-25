// Detailed mode, one topic at a time. Each step shows the few choices that change the engine most. The rest sit under More options.
// The steps use the same settings as the list on the Build page, so every option is still there and each change counts at once.
{
const L = Lab, $ = L.$, esc = L.esc, body = document.body, home = $('build');
// panel, name, one line of help, what goes under More options
const STEPS = [
  ['pEngine', 'Engine', 'How many cylinders, and how are they lined up?', ['#fEng', '#fCrank', '#fOrder', '#strip']],
  ['pFuel', 'Fuel', 'Petrol revs higher. Diesel is deeper and pulls from low down.', []],
  ['pBoost', 'Extra air', 'More air burns more fuel, so you get more power.', ['#fclutch', '#fscIn', '#fscOut', '#fhand', '#hearClutch']],
  ['pTurbo', 'Turbo noises', 'What do you hear when you lift off the gas?', ['#f-volStage', '#hearStage', '#ffil', '#f-volIn', '#fsurge']],
  ['pVvt', 'Valve timing', 'The camshaft sets how the engine breathes.', []],
  ['pExhaust', 'Exhaust', 'The back box changes the sound the most.', ['#fPipe', '#fUneq']],
  ['pRevs', 'Revs', 'How fast may it spin, and what happens at the limit?', ['#frate', '#fdrop']],
  ['pStage', 'Tuning', 'Want more power from the same engine?', []],
  ['pBox', 'Gearbox', 'First pick the type. Then pick one that is strong enough.', ['#fBox', '#straightRow', '#gearNoise', '#boxNoise', '#fRegear']],
  ['pHybrid', 'Hybrid', 'Add an electric motor, or leave it out.', []],
  ['pFeel', 'Feel', 'How quickly do the revs rise and fall?', ['#fMount']],
  ['pVoice', 'Sound character', 'A last touch to the sound.', ['#fSeed', '#seedBack']],
  ['pExtra', 'Extras', 'Buttons for Drive. Fit only what you want.', []]];
const head = document.createElement('div'), nav = document.createElement('div'); head.id = 'stepHead'; nav.id = 'stepNav'; nav.innerHTML = '<button data-s="back">Back</button><button data-s="all">All steps</button><button data-s="next" class="go">Next</button>';
$('buildTitle').after(head); home.append(nav);
const more = {};
for (const [id, , , ids] of STEPS) { if (!ids.length) continue; const d = document.createElement('details'); d.className = 'moreopt'; d.innerHTML = '<summary>More options</summary>'; for (const q of ids) d.append($(id).querySelector(q)); $(id).append(d); more[id] = d; }

// ---- step 1: the number of cylinders, then a picture of each way to line them up
const COUNT = Object.fromEntries(L.list.map(e => { const b = Engines.build(e.id, 0, 0); return [e.id, b.kind === 'wankel' ? 'Rotary' : b.live.length > 12 ? '16 and up' : String(b.live.length)]; }));
const KINDS = [...new Set(Object.values(COUNT))].sort((a, b) => (parseInt(a) || 99) - (parseInt(b) || 99)); let many = '';
const engPick = $('engPick'), pickEngine = () => { const now = COUNT[L.S.eng], n = many || now;
  engPick.innerHTML = `<b class="ask">${n === 'Rotary' ? 'Rotary engines' : 'Cylinders'}</b><div class="nums">${KINDS.map(k => `<button data-many="${k}" aria-pressed="${k === n}">${k}</button>`).join('')}</div><div class="pics">${L.list.filter(e => COUNT[e.id] === n).map(e => `<button data-eng="${e.id}" aria-pressed="${e.id === L.S.eng}">${Engines.draw(e.id, 'top', 0)}<span>${esc(e.name)}</span></button>`).join('')}</div>`; };
engPick.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.many) { many = b.dataset.many; pickEngine(); } else if (b.dataset.eng !== L.S.eng) { Object.assign(L.S, L.natural(b.dataset.eng)); L.apply(); } };

// ---- gearbox: the type first, then only the ones that can take this engine's torque
const B = L.boxes, KIND = [['Manual', 'You move the lever'], ['Dual clutch', 'Paddles, fastest shifts'], ['Single clutch', 'Paddles, hard kick'], ['Automatic', 'Smooth, shifts itself'], ['CVT', 'No fixed gears'], ['Race', 'Very fast and loud'], ['Giant', 'Trucks, planes, ships'], ['None', 'Just rev it']];
let kind = -1, weak = false; const groupOf = k => B.GROUPS.findIndex(g => g[1].includes(k)), able = k => !EngineBox[k] || EngineBox[k].nm * 1.05 >= L.peakNm();
const boxPick = $('boxPick'), pickBox = () => { const mine = groupOf(L.S.box), at = kind < 0 ? mine : kind, nm = v => (Math.round(Units.val('torque', v) / 10) * 10).toLocaleString('en-GB') + ' ' + Units.unit('torque'), all = [...B.GROUPS[at][1]].sort((a, b) => (EngineBox[a]?.nm || 0) - (EngineBox[b]?.nm || 0)), ok = all.filter(k => able(k) || k === L.S.box), no = all.filter(k => !ok.includes(k));
  const row = k => `<button data-box="${k}" aria-pressed="${k === L.S.box}"><b>${esc(B.BOXN[k][0])}</b><span>${esc(B.BOXN[k][1].replace(/ Rated .* Nm\./, ''))}</span>${EngineBox[k] ? `<i${able(k) ? '' : ' class="bad"'}>${able(k) || B.own() && k === L.S.box ? 'Takes ' : 'Too weak: '}${nm(EngineBox[k].nm)}</i>` : ''}</button>`;
  const others = KIND.map((x, i) => i).filter(i => i < 7 && i !== at && B.GROUPS[i][1].some(able));
  boxPick.innerHTML = `<p class="need">Your engine makes <b>${nm(L.peakNm())}</b>. The gearbox must take that.</p><div class="kinds">${KIND.map(([x, y], i) => { const n = B.GROUPS[i][1].some(able); return n || weak || i === at ? `<button data-kind="${i}" aria-pressed="${i === at}"><b>${x}</b><span>${n ? y : 'Too weak'}</span></button>` : ''; }).join('')}</div><b class="ask">${ok.length ? `${KIND[at][0] === 'None' ? 'No gearbox' : KIND[at][0] + ': strong enough'}` : `No ${at === 4 ? 'CVT' : KIND[at][0].toLowerCase()} gearbox can take this engine`}</b>${ok.length ? '' : `<p class="hint">These types can: ${others.map(i => KIND[i][0]).join(', ')}.</p>`}<div class="boxes">${ok.map(row).join('')}${weak ? no.map(row).join('') : ''}</div>${weak || no.length || KIND.some((_, i) => !B.GROUPS[i][1].some(able)) ? `<button class="wide ghost" data-weak>${weak ? 'Hide the weak ones' : 'Show the weak ones too'}</button>` : ''}`; };
boxPick.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.kind) { kind = +b.dataset.kind; pickBox(); boxPick.querySelector('.ask').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } else if ('weak' in b.dataset) { weak = !weak; pickBox(); } else if (b.dataset.box) { L.S.box = b.dataset.box; L.S.mode = 'D'; kind = -1; L.apply(); } };

// ---- moving through the steps
let at = -1; const usable = () => STEPS.filter(s => !$(s[0]).hidden), value = id => $('v-' + id).textContent;
function draw(top) {
  const list = usable(), s = list[at], end = at >= list.length; body.classList.toggle('stepping', at >= 0); body.classList.toggle('stepend', at >= 0 && end); STEPS.forEach(x => $(x[0]).classList.toggle('cur', !!s && x === s));
  if (at < 0) { $('buildTitle').textContent = L.S.detail ? 'Build the engine' : 'Pick your car'; return; }
  $('buildTitle').textContent = 'Build step by step';
  if (s) { $(s[0]).open = true; head.innerHTML = `<div class="steps" aria-hidden="true">${list.map((_, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('')}</div><p class="hint">Step ${at + 1} of ${list.length}</p><h2 tabindex="-1">${s[1]}</h2><p>${s[2]}</p>`; if (s[0] === 'pEngine') pickEngine(); if (s[0] === 'pBox') pickBox(); }
  else head.innerHTML = `<h2 tabindex="-1">Your engine is ready</h2><p class="big">${esc(L.title())}</p><p>${esc(cap(L.words()))}. ${[Units.say('power', L.hp()), Units.say('torque', L.peakNm())].map(t => t.replace(/ /g, '\u00a0')).join(', ')}.</p><p class="hint">Tap a step to change it.</p><div class="answers">${list.map((x, i) => `<button data-go="${i}"><span>${x[1]}</span><b>${esc(value(x[0]) || 'Standard')}</b></button>`).join('')}</div>`;
  if (more[s?.[0]]) more[s[0]].hidden = ![...more[s[0]].children].some(c => c.tagName !== 'SUMMARY' && !c.hidden);
  nav.querySelector('[data-s=next]').textContent = end ? 'Start engine' : at === list.length - 1 ? 'Finish' : 'Next'; nav.querySelector('[data-s=back]').textContent = at ? 'Back' : 'Close';
  if (top) { home.scrollTop = 0; head.querySelector('h2').focus({ preventScroll: true }); }
}
const cap = s => s[0].toUpperCase() + s.slice(1);
const go = i => { at = i; many = ''; kind = -1; weak = false; for (const k in more) more[k].open = false; draw(true); };
const leave = () => { const s = usable()[at]; at = -1; draw(); STEPS.forEach(x => $(x[0]).open = false); if (s) $(s[0]).scrollIntoView({ block: 'center' }); else home.scrollTop = 0; };
const open = id => go(Math.max(0, usable().findIndex(s => s[0] === id)));
nav.onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = usable().length; if (b.dataset.s === 'all') leave(); else if (b.dataset.s === 'back') at ? go(at - 1) : leave(); else if (at >= n) { at = -1; draw(); $('goDrive').click(); } else go(at + 1); };
head.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
$('stepBtn').onclick = () => go(0);
// in the list on the Build page a row opens its step
for (const [id] of STEPS) $(id).querySelector('summary').addEventListener('click', e => { if (!L.S.detail) return; e.preventDefault(); if (at < 0) open(id); });
document.querySelectorAll('[data-detail]').forEach(b => b.addEventListener('click', () => { at = -1; draw(); }));
const was = L.values; L.values = S => { was(S); if (at >= 0) { if (!S.detail) at = -1; draw(); } };
L.steps = { open, leave, get at() { return at; }, list: () => usable().map(s => s[0]) };
}
