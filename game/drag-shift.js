// The gear change for two hands in the drag race. It matches the gearbox: an H pattern lever for a manual, paddles for a paddle or automatic box.
// Shifter.build(element, box, { up, down, wrong }) returns { set(gear, now, next) }, or null when the big Gear up button is used
(G => {
'use strict';
const X = [16.67, 50, 83.33], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// where a gear sits. A dogleg box has 1st at the bottom left, so its rows are the other way round
const col = (g, dog) => (dog ? g : g - 1) >> 1, row = (g, dog) => (g % 2 === 1) !== !!dog ? -1 : 1;
function slots(b) {
  const n = b.g.length, use = [[0, 0], [0, 0], [0, 0]]; for (let g = 1; g <= n; g++) use[col(g, b.dog)][row(g, b.dog) < 0 ? 0 : 1] = 1; const last = use[2][0] || use[2][1] ? 2 : 1;
  const d = X.map((x, i) => use[i][0] || use[i][1] ? `M${x} ${use[i][0] ? 20 : 50}V${use[i][1] ? 80 : 50}` : '').join('') + `M${X[0]} 50H${X[last]}`;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="lip" d="${d}"/><path class="hole" d="${d}"/></svg>`;
}
function gate(el, b, act) {
  const n = b.g.length, dog = !!b.dog; el.className = 'hgate'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Gear lever, H pattern');
  el.innerHTML = slots(b) + Array.from({ length: n }, (_, i) => `<button type="button" data-g="${i + 1}" aria-label="Gear ${i + 1}" style="left:${X[col(i + 1, dog)]}%;top:${row(i + 1, dog) < 0 ? 20 : 80}%">${i + 1}</button>`).join('') + '<span class="hball"></span>';
  const ball = el.querySelector('.hball'), nums = [...el.querySelectorAll('button')]; let gear = 1, from = null;
  const place = (c, r) => { ball.style.left = X[0] + c * 33.33 + '%'; ball.style.top = 50 + r * 30 + '%'; }, home = () => place(col(gear, dog), row(gear, dog));
  const pick = g => { if (g === gear + 1) act.up(); else if (g === gear - 1) act.down(); else return false; return true; };
  // the thumb can start anywhere. What counts is how far it moves: across the middle, and to the side if the next gear is in the next slot
  el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} from = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, done: 0 }; el.classList.add('grab'); };
  el.onpointermove = e => {
    if (!from || e.pointerId !== from.id) return; const w = el.clientWidth / 3, h = el.clientHeight * .3, dx = (e.clientX - from.x) / w, dy = (e.clientY - from.y) / h, c = col(gear, dog), r = row(gear, dog); from.far = Math.max(from.far, Math.abs(e.clientX - from.x), Math.abs(e.clientY - from.y));
    if (from.done) { if (from.done !== gear) return; from.x = e.clientX; from.y = e.clientY; from.done = 0; return; } // the gear has gone in. The next change starts from here
    const over = clamp(-r * dy, 0, 2), near = [gear + 1, gear - 1].filter(g => g >= 1 && g <= n), side = near.find(g => col(g, dog) !== c), same = near.find(g => col(g, dog) === c), want = side && Math.sign(dx) === Math.sign(col(side, dog) - c) && Math.abs(dx) > .18 ? side : same;
    const across = want === side && side ? clamp(Math.abs(dx), 0, 1) * Math.sign(col(side, dog) - c) : 0; place(c + (over > .6 ? across : 0), r * (1 - (want ? over : Math.min(over, 1))));
    if (over > 1.3 && want) { from.done = want; place(col(want, dog), row(want, dog)); pick(want); setTimeout(() => { if (gear !== want) { if (from && from.done) from = null; home(); } }, 700); }
  };
  el.onpointerup = el.onpointercancel = e => {
    if (!from || e.pointerId !== from.id) return; const tap = from.far < 8 && e.type === 'pointerup', done = from.done; from = null; el.classList.remove('grab'); if (!done) home(); if (!tap) return;
    const q = el.getBoundingClientRect(), at = nums.find(b => { const g = +b.dataset.g; return Math.abs((e.clientX - q.left) / q.width * 100 - X[col(g, dog)]) < 16.7 && ((e.clientY - q.top) / q.height < .5 ? -1 : 1) === row(g, dog); }); if (at && +at.dataset.g !== gear && !pick(+at.dataset.g)) act.wrong(gear + 1 <= n ? gear + 1 : gear);
  };
  el.onclick = e => { const g = e.detail === 0 && e.target.dataset && +e.target.dataset.g; if (g) pick(g); }; // keyboard and switch control
  return { set(g, now, next) { if (g && g !== gear) { gear = g; if (!from || from.done) home(); } else if (g && !ball.textContent) home(); ball.textContent = gear; nums.forEach(b => { const me = +b.dataset.g; b.classList.toggle('next', next && me === gear + 1); b.classList.toggle('now', !!now && me === gear + 1); }); } };
}
function paddles(el, act) {
  el.className = 'blades'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Gear paddles'); el.innerHTML = '<button type="button" class="blade down" aria-label="Gear down"><b>−</b><small>Down</small></button><button type="button" class="blade up" aria-label="Gear up"><b>+</b><small>Gear up</small></button>'; const [d, u] = el.children;
  el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null;
  for (const [b, f] of [[d, act.down], [u, act.up]]) { b.onpointerdown = e => { e.preventDefault(); f(); }; b.onclick = e => { if (e.detail === 0) f(); }; b.oncontextmenu = e => e.preventDefault(); }
  return { set(g, now, next) { u.classList.toggle('now', !!now); u.disabled = !next; d.disabled = g < 2; } };
}
G.Shifter = { build(el, box, act) { el.innerHTML = ''; el.className = ''; return box.ui === 'gate' && box.g.length <= 6 ? gate(el, box, act) : box.ui === 'paddle' || box.ui === 'auto' ? paddles(el, act) : null; } };
})(globalThis);
