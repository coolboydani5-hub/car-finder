// The wonder league: machines that should never race, at places where nobody should race them. All names are invented.
(G => {
'use strict';
// weight: how heavy it is for its own engine. low is a small number. open: the level that unlocks it
const e = (eng, air, bar, box, more) => ({ eng, air, bar, box, sil: 'straight', ...more });
const MACHINES = {
  tractor: { driver: 'Gran Gertie', engine: 'V8 diesel, two turbos', build: e('v8', 'twin', 24, 'at6', { fuel: 'diesel', dz: 'truck' }), open: 1, text: 'Slow to wake up. Very hard to stop.' },
  buggy: { driver: 'Sunny', engine: 'Turbo four', build: e('i4', 'single', 18, 'seq'), open: 1, text: 'Light, loud, and jumps at the start.' },
  truck: { driver: 'Big Moira', engine: 'V12 diesel, four turbos', build: e('v12', 'quad', 20, 'at8h', { fuel: 'diesel', dz: 'truck' }), open: 3, text: 'It makes its own weather: black smoke.' },
  dunetruck: { driver: 'Captain Saffron', engine: 'Supercharged V8', build: e('v8', 'sc', 20, 'multi', { nos: 'small' }), open: 4, text: 'Made to climb sand.' },
  steamer: { driver: 'Stoker Pat', engine: 'Opposed-piston diesel', build: e('jumo', 'none', 8, 'man4', { fuel: 'diesel' }), open: 5, text: 'Older than your grandparents. Still angry.' },
  plane: { driver: 'Wing Commander Fudge', engine: 'V12 aircraft engine', build: e('merlin', 'sc', 14, 'at4', { sct: 'centrifugal', sil: 'stubs' }), open: 6, text: 'The wings are folded. No flying. We checked.' },
  train: { driver: 'The Conductor', engine: '18 cylinder diesel', build: e('deltic', 'none', 8, 'man4', { fuel: 'diesel' }), open: 8, text: 'It is never late. It is only early.' } };
// push: metres per second, per second, lost to the slope or to soft ground. len is the fraction of a mile
const PLACES = {
  farm: { name: 'Mudlark Farm', text: 'A dirt strip between the hay bales.', place: 'farm', time: 'day', len: 8, grip: .72, soft: .25, font: 'farm' },
  sand: { name: 'Salt Pan Sprint', text: 'Flat sand, 300 feet. Over in a few seconds.', place: 'sand', time: 'day', len: 17.6, grip: .8, soft: .35, font: 'sand' },
  dune: { name: 'The Big Dune', text: 'Uphill all the way. Do not lift.', place: 'dune', time: 'sunset', len: 8, grip: .82, soft: .3, climb: 1.9, font: 'sand' },
  runway: { name: 'Old Goscote Airfield', text: 'Long, flat concrete. Top speed wins.', place: 'runway', time: 'day', len: 4, grip: .97, font: 'steel' },
  rail: { name: 'Platform 9 Yard', text: 'Two tracks, side by side. Mind the gap.', place: 'rail', time: 'sunset', len: 4, grip: .88, font: 'steel' } };
const r = (machine, place, prize, ai, name) => ({ machine, place, prize, ai, name });
const RACES = [
  r('buggy', 'farm', 1500, { react: .6, miss: .09, start: -.08, heat: .2 }), r('tractor', 'farm', 1800, { react: .55, miss: .07, start: -.06, heat: .3 }), r('dunetruck', 'sand', 2200, { react: .5, miss: .06, start: .04, heat: .35 }),
  r('truck', 'runway', 2600, { react: .46, miss: .05, start: .03, heat: .4 }), r('buggy', 'dune', 3000, { react: .4, miss: .045, start: .03, heat: .5 }), r('steamer', 'rail', 3500, { react: .42, miss: .04, start: .03, heat: .55 }),
  r('dunetruck', 'dune', 4200, { react: .32, miss: .03, start: .02, heat: .65 }), r('plane', 'runway', 5000, { react: .3, miss: .025, start: .02, heat: .75 }), r('tractor', 'sand', 6000, { react: .26, miss: .02, start: .01, heat: .85 }), r('train', 'rail', 9000, { react: .2, miss: .015, start: .01, heat: .95 }) ];
const S = Goscote.wonder; if (!MACHINES[S.machine]) S.machine = 'tractor'; if (!Array.isArray(S.won)) S.won = []; if (!Number.isInteger(S.pick)) S.pick = 0; const engines = {};
const own = id => engines[id] ||= Build.cfg(MACHINES[id].build), power = c => c.hp;
// a fair weight: a machine with its own engine goes like a quick car. A weaker engine gets a lighter machine, and a stronger one is still better
const CLASS = 520, weight = c => Math.max(.45, c.hp / CLASS * Math.pow(CLASS * 1 / c.hp, .32));
G.Wonder = { MACHINES, PLACES, RACES, own, weight, info: id => (G.RaceCars ? RaceCars.machines : []).find(m => m.id === id) || { id, name: id, kind: '', color: '#c8161d', rival: '#1f56c8' },
  get open() { return Math.min(RACES.length - 1, RACES.findIndex((_, i) => !S.won.includes(i)) < 0 ? RACES.length - 1 : RACES.findIndex((_, i) => !S.won.includes(i))); }, get pick() { return Goscote.test ? Math.max(0, Math.min(RACES.length - 1, S.pick)) : Math.max(0, Math.min(this.open, S.pick)); }, set pick(i) { S.pick = i; Goscote.keep(); }, won: i => S.won.includes(i),
  get machine() { return this.has(S.machine) ? S.machine : 'tractor'; }, set machine(id) { S.machine = id; Goscote.keep(); }, has: id => Goscote.test || Goscote.xp.level >= MACHINES[id].open,
  // the next race: the same shape as a race in the street league
  next() { const i = this.pick, q = RACES[i], m = MACHINES[q.machine], n = this.info(q.machine); return { name: m.driver, car: n.name, build: m.build, color: n.rival || '#1f56c8', skin: 'none', ai: q.ai, spot: PLACES[q.place], prize: q.prize, machine: q.machine, wonder: i }; },
  beat(i) { const first = !S.won.includes(i); if (first) S.won.push(i); if (S.pick === i && i < RACES.length - 1) S.pick = i + 1; Goscote.keep(); return first; } };
})(globalThis);
