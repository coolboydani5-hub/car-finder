// Weather for the drag race and the Traffic run: air temperature, road temperature and how wet the road is.
// It changes after every race, and both drivers get the same weather. The sums:
// power: cold air is denser, so the engine burns more. An engine without boost follows the usual correction, about 1% for each 6 °C. Boost makes it a little stronger, a diesel cares half as much.
// grip: road tyres like a road of about 38 °C. A cold road, a very hot road and water all take grip away. Rain tyres lose very little on water, but they are slower on a dry road.
(G => {
'use strict';
const KEY = 'car-app-weather', clamp = (x, a, b) => x < a ? a : x > b ? b : x;
let s = { n: 1, tyre: 'road' };
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Number.isInteger(o.n) && o.n > 0) s = { n: o.n % 1e6, tyre: o.tyre === 'rain' ? 'rain' : 'road' }; } catch {} }; read();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
// [usual air temperature, how much it changes, chance of a wet road without rain]
const PLACE = { strip: [16, 11, .12], docks: [10, 8, .3], works: [13, 8, .35], tunnel: [19, 4, 0], city: [14, 9, .22], street: [13, 9, .25], open: [15, 11, .2], bridge: [8, 8, .35], farm: [17, 9, .3], sand: [36, 7, 0], dune: [38, 7, 0], runway: [14, 11, .2], rail: [12, 9, .25], highway: [16, 11, .15] }, TIME = { day: [5, 13], sunset: [2, 7], night: [-4, -1], rain: [-3, 0] };
function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const word = w => w.wet > .55 ? 'very wet' : w.wet > .3 ? 'wet' : w.wet > 0 ? 'damp' : 'dry';
function at(place, time) {
  const [mid, move, damp] = PLACE[place] || PLACE.strip, [up, sun] = TIME[time] || TIME.day, r = dice(s.n + place + time), air = Math.round(mid + up + (r() * 2 - 1) * move), rain = time === 'rain' && place !== 'tunnel', wet = rain ? .5 + r() * .5 : r() < damp ? .12 + r() * .33 : 0, road = Math.round(air + sun * (wet ? .3 : .7 + r() * .5));
  const w = { place, time, air, road, wet, rain }; w.word = word(w); return w;
}
const power = (w, c = {}) => { const k = 1.18 * (1 - Math.sqrt((w.air + 273.15) / 298.15)); return clamp(1 + k * (c.diesel ? 1 : c.air && c.air !== 'none' ? 2.3 : 2), .9, 1.08); };
const grip = (w, tyre = s.tyre) => { const cold = 1 - .00011 * (clamp(w.road, 0, 66) - 38) ** 2; return tyre === 'rain' ? (.92 - .05 * w.wet) * (w.road > 32 && w.wet < .1 ? .97 : 1) * (1 - (1 - cold) * .5) : cold * (1 - .27 * w.wet); };
const warm = (w, tyre = s.tyre) => clamp(.62 + w.road / 55, .55, 1.35) * (1 - (tyre === 'rain' ? .12 : .4) * w.wet);
const best = w => grip(w, 'rain') > grip(w, 'road') ? 'rain' : 'road';
// a hot day gives the engine less time on the rev limiter before it breaks
const limit = w => w.air > 28 ? 1 - Math.min(.25, (w.air - 28) * .015) : 1;
G.Weather = { at, power, grip, warm, best, limit, reload: read, next() { s.n++; keep(); }, get tyre() { return s.tyre; }, set tyre(t) { s.tyre = t === 'rain' ? 'rain' : 'road'; keep(); } };
})(globalThis);
