// Engine recipes: send a build to a friend as a small .englab file, and open one that a friend sent.
// A recipe comes from another phone, so nothing in it is trusted. Only settings on the list below are read, and only values this app already offers.
{
const L = Lab, $ = L.$, esc = L.esc, MAX = 8192, box = $('recipe');
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
// what a build is when a recipe says nothing about it
const PLAIN = { eng: 'i4', size: 100, car: '', nick: '', crank: 0, order: 0, fuel: 'petrol', dz: 'car', red: 100, lim: 'fuel', limDrop: 300, limRate: 14, over: 'burble', air: 'none', sct: 'roots', bar: 8, hand: 50, clutch: false, scIn: 30, scOut: 75, bov: 'blow', pipe: 'sep', sil: 'sport', mid: 'none', uneq: false, box: 'man5', straight: false, regear: true, voice: 'natural', seed: 1, hybrid: 'none', step2: false, twoAt: 55, roll: false, als: false, flat: false, nos: 'off', hmode: 'normal', fly: 'stock', mount: 'medium', stage: 0, filter: 'open', surge: 'off', vvt: 'off', vvtAt: 62, flut: 21 };
const lists = { hmode: ['normal', 'eco'], fuel: ['petrol', 'diesel'], hand: [25, 85], nos: ['off', 'small', 'big', 'huge'], stage: [0, 3], seed: [1, 999], crank: [0, 20], order: [0, 20] };
const control = k => $({ bar: 'bar2' }[k] || k);
function good(k, v) {
  const d = PLAIN[k]; if (typeof v !== typeof d) return false;
  if (typeof d === 'boolean') return true;
  if (k === 'eng') return L.list.some(e => e.id === v);
  if (k === 'car') return !v || own(Famous, v);
  if (k === 'nick') return true;
  if (k === 'box') return own(EngineBox, v) || v === 'neutral';
  if (k === 'air') return v === 'none' || own(EngineAir, v);
  const l = lists[k], c = l ? null : control(k);
  if (typeof d === 'number') { const lo = l ? l[0] : +c.min, hi = l ? l[1] : +c.max; return Number.isFinite(v) && v >= lo && v <= hi && (!l || Number.isInteger(v)); }
  return l ? l.includes(v) : [...c.options].some(o => o.value === v);
}
// names: no control marks, no hidden direction marks, no brackets, 30 letters at most
const tidy = s => [...(typeof s === 'string' ? s.slice(0, 200) : '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}<>]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 30).join('').trim();
const fileOf = name => (name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'engine') + '.englab';

const make = (name, b) => { const o = {}; for (const k in PLAIN) if (k !== 'nick' && k in b) o[k] = b[k]; return JSON.stringify({ format: 'englab', version: 1, name: tidy(name) || 'My engine', build: o }, null, 1); };
function parse(text) {
  if (typeof text !== 'string' || !text || text.length > MAX) return { bad: 'This is not an engine recipe.' };
  let o; try { o = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return { bad: 'This file is not an engine recipe, or it is damaged.' }; }
  const b = o && o.format === 'englab' && o.build; if (!b || typeof b !== 'object' || Array.isArray(b)) return { bad: 'This is not an engine recipe.' };
  if (!own(b, 'eng') || !good('eng', b.eng)) return { bad: 'This engine is not in your app. You may need a newer version of the app.' };
  const out = { ...PLAIN }; let lost = 0;
  for (const k in PLAIN) if (k !== 'nick' && own(b, k)) { if (good(k, b[k])) out[k] = b[k]; else lost++; }
  for (const k of Object.keys(b)) if (!own(PLAIN, k)) lost++; // a setting from a newer app
  if (out.car && Famous[out.car].eng !== out.eng) { out.car = ''; lost++; }
  const name = tidy(o.name) || 'A friend’s engine'; out.nick = name;
  return { name, build: out, lost };
}

// ---- the window
const open = html => { box.innerHTML = html; if (!box.open) box.showModal(); box.scrollTop = 0; };
const shut = () => { box.close(); box.innerHTML = ''; };
const refuse = why => open(`<h2>It did not open</h2><p>${esc(why)}</p><button class="wide" data-r="shut">OK</button>`);
let sending = null, found = null;
function ask(name, b) {
  sending = b; open(`<h2>Send to a friend</h2><label for="rname">Name it for your friend</label><input id="rname" maxlength="30" autocomplete="off" value="${esc(tidy(name))}"><p class="hint">Your friend gets a small file. They open it in Engine Lab.</p><button class="wide main2" data-r="send">Send</button><button class="wide" data-r="shut">Cancel</button><p class="hint" id="rsay" role="status"></p>`);
}
async function send() {
  const name = tidy($('rname').value) || 'My engine', text = make(name, sending), file = fileOf(name), say = t => { if ($('rsay')) $('rsay').textContent = t; };
  try { if (globalThis.Phone && typeof Phone.share === 'function') { Phone.share(file, text); shut(); return; } } catch { say('The phone could not send it. Try again.'); return; }
  try { const f = new File([text], file, { type: 'application/octet-stream' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); shut(); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })); a.href = u; a.download = file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  say(`Look for “${file}” in your downloads, then send that file.`);
}
// put the engine in for a moment to read its figures, then put yours back
function look(b) { const S = L.S, was = { ...S }; let f; try { L.builds.restore(b); f = { words: L.words(), hp: L.hp(), nm: L.peakNm(), box: $('box').selectedOptions[0]?.textContent || '', sil: $('sil').selectedOptions[0]?.textContent || '' }; } finally { Object.assign(S, was); L.apply(); } return f; }
function receive(text) {
  const r = parse(text); if (r.bad) { refuse(r.bad); return false; }
  let f; try { f = look(r.build); } catch { refuse('This recipe does not work in your app.'); return false; }
  found = r; const row = (a, b) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`, cap = s => s[0].toUpperCase() + s.slice(1), car = r.build.car && Famous[r.build.car];
  open(`<p class="hint">Engine recipe from a friend</p><h2>${esc(r.name)}</h2><div class="shot">${Engines.draw(r.build.eng, 'top', r.build.crank)}</div><dl>${car ? row('Car', `${car.make} ${car.name}`) : ''}${row('Engine', cap(f.words))}${row('Power', Units.say('power', f.hp))}${row('Torque', Units.say('torque', f.nm))}${row('Gearbox', f.box)}${row('Exhaust', f.sil)}</dl>${r.lost ? '<p class="hint">Some parts are not in your app, so standard parts are used for those.</p>' : ''}<p class="hint">If you use it, it goes in My builds. Your engine now is kept there too, as “My last engine”.</p><div class="pair"><button class="wide" data-r="shut">Not now</button><button class="wide main2" data-r="use">Use this engine</button></div>`); return true;
}
function use() { const r = found; if (!r) return; found = null; L.builds.keep('My last engine', L.builds.snap()); const name = L.builds.keep(r.name, r.build, true); L.builds.restore(r.build); shut(); L.show('drive'); L.toast('Loaded ' + name); }

box.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; ({ send, use, shut })[b.dataset.r](); });
box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rname') { e.preventDefault(); send(); } });
$('sendMine').onclick = $('sendNow').onclick = () => ask(L.title(), L.builds.snap());
$('mine').addEventListener('click', e => { const b = e.target.closest('[data-send]'); if (b) { const m = L.builds.all()[+b.dataset.send]; if (m) ask(m.name, m.b); } });
$('openRecipe').onclick = () => $('recipeFile').click();
$('recipeFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > MAX) { refuse('This is not an engine recipe.'); return; } try { receive(await f.text()); } catch { refuse('The file could not be read.'); } };

// inside the app, the app hands over a recipe that was tapped in a chat. Only the page that holds this one may do that
addEventListener('message', e => { if (parent !== window && e.source === parent && e.origin === location.origin && e.data && e.data.type === 'open-recipe') receive(e.data.text); });
// the app has a "What's new" page of its own. The web version has none, so there the button stays hidden
if (parent !== window) try { if (parent.location.origin === location.origin && typeof parent.whatsNew === 'function') { $('whatsNew').hidden = false; $('whatsNew').onclick = () => parent.postMessage({ type: 'whats-new' }, location.origin); } } catch {}
L.recipe = { make, parse, receive, fileOf };
if (parent !== window) { let same = false; try { same = parent.location.origin === location.origin; } catch {} if (same) parent.postMessage({ type: 'lab-ready' }, location.origin); }
}
