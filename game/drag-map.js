// New Goscote: the city map. Pick a place, then pick a race there. CityMap.build(element, onPick), CityMap.set({ marks, here })
(G => {
'use strict';
const W = 900, H = 1000; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// x and y in the drawing, and what each place is called
const PINS = [
  { id: 'open', name: 'Unfinished motorway', short: 'Motorway', x: 205, y: 120, text: 'New road that nobody uses yet. Long and straight.' },
  { id: 'strip', name: 'Goscote drag strip', short: 'Drag strip', x: 610, y: 135, text: 'The proper track, with grandstands and the most grip.' },
  { id: 'tunnel', name: 'Closed tunnel', short: 'Tunnel', x: 215, y: 395, text: 'Under the hill. Dry, warm and very loud.' },
  { id: 'city', name: 'City centre', short: 'City centre', x: 455, y: 420, text: 'Tall glass and empty lanes at 3 am.' },
  { id: 'bridge', name: 'The Bridge', short: 'The Bridge', x: 808, y: 350, text: 'A big red bridge, high over the sea.' },
  { id: 'docks', name: 'Old docks', short: 'Old docks', x: 715, y: 500, text: 'Containers and cranes beside the sea.' },
  { id: 'street', name: 'High street', short: 'High street', x: 400, y: 660, text: 'Past the shops after closing time.' },
  { id: 'works', name: 'Factory road', short: 'Factories', x: 640, y: 830, text: 'Sheds and chimneys. Often wet.' } ];
const COAST = 'M800 0 C770 90 820 170 790 260 C765 335 800 380 790 440 L778 470 L812 480 L808 512 L776 508 L772 545 L815 556 L810 590 L770 588 C760 640 800 700 770 770 C745 830 800 900 775 1000 L900 1000 L900 0 Z', RIVER = 'M0 575 C90 540 150 560 235 560 C330 560 345 520 430 530 C520 540 560 585 640 585 C700 585 730 565 790 570';
const MAIN = ['M205 120 C280 200 330 300 455 420 S600 520 715 500', 'M610 135 C600 230 520 330 455 420 S420 560 400 660 S520 800 640 830', 'M0 430 C80 420 150 400 215 395 S380 420 455 420', 'M0 760 C130 740 260 690 400 660 S640 610 715 500', 'M640 830 C690 740 700 620 715 500 S690 260 610 135', 'M205 120 C330 90 470 100 610 135', 'M215 395 C240 500 300 610 400 660 S420 880 400 1000', 'M640 830 C520 880 400 900 230 905 S60 930 0 930'], MOTOR = 'M0 65 C80 90 140 100 205 120 S360 175 400 210';
function city() { // blocks of buildings that keep away from water and roads. Drawn once
  const pts = []; const NS = 'http://www.w3.org/2000/svg', probe = document.createElementNS(NS, 'svg'); probe.style.cssText = 'position:absolute;width:0;height:0'; document.body.append(probe); for (const d of [...MAIN, MOTOR, RIVER]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); probe.append(p); const L = p.getTotalLength(), w = d === RIVER ? 30 : 17; for (let s = 0; s <= L; s += 9) { const q = p.getPointAtLength(s); pts.push([q.x, q.y, w]); } } probe.remove();
  const free = (x, y, r) => !pts.some(([a, b, w]) => (a - x) ** 2 + (b - y) ** 2 < (w + r) ** 2), out = { tall: '', mid: '', low: '' }, minor = [];
  for (let y = 18; y < H; y += 21) for (let x = 14; x < 752; x += 25) { const c = Math.hypot(x - 455, y - 420), hill = Math.hypot(x - 110, y - 330) < 105, park = Math.hypot(x - 265, y - 800) < 62 || Math.hypot(x - 560, y - 300) < 42, track = x > 480 && x < 745 && y > 65 && y < 175; if (hill || park || track || rnd() < (c < 150 ? .06 : c < 330 ? .2 : .5)) continue; const w = 12 + rnd() * 9, h = 10 + rnd() * 7; if (!free(x + w / 2, y + h / 2, 11)) continue; out[c < 125 ? 'tall' : y > 750 && x > 520 || x > 660 ? 'mid' : 'low'] += `M${x} ${y}h${w | 0}v${h | 0}h-${w | 0}z`; }
  return out;
}
let box, scroller, sheet, zoom = 1, pickFn, marks = {}, here = '', dots = {};
function build(el, onPick) {
  if (box) return; box = el; pickFn = onPick; const b = city(), line = (d, c) => `<path class="${c}" d="${d}"/>`;
  const trees = (cx, cy, r, n) => Array.from({ length: n }, () => { const a = rnd() * 7, q = Math.sqrt(rnd()) * r; return `<circle cx="${cx + Math.cos(a) * q | 0}" cy="${cy + Math.sin(a) * q | 0}" r="${4 + rnd() * 4 | 0}"/>`; }).join('');
  el.innerHTML = `<div class="mapbox"><div class="mapscroll" tabindex="0" aria-label="Map of New Goscote. Drag to move."><div class="mapin"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect class="land" width="${W}" height="${H}"/><circle class="hill" cx="110" cy="330" r="118"/><circle class="hill two" cx="105" cy="325" r="72"/><circle class="park" cx="265" cy="800" r="66"/><circle class="park" cx="560" cy="300" r="46"/><path class="beach" d="${COAST}"/><path class="sea" d="${COAST}"/>${line(RIVER, 'river')}<g class="tree">${trees(265, 800, 56, 22)}${trees(560, 300, 38, 12)}${trees(110, 330, 100, 34)}</g>
<path class="low" d="${b.low}"/><path class="mid" d="${b.mid}"/><path class="tall" d="${b.tall}"/>${MAIN.map(d => line(d, 'edge')).join('')}${line(MOTOR, 'medge')}${MAIN.map(d => line(d, 'way')).join('')}${line(MOTOR, 'motor')}${line(MOTOR, 'dash')}
<g class="span"><path d="M715 500C735 430 760 385 900 300"/><path d="M715 500C735 430 760 385 900 300"/><path d="M775 392V362M850 342V312"/></g><g class="oval"><rect x="495" y="78" width="235" height="22" rx="3"/><path d="M495 89H730"/><rect class="stand" x="505" y="62" width="90" height="11"/><rect class="stand" x="505" y="105" width="90" height="11"/></g><path class="tunnelmark" d="M130 412C165 403 190 397 215 395"/>
<g class="names"><text x="850" y="700" transform="rotate(90 850 700)">North Sea</text><text x="88" y="612">River Gos</text><text x="60" y="290">Gos Hill</text><text x="215" y="868">Queen's Park</text></g></svg><span class="you" hidden><i></i>You</span></div></div><div class="zoom"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button></div></div><div class="place" hidden></div>`;
  scroller = el.querySelector('.mapscroll'); sheet = el.querySelector('.place'); const inn = el.querySelector('.mapin');
  for (const p of PINS) { const k = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'); k.type = 'button'; k.className = 'pin'; k.style.left = p.x / W * 100 + '%'; k.style.top = p.y / H * 100 + '%'; t.textContent = p.short; k.append(i, t); k.onclick = () => choose(p.id); inn.append(k); dots[p.id] = k; }
  el.querySelectorAll('[data-z]').forEach(z => z.onclick = () => size(zoom + z.dataset.z * .6, true)); size(1);
}
function size(z, keep) { const s = scroller, cx = (s.scrollLeft + s.clientWidth / 2) / Math.max(1, s.scrollWidth), cy = (s.scrollTop + s.clientHeight / 2) / Math.max(1, s.scrollHeight); zoom = Math.max(1, Math.min(2.8, z)); box.querySelector('.mapin').style.width = zoom * 100 + '%'; if (keep) { s.scrollLeft = cx * s.scrollWidth - s.clientWidth / 2; s.scrollTop = cy * s.scrollHeight - s.clientHeight / 2; } }
function look(id, smooth) { const p = PINS.find(p => p.id === id); if (!p) return; scroller.scrollTo({ left: p.x / W * scroller.scrollWidth - scroller.clientWidth / 2, top: p.y / H * scroller.scrollHeight - scroller.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto' }); }
function choose(id, quiet) {
  const p = PINS.find(p => p.id === id); if (!p) return; here = id; for (const k in dots) dots[k].setAttribute('aria-pressed', k === id); const y = box.querySelector('.you'); y.hidden = false; y.style.left = p.x / W * 100 + '%'; y.style.top = p.y / H * 100 + '%'; look(id, !quiet);
  sheet.hidden = false; sheet.textContent = ''; const h = document.createElement('h2'), t = document.createElement('p'); h.textContent = p.name; t.textContent = p.text; sheet.append(h, t);
  for (const e of marks[id] || []) { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'), g = document.createElement('span'), w = document.createElement('div'); b.type = 'button'; b.className = 'event ' + e.kind; g.textContent = { mission: 'Mission', league: 'League', free: 'Free race', wonder: 'Wonder' }[e.kind]; n.textContent = e.title; s.textContent = e.text; w.append(n, s); b.append(g, w); b.onclick = () => pickFn(e, id); sheet.append(b); }
}
G.CityMap = { PINS, build, set(m, at) { marks = m; for (const p of PINS) { const l = m[p.id] || []; dots[p.id].className = 'pin' + (l.some(e => e.kind === 'mission' && e.fresh) ? ' hot' : l.some(e => e.kind === 'league') ? ' cup' : ''); dots[p.id].firstChild.textContent = l.some(e => e.kind === 'mission' && e.fresh) ? '!' : l.length; } choose(at || here || 'strip', true); }, get here() { return here; } };
})(globalThis);
