// New Goscote: your money (NGD $), experience (XP), fuel, and how each car looks. Saved on this phone only. No real money.
// The money is the same purse as the Traffic run garage (key car-app-game-garage, "credits").
(G => {
'use strict';
const KEY = 'car-app-goscote', MAX = 12, EVERY = 25 * 60e3, clamp = (x, a, b) => x < a ? a : x > b ? b : x, read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const num = (v, or, a, b) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : or;
let s; function load() { const o = read(KEY) || {}; s = { xp: num(o.xp, 0, 0, 1e9), fuel: Math.round(num(o.fuel, MAX, 0, MAX)), at: num(o.at, 0, 0, 1e15), owned: Array.isArray(o.owned) ? o.owned.filter(x => typeof x === 'string').slice(0, 200) : [], looks: o.looks && typeof o.looks === 'object' ? o.looks : {}, test: !!o.test, scene: o.scene || 'road', wonder: o.wonder && typeof o.wonder === 'object' ? o.wonder : {} }; } load();
const keep = () => write(KEY, s);
// ---- fuel: one point back every 25 minutes. Only the time of the last point is saved, so it also fills while the game is closed.
// If the phone's clock goes back, the wait starts again and no fuel is lost
function fill(now = Date.now()) { if (s.fuel >= MAX) { s.at = 0; return; } if (!s.at || s.at > now) { s.at = now; keep(); return; } const n = Math.floor((now - s.at) / EVERY); if (n > 0) { s.fuel = Math.min(MAX, s.fuel + n); s.at = s.fuel >= MAX ? 0 : s.at + n * EVERY; keep(); } }
const COST = { free: 1, street: 1, mission: 2, league: 2, wonder: 3 }, BACK = { 0: 0, 1: 1, 2: 1, 3: 2 };
const fuel = { MAX, COST, get n() { fill(); return s.fuel; }, get endless() { return s.test; }, can: c => { fill(); return s.test || s.fuel >= c; },
  use(c) { fill(); if (s.test || !c) return true; if (s.fuel < c) return false; if (s.fuel >= MAX) s.at = Date.now(); s.fuel -= c; keep(); return true; },
  back(c) { fill(); if (s.test) return 0; const was = s.fuel; s.fuel = Math.min(MAX, s.fuel + c); if (s.fuel >= MAX) s.at = 0; keep(); return s.fuel - was; }, prize: c => BACK[c] || 0,
  // minutes and seconds until the next point
  next() { fill(); if (s.fuel >= MAX) return ''; const t = Math.max(0, Math.ceil((s.at + EVERY - Date.now()) / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; } };
// ---- XP: each level needs 25 more than the one before. A new level fills the tank and pays a bonus
const need = l => 100 + 25 * (l - 1), at = xp => { let l = 1; while (xp >= need(l) && l < 99) { xp -= need(l); l++; } return [l, xp, need(l)]; };
const xp = { get level() { return at(s.xp)[0]; }, get into() { return at(s.xp)[1]; }, get need() { return at(s.xp)[2]; },
  add(n) { const was = at(s.xp)[0]; s.xp += Math.max(0, Math.round(n)); const now = at(s.xp)[0]; let bonus = 0; for (let l = was + 1; l <= now; l++) bonus += 200 * l; if (now > was) { s.fuel = MAX; s.at = 0; money.add(bonus); } keep(); return { up: now > was, level: now, bonus }; } };
// ---- money
const purse = () => ({ credits: 0, ...read('car-app-game-garage') }), cash = v => 'NGD $' + Math.round(v).toLocaleString('en-GB');
const money = { get n() { return Math.max(0, Math.round(+purse().credits) || 0); }, add(n) { const g = purse(); g.credits = Math.max(0, (+g.credits || 0) + Math.round(n)); write('car-app-game-garage', g); return g.credits; }, say: cash };
// ---- the garage: colours are free. Finishes, rims and decals are bought once, then you own them for every car
const PRICE = { tyre: { none: 0, grip: 300, loud: 300, ring: 400, twin: 400, dashes: 400, chequer: 500, bolts: 600, stars: 600 }, finish: { stock: 0, gloss: 0, metallic: 600, matte: 900, pearl: 1500, chrome: 4000 }, rim: { stock: 0, five: 800, six: 800, steel: 400, cross: 1000, split: 1200, twin: 1200, star: 1400, mesh: 1800, multi: 1800, blade: 2200, turbine: 2600, dish: 3000 }, decal: { none: 0, stripes: 500, offset: 500, side: 500, split: 700, twotone: 700, dots: 900, chequer: 900, bolt: 1200, claw: 1200, flames: 1500, carbon: 2500 } };
const shop = { price: (kind, id) => (PRICE[kind] || {})[id] ?? 1000, has: (kind, id) => !shop.price(kind, id) || s.owned.includes(kind + ':' + id), buy(kind, id) { const p = shop.price(kind, id); if (shop.has(kind, id)) return true; if (money.n < p) return false; money.add(-p); s.owned.push(kind + ':' + id); keep(); return true; } };
const WORDS = ['color', 'color2', 'finish', 'decal', 'glow', ...['rim', 'rimColor', 'rimFinish', 'rimGloss', 'tyre', 'tyreColor'].flatMap(k => [k, k + 'Back'])], NUMS = { gloss: [0, 100], glowPower: [0, 100], rimSize: [-2, 3], rimSizeBack: [-2, 3], rimGloss: [0, 100], rimGlossBack: [0, 100], rimGlow: [0, 100], rimGlowBack: [0, 100] };
const OK = /^[a-z0-9#-]{1,16}$/i, look = id => { const o = s.looks[id] || {}, q = {}; for (const k of WORDS) if (typeof o[k] === 'string' && OK.test(o[k])) q[k] = o[k]; for (const k in NUMS) if (typeof o[k] === 'number' && Number.isFinite(o[k])) q[k] = clamp(Math.round(o[k]), ...NUMS[k]); if (Number.isInteger(o.number) && o.number >= 0 && o.number < 100) q.number = o.number; return q; };
const setLook = (id, q) => { s.looks[id] = { ...s.looks[id], ...q }; for (const k in s.looks[id]) if (s.looks[id][k] == null) delete s.looks[id][k]; keep(); };
G.Goscote = { fuel, xp, money, shop, look, setLook, reload: load, get test() { return s.test; }, set test(v) { s.test = !!v; keep(); }, get scene() { return ['road', 'garage', 'meet'].includes(s.scene) ? s.scene : 'road'; }, set scene(v) { s.scene = v; keep(); }, get wonder() { return s.wonder; }, keep };
})(globalThis);
