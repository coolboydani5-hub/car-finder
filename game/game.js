// Traffic run: mock-up. Speed and sound come from the Engine lab's model (dsp.js) plus nos.js. Drawing is in scene.js.
(() => {
const $ = i => document.getElementById(i), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const MPH = 2.23694, LANE = 3.6, LANES = [-5.4, -1.8, 1.8, 5.4], W = 1.8, LEN = 4.6, WALL = [-6.8, 7];
const MASS = { lorry: 12000, minivan: 1700, suv: 2000, pickup: 2100, offroad: 1800, compact: 950 }, ME = 1450;
// [width, length] of each vehicle, measured from its 3D model
const SHAPE = { lorry: [2.55, 9.2], ...Object.fromEntries(Object.entries(window.Scene3D?.sizes || { sedan: [1.9, 1.3, 4.4] }).map(([k, s]) => [k, [Math.min(1.95, s[0]), s[2]]])) }, KINDS = Object.keys(SHAPE).filter(k => k !== 'lorry');

// ---- garage: points earned in runs buy upgrades. No real money. All numbers are first guesses to test.
const PARTS = {
  stage: { name: 'Engine stage', price: [3000, 8000, 20000], does: ['Standard engine', 'Stage 1: remap', 'Stage 2: intake and exhaust', 'Stage 3: big turbo or blower'] },
  tyres: { name: 'Tyres', price: [1500, 4000, 9000], does: ['Road tyres', 'Sport: brakes and turns harder', 'Semi-slick: harder again', 'Race: hardest'] },
  susp: { name: 'Suspension', price: [1500, 4000, 9000], does: ['Standard springs', 'Lowered: settles faster', 'Coilovers: quicker, less roll', 'Race: quickest, very flat'] },
  nos: { name: 'Nitrous', price: [5000, 10000, 18000], does: ['No nitrous', '2 second bottle', '3.5 second bottle', '5 second bottle'] } };
const SKINS = { plain: ['Plain paint', 0], stripes: ['Twin stripes', 1000], twotone: ['White roof', 2000], number: ['Race number', 2500], gold: ['Black and gold', 3000], carbon: ['Carbon with wing', 6000] };
const garage = { credits: 0, stage: 0, tyres: 0, susp: 0, nos: 0, skin: 'plain', skins: ['plain'], ...store('car-app-game-garage') };
const keep = () => store('car-app-game-garage', garage);
const level = k => $('all').checked ? 3 : garage[k], C = Career, cash = Goscote.money.say;
function shop() {
  const free = $('all').checked, n = v => v.toLocaleString('en-GB');
  text('cred', n(garage.credits)); wallet();
  const buy = (id, price, label) => `<button data-buy="${id}"${garage.credits < price ? ' disabled' : ''}>${label || 'Buy $' + n(price)}</button>`;
  const open = new Set([...document.querySelectorAll('details.item[open]')].map(d => d.dataset.k));
  const item = (k, name, value, body) => `<details class="item" data-k="${k}"${open.has(k) ? ' open' : ''}><summary><small>${name}</small><b>${value}</b></summary>${body}</details>`;
  $('parts').innerHTML = Object.entries(PARTS).map(([k, p]) => { const l = level(k), value = k === 'stage' ? (l ? 'Stage ' + l : 'Standard') : p.does[l].split(':')[0];
    return item(k, p.name, value, `<p>${p.does[l]}</p>` + (l < 3 ? `<p>Next: ${p.does[l + 1]}</p>${l + 1 > C.part ? `<p><b>Opens in chapter ${C.partWhen(l + 1)}.</b></p>` : buy(k, p.price[l])}` : '<p>Fully upgraded</p>')); }).join('');
  $('skins').innerHTML = wheels !== 'coupe' ? '<p>Paint, rims and decals for this car are in Drag race, My garage.</p>' : item('paint', 'Paint', SKINS[garage.skin][0], Object.entries(SKINS).map(([k, [name, price]]) => `<div class="row"><b>${name}</b>${garage.skin === k ? '<em>On car</em>' : free || garage.skins.includes(k) ? `<button data-use="${k}">Use</button>` : buy('skin:' + k, price)}</div>`).join(''));
}
// ---- the same car, money, level and fuel as in the drag race
const CARS_ = window.RaceCars ? RaceCars.list : []; let wheels = store('car-app-drag-car'); if (wheels !== 'coupe' && !CARS_.some(c => c.id === wheels)) wheels = CARS_.length ? 'kitsune' : 'coupe';
function cars_() { const had = store('car-app-drag-car'); if (had && !C.car(had)) C.gift(had); $('wheels').textContent = ''; for (const c of [...CARS_, { id: 'coupe', name: 'Sport coupe' }]) { const ok = C.car(c.id), o = new Option(c.name + (ok ? '' : ` (chapter ${C.when('cars', c.id)})`), c.id); o.disabled = !ok; $('wheels').add(o); } $('wheels').value = wheels; }
cars_(); $('wheels').onchange = () => { wheels = $('wheels').value; store('car-app-drag-car', wheels); shop(); preview(); };
const paintOf = () => wheels === 'coupe' ? myColour() : Goscote.look(wheels).color || myColour();
function wallet() { const X = Goscote.xp, F = Goscote.fuel, n = F.n; $('lname').textContent = 'Level ' + X.level; $('lfill').style.width = X.into / X.need * 100 + '%'; $('fuel').style.setProperty('--f', F.endless ? 1 : Math.min(1, n / F.MAX)); $('fuel').classList.toggle('low', !F.endless && n < 3); $('fnum').textContent = F.endless ? '∞' : n; }
let show3d = false; function preview() { const c = CARS_.find(c => c.id === wheels); $('carname').firstChild.textContent = c ? c.name : 'Sport coupe'; $('carname').lastChild.textContent = c ? c.kind : 'Classic'; if (show3d) Showroom.set({ model: wheels === 'coupe' ? undefined : wheels, color: paintOf(), skin: garage.skin, look: { color: paintOf(), ...Goscote.look(wheels) } }); }
let air = Weather.at('highway', 'sunset'), gripK = 1; const forecast = () => { air = Weather.at('highway', daytime); CareerUI.sky(air, cfg(), false, forecast); }, roadCard = () => CareerUI.road(q => { if (q === 'traffic') { $('career').open = false; $('go').scrollIntoView({ block: 'center' }); } else openDrag(q); });
function showScene(id) { if (id) Goscote.scene = id; if (show3d) Showroom.place(Goscote.scene); document.querySelectorAll('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === Goscote.scene)); }
document.querySelectorAll('[data-show]').forEach(b => b.onclick = () => showScene(b.dataset.show));
function shopClick(e) {
  const b = e.target.closest('button'); if (!b) return; const { buy, use } = b.dataset;
  if (use) garage.skin = use;
  else if (buy.startsWith('skin:')) { const k = buy.slice(5), price = SKINS[k][1]; if (garage.credits < price) return; garage.credits -= price; garage.skins.push(k); garage.skin = k; }
  else { const price = PARTS[buy].price[garage[buy]]; if (garage.credits < price) return; garage.credits -= price; garage[buy]++; keep(); C.add('parts'); if (C.step()) { Object.assign(garage, store('car-app-game-garage')); cars_(); } roadCard(); }
  keep(); shop(); preview(); reset();
}

// ---- engine: the player's saved engine from the Engine lab, or a ready-made one
const BASE = { eng: 'i4', crank: 0, order: 0, fuel: 'petrol', red: 100, lim: 'spark', over: 'burble', air: 'single', sct: 'roots', bar: 9, hand: 50, bov: 'blow', pipe: 'sep', sil: 'sport', uneq: false, ear: 'outside', box: 'dq250', regear: true, vol: 70, whine: 100, voice: 'natural', real: true, hybrid: 'none', fly: 'stock', mount: 'medium' };
const READY = [['Turbo hot hatch', {}], ['Supercharged V10', { eng: 'v10', air: 'sc', sct: 'roots', bar: 9, sil: 'straight', pipe: 'x' }], ['V12, no boost', { eng: 'v12', air: 'none', voice: 'smooth', pipe: 'x' }], ['Spitfire engine (Merlin)', { eng: 'merlin', air: 'sc', sct: 'centrifugal', bar: 8, sil: 'stubs' }]];
const mine = store('engine-lab');
const choices = (mine && Engines.list.some(e => e.id === mine.eng) ? [['Your Engine lab build', mine]] : []).concat(READY);
choices.forEach(([n], i) => $('pick').add(new Option(n, i)));
function cfg() {
  const S = { ...BASE, ...choices[$('pick').value][1] }, E = Build.resize(Engines.build(S.eng, S.crank, S.order), S.size);
  const red = Math.round(E.red * S.red / 100 * (S.fuel === 'diesel' && !E.diesel ? .68 : 1) / 50) * 50;
  // the game always changes gear by itself, so use a paddle or automatic box
  const box = EngineBox[S.box] && ['paddle', 'auto', 'cvt'].includes(EngineBox[S.box].ui) ? S.box : 'dq250';
  const stage = Math.max(level('stage'), +S.stage || 0); // the lab's stage and the garage stage never stack
  const c = { volStart: (S.volStart ?? 100) / 100, fires: E.live.map(c => ({ f: c.fire, ex: c.bank ? 1 : 0 })), cycle: E.cycle, two: !!E.two, kind: E.kind || '', diesel: S.fuel === 'diesel', idle: Math.min(E.idle, red * .4), red, litres: E.L, revT: E.revT, uneq: S.uneq, air: S.air, sct: S.sct, scRatio: S.sct === 'centrifugal' ? E.scRatio : 0,
    bar: S.bar / 10, hand: S.hand / 100, bov: S.bov, filter: S.filter, surge: S.surge, vvt: S.vvt, vvtAt: (S.vvtAt ?? 62) / 100, flutHz: S.flut ?? 21, volIn: (S.volIn ?? 100) / 100, volFlut: (S.volFlut ?? 100) / 100, pipe: S.pipe, sil: S.sil, lim: S.lim, over: S.over, ear: S.ear, box, regear: S.regear, whine: S.whine / 100, voice: S.voice, seed: S.seed, real: S.real, hybrid: S.hybrid, mep: E.mep || 1, fly: S.fly, mount: S.mount, temp: 'warm', auto: !manual(), sport: true, steps: false };
  // stages.js (shared with the Engine lab) gives real gains for each engine type. Flat figures are the fallback
  return window.Stages ? Stages.apply(c, stage) : { ...c, mep: c.mep * [1, 1.15, 1.3, 1.5][stage] };
}
let ctx, node, st = { rpm: 0, v: 0, gear: 0 }, red = 7000, bottle = 0, boosting = false;
const TANK = [0, 2, 3.5, 5];
async function audio() {
  if (node) return ctx.resume();
  const C = window.AudioContext || window.webkitAudioContext; ctx = new C({ latencyHint: 'interactive' }); ctx.resume();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  const tuned = out => StartSound.wire(ctx, out, m => node && node(m)); const ok = await StartSound.modules(ctx, ['../engine-lab/dsp.js', 'nos.js']);
  if (ok) { const n = new AudioWorkletNode(ctx, 'traffic-run', { numberOfInputs: 0, outputChannelCount: [2] }); n.port.onmessage = e => st = e.data; n.connect(tuned(SOUND('out', ctx) || ctx.destination)); node = m => n.port.postMessage(m); }
  else { const sim = new RunSim(ctx.sampleRate), n = ctx.createScriptProcessor(2048, 0, 2); n.onaudioprocess = e => { sim.process(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1)); st = sim.state(); }; n.connect(tuned(SOUND('out', ctx) || ctx.destination)); node = m => sim.msg(m); }
  StartSound.push();
}

// ---- controls
const held = { left: 0, right: 0, brake: 0, gas: 0, nitro: 0 };
for (const k in held) { const b = $(k), set = v => { held[k] = v; b.classList.toggle('on', !!v); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(1); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(0));
  b.addEventListener('contextmenu', e => e.preventDefault()); }
// gears: tap them, or slide the gas thumb up onto them. The gas stays on for a moment, so one thumb can do both
let gasHold = 0, onGear = null; const shiftTo = b => { if (node && state === 'run') node({ change: +b.dataset.shift }); };
$('gas').addEventListener('pointermove', e => { if (!held.gas || !manual()) return; const b = [...document.querySelectorAll('[data-shift]')].find(b => { const r = b.getBoundingClientRect(); return e.clientX > r.left - 3 && e.clientX < r.right + 3 && e.clientY > r.top - 24 && e.clientY < r.bottom + 2; }) || null; if (b !== onGear) { onGear?.classList.remove('on'); onGear = b; if (b) { b.classList.add('on'); shiftTo(b); } } });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('gas').addEventListener(t, () => { onGear?.classList.remove('on'); onGear = null; if (manual()) gasHold = .7; });
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake', ' ': 'nitro' };
addEventListener('keydown', e => { if (KEYS[e.key] && state === 'run') { if (single() && !e.repeat) { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); } held[KEYS[e.key]] = 1; e.preventDefault(); } if (e.key === 'Escape') pause(); if (chase && chase.step === 'offer' && !e.repeat) { if (e.key === 'f' || e.key === 'Enter') chase.answer(true); if (e.key === 'n') chase.answer(false); } });
addEventListener('keyup', e => { if (KEYS[e.key]) held[KEYS[e.key]] = 0; });

// ---- one thumb: the car keeps its gas on, each tap moves one lane, a swipe picks the side
let hands = +store('car-app-game-hands') || 2, lane = 1, way = 1, burst = 0, stab = 0;
const single = () => hands === 1, manual = () => hands === 2 && $('manual').checked;
function move(d) { if (state !== 'run') return; if (d) way = d; if (lane + way < 0 || lane + way > 3) way = -way; lane += way; if (lane === 0) way = 1; if (lane === 3) way = -1; arrow(); }
const arrow = () => text('onearrow', way > 0 ? 'Lane right' : 'Lane left');
let from = null;
for (const el of [$('one'), $('road')]) {
  el.addEventListener('pointerdown', e => { if (!single()) return; e.preventDefault(); from = [e.clientX, e.clientY, e.pointerId]; try { el.setPointerCapture(e.pointerId); } catch {} });
  el.addEventListener('pointerup', e => { if (!single() || !from || e.pointerId !== from[2]) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) move(0); else if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx)); else if (dy < 0) burst = 1.5; else stab = .8; });
  el.addEventListener('pointercancel', () => { from = null; });
}
$('one').addEventListener('click', e => { if (e.detail === 0) move(0); }); // keyboard and switch control
document.querySelectorAll('[data-shift]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); if (gasHold > 0) gasHold = .9; shiftTo(b); }));
// ---- stars and chases: chosen in the menu, kept for next time
let stars = clamp(Math.round(+store('car-app-game-stars')) || 3, 1, 5), chases = ['mix', 'rival', 'police', 'off'].includes(store('car-app-game-chases')) ? store('car-app-game-chases') : 'mix';
const STAR_SAY = ['Easy. Quiet road and soft bends.', 'Light. Some traffic and soft bends.', 'Normal. Busy road and real bends.', 'Hard. Full road, tight bends, two police cars.', 'Very hard. You must brake for the bends.'], CHASE_SAY = { mix: 'Rivals and police turn up during the run.', rival: 'A rival comes quickly and asks for a chase.', police: 'A police car waits beside the road.', off: 'Only you and the traffic.' };
function choices_() {
  document.querySelectorAll('[data-star]').forEach(b => { b.classList.toggle('on', +b.dataset.star <= stars); b.setAttribute('aria-pressed', +b.dataset.star === stars); }); $('starsay').textContent = `${stars} of 5. ${STAR_SAY[stars - 1]} Money ×${TrafficPlan.STARS[stars - 1].pay}.`;
  document.querySelectorAll('[data-chase]').forEach(b => b.setAttribute('aria-pressed', b.dataset.chase === chases)); $('chasesay').textContent = CHASE_SAY[chases];
}
document.querySelectorAll('[data-star]').forEach(b => b.onclick = () => { stars = +b.dataset.star; store('car-app-game-stars', stars); choices_(); if (state === 'pause') $('msg').textContent = 'Paused. Press Start again to use the new stars.'; });
document.querySelectorAll('[data-chase]').forEach(b => b.onclick = () => { chases = b.dataset.chase; store('car-app-game-chases', chases); choices_(); });
document.querySelectorAll('button[data-steer]').forEach(b => b.onclick = () => { Steer.style = b.dataset.steer; layout(); });
document.querySelectorAll('[data-feel]').forEach(b => b.onclick = () => { Steer.feel = b.dataset.feel; layout(); });
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { Steer.back = b.dataset.back; layout(); });
Plate.card($('resume')); choices_(); Steer.live = () => state === 'run' && !single();
function layout() {
  document.querySelectorAll('[data-hands]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.hands === hands));
  document.body.classList.toggle('single', single()); document.body.classList.toggle('manual', manual()); document.body.dataset.steer = single() ? 'none' : Steer.style; $('pads').hidden = single(); $('one').hidden = !single(); $('gears').hidden = !manual(); $('gearpick').hidden = $('steerpick').hidden = single(); $('feelpick').hidden = single() || Steer.style === 'arrows'; $('backpick').hidden = single() || Steer.style === 'slide'; document.querySelectorAll('[data-back]').forEach(b => b.setAttribute('aria-pressed', b.dataset.back === Steer.back));
  document.querySelectorAll('[data-gears]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.gears === 'manual') === $('manual').checked)); document.querySelectorAll('button[data-steer]').forEach(b => b.setAttribute('aria-pressed', b.dataset.steer === Steer.style)); document.querySelectorAll('[data-feel]').forEach(b => b.setAttribute('aria-pressed', b.dataset.feel === Steer.feel)); arrow(); measure();
}
// how high the dashboard is. The dials take what is left above the controls
let dialsH = 160; function measure() {
  const w = innerWidth, h = innerHeight, land = w > h && h <= 560, D = land ? Math.min(h * .27, w * .16) : Math.min(w * .32, h * .145, 170), pad = land ? 4 : single() ? 118 : clamp(h * .19, 128, 168); dialsH = Math.round(D + 17 + 30); const q = document.body.style; q.setProperty('--pad', Math.round(pad) + 'px'); q.setProperty('--dials', dialsH + 'px'); q.setProperty('--dashw', Math.round(Math.min(w * .47, 430)) + 'px');
}
addEventListener('resize', measure);

// ---- what you see
let view = store('car-app-game-view') === 'driver' ? 'driver' : 'behind', daytime = store('car-app-game-time') || 'sunset';
function looks() { for (const [k, v] of [['view', view], ['time', daytime]]) document.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === v)); }
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; store('car-app-game-view', view); looks(); });
document.querySelectorAll('[data-time]').forEach(b => b.onclick = () => { daytime = b.dataset.time; store('car-app-game-time', daytime); looks(); forecast(); });
$('viewbtn').onclick = () => { view = view === 'driver' ? 'behind' : 'driver'; store('car-app-game-view', view); looks(); };
looks();

