// Impact stickers: comic words that hit the Drive screen together with the sound. dsp.js says what happens (the same moments as the vibration), this file shows it.
// Three stickers are made once and used again and again. Only their place, size and strength move, which costs a phone almost nothing.
{
const L = Lab, $ = L.$, box = $('sticks'), NS = 'http://www.w3.org/2000/svg', LIFE = 850, calm = matchMedia('(prefers-reduced-motion: reduce)');
const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const spikes = n => { const p = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n + .1, r = i % 2 ? .66 + .07 * Math.sin(i * 5) : .92 + .1 * Math.sin(i * 3.7); p.push((66 + 66 * r * Math.cos(a)).toFixed(1) + ',' + (46 + 46 * r * Math.sin(a)).toFixed(1)); } return 'M' + p.join('L') + 'Z'; };
const cloud = () => { let d = '', n = 9; for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n, x = (66 + 52 * Math.cos(a)).toFixed(1), y = (46 + 31 * Math.sin(a)).toFixed(1); d += i ? `A19 17 0 0 1 ${x} ${y}` : `M${x} ${y}`; } return d + 'Z'; };
const SHAPE = { burst: spikes(12), star: spikes(8), cloud: cloud(), slab: 'M14 24L126 12L118 34L130 38L116 72L8 82L16 60L2 56Z' };
// what to say: words, shape, colour, colour of the words, wait before the same kind may come again (ms)
const petrol = () => L.S.fuel !== 'diesel', SAY = {
  start: { w: () => petrol() ? ['VROOM!', 'ROAR!', 'BRUMM!'] : ['CHUGGA!', 'CLATTER!', 'BRUMM!'], s: 'slab', c: '#ffd21f', t: '#e5242f', gap: 900 },
  bang: { w: () => ['BANG!', 'POP!', 'CRACK!', 'BLAM!'], s: 'burst', c: '#ff7a1a', t: '#fff', gap: 1300 },
  limiter: { w: () => petrol() ? ['BRAP BRAP!', 'BA-BA-BA!'] : ['ENOUGH!'], s: 'star', c: '#e5242f', t: '#ffe14d', gap: 2600 },
  flutter: { w: () => ['STU-TU-TU!', 'TU-TU-TU!'], s: 'cloud', c: '#7fd4ff', t: '#fff', gap: 1700 },
  blow: { w: () => ['PSSSH!', 'TSSS!'], s: 'cloud', c: '#fff', t: '#3aa0ff', gap: 1700 },
  turbo: { w: () => ['WHOOSH!'], s: 'cloud', c: '#7fd4ff', t: '#fff', gap: 1700 },
  nos: { w: () => ['FWOOSH!'], s: 'slab', c: '#3a7bff', t: '#fff', gap: 1700 },
  vtec: { w: () => ['WAAAH!', 'KICK!'], s: 'star', c: '#ffd21f', t: '#e5242f', gap: 1700 },
  shift: { w: () => ['CLUNK!', 'BAM!', 'THWACK!'], s: 'burst', c: '#fff', t: '#e5242f', gap: 1500 },
  scream: { w: () => petrol() ? ['SCREAM!', 'WAAAAH!', 'YEEEOW!'] : ['GRUNT!', 'HEAVE!'], s: 'slab', c: '#a855f7', t: '#fff', gap: 3000 },
  stop: { w: () => ['THUD!', 'CLONK!'], s: 'burst', c: '#c9d3e6', t: '#fff', gap: 900 } };
const pool = Array.from({ length: 3 }, () => { const g = el('svg', { viewBox: '0 0 132 92' }), back = el('path', { fill: '#0b0c12', transform: 'translate(4 5)' }), face = el('path', { stroke: '#0b0c12', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }), word = el('text', { x: 66, y: 46, 'text-anchor': 'middle', 'dominant-baseline': 'central', stroke: '#0b0c12', 'stroke-width': 6, 'stroke-linejoin': 'round', 'paint-order': 'stroke', 'font-weight': 900, 'font-style': 'italic', 'font-family': 'Figtree,system-ui,sans-serif' }); g.append(back, face, word); box.append(g); return { g, back, face, word, until: 0 }; });
const last = {}; let any = 0, spot = 0, was = 0; const said = {};
// places that leave the engine and the buttons free. With the passenger on, the top right corner is taken
const spots = () => { const hold = document.body.classList.contains('has-holds'), rider = !$('rider').hidden, list = hold ? [[.5, .17], [.36, .3], [.64, .3]] : [[.21, .3], [.79, .3], [.8, .62], [.2, .56]]; return list.filter(([x, y]) => !rider || (x < .55 && !hold) || (hold && x < .5) || y > .55); };
function hit(kind, wait = 0) { const k = SAY[kind], now = performance.now(); if (!k || !L.S.stickers || L.tab !== 'drive' || document.hidden || now - (last[kind] || -1e4) < k.gap || now - any < 420) return; const p = pool.find(q => q.until < now); if (!p) return;
  last[kind] = any = now; p.until = now + wait + LIFE + 60; const words = k.w(), n = said[kind] = ((said[kind] ?? Math.floor(Math.random() * 3)) + 1) % words.length, word = words[n], places = spots(), [x, y] = places[spot = (spot + 1) % places.length], tilt = (Math.random() * 14 - 7) + (x < .5 ? -5 : 5);
  p.back.setAttribute('d', SHAPE[k.s]); p.face.setAttribute('d', SHAPE[k.s]); p.face.setAttribute('fill', k.c); p.word.textContent = word; p.word.setAttribute('fill', k.t); p.word.setAttribute('font-size', Math.min(30, 172 / word.length)); p.g.style.left = x * 100 + '%'; p.g.style.top = y * 100 + '%';
  const at = (s, r) => `rotate(${r.toFixed(1)}deg) scale(${s})`; p.g.animate(calm.matches ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 0 }] : [{ opacity: 0, transform: at(2.1, tilt * 2.5) }, { opacity: 1, transform: at(.88, tilt), offset: .11 }, { opacity: 1, transform: at(1.08, tilt), offset: .2 }, { opacity: 1, transform: at(1, tilt), offset: .3 }, { opacity: 1, transform: at(1.03, tilt), offset: .78 }, { opacity: 0, transform: at(.7, tilt * 1.6) }], { duration: LIFE, delay: wait, easing: 'ease-out' }); }
L.stick = (cues, late) => { for (const [name, a, ms] of cues) if (name !== 'idle' && (name !== 'shift' || a >= .74) && (name !== 'bang' || a > .3)) hit(name, Math.max(0, ms + late)); };
// a full-gas climb to the top of the revs
setInterval(() => { const s = L.st; if (!L.on || L.tab !== 'drive' || !s) { if (was > 100 && !L.on) { hit('stop', 700); } was = L.on && s ? s.rpm : 0; return; } const x = s.rpm / L.redline(), y = was / L.redline(); if (x > .86 && y <= .86 && s.thr > .6) hit('scream'); was = s.rpm; }, 90);
const draw = () => { $('stickOn').checked = L.S.stickers; }; $('stickOn').onchange = e => { L.S.stickers = e.target.checked; L.save(); }; const prev = L.values; L.values = S => { prev(S); draw(); }; draw(); L.stickTest = hit;
}
