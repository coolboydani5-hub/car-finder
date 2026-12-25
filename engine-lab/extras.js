// Sideways drive view, shift lights, saved builds, A/B compare and the launch challenge.
{
const L = Lab, $ = L.$, esc = L.esc, body = document.body;
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const IDEAL = .94; // change up at this share of the rev limit

// ---- sideways drive view
let manual = false, shut = false;
const landscape = () => innerWidth > innerHeight && innerHeight <= 520;
function layout() {
  const wide = L.tab === 'drive' && (manual || (landscape() && !shut));
  const rot = wide && innerHeight > innerWidth;
  if (body.classList.contains('side') !== wide || body.classList.contains('rot') !== rot) {
    body.classList.toggle('side', wide); body.classList.toggle('rot', rot); $('wideBtn').textContent = wide ? 'Upright' : 'Sideways'; L.fitName();
    if (parent !== window) parent.postMessage({ type: 'engine-lab:wide', on: wide }, location.origin === 'null' ? '*' : location.origin);
  }
}
$('wideBtn').onclick = () => { if (body.classList.contains('side')) { manual = false; shut = true; body.classList.remove('centre3d'); } else { manual = true; shut = false; } layout(); };
$('swap').onclick = () => body.classList.toggle('centre3d');
addEventListener('resize', () => { if (!landscape()) shut = false; layout(); });

// ---- shift lights above every dashboard
const lamps = $('lights'); lamps.innerHTML = '<i></i>'.repeat(12); const bulbs = [...lamps.children];
let lampKey = '';
function lights(t) {
  const st = L.st, f = L.on ? (st.rpm / L.redline() - .55) / (IDEAL - .55) : 0, flash = f >= 1, n = flash ? 12 : Math.max(0, Math.floor(f * 12)), key = n + ':' + (flash ? (t % .14 < .07 ? 1 : 2) : 0);
  if (key === lampKey) return; lampKey = key;
  bulbs.forEach((b, i) => b.className = flash ? (key.endsWith('1') ? 'flash' : '') : i < n ? 'on' : '');
}

// ---- saved builds
const KEEP = ['eng', 'size', 'car', 'nick', 'crank', 'order', 'fuel', 'dz', 'red', 'lim', 'limDrop', 'limRate', 'over', 'air', 'sct', 'bar', 'hand', 'clutch', 'scIn', 'scOut', 'bov', 'pipe', 'sil', 'mid', 'uneq', 'ear', 'box', 'straight', 'regear', 'voice', 'seed', 'hybrid', 'step2', 'twoAt', 'roll', 'als', 'flat', 'nos', 'hmode', 'fly', 'mount', 'temp', 'stage', 'filter', 'surge', 'vvt', 'vvtAt', 'flut'];
const snap = () => Object.fromEntries(KEEP.map(k => [k, L.S[k]]));
const restore = b => { if (!b || !L.list.some(e => e.id === b.eng)) return false; L.S.stage = 0; L.S.size = 100; Object.assign(L.S, { step2: false, twoAt: 55, roll: false, als: false, flat: false, nos: 'off', hmode: 'normal' }); L.S.car = L.S.nick = ''; L.S.filter = 'open'; L.S.surge = 'off'; L.S.vvt = 'off'; L.S.dz = 'truck'; for (const k of KEEP) if (typeof b[k] === typeof L.S[k]) L.S[k] = b[k]; L.S.mode = 'D'; L.apply(); return true; };
let mine = read('engine-lab-builds', []); if (!Array.isArray(mine)) mine = [];
function listMine() {
  $('mine').innerHTML = mine.length ? mine.map((m, i) => `<li><button data-load="${i}">${esc(m.name)}</button><button data-send="${i}" class="del" aria-label="Send ${esc(m.name)} to a friend">Send</button><button data-del="${i}" class="del" aria-label="Delete ${esc(m.name)}">Delete</button></li>`).join('') : '<li class="hint">Nothing saved yet.</li>';
}
$('saveBuild').onclick = () => {
  const name = $('buildName').value.trim().slice(0, 30) || `${L.title()} ${mine.length + 1}`, i = mine.findIndex(m => m.name === name);
  if (i >= 0) mine[i] = { name, b: snap() }; else mine.unshift({ name, b: snap() });
  mine = mine.slice(0, 200); write('engine-lab-builds', mine); $('buildName').value = ''; listMine(); $('saved').textContent = `Saved “${name}”.`;
};
$('mine').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.dataset.send != null) return;
  if (b.dataset.load != null) { const m = mine[+b.dataset.load]; if (restore(m.b)) { L.show('drive'); L.toast('Loaded ' + m.name); } }
  else if (b.dataset.sure) { mine.splice(+b.dataset.del, 1); write('engine-lab-builds', mine); listMine(); }
  else { b.dataset.sure = 1; b.textContent = 'Tap again'; setTimeout(listMine, 2500); }
};
listMine();
// for recipes. With fresh, a name that is taken gets a number, so a friend's engine never replaces one of yours
L.builds = { snap, restore, all: () => mine, keep(name, b, fresh) { b = { ...b }; let n = name; if (fresh) for (let k = 2; mine.some(m => m.name === n); k++) n = `${name} ${k}`; mine = [{ name: n, b }, ...mine.filter(m => m.name !== n)].slice(0, 200); write('engine-lab-builds', mine); listMine(); return n; } };