// ---- the run
let crashT = 0, crashSide = 1, trauma = 0, flash = 0, hurt = 0, hold = 0, scrape = 0; const fx = [];
let route, traffic, leg, steer = 0, scrubbed = 0;
let state = 'menu', cars = [], me, score, two = false, dist = 0, sent = '';
const rnd = (a, b) => a + Math.random() * (b - a);
function reset() {
  me = { x: -1.8, vx: 0, v: 0, z: 0, yaw: 0, w: 0, lift: 0, vy: 0, tumble: 0, tv: 0, damage: 0 }; crashT = trauma = flash = hurt = hold = scrape = 0; fx.length = 0; lane = 1; way = 1; burst = stab = 0; cars = []; dist = 0; sent = '';
  score = { mult: 1, risk: 0, saved: 0, prize: 0, quiet: 0, slow: 0, hits: 0, safe: 0, time: 0, passes: 0, top: 0, bestPass: 0 };
  endChase(); chaseNext = chases === 'mix' ? rnd(11, 16) : 5; chaseTurn = Math.random() < .5 ? 'police' : 'rival'; chaseLog = []; slide_ = 0; pull = 0; best = 47; top_ = 47; usual = 40; Steer.reset(); $('banner').classList.remove('on'); route = new TrafficPlan.Route(stars); traffic = new TrafficPlan.Traffic({ two, shape: SHAPE, kinds: KINDS, mass: MASS, lanes: LANES, route }); steer = 0; leg = null; score.wave = 0; // see traffic.js
}
// ---- the chases. The rules are in chase.js
const SOUND = (f, ...a) => { try { return window.RoadSound && RoadSound[f] && RoadSound[f](...a); } catch (e) { console.warn('road sound', e); } };
let chase = null, chaseNext = 12, chaseTurn = 'rival', chaseLog = [], lights = 0, best = 47, top_ = 47, usual = 40, slide_ = 0, pull = 0, skidSaid = 0, eventEnd = 0; const bend9 = new Float32Array(9);
const face = id => `cast/${id}-half.webp`, S_ = () => TrafficPlan.STARS[stars - 1], starText = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function endChase() { if (chase) SOUND('siren', null); $('nitro').classList.remove('flash'); $('nitro').textContent = 'NOS'; chase = null; eventEnd = 0; $('event').hidden = $('offer').hidden = true; document.body.classList.remove('event'); $('cops').style.opacity = 0; }
function heard(kind, info) {
  SOUND('on', kind, info); const c = chase, name = c.who.name, money = Math.round(c.pay); const done = (won, text) => { chaseLog.push({ text, won, pay: won ? money : 0 }); if (won) { score.prize += money; score.saved += score.risk; score.risk = 0; } eventEnd = 3.2; $('offer').hidden = true; };
  if (kind === 'rival') {
    if (info.step === 'offer') { $('offace').src = face(c.who.id); $('ofname').textContent = name + ' ' + starText(stars); $('ofsay').textContent = 'Do you want to chase?'; $('offer').hidden = false; if (window.Motion) Motion.letters($('ofname')); }
    if (info.step === 'flash') { $('offer').hidden = true; lights = 1.1; pop('Flash! Flash!', '#ffe15a'); }
    if (info.step === 'start') { banner('Chase!', `Stay close to ${name} for ${c.need} seconds`); showEvent(); }
    if (info.step === 'losing') banner('Too far!', `Catch ${name}`);
    if (info.step === 'win') { banner('You did it!', `${name} could not lose you. +${cash(money)}`); done(true, `Chase with ${name}`); }
    if (info.step === 'lose') { banner(name + ' got away', 'Next time, brake less and use the gaps'); done(false, `Chase with ${name}`); }
    if (info.step === 'no') $('offer').hidden = true;
  } else {
    if (info.step === 'spotted') banner('Police!', `They saw you at ${speed(me.v)}`);
    if (info.step === 'start') { showEvent(); banner('Get away!', `Keep in front for ${c.need} seconds`); }
    if (info.step === 'close') pop('They are right behind you!', '#ff9a8f');
    if (info.step === 'ram') pop(info.side < 0 ? 'Police on your left!' : 'Police on your right!', '#8fc0ff');
    if (info.step === 'win') { banner('You got away!', `+${cash(money)}`); done(true, 'Police chase'); }
    if (info.step === 'caught') { done(false, 'Police chase'); caught(); }
  }
}
function showEvent() { const c = chase; $('event').className = c.kind; $('evface').hidden = c.kind === 'police'; if (c.kind === 'rival') $('evface').src = face(c.who.id); $('evname').textContent = c.kind === 'police' ? 'Police chase' : `Chase ${c.who.name}`; $('event').hidden = false; document.body.classList.add('event'); }
function runChase(dt) {
  if (!chase) {
    if (chases === 'off' && !run.forced || (chaseNext -= dt) > 0) return; const kind = chases === 'mix' || run.forced ? chaseTurn : chases, ahead = route.at(dist + 265).place; if (kind === 'police' && ahead === 'tunnel' || route.at(dist).place === 'tunnel' && kind === 'rival') return;
    chase = new Chase.Chase(kind, stars, { lanes: LANES, two, traffic, on: heard }); Object.assign(chase.units[0], kind === 'police' ? { police: true, model: 'brick', color: '#f3f5f8' } : { model: chase.who.model, color: chase.who.color, skin: chase.who.skin }); chaseTurn = kind === 'police' ? 'rival' : 'police';
  }
  const c = Math.abs(route.curve(dist)), limit = c > 1e-5 ? Math.sqrt(8.4 / c) : 99, on = chase.update(dt, me, best, limit); for (const u of chase.units) if (chase.kind === 'police' && !u.police) Object.assign(u, { police: true, model: 'brick', color: '#f3f5f8' }); if (state !== 'run') return;
  for (const u of chase.units) { // they are solid cars: a push, not a wreck
    u.hit = (u.hit || 0) - dt; const dx = me.x - u.x, ox = (u.w + W) / 2 - Math.abs(dx), oz = (u.len + LEN) / 2 - Math.abs(u.z); u.smoke = u.brake && u.v > 20 ? .5 : Math.abs(u.vx) > 5.5 ? .3 : 0; if (chase.step === 'park' && ox > 0 && oz > 0) ox < oz && (me.x -= .02); else if (ox > 0 && oz > 0 && u.z > -9) { const s = Math.sign(dx) || 1; if (ox < oz) { me.x += s * ox * .6; u.x -= s * ox * .5; if (u.hit <= 0) { u.hit = .7; me.vx += s * 3.4; me.w += s * .5; damage(5, u.x, clamp(u.z, -2, 2)); pop(u.police ? 'They hit you!' : 'You touched!', '#ff9a8f'); } } else { u.z += Math.sign(u.z) * oz; if (u.hit <= 0) { u.hit = .9; if (u.z > 0) setSpeed(Math.max(0, Math.min(me.v, u.v) - 1)); damage(6, u.x, u.z > 0 ? 2.2 : -2.2); u.v += u.z > 0 ? 3 : -4; } } } }
  if (chase.kind === 'police' && chase.step !== 'park') { const u = chase.units.reduce((a, q) => Math.abs(q.z) < Math.abs(a.z) ? q : a); SOUND('siren', chase.result && chase.t > 3 ? null : { m: Math.abs(u.z), side: clamp((u.x - me.x) / 3.6, -1, 1), v: u.v - me.v }); }
  if (!on) { const quick = !chase.held; endChase(); chaseNext = quick ? 6 : chases === 'mix' ? rnd(16, 26) : rnd(9, 14); }
}
function chaseHud(dt) {
  lights = Math.max(0, lights - dt); const f = lights > 0 && (lights * 3.6 | 0) % 2 === 0 ? 1 : 0; $('lights').style.opacity = $('calm').checked ? f * .25 : f * .5; const c = chase; if (!c) return;
  { const ask = c.step === 'offer', b = $('nitro'); if (ask !== b.classList.contains('flash')) { b.classList.toggle('flash', ask); b.textContent = ask ? (manual() ? 'Flash' : 'Flash lights') : 'NOS'; } if (ask && held.nitro) c.answer(true); }
  if (c.step === 'offer') $('oftime').style.width = clamp(1 - c.t / 9, 0, 1) * 100 + '%';
  if (eventEnd > 0 && (eventEnd -= dt) <= 0) { $('event').hidden = true; document.body.classList.remove('event'); }
  if (c.kind === 'police') $('cops').style.opacity = c.step === 'go' ? ($('calm').checked ? .5 : .35 + .35 * Math.sin(c.t * 6)) * clamp(1.3 + c.gap / 40, .12, 1) : 0;
  if (c.step !== 'go') { if (c.result) { text('evtime', c.result === 'win' ? 'Won' : 'Lost'); $('cops').style.opacity = 0; } return; }
  text('evtime', Math.ceil(c.need - c.held) + ' s'); const m = Math.round(Math.abs(c.gap));
  if (c.kind === 'rival') { const k = clamp(1 - c.gap / c.far, 0, 1), bad = c.gap > c.far * .75; $('event').classList.toggle('bad', bad); $('evgap').style.width = k * 100 + '%'; text('evsay', c.lost > 0 ? `Too far! ${Math.ceil(4 - c.lost)} seconds left` : c.gap < 0 ? `You are ${len(m)} in front` : `${len(m)} behind. Limit: ${len(c.far)}`); }
  else { $('event').classList.toggle('bad', c.meter > .4); $('evgap').style.width = c.meter * 100 + '%'; text('evsay', c.meter > .4 ? 'They are stopping you! Speed up' : c.gap < -13 ? `Police ${len(m)} behind you` : 'Too close! Speed up'); }
}
const kmh_ = () => window.Units && /km/.test(Units.say('speed', 100)), speed = v => Math.round(v * (kmh_() ? 3.6 : MPH)) + (kmh_() ? ' km/h' : ' mph'), len = m => kmh_() ? Math.round(m) + ' m' : Math.round(m * 1.09361) + ' yards';
// stopped by the police: the car rolls to a stop, then the result comes
let stopT = 0; function caught() { why = 'The police stopped you.'; state = 'caught'; pop(''); stopT = 0; if (node) { node({ gas: 0, slider: 0, nos: 0, scrub: 0 }); node({ brake: 1 }); } boosting = false; for (const k in held) held[k] = 0; banner('Caught!', 'The police stopped you'); $('offer').hidden = true; }
function caughtStep(dt) { stopT += dt; me.v = Math.max(0, me.v - 26 * dt); me.vx *= 1 - Math.min(1, dt * 4); dist += me.v * dt; traffic.step(dt, me.v, dist, me.x); cars = traffic.cars; moveTraffic(dt); for (const c of cars) c.z += (c.v - me.v) * dt; for (const u of chase ? chase.units : []) { const to = u === chase.units[0] ? 5.6 : -6.5; u.v = me.v; u.vx = clamp(((u === chase.units[0] ? me.x : u.x) - u.x) * 2, -5, 5); if (Math.abs(u.z) > 4.8 || u.z > 0) u.x += u.vx * dt; u.z += clamp((to - u.z) * 2.2, -14, 14) * dt; if (Math.abs(u.z) < 4.8) u.x += Math.sign(u.x - me.x || 1) * Math.max(0, 2 - Math.abs(u.x - me.x)) * dt * 6; } if (stopT > 2.6) { if (node) node({ stop: 1 }); document.body.classList.add('crashed'); end(); } }
let bannerT = 0; const banner = (big, small) => { $('banner').innerHTML = `<b>${big}</b>${small}`; bannerT = 3; $('banner').classList.add('on'); };
// each wave brings a new place. After it the road goes quiet, and your points are saved
function waves() {
  route.fill(dist); const l = route.at(dist);
  if (l !== leg) { leg = l; if (l.wave) { score.wave = l.wave; banner('Wave ' + l.wave, TrafficPlan.NAMES[l.place] + (l.place === 'open' ? ', light traffic' : '')); } else banner('Open road', single() ? 'Tap to change lane' : 'Hold Gas to speed up'); if (node && !window.RoadSound) node({ echo: l.place === 'tunnel' ? 1 : 0 }); }
  if (l.wave && !l.done && dist > l.busy) { l.done = true; const bonus = l.wave * 100; score.risk += bonus; bank(); banner('Cool down', `Wave ${l.wave} done. +${bonus} points`); }
}
let popT = 0; const pop = (t, c = '#fff') => { $('pop').textContent = t; $('pop').style.color = c; popT = 1.4; };
const bank = why => { if (score.risk > 0) { score.saved += score.risk; pop(`Saved ${score.risk}`, '#7ee2a8'); score.risk = 0; } score.mult = 1; };
function pass(c, closing) {
  c.done = true; if (c.hit || closing * 3.6 < 20 || c.gap > 1.3 && !(single() && c.near < 2)) return;
  // two hands: how small the gap is. One thumb: also how late you leave the lane of the car in front (seconds)
  const late = single() ? c.near : 9, [base, add, word] = c.gap < .4 || late < .7 ? [100, 1, 'Very close'] : c.gap < .8 || late < 1.2 ? [50, .5, 'Close'] : [25, .25, 'Near'];
  const speed = 1 + clamp((me.v * 3.6 - 80) / 150, 0, 1), pts = Math.round(base * speed * (c.on ? 2 : 1) * score.mult);
  score.risk += pts; score.mult = Math.min(20, score.mult + add); score.quiet = 0; score.passes++; bottle = Math.min(TANK[level('nos')], bottle + .5); score.bestPass = Math.max(score.bestPass, pts);
  pop(`${word} +${pts}`, base === 100 ? '#ffb52e' : '#fff');
}
// ---- vibration: it rises with the revs, and short hits cut in for a knock, a gear change, the nitrous and a crash
let shape, shook = false, felt = { gear: 0, nos: false }; $('buzz').checked = Buzz.on; $('buzz').onchange = () => { Buzz.set($('buzz').checked); Buzz.play('good'); };
function feel() {
  const go = (state === 'run' || state === 'key' && st.rpm > 500) && !document.hidden; if (!go) { if (shook) Buzz.rev(0); shook = false; return; }
  shook = true; if (state === 'run') { if (st.gear && felt.gear && st.gear !== felt.gear) Buzz.play('shift', .5); if (boosting && !felt.nos) Buzz.play('nitrous'); } felt.gear = st.gear; felt.nos = boosting; Buzz.rev(st.rpm / red, single() || held.gas ? 1 : .3, Object.assign(shape, { push: Math.min(1, .6 * Math.min(1, st.boost || 0) + (boosting ? .6 : 0)) }));
}
// ---- collisions. Speed is shared out by weight (momentum), so a lorry hardly moves and a car is thrown aside
const setSpeed = v => { me.v = Math.max(0, v); hold = .14; if (node) node({ vset: me.v }); };
function damage(n, x, z) {
  n *= S_().hurt;
  me.damage = Math.min(1, me.damage + n / 100); trauma = Math.min(1, trauma + .25 + n / 60); hurt = Math.min(1, .35 + n / 60); score.hits++; score.mult = Math.max(1, score.mult * .75);
  Buzz.play('land', clamp(.3 + n / 50, 0, 1)); if (node) node({ crash: Math.min(1, .25 + n / 70) }); const side = Math.sign(me.x - x) || 1; fx.push({ k: 'spark', x: (me.x + x) / 2, y: .5, z, n: 12 + n * .5 | 0, side }); if (n > 14) fx.push({ k: 'bit', x: (me.x + x) / 2, z, n: 3 + n / 12 | 0 }, { k: 'smoke', x: (me.x + x) / 2, y: .5, z, n: 4 });
}
function hit(c) {
  const dx = me.x - c.x, ox = (c.w + W) / 2 - Math.abs(dx), oz = (c.len + LEN) / 2 - Math.abs(c.z), n = Math.sign(dx) || 1, a = c.m / (ME + c.m), b = ME / (ME + c.m), fresh = c.cool <= 0; c.cool = .45; c.hit = true;
  if (ox < oz && ox < .9) { // side to side
    const close = Math.max(1.6, (c.vx - me.vx) * n); me.vx += n * close * 1.4 * a; c.vx -= n * close * 1.4 * b; me.x += n * (ox * a + .02); c.x -= n * ox * b;
    const along = clamp(c.z / (LEN / 2), -1, 1); me.w += n * along * close * .22; c.spin -= n * along * close * .3 * b; if (close * b > 2.4 && !c.on) c.wreck = true;
    if (fresh) { const rub = Math.abs(me.v - c.v); setSpeed(me.v - rub * .12 * a); damage(5 + close * 2.6 + (c.on ? rub * .5 : 0), c.x, clamp(c.z, -2, 2)); }
  } else { // nose to tail, or head on
    const ahead = c.z > 0, close = Math.max(0, ahead ? me.v - c.v : c.v - me.v), s = ahead ? 1 : -1, before = me.v; c.z += s * (oz + .05); if (!fresh && close < 2) return;
    setSpeed(me.v - s * 1.2 * close * a); c.v += s * 1.2 * close * b; c.wreck = c.wreck || close > 3; c.slot = c.z; c.vx -= clamp(dx, -1, 1) * close * .22 * b; c.spin += clamp(dx, -1, 1) * close * .16 * b; me.w -= clamp(dx, -1, 1) * close * .06;
    const n_ = close ** 1.5 * .95; damage(n_, c.x, c.z > 0 ? 2.2 : -2.2); if (n_ > 62) return crash(before, clamp(dx, -1, 1) || 1);
  }
  c.slot = c.z; if (me.damage < 1) pop(me.damage > .7 ? 'Car nearly wrecked' : 'Hit! Combo down', '#ff9a8f'); else crash(me.v, n);
}
let why = '';
function crash(v, side) {
  if (state !== 'run' || run.safe) { me.damage = 0; return; } why = me.damage >= 1 && v < 30 ? 'Your car was too damaged.' : `You crashed at ${Math.round(v * MPH)} mph.`;
  state = 'crash'; Buzz.play('broken'); SOUND('siren', null); SOUND('on', 'quit'); $('offer').hidden = true; if (chase && !chase.over && chase.held) chaseLog.push({ text: chase.kind === 'police' ? 'Police chase' : `Chase with ${chase.who.name}`, won: false, pay: 0 }); crashT = 0; crashSide = Math.sign(side) || 1; me.damage = 1; trauma = .8; flash = .25; hold = 9; me.vx += crashSide * (2 + v * .05); wreck = { v: Math.max(me.v, v * .55), yaw: me.yaw, roll: v > 47, down: false }; me.lift = me.tumble = 0;
  if (node) { node({ gas: 0, slider: 0 }); node({ nos: 0, crash: 1 }); node({ stop: 1 }); } boosting = false; for (const k in held) held[k] = 0; pop('');
  fx.push({ k: 'spark', x: me.x, y: .5, z: 2, n: 80 }, { k: 'bit', x: me.x, z: 2, n: 16 }, { k: 'smoke', x: me.x, y: .6, z: 1.8, n: 16 }); document.body.classList.add('crashed');
}
// The crash is one set movement that always finishes with the car on its wheels, so it cannot get stuck. u goes from 0 to 1
const CRASH = 1.35; let wreck = { v: 0, yaw: 0, roll: false, down: false };
function crashStep(dt) {
  crashT += dt; const u = Math.min(1, crashT / CRASH), settle = 1 - (1 - u) ** 2.4; me.v = wreck.v * (1 - u) ** 1.4; me.vx *= 1 - Math.min(1, dt * (1.2 + 5 * u)); me.x += me.vx * dt; me.yaw = wreck.yaw + crashSide * (wreck.roll ? .8 : 1.9) * settle; dist += me.v * dt;
  if (wreck.roll) { // fast crash: one full roll, then a small bounce
    const k = u / .62, b = (u - .62) / .2; me.lift = k < 1 ? 6.4 * k * (1 - k) : b < 1 ? .7 * b * (1 - b) : 0; me.tumble = k < 1 ? -crashSide * Math.PI * 2 * k : 0;
    if (k >= 1 && !wreck.down) { wreck.down = true; trauma = .6; fx.push({ k: 'spark', x: me.x, y: .2, z: 0, n: 40 }, { k: 'bit', x: me.x, z: 0, n: 5 }); if (node) node({ crash: .6 }); }
  }
  for (const [w, s] of [[WALL[0], -1], [WALL[1], 1]]) if ((me.x - w) * s > 0) { me.x = w; if (me.vx * s > 1) { fx.push({ k: 'spark', x: me.x + s, y: .6, z: 0, n: 26, side: -s }); if (node) node({ crash: .45 }); trauma = Math.max(trauma, .5); } me.vx *= -.25; }
  // traffic behind you brakes, so nothing drives through the wreck
  for (const c of cars) if (!c.wreck && !c.on && c.z < 0 && c.v > me.v) c.v = Math.max(me.v, c.v - 32 * dt);
  if (Math.random() < dt * 40 && me.v > 2) fx.push({ k: 'smoke', x: me.x, y: .3, z: -1, n: 1 }, { k: 'spark', x: me.x, y: .1, z: -1, n: 2 }); if (Math.random() < dt * 9) fx.push({ k: 'smoke', x: me.x, y: .9, z: 1.5, n: 1 });
  for (const c of cars) if (Math.abs(c.z) < (c.len + LEN) / 2 - .3 && Math.abs(c.x - me.x) < (c.w + W) / 2 - .1) { const n = Math.sign(c.x - me.x) || 1; c.wreck = true; c.x += n * 3 * dt; c.vx += n * 14 * dt * ME / c.m; c.spin += n * 5 * dt * ME / c.m; }
  moveTraffic(dt); if (crashT >= CRASH) end();
}
function moveTraffic(dt) {
  for (const c of cars) { c.cool -= dt; if (c.wreck) { c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 7 * dt); c.vx *= 1 - 1.6 * dt; c.spin *= 1 - (Math.abs(c.v) < 3 ? 4 : .8) * dt; c.yaw += c.spin * dt; if (c.z < 60 && Math.abs(c.v) > 6 && Math.random() < dt * 12) fx.push({ k: 'smoke', x: c.x, y: .2, z: c.z - 1, n: 1 }); } else { const home = LANES[c.lane] + c.off - c.x; c.vx += (clamp(home * .9, -1.6, 1.6) - c.vx) * Math.min(1, dt * 2.5); c.yaw *= 1 - 2 * dt; c.spin *= 1 - 3 * dt; c.yaw += c.spin * dt; }
    c.x += c.vx * dt; if (c.x < WALL[0] || c.x > WALL[1]) { c.x = clamp(c.x, ...WALL); if (Math.abs(c.vx) > 2 && c.z < 80) fx.push({ k: 'spark', x: c.x, y: .5, z: c.z, n: 10 }); c.vx *= -.35; } if (state === 'crash') c.z += (c.v - me.v) * dt; }
  for (const a of cars) for (const b of cars) if (a !== b) { const g = (b.z - a.z) * (a.on ? -1 : 1), wide = Math.abs(a.x - b.x) < (a.w + b.w) / 2; if (!wide || g <= 0) continue;
    const room = g - (a.len + b.len) / 2, close = (a.v - b.v) * (a.on ? -1 : 1);
    if (room < 0) { if (close > 2.5) { const t = close * a.m / (a.m + b.m) * (a.on ? -1 : 1), u = close * b.m / (a.m + b.m) * (a.on ? -1 : 1); b.v += t; a.v -= u; a.wreck = b.wreck = true; a.spin += (a.x - b.x) * .5; b.spin -= (a.x - b.x) * .6; if (a.z < 90) fx.push({ k: 'spark', x: b.x, y: .5, z: (a.z + b.z) / 2, n: 14 }); } b.z -= room * (a.on ? -1 : 1) * .5; a.z += room * (a.on ? -1 : 1) * .5; }
    else if (!a.wreck && close > 0 && room < 7 + close * close / 13) a.v -= Math.sign(a.v) * Math.min(Math.abs(a.v), 9 * dt); else if (!a.wreck && room < 6 && close > -.5) a.v = b.v; }
}
function step(dt) {
  hold -= dt; if (hold <= 0 && (!ctx || ctx.state === 'running')) me.v += clamp(((st.v || 0) - me.v) * Math.min(1, dt * 14), -40 * dt, 14 * dt); // the engine model owns forward speed
  const tyre = level('tyres'), susp = level('susp');
  // steering: the wheel turns smoothly to where you ask, so a short tap is a small move and a long press is a big one
  const max = gripK * Math.min(8.5 + susp * .8, Math.max(me.v * .2, me.v > 1 ? 1.5 : 0)), off = LANES[lane] - me.x; burst -= dt; stab -= dt;
  if (single()) { const k = (6.4 + tyre * .5 + susp * .4) * gripK; me.vx += clamp(k * k * off - 2 * k * me.vx, -60, 60) * dt; me.vx = clamp(me.vx, -max * 1.25, max * 1.25); }
  else { const arrows = held.right - held.left, wheel = Steer.style !== 'arrows' && !arrows, ask = wheel ? Steer.value(me.x, pull / Math.max(1, max)) : arrows, quick = wheel ? 17 + susp * 2 : ask * steer < 0 ? 15 : ask ? 7.5 + tyre * .8 : Steer.release + susp, letGo = wheel ? Steer.wheel && !Steer.held : !ask; steer += (ask - steer) * Math.min(1, dt * quick); me.vx += (steer * max - me.vx) * Math.min(1, dt * ((letGo ? Steer.settle : 14) + tyre + susp) * gripK * gripK); }
  // a bend pushes the car to the outside: speed x speed / radius. The tyres hold it until the push is too big, then they slide, smoke, and cost you speed
  const c = route.curve(dist), side = c * me.v * me.v, room = (8.4 + tyre * .9) * gripK; pull += (side * S_().push * .92 - pull) * Math.min(1, dt * 4); me.x += (me.vx - pull * (single() ? .22 : 1)) * dt;
  const over_ = clamp((Math.abs(side) * (single() ? .7 : 1) + Math.abs(me.vx) * .22 - room * .8) / (room * .5), 0, 1), want_ = Math.max(over_, braking && me.v > 14 ? .3 + .3 * clamp(me.v / 50, 0, 1) : 0); slide_ += (want_ - slide_) * Math.min(1, dt * (want_ > slide_ ? 9 : 4)); const scrub = Math.round(over_ * 14) / 2; if (scrub !== scrubbed && node) { scrubbed = scrub; node({ scrub }); } top_ = Math.max(top_ - dt * .4, me.v); usual += (me.v - usual) * dt / 10; best = Math.max(43, top_ * .5 + usual * .56); // how quick you really are: it sets how quick rivals and police are
  // after a knock the car wobbles, then straightens itself
  me.w += (-me.yaw * 30 - me.w * 9.5) * dt; me.yaw += me.w * dt; let rub = 0;
  for (const [w, s] of [[WALL[0], -1], [WALL[1], 1]]) if ((me.x - w) * s >= 0) { me.x = w; const bang = me.vx * s; if (bang > 3.2) { damage(bang * 1.9, me.x + s * 2, .5); me.w -= s * bang * .12; pop('Hit the barrier', '#ff9a8f'); } me.vx = bang > 3.2 ? -s * bang * .22 : Math.min(0, me.vx * s) * s; if (me.v > 8) { rub = 1; if (Math.random() < dt * 60) fx.push({ k: 'spark', x: me.x + s * 1.1, y: .5, z: 1, n: 2, side: -s }); if (hold <= 0) setSpeed(me.v - .5); me.damage = Math.min(1, me.damage + .035 * dt); } }
  if (rub !== scrape && node) node({ scrape: rub }); scrape = rub; if (me.damage >= 1) return crash(me.v, -Math.sign(me.x));
  waves(); runChase(dt); if (state !== 'run') return; traffic.step(dt, me.v, dist, me.x); cars = traffic.cars; moveTraffic(dt);
  dist += me.v * dt; score.top = Math.max(score.top, me.v); score.time += dt;
  for (const c of cars) {
    c.z += (c.v - me.v) * dt;
    const dz = Math.abs(c.z), reach = (c.len + LEN) / 2, gx = Math.abs(me.x - c.x) - (c.w + W) / 2;
    if (gx < .1 && c.z > reach) c.near = Math.min(c.near ?? 9, (c.z - reach) / Math.max(1, me.v - c.v));
    if (dz < reach) { c.gap = Math.min(c.gap, Math.max(0, gx)); if (gx < 0) { hit(c); if (state !== 'run') return; } }
    if (!c.done && c.z < -reach && c.rel >= -reach) pass(c, me.v - c.v);
    c.rel = c.z;
  }
  score.quiet += dt; const kmh = me.v * 3.6;
  if (score.quiet > 4 && score.mult > 1) { score.mult = Math.max(1, score.mult - 1.5 * 80 / Math.max(kmh, 80) * dt); if (score.mult === 1) bank(); }
  else if (score.quiet > 4 && score.risk) bank();
  score.slow = kmh < 80 ? score.slow + dt : 0; if (score.slow > 3 && (score.risk || score.mult > 1)) bank();
}

