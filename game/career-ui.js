// The "My road" card, the weather card, and the goals on a result screen. Shared by the drag race and the Traffic run.
(G => {
'use strict';
const $ = i => document.getElementById(i), el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const PLACES = { strip: 'Goscote drag strip', docks: 'Old docks', street: 'High street', tunnel: 'Closed tunnel', works: 'Factory road', open: 'Unfinished motorway', bridge: 'The Bridge', city: 'City centre' }, C = Career, cash = Goscote.money.say;
const goal = q => q.text.replace(/\{(\d+)\}/g, (_, n) => Units.say('temp', +n)), bar = k => { const d = el('div', null, 'bar'), i = el('i'); i.style.width = k * 100 + '%'; d.append(i); return d; };
const opens = c => [...c.opens, ...c.cars.map(id => ((G.RaceCars ? RaceCars.list : []).find(x => x.id === id) || { name: 'Sport coupe' }).name), ...c.places.map(id => PLACES[id])].join(', ');
// the chapter you are in, its goals, and what opens next. Tap a goal to go there
function road(go, can = () => true) {
  const ch = C.chapter, list = C.goals(), n = C.done(), next = C.CHAPTERS[C.at + 1], first = list.find(q => !q.done); $('cnum').textContent = `Chapter ${C.at + 1} of ${C.CHAPTERS.length}`; $('ctitle').textContent = ch.name + (C.stars ? ` ${'★'.repeat(Math.min(5, C.stars))}` : ''); $('ccount').textContent = `${Math.min(n, C.NEED)} of ${C.NEED}`; $('cfill').style.width = Math.min(1, n / C.NEED) * 100 + '%';
  $('cnow').textContent = first ? 'Next goal: ' + goal(first) + '.' : 'All goals done.'; $('ctext_').textContent = ch.text; const ul = $('cgoals'); ul.textContent = '';
  for (const q of list) { const li = el('li'), b = el('button', null, q.done ? 'done' : ''); b.type = 'button'; b.append(el('span', goal(q)), el('small', q.done ? 'Done ✓' : `${q.now} of ${q.need}`), bar(q.now / q.need)); b.disabled = q.done || !q.go || !can(q.go); b.onclick = () => go(q.go); li.append(b); ul.append(li); }
  $('cnext').textContent = next ? `Do any ${C.NEED} of these 5 goals. Then you get ${cash(ch.pay)} and a full tank. These open: ${opens(next)}.` : 'This is the last chapter. Do 4 goals and win 50 races for the first star. Then win 10 more races for each new star. Each star pays NGD $5,000.';
}
// after a race or a run: the goals that moved, and the new chapter. Gives true when something opened
function result(before) {
  const box = $('goalsay'), h = $('chapter'); box.textContent = h.textContent = ''; box.hidden = h.hidden = true; if (!before) return false;
  const moved = C.goals().filter((q, i) => q.now > before[i].now); for (const q of moved.slice(0, 3)) { const p = el('p', null, q.done ? 'done' : ''); p.append(el('span', goal(q)), el('b', q.done ? 'Done ✓' : `${q.now} of ${q.need}`), bar(q.now / q.need)); box.append(p); } box.hidden = !moved.length;
  const c = C.step(); if (!c) return false; h.hidden = false; h.append(el('b', c.chapter ? `Chapter ${C.at + 1}: ${c.chapter.name}` : `Star ${c.star}!`), el('span', c.chapter ? `You get ${cash(c.pay)} and a full tank. Now open: ${opens(c.chapter)}.` : `You get ${cash(c.pay)}. Rivals are quicker now.`)); return true;
}
// the weather of the next race. fixed: the tyres are chosen for you
const pct = k => { const p = Math.round((k - 1) * 100); return p > 0 ? '+' + p + '%' : p < 0 ? '−' + -p + '%' : 'normal'; };
let redraw = () => {};
function sky(w, cfg, fixed, again) {
  if (again) redraw = again; const good = Weather.best(w), ty = fixed ? good : Weather.tyre, set = (id, t, k) => { $(id).textContent = t; $(id).parentNode.className = k > 1.005 ? 'up' : k < .97 ? 'down' : ''; };
  $('wair').textContent = Units.say('temp', w.air); $('wroad').textContent = Units.say('temp', w.road); $('wwet').textContent = w.word[0].toUpperCase() + w.word.slice(1); $('weather').dataset.sky = w.wet > .3 ? 'wet' : w.air < 5 ? 'cold' : w.air > 30 ? 'hot' : 'fine';
  const g = Weather.grip(w, ty), p = Weather.power(w, cfg), h = Weather.warm(w, ty); set('wgrip', pct(g), g); set('wpower', pct(p), p); if ($('wheat')) set('wheat', h > 1.1 ? 'fast' : h < .85 ? 'slow' : 'normal', h > 1.1 ? 1.1 : h < .85 ? .8 : 1);
  $('wtyres').hidden = !!fixed; document.querySelectorAll('[data-tyre]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.tyre === Weather.tyre); b.onclick = () => { Weather.tyre = b.dataset.tyre; redraw(); }; });
  $('wsay').textContent = fixed ? 'The other driver has the same weather.' : Weather.grip(w, good) - g > .01 ? `${good === 'rain' ? 'Rain' : 'Road'} tyres would grip better now.` : 'You have the best tyres for this road.';
}
G.CareerUI = { road, result, sky, PLACES };
})(globalThis);