// ---- A/B compare
let ab = read('engine-lab-ab', {}), slot = ab.slot === 'b' ? 'b' : 'a';
const abText = () => { $('ab').textContent = !ab.a ? 'A/B: set A' : !ab.b ? 'A/B: set B' : 'Now: ' + slot.toUpperCase(); $('abClear').disabled = !ab.a; };
$('ab').onclick = () => {
  if (!ab.a) { ab.a = snap(); slot = 'a'; L.toast('Saved as A. Change the build, then tap again'); }
  else if (!ab.b) { ab.b = snap(); slot = 'b'; L.toast('Saved as B. Tap to swap A and B'); }
  else { ab[slot] = snap(); slot = slot === 'a' ? 'b' : 'a'; if (restore(ab[slot])) L.toast(slot.toUpperCase() + ': ' + L.title()); }
  ab.slot = slot; write('engine-lab-ab', ab); abText();
};
$('abClear').onclick = () => { ab = {}; slot = 'a'; write('engine-lab-ab', ab); abText(); $('saved').textContent = 'A and B cleared.'; };
abText();

// ---- launch challenge
let scores = read('engine-lab-scores', []); if (!Array.isArray(scores)) scores = [];
let game = null, timers = [];
const card = $('card'), say = (html) => { $('cardBody').innerHTML = html; card.hidden = false; };
const table = () => scores.length ? '<ol>' + scores.slice(0, 8).map(s => `<li><b>${esc(s.name)}</b> <span>${s.score | 0}</span><small>${esc(s.build)}</small></li>`).join('') + '</ol>' : '<p>No scores yet.</p>';
function menu() {
  stop();
  say(`<h2>Launch challenge</h2><p>1. Wait for green.<br>2. Press Gas and keep it down.</p><p>3. Change up when the lights flash. Three changes.</p>
  <label for="player">Your name</label><input id="player" maxlength="14" autocomplete="off" value="${esc(read('engine-lab-player', { n: '' }).n)}">
  <button class="wide" id="goGame">Ready</button><h3>Best scores</h3>${table()}`);
}
function stop() { timers.forEach(clearTimeout); timers = []; game = null; $('tree').hidden = true; }
async function ready() {
  const name = $('player').value.trim() || 'Player'; write('engine-lab-player', { n: name });
  card.hidden = true; let note = '';
  const B = EngineBox[L.S.box]; if (!B || B.cvt) { L.S.box = 'dq250'; note = 'Using the 6-speed dual clutch'; }
  L.S.mode = 'M'; L.apply(); $('hold').setAttribute('aria-pressed', false); L.setPedal(0, true);
  await L.begin('now'); L.send({ reset: 1, slider: 0, brake: 0 });
  if (note) L.toast(note);
  game = { name, state: 'wait', shifts: [], react: null, gear: 0, trail: [], shiftsNeeded: 3 };
  timers.push(setTimeout(() => L.send({ to: 1 }), 120));
  const tree = $('tree'), dots = [...tree.querySelectorAll('i')]; tree.hidden = false; dots.forEach(d => d.className = '');
  const green = 2600 + Math.random() * 1400;
  [800, 1400, 2000].forEach((ms, i) => timers.push(setTimeout(() => dots[i].className = 'red', ms)));
  timers.push(setTimeout(() => { if (!game) return; dots.forEach(d => d.className = 'green'); game.state = 'go'; game.green = performance.now(); }, green));
}
function finish(why) {
  const g = game; stop(); L.setPedal(0, true); L.send({ slider: 0 });
  if (why) { say(`<h2>${why}</h2><button class="wide" id="again">Try again</button><button class="wide ghost" id="board">Scores</button>`); return; }
  const react = Math.round(Math.max(0, Math.min(100, 100 - (g.react - .3) * 160))), total = react + g.shifts.reduce((a, s) => a + s.pts, 0);
  scores.push({ name: g.name, score: total, build: L.title() }); scores.sort((a, b) => b.score - a.score); scores = scores.slice(0, 20); write('engine-lab-scores', scores);
  say(`<h2>${esc(g.name)}: ${total} out of 400</h2><table><tr><td>Start, ${g.react.toFixed(2)} s</td><td>${react}</td></tr>${g.shifts.map((s, i) => `<tr><td>Change ${i + 1}: ${s.note}</td><td>${s.pts}</td></tr>`).join('')}</table>
  <button class="wide" id="again">Next player</button><h3>Best scores</h3>${table()}`);
}
function watch(t) {
  const g = game, st = L.st, now = performance.now(), red = L.redline(); if (!g) return;
  if (L.tab !== 'drive') { stop(); return; }
  if (g.state === 'wait') { if ((st.thr || 0) > .1 && st.gear) finish('Too early. Jump start.'); return; }
  if (g.react == null) { if ((st.thr || 0) > .1 && st.gear) { g.react = (now - g.green) / 1000; g.gear = st.gear; g.last = now; $('tree').hidden = true; } else if (now - g.green > 6000) finish('No Gas. Press it on green.'); return; }
  // revs just before a change are the ones that count
  if (st.gear === g.gear && !st.shift) { g.trail.push([now, st.rpm]); while (g.trail.length && now - g.trail[0][0] > 250) g.trail.shift(); }
  if (st.gear > g.gear || (st.shift && !g.pending)) { if (!g.pending && g.trail.length) { g.pending = true; const rpm = g.trail[g.trail.length - 1][1], off = rpm / red - IDEAL, pts = Math.round(Math.max(0, 100 - Math.max(0, Math.abs(off) - .015) * 500)); g.shifts.push({ pts, note: Math.abs(off) <= .03 ? 'spot on' : off < 0 ? 'early' : 'on the limiter' }); g.last = now; L.toast(`${g.shifts[g.shifts.length - 1].note}, ${pts}`); } }
  if (g.pending && !st.shift && st.gear <= g.gear) { g.pending = false; g.shifts.pop(); g.gear = st.gear; g.trail = []; } // that was a change down
  if (g.pending && !st.shift && st.gear > g.gear) { g.gear = st.gear; g.pending = false; g.trail = []; if (g.shifts.length >= g.shiftsNeeded) timers.push(setTimeout(() => finish(), 600)), g.state = 'done'; }
  if (g.state !== 'done' && now - g.last > 25000) finish('Too slow. No change for 25 seconds.');
}
$('game').onclick = menu;
card.onclick = e => { const id = e.target.id; if (id === 'goGame') ready(); else if (id === 'again') menu(); else if (id === 'board') menu(); else if (id === 'closeCard') { card.hidden = true; stop(); } };

L.tick = (dt, t) => { layout(); lights(t); lamps.hidden = L.S.show !== 'dial' && (L.S.dash === 0 || ['Race digital', 'Clean'].includes(Dash.list[L.S.dash].name)) && !(game && L.S.show !== 'dial' && Dash.list[L.S.dash].name === 'Clean'); if (game) watch(t); };
document.getElementById('tabs').addEventListener('click', () => { layout(); if (L.tab !== 'drive') { card.hidden = true; stop(); } });
layout();
}