// ---- drawing
const COLOURS = { red: '#d81f18', blue: '#1d4ed8', green: '#0b7a45', orange: '#c2410c', purple: '#6d35c9', yellow: '#f7c600' };
const myColour = () => { let v; try { v = localStorage.getItem('car-app-livery'); } catch {} return COLOURS[v] || COLOURS.red; };
let paint = myColour(), flat = false;
try { Scene3D.init($('road')); } catch (e) { flat = true; $('msg').textContent = '3D graphics could not start in this browser.'; $('go').disabled = true; }
let rolling = false; const gearNow = () => { if (state === 'key') rolling = true; else if (st.gear || me.v < 1) rolling = false; return String(st.gear || (rolling && me.v > .3 ? me.v < 13 ? 1 : 2 : 'N')); }; // while the car rolls off after the starter, the engine itself is still in neutral
function draw(dt) { if (!flat) Scene3D.draw({ cabin: { wheel: single() || !Steer.wheel, revs: st.rpm, max: Math.ceil((red + 400) / 1000) * 1000, red, speed: me.v * (kmh_() ? 3.6 : MPH), top: kmh_() ? 320 : 200, unit: kmh_() ? 'km/h' : 'mph', gear: gearNow(), steer: single() ? me.vx * .12 : steer * 1.4 }, bend: route.shape(dist, bend9), guests: chase ? chase.units : [], flash2: lights > 0 && (lights * 3.6 | 0) % 2 === 0 ? 1 : 0, back: chase && chase.kind === 'police' && chase.step !== 'park' && state !== 'crash' ? 4.5 : 0, skid: state === 'run' ? slide_ : state === 'caught' && me.v > 12 ? .5 : 0, look: Goscote.look(wheels), model: wheels === 'coupe' ? undefined : wheels, bang: st && st.bn != null ? { n: st.bn, a: st.ba } : null, view, raise: raise(), time: daytime, x: me.x, vx: me.vx, v: me.v, dist, cars, fx, route: route.legs, yaw: me.yaw, lift: me.lift, tumble: me.tumble, damage: me.damage, trauma, flash, hurt: hurt + (state === 'run' && me.damage > .7 ? .25 : 0), crash: state === 'crash' || state === 'over' ? Math.max(.001, crashT) : 0, crashSide, brake: braking || state === 'caught', gas: st.thr > .3, calm: $('calm').checked, nos: state === 'run' && boosting, paint, skin: garage.skin, roll: 1 - level('susp') * .28 }, dt); }
let braking = false;

