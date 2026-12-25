// Colour choice, the More sheet, and the short answer shown on each closed row.
{
const L = Lab, $ = L.$, box = $('colours'), pick = id => { const o = $(id).selectedOptions[0]; return o ? o.textContent.replace(/ \(.*\)$/, '') : ''; };
const N = Colour.THEMES, DEEP = { blue: '#0f2f94', yellow: '#dd9a00', red: '#741010', green: '#0a3f25', orange: '#d0650c', graphite: '#20242e' };
box.innerHTML = Colour.LIST.map(k => `<button data-c="${k}"><i style="background:linear-gradient(${N[k][1]},${DEEP[k]})"></i><span>${N[k][0]}</span></button>`).join('');
$('modes').innerHTML = Object.entries(Colour.MODES).map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('');
$('fonts').innerHTML = Object.entries(Colour.FONTS).map(([k, [f]]) => `<button data-f="${k}" style="font-family:${f}"><b>1,250</b><span>${f}</span></button>`).join('');
const mark = () => { $('fonts').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === Colour.font())); const v = Colour.get(), m = Colour.mode(); box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === v)); $('modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); $('v-sLook').textContent = `${N[v][0]}, ${Colour.MODES[m].toLowerCase()}`; };
box.onclick = e => { const b = e.target.closest('button'); if (b) { Colour.set(b.dataset.c); mark(); } }; $('fonts').onclick = e => { const b = e.target.closest('button'); if (b) { Colour.setFont(b.dataset.f); mark(); if (document.fonts) document.fonts.ready.then(L.fitName); } }; $('modes').onclick = e => { const b = e.target.closest('button'); if (b) { Colour.setMode(b.dataset.m); mark(); } }; addEventListener('storage', mark); mark();



const more = $('more'), openMore = v => { more.hidden = !v; $('moreBtn').setAttribute('aria-expanded', v); if (v) $('moreClose').focus({ preventScroll: true }); else $('moreBtn').focus({ preventScroll: true }); };
$('moreBtn').onclick = () => openMore(more.hidden); $('moreClose').onclick = () => openMore(false);
for (const id of ['run', 'game', 'wideBtn']) $(id).addEventListener('click', () => { more.hidden = true; $('moreBtn').setAttribute('aria-expanded', false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !more.hidden) openMore(false); });
$('tabs').addEventListener('click', () => { more.hidden = true; });
$('sideExit').onclick = () => $('wideBtn').click();
$('goDrive').onclick = async () => { L.show('drive'); await L.begin(); if (!L.S.detail && L.S.easy) L.send({ to: 1 }); };

// Your engine: a big still 3D picture and a small top view. A tap on the small one swaps them. Without 3D only the top view shows
const plan = $('plan'), pic = document.createElement('canvas'), top2 = document.createElement('div'), swap = document.createElement('button'), big = document.createElement('div'), word = document.createElement('span');
top2.id = 'planTop'; big.id = 'planBig'; swap.id = 'planSwap'; word.textContent = 'Swap'; pic.setAttribute('aria-hidden', 'true'); plan.append(big, swap); let topBig = false, seen = false, drawn = '';
const lay = () => { const v = !!L.view(); swap.hidden = !v; big.replaceChildren(topBig || !v ? top2 : pic); swap.replaceChildren(topBig ? pic : top2, word); swap.setAttribute('aria-label', topBig ? 'Swap: make the 3D picture big' : 'Swap: make the top view big'); plan.setAttribute('aria-label', topBig || !v ? 'Engine seen from the top' : '3D picture of your engine'); };
const photo = () => { const v = L.view(); if (!v || !seen) return; const S = L.S, key = JSON.stringify([S.eng, S.size, S.crank, S.air, S.sct, S.pipe, S.sil, S.mid, S.stage, S.nos, S.clutch, S.prop, S.covers, S.car, plan.clientWidth]); if (key === drawn) return; const w = Math.min(plan.clientWidth - 84, 460); if (w < 60) return; if (v.still(pic, w, 220)) drawn = key; };
swap.onclick = () => { topBig = !topBig; lay(); };
new IntersectionObserver(q => { seen = q[q.length - 1].isIntersecting; if (seen) photo(); }).observe(plan);
// cylinder numbers on the drawing, with the first one to fire in colour
const numbers = () => { const first = String(L.E.groups[0].c[0]); top2.querySelectorAll('ellipse[data-n]').forEach(e => { e.setAttribute('class', e.dataset.n === first ? 'hot' : 'cyl'); if (+e.getAttribute('rx') < .2) return; const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('x', e.getAttribute('cx')); t.setAttribute('y', +e.getAttribute('cy') + .19); t.setAttribute('class', e.dataset.n === first ? 'on' : ''); t.textContent = e.dataset.n; e.after(t); }); };
L.values = S => { const E = L.E, set = (id, v) => { $('v-' + id).textContent = v; };
  set('pEngine', E.name); set('pBoost', pick('air')); set('pExhaust', `${pick('pipe').replace('Separate pipes', 'Separate')}, ${pick('sil').split(',')[0].toLowerCase()}`); set('pStage', S.stage ? `${Stages.NAMES[S.stage]}, +${Stages.info(L.plain(), S.stage).gain}%` : 'Standard'); set('pBox', pick('box').replace(/^Now: /, ''));
  const ports = E.two || E.kind === 'wankel'; set('pVvt', ports ? 'No camshaft' : pick('vvt')); set('pTurbo', pick('bov')); set('pFuel', S.fuel === 'diesel' ? 'Diesel, ' + pick('dz').toLowerCase() : 'Petrol'); set('pRevs', $('redo').textContent); set('pHybrid', pick('hybrid')); set('pFeel', pick('fly') + ' flywheel'); set('pVoice', pick('voice')); set('pReady', S.detail ? 'Pick a build' : 'A plane engine in a car, and more'); set('pMine', 'Save or load'); set('pAll', `${L.list.length} engines`);
  set('sDash', L.faceName()); set('sSound', pick('ear')); set('sPic', !S.move ? 'Still' : S.realtime ? 'Real speed' : 'Slow motion');
  top2.innerHTML = Engines.draw(S.eng, 'top', S.crank); numbers(); lay(); photo(); const o = pick('order'); $('fires').textContent = /^\d/.test(o) ? 'Fires ' + o : o; };
L.values(L.S);
}
