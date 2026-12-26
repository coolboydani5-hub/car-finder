// Your number plate: the player types it, both games show it on the player's car. Saved on this phone only. It is never looked up or sent anywhere.
// Each picture is drawn once and shared by every car. Plate.set() draws it again on the same picture, so the car on screen changes at once
(G => {
'use strict';
const KEY = 'car-app-plate', MAX = 8, FIRST = 'DN27 RUN', T = G.THREE, W = 512, H = 112;
// back plate, front plate: [colour, letters]
const LOOKS = { classic: ['Yellow', ['#f5c800', '#111'], ['#f4f4ef', '#111']], white: ['White', ['#f4f4ef', '#111'], ['#f4f4ef', '#111']], black: ['Black', ['#15161a', '#e9e9e4'], ['#15161a', '#e9e9e4']] };
const clean = v => String(v ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trimStart().slice(0, MAX);
let s; const read = () => { let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} s = { text: clean(o && o.text).trim() || FIRST, look: o && Object.hasOwn(LOOKS, o.look) ? o.look : 'classic' }; }; read();
const pics = [];
function draw(i) { const p = pics[i], [bg, ink] = LOOKS[s.look][i + 1], k = p.image.getContext('2d'); k.fillStyle = bg; k.fillRect(0, 0, W, H); k.strokeStyle = ink; k.lineWidth = 6; k.strokeRect(5, 5, W - 10, H - 10); k.fillStyle = ink; k.font = '800 88px Figtree, Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(s.text, W / 2, H / 2 + 5, W - 44); p.needsUpdate = true; }
function tex(front) { const i = front ? 1 : 0; if (!pics[i]) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = pics[i] = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; draw(i); } return pics[i]; }
const again = () => pics.forEach((_, i) => draw(i));
let geo; const mats = []; // one small flat piece for each end of the car
function mesh(front) { const i = front ? 1 : 0; geo ||= new T.PlaneGeometry(.52, .114); mats[i] ||= new T.MeshStandardMaterial({ map: tex(front), roughness: .4 }); const m = new T.Mesh(geo, mats[i]); m.layers.enable(1); if (front) m.rotation.y = Math.PI; return m; }
function set(text, look) { s = { text: clean(text).trim() || FIRST, look: LOOKS[look] ? look : s.look }; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} again(); }
document.fonts?.load('800 88px Figtree').then(again, () => {});
// ---- the card in the menu
function card(before) {
  const c = document.createElement('div'); c.className = 'card'; c.id = 'platecard';
  c.innerHTML = '<h2>Number plate</h2><label for="platein">Type your plate. Up to 8 letters and numbers.</label><input id="platein" maxlength="8" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="chips" role="group" aria-label="Plate colour"></div><p class="said">It stays on this phone. It is only for your car in the game.</p>';
  const box = c.querySelector('input'), row = c.querySelector('.chips'), show = () => { const [bg, ink] = LOOKS[s.look][1]; box.style.background = bg; box.style.color = ink; for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.plate === s.look); };
  for (const k in LOOKS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.plate = k; b.textContent = LOOKS[k][0]; b.onclick = () => { set(box.value, k); show(); }; row.append(b); }
  box.value = s.text; box.oninput = () => { const v = clean(box.value); if (v !== box.value) box.value = v; set(v); }; box.onchange = () => { box.value = s.text; }; box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') box.blur(); };
  show(); before.before(c);
  addEventListener('storage', e => { if (e.key === KEY) { read(); box.value = s.text; show(); again(); } });
}
G.Plate = { get text() { return s.text; }, get look() { return s.look; }, set, clean, mesh, card };
})(globalThis);