// ---- screen numbers
const text = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
// the picture moves up so that your car sits above the dashboard, not behind it
const raise = () => state === 'crash' || state === 'over' ? 0 : innerWidth > innerHeight ? .19 : innerHeight < 660 ? .26 : .215;
function hud(dt = 0) {
  if (state === 'run' || state === 'key' || state === 'caught') TDash.draw($('dash'), { pad: $('dash').clientHeight - dialsH, kmh: kmh_(), rpm: st.rpm, red, mph: me.v * MPH, gear: gearNow(), risk: score.risk, saved: score.saved, mult: Math.floor(score.mult * 4) / 4, health: Math.round((1 - me.damage) * 100), fresh: score.time < .05 }, dt);
  Steer.frame(dt, state === 'run' && Steer.wheel ? steer : 0); if (state === 'run') { chaseHud(dt); SOUND('tunnel', flat ? 0 : Scene3D.gloom); const k = Math.round(slide_ * 10) / 10; if (k !== skidSaid) { skidSaid = k; SOUND('on', 'skid', { k }); } }
  const tank = TANK[level('nos')]; $('nitro').disabled = !tank && !(chase && chase.step === 'offer'); $('nitro').style.setProperty('--fill', (tank ? bottle / tank * 100 : 0) + '%');
}
// one thumb: the car holds a cruising speed that rises with each wave. Two hands: you hold Gas to speed up, let go to slow down
const cruise = () => 38 + Math.min(18, score.wave * 2.5);
function pedals() {
  braking = !!(single() ? stab > 0 : held.brake); const brake = braking ? 1 : 0, nitro = !!((single() ? burst > 0 : held.nitro && !(chase && ['offer', 'flash'].includes(chase.step))) && bottle > 0 && !brake);
  const gas = !brake && (nitro || (!single() && (held.gas || (gasHold -= 1 / 60) > 0 || $('auto').checked))) ? 1 : 0, ease = single() && !gas && !brake ? Math.round(clamp(.3 + (cruise() - me.v) * .16, 0, 1) * 20) / 20 : 0, key = gas + ',' + brake + ',' + ease;
  if (node && st.gear === 0 && st.rpm > 0 && (gas || ease) && !st.shift) node({ to: 1 });
  if (node && nitro !== boosting) { boosting = nitro; node({ nos: nitro ? 1 : 0 }); }
  if (node && key !== sent) { sent = key; node({ brake }); node({ gas }); node({ slider: ease }); }
}

