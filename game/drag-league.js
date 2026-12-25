// The street league: three divisions, five races in each, every race at a secret place. This file holds the rivals, the places and the points table.
// Invented names and places. It is a game: the page says so, and the roads are closed or empty.
(G => {
'use strict';
// len is the fraction of a mile. grip is the road: 1 is a prepared drag strip
const PLACES = {
  docks: { name: 'Old docks', text: 'Containers and cranes. A short, narrow run.', place: 'docks', time: 'night', len: 8, grip: .93 },
  works: { name: 'Factory road', text: 'Wet concrete between the sheds. Expect wheel spin.', place: 'works', time: 'rain', len: 4, grip: .82 },
  tunnel: { name: 'Closed tunnel', text: 'Dry, warm and very loud.', place: 'tunnel', time: 'night', len: 4, grip: .96 },
  city: { name: 'City centre at 3 am', text: 'Tall glass and empty lanes.', place: 'city', time: 'night', len: 4, grip: .93 },
  shops: { name: 'High street', text: 'Past the shops after closing time.', place: 'street', time: 'night', len: 8, grip: .9 },
  coast: { name: 'Unfinished motorway', text: 'Sunrise. The road is not open yet.', place: 'open', time: 'sunset', len: 4, grip: .95 },
  bridge: { name: 'The Bridge', text: 'High over the sea. Watch for the wind and the joints in the road.', place: 'bridge', time: 'night', len: 4, grip: .94 },
  works2: { name: 'Factory gates', text: 'The same sheds, dry this time.', place: 'works', time: 'night', len: 4, grip: .92 } };
const D = (name, prize, bonus, rounds, racers) => ({ name, prize, bonus, rounds, racers }), r = (name, car, build, color, skin, react, miss, heat, tyres = 0) => ({ name, car, build, color, skin, ai: { react, miss, start: miss > .05 ? -.08 : .03, heat, tyres } });
const DIVS = [
  D('Side streets', 700, 2000, ['docks', 'bridge', 'shops', 'tunnel', 'coast'], [
    r('Rook', 'Small hatchback', { eng: 'i4', air: 'none', box: 'man5' }, '#d9dde2', 'twotone', .55, .09, .1),
    r('Juno', 'Light turbo car', { eng: 'i4', air: 'single', bar: 6, box: 'man5' }, '#3f7d57', 'none', .5, .08, .2),
    r('Kilo', 'Hot hatch', { eng: 'i4', air: 'single', bar: 9, box: 'dq250' }, '#2f64b0', 'stripes', .42, .06, .3),
    r('Maze', 'Old V8', { eng: 'v8', air: 'none', box: 'tc', sil: 'straight' }, '#6b2a2a', 'stripes', .38, .05, .4),
    r('Vex', 'Straight-6 turbo', { eng: 'i6', air: 'single', bar: 9, box: 'seq' }, '#e8862a', 'none', .34, .045, .5) ]),
  D('Night crew', 2000, 6000, ['works', 'city', 'docks', 'tunnel', 'shops'], [
    r('Brick', 'Tuned straight-6', { eng: 'i6', air: 'twin', bar: 11, box: 'seq', sil: 'straight' }, '#8c8f96', 'none', .4, .05, .45),
    r('Sable', 'Twin turbo V6', { eng: 'v6', air: 'twin', bar: 12, box: 'dq250' }, '#22252b', 'carbon', .34, .04, .55),
    r('Echo', 'V8 muscle car', { eng: 'v8', air: 'sc', bar: 6, box: 'at8s', sil: 'straight' }, '#5d4a8c', 'stripes', .3, .035, .6),
    r('Flint', 'Twin turbo V8', { eng: 'v8', air: 'twin', bar: 11, box: 'dct7h' }, '#b8402a', 'twotone', .27, .03, .7),
    r('Onyx', 'Supercharged V10', { eng: 'v10', air: 'sc', bar: 9, box: 'dct7h' }, '#15171c', 'none', .24, .02, .8, 1) ]),
  D('Street kings', 5000, 15000, ['city', 'works', 'docks', 'tunnel', 'bridge'], [
    r('Cinder', 'Supercharged V10', { eng: 'v10', air: 'sc', bar: 9, box: 'dct7h', nos: 'small' }, '#c2410c', 'none', .26, .03, .8, 1),
    r('Raven', 'Big boost V8', { eng: 'v8', air: 'twin', bar: 18, box: 'seq', nos: 'small' }, '#0f2f94', 'carbon', .22, .02, .85, 2),
    r('Havoc', 'V12, four turbos', { eng: 'v12', air: 'quad', bar: 12, box: 'dct7h', nos: 'small' }, '#6d35c9', 'stripes', .2, .015, .9, 2),
    r('Titan', 'Drag V8', { eng: 'v8', air: 'sc', bar: 22, box: 'multi', sil: 'straight', nos: 'big' }, '#3c4046', 'twotone', .17, .012, .95, 3),
    r('Zero', 'Drag V8, more boost', { eng: 'v8', air: 'sc', bar: 25, box: 'multi', sil: 'straight', nos: 'huge' }, '#c9a227', 'gold', .13, .01, 1, 3) ]) ];
const KEY = 'car-app-drag-league', WIN = 3, SECOND = 1, fresh = div => ({ div, round: 0, pts: [0, 0, 0, 0, 0, 0], log: [] });
let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!s || !DIVS[s.div] || !Array.isArray(s.pts) || s.pts.length !== 6 || !Array.isArray(s.log) || !(s.round >= 0 && s.round <= 5)) s = fresh(0);
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, div = () => DIVS[s.div];
// place 0 is you, places 1 to 5 are the racers. With the same points, you are placed first
const table = () => s.pts.map((pts, i) => ({ me: !i, name: i ? div().racers[i - 1].name : 'You', pts, i })).sort((a, b) => b.pts - a.pts || a.i - b.i), rank = () => table().findIndex(x => x.me) + 1;
G.League = {
  PLACES, DIVS, table, rank, get s() { return s; }, get div() { return div(); }, get over() { return s.round >= 5; },
  // the next race: who, and where
  next() { const d = div(), n = Math.min(s.round, 4), p = PLACES[d.rounds[n]], q = d.racers[n]; return { ...q, spot: p, prize: d.prize }; },
  // your result, and the results of the two other races on the same night
  result(won, finished) {
    if (s.round >= 5) return; const o = 1 + s.round, others = [1, 2, 3, 4, 5].map((_, i) => 1 + (s.round + i) % 5), race = (a, b) => { const w = Math.random() < .5 + (a - b) * .13 ? a : b; s.pts[w] += WIN; s.pts[w === a ? b : a] += SECOND; };
    s.pts[0] += won ? WIN : finished ? SECOND : 0; s.pts[o] += won ? SECOND : WIN; race(others[1], others[4]); race(others[2], others[3]); s.log.push(won ? 1 : 0); s.round++; keep();
  },
  // after five races: first or second moves up. Returns what happened
  finish() { const at = rank(), up = at <= 2, top = s.div === DIVS.length - 1; return { at, up, champion: top && at === 1, bonus: up ? div().bonus * (at === 1 ? 1 : .5) : 0 }; },
  go() { const f = this.finish(); s = fresh(f.up && s.div < DIVS.length - 1 ? s.div + 1 : s.div); keep(); },
  reset() { s = fresh(0); keep(); } };
})(globalThis);