// ---- menu
const no3d = () => { flat = true; $('msg').textContent = '3D graphics could not start in this browser.'; $('go').disabled = true; };
function road3d() { if (!flat) try { Scene3D.wake(); } catch (e) { console.warn('road', e); no3d(); } }
// from the menu the engine is started first: the starter turns, the engine catches, and the car rolls off. "Race again" goes straight to the road
let keyT = 0, slow_ = false, caught_ = 0, idle_ = 800;
const roll = () => { node({ slider: 0 }); node({ roll: 24 }); me.v = 24; sent = ''; state = 'run'; }; // a rolling start at about 55 mph
function keyStep(dt) {
  keyT += dt; if (st.rpm < idle_ * .7 && keyT > .05) slow_ = true; if (!caught_ && keyT > .3 && st.rpm > idle_ * .8 && (slow_ || keyT > 1.2)) { caught_ = keyT; node({ slider: .3 }); }
  const k = caught_ ? clamp((keyT - caught_ - .25) / 1.1, 0, 1) : 0; me.v = 24 * k * k * (3 - 2 * k); dist += me.v * dt; traffic.step(dt, me.v, dist, me.x); cars = traffic.cars; moveTraffic(dt); if (k >= 1 || keyT > 5) roll();
}
async function start(key = false) {
  road3d(); two = $('mode').value === 'two'; paint = paintOf(); air = Weather.at('highway', daytime); gripK = Weather.grip(air); if (!flat) { Scene3D.setRoad(two); Scene3D.setDamp(air.rain ? 0 : air.wet); } if (show3d) Showroom.run(false); bottle = TANK[level('nos')]; boosting = false;
  try { await audio(); } catch { $('msg').textContent = 'Sound could not start, so the car cannot move in this browser.'; return; }
  const c = cfg(); red = c.red; shape = Build.feel(c); reset();
  node({ set: c }); node({ reset: 1 }); node({ nos: 0, grip: level('tyres') * 1.1 - (1 - gripK) * 7, dens: Weather.power(air, c) }); node({ brake: 0, gas: 0 }); node({ slider: 0 }); node({ vol: $('mute').checked ? 0 : .6 }); 
  const lit = key === true && !$('mute').checked && await StartSound.load(ctx, StartSound.clip({ ...BASE, ...choices[$('pick').value][1] }.eng, c), node); keyT = caught_ = 0; slow_ = false; idle_ = c.idle; if (lit) node({ stop: 1 }); node({ start: lit ? 1 : 'now' });
  me.v = 0; st = { rpm: 0, v: 0, gear: 0 }; if (lit) state = 'key'; else { me.v = st.v = 24; roll(); } $('menu').hidden = $('over').hidden = true; document.body.classList.remove('crashed'); node({ scrape: 0, echo: 0, scrub: 0 }); scrubbed = 0; layout(); SOUND('on', 'mute', { on: $('mute').checked });
}
function pause() { if (state === 'key') roll(); if (state !== 'run') return; state = 'pause'; SOUND('siren', null); ctx.suspend(); $('menu').hidden = false; $('resume').hidden = false; $('go').textContent = 'Start again'; $('msg').textContent = 'Paused.'; }
function resume() { ctx.resume(); state = 'run'; node({ vol: $('mute').checked ? 0 : .6 }); sent = ''; $('menu').hidden = true; }
function end() {
  state = 'over'; const key = 'car-app-game-best-' + (two ? 'two' : 'one'), old = store(key) || 0, best = Math.max(old, score.saved); store(key, best);
  const travel = Math.round(dist / 1000 * 200), earned = Math.round((score.saved + travel) * S_().pay) + score.prize, n = v => v.toLocaleString('en-GB'), before = C.goals(), xpN = Math.min(200, Math.round(5 + score.passes * 3 + dist / 1000 * 12 + score.wave * 4 + chaseLog.filter(c => c.won).length * 15 * stars)); Goscote.money.add(earned); const up = Goscote.xp.add(xpN); C.top('passes', score.passes); C.top('miles', dist / 1609.34); Weather.next(); if (CareerUI.result(before)) cars_(); Object.assign(garage, store('car-app-game-garage')); shop(); roadCard(); forecast();
  $('xpgot').textContent = '+' + xpN; $('xpname').textContent = 'XP, level ' + up.level; $('levelup').hidden = !up.up; if (up.up) $('levelup').textContent = `Level ${up.level}! The tank is full, and you get ${cash(up.bonus)}.`;
  SOUND('siren', null); SOUND('on', 'quit'); endChase(); $('overstars').textContent = starText(stars); $('overstars').setAttribute('aria-label', stars + ' stars'); $('chases').textContent = ''; for (const c of chaseLog) { const p = document.createElement('p'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = c.text; b.textContent = c.won ? 'Won +' + cash(c.pay) : 'Lost'; p.append(a, b); $('chases').append(p); }
  $('why').textContent = why + (score.risk ? ` You lost ${n(score.risk)} points that were not saved.` : '');
  $('stats').innerHTML = [['Close passes', n(score.passes)], ['Wave reached', n(score.wave)], ['Top speed', speed(score.top).replace(/ (.*)/, '<small> $1</small>')], ['Distance', (dist / 1609.34).toFixed(1) + '<small> miles</small>']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const record = score.saved > old; $('newbest').hidden = !record; $('bestline').hidden = record; $('bestline').textContent = 'Best ' + n(best);
  $('earned').textContent = '+$' + n(earned); 
  const next = Object.entries(PARTS).filter(([k]) => garage[k] < 3).map(([k, p]) => [p.name, p.price[garage[k]]]).sort((a, b) => a[1] - b[1])[0], left = next ? next[1] - garage.credits : 0;
  $('nextpart').textContent = !next ? 'You own every upgrade.' : left <= 0 ? `You can buy ${next[0].toLowerCase()} now.` : `$${n(left)} more for ${next[0].toLowerCase()}.`;
  $('over').hidden = false; $('over').scrollTop = $('over').querySelector('.rest').scrollTop = 0; $('again').focus({ preventScroll: true });
  // the score counts up, unless calm screen is on
  const goal = score.saved, t0 = performance.now(), tick = t => { const u = $('calm').checked ? 1 : clamp((t - t0) / 900, 0, 1); $('final').textContent = n(Math.round(goal * (1 - (1 - u) ** 3))); if (u < 1 && state === 'over') requestAnimationFrame(tick); }; tick(t0);
}
function menu(toGarage) { state = 'menu'; if (show3d) { showScene(); Showroom.run(true); } $('over').hidden = true; document.body.classList.remove('crashed'); $('menu').hidden = false; $('resume').hidden = true; $('go').textContent = 'Start'; $('msg').textContent = 'Pass close and fast. Do not crash.'; reset(); preview(); const g = $('garage'); if (toGarage) { g.open = true; g.scrollIntoView({ block: 'start' }); } else $('menu').scrollTop = 0; }
$('parts').onclick = $('skins').onclick = shopClick;
$('all').onchange = () => { shop(); reset(); };
shop();
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { $('mode').value = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(o => o.setAttribute('aria-pressed', o === b)); });
const still = () => document.documentElement.classList.toggle('still', $('calm').checked);
$('calm').onchange = still;
document.querySelectorAll('[data-hands]').forEach(b => b.onclick = () => { hands = +b.dataset.hands; store('car-app-game-hands', hands); layout(); if (state === 'pause') $('msg').textContent = 'Paused. Press Start again to use new gear settings.'; });
$('manual').checked = store('car-app-game-gears') === 'manual';
document.querySelectorAll('[data-gears]').forEach(b => b.onclick = () => { $('manual').checked = b.dataset.gears === 'manual'; store('car-app-game-gears', b.dataset.gears); layout(); if (state === 'pause') $('msg').textContent = 'Paused. Press Start again to use new gear settings.'; }); layout();
preview(); addEventListener('resize', preview); addEventListener('storage', preview);
// the drag race is a page of its own. It opens over this one, and tells us when it is closed
function reload() { Goscote.reload(); C.reload(); Weather.reload(); Object.assign(garage, store('car-app-game-garage')); const w = store('car-app-drag-car'); if (w) wheels = w; cars_(); shop(); roadCard(); forecast(); showScene(); preview(); if (show3d && state === 'menu') Showroom.run(true); }
let drag = null, parked = null; /* the closed drag race is kept, so that it opens at once the next time. A phone with little memory does not keep it */ $('todrag').onclick = () => openDrag(); function openDrag(where) { if (drag) return; if (where) store('car-app-drag-mode', where); if (show3d) Showroom.run(false); if (parked) { drag = parked; parked = null; drag.style.visibility = ''; drag.inert = false; drag.contentWindow.postMessage({ type: 'shown' }, '*'); drag.focus(); return; } drag = document.createElement('iframe'); drag.src = 'drag.html'; drag.title = 'Drag race'; drag.allow = 'autoplay'; drag.id = 'drag'; document.body.append(drag); };
addEventListener('message', e => { if (drag && e.source === drag.contentWindow && e.data === 'close-drag') { if (navigator.deviceMemory < 4) drag.remove(); else { parked = drag; parked.contentWindow.postMessage({ type: 'hidden' }, '*'); parked.style.visibility = 'hidden'; parked.inert = true; } drag = null; reload(); $('todrag').focus({ preventScroll: true }); } });
$('yes').onclick = () => chase?.answer(true); $('no').onclick = () => chase?.answer(false); $('go').onclick = () => start(state === 'menu'); $('resume').onclick = resume; $('pause').onclick = pause;
$('calm').checked = matchMedia('(prefers-reduced-motion: reduce)').matches; still();
addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
$('again').onclick = () => start(); $('tomenu').onclick = () => menu(false); $('togarage').onclick = () => menu(true);

let last = performance.now();
function frame(t) {
  if (Pace.spare(t - last)) { requestAnimationFrame(frame); return; }
  let dt = Math.min(.1, (t - last) / 1000); last = t; if (drag) { requestAnimationFrame(frame); return; } // nothing to draw behind the drag race
  trauma = Math.max(0, trauma - dt * 1.5); flash = Math.max(0, flash - dt * 3); hurt = Math.max(0, hurt - dt * 1.6);
  if (state === 'crash') { const h = dt * (crashT < .14 ? .5 : 1), n = Math.max(1, Math.ceil(h * 120)); for (let i = 0; i < n && state === 'crash'; i++) crashStep(h / n); }
  // whole steps in every frame, so cars never jump back and forth
  if (state === 'key') keyStep(dt);
  if (state === 'run') { pedals(); if (chase && chase.step === 'offer') dt *= .6; const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n && state === 'run'; i++) step(dt / n); if ((popT -= dt) < 0) $('pop').textContent = ''; if ((bannerT -= dt) < 0) $('banner').classList.remove('on'); }
  if (state === 'caught') { const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n && state === 'caught'; i++) caughtStep(dt / n); if ((bannerT -= dt) < 0) $('banner').classList.remove('on'); }
  if (state === 'menu' || state === 'over') me.v = 0; if ($('menu').hidden) draw(state === 'pause' ? 0 : dt); hud(dt); feel(); requestAnimationFrame(frame);
}
{ const lab = store('engine-lab'); if (lab) Units.use({ ...Units.SETS.uk, ...lab }); }
$('pick').addEventListener('change', forecast); $('toon').checked = store('car-app-drag-toon') !== false; if (!flat) Scene3D.setLook($('toon').checked); $('toon').onchange = () => { store('car-app-drag-toon', $('toon').checked); Scene3D.setLook($('toon').checked); };
try { if (!flat) { Showroom.init($('car')); show3d = true; Showroom.calm = $('calm').checked; } } catch (e) { console.warn('showroom', e); } $('calm').addEventListener('change', () => { Showroom.calm = $('calm').checked; }); document.addEventListener('visibilitychange', () => { if (show3d) Showroom.run(!document.hidden && state === 'menu' && !drag); });
reset(); roadCard(); forecast(); showScene(); preview(); requestAnimationFrame(frame); if (!flat) Scene3D.ready()?.then(() => preview()); if (show3d) { Showroom.run(true); Scene3D.soon(() => state === 'menu' && !drag, () => daytime, () => draw(0), [...Array(2).fill({ police: true, model: 'brick', color: '#f3f5f8' }), ...Chase.WHO.map(({ model, color, skin }) => ({ model, color, skin }))]); }
window.run = { reload, get chase() { return chase; }, event: kind => { run.forced = true; endChase(); chaseTurn = kind; chaseNext = 0; }, set stars(v) { stars = v; choices_(); }, get slide() { return slide_; }, get best() { return best; }, get traffic() { return traffic; }, get route() { return route; }, get pull() { return pull; }, skip: d => { dist = d; }, get dist() { return dist; }, get leg() { return leg; }, get garage() { return garage; }, get state() { return state; }, get me() { return me; }, get cars() { return cars; }, get score() { return score; }, get st() { return st; }, crash: v => crash(v || 40, 1), hit: () => { const c = cars.find(c => c.z > 5); c.x = me.x; c.z = 7; } };
})();
