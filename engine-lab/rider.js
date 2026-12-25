// The secret passenger. One face with about 30 numbers behind it. Every mood is a set of those numbers, so any mood can melt into any other.
// While driving, each rev moves the passenger on by one mood. After the first ride to the end they are brave, and the scared moods are skipped.
// The face also follows the revs: it lifts as they climb and lets go as they fall. Standing still, the passenger makes sarcastic remarks instead (rider-lines.js).
(function () {
const BASE = { r: 255, g: 206, b: 60, w: .3, curve: .9, open: 0, my: .34, skew: 0, box: 0, round: 0, tongue: 0, eye: 1, arc: 0, white: 0, lid: 0, brow: 0, bl: 0, br: 0, tl: 0, tr: 0, tear: 0, sweat: 0, blush: 0, blow: 0, horn: 0, gloss: 0, shake: 0, gx: 0, gy: 0, shade: 0 };
const MOODS = [
  { say: 'Hello! Nice car.' },
  { say: 'Ooh, it is loud!', w: .46, curve: .85, open: .75, my: .2, eye: 1.05 },
  { say: 'Ha ha ha!', w: .5, curve: .9, open: 1, my: .16, arc: 1, shake: .3 },
  { say: 'Wait... how fast?', w: .24, curve: -.15, skew: .06, my: .42, brow: 1, bl: -.06, br: .16, tl: -.22, tr: -.12, eye: .9, lid: .15 },
  { say: 'I am fine. Really.', w: .32, curve: .95, my: .36, brow: .9, bl: .06, br: .06, tl: .34, tr: .34, tear: 1, gloss: .7, eye: 1.05 },
  { say: 'Is this safe?', w: .26, curve: -.45, skew: .09, my: .42, brow: .6, bl: .05, br: .05, tl: .2, tr: .2, sweat: .5 },
  { say: 'Slow down!', w: .24, curve: -1, my: .5, brow: 1, bl: .08, br: .08, tl: .42, tr: .42, tear: 1, gloss: 1, eye: 1.2, shake: .3 },
  { say: 'Whoa!!', r: 255, g: 184, b: 72, w: .1, curve: 0, open: .3, round: 1, my: .44, white: 1, eye: 1.2, brow: 1, bl: .16, br: .16, blush: 1, shake: .3 },
  { say: 'Eeeek!', w: .44, curve: 0, box: 1, my: .36, eye: 1.1, brow: .7, bl: .1, br: .1, tl: .14, tr: .14, sweat: 1, shake: .8 },
  { say: 'WOW!!!', w: .19, curve: 0, open: 1, round: 1, my: .46, white: 1, eye: 1.4, brow: 0, bl: .1, br: .1, blow: 1, shake: .6 },
  { say: 'Hot! Hot! Hot!', r: 246, g: 92, b: 58, w: .27, curve: -.1, open: .6, my: .32, tongue: 1, lid: .45, brow: 1, bl: .04, br: .04, tl: .3, tr: .3, sweat: 1, blush: .5, shake: .3 },
  { say: 'Faster! Faster!!!', r: 160, g: 92, b: 226, w: .5, curve: .95, open: .8, my: .18, brow: 1, bl: -.05, br: -.05, tl: -.42, tr: -.42, horn: 1, eye: 1.05, shake: .7 },
].map(m => ({ ...BASE, ...m })), LAST = MOODS.length - 1, BRAVE = [0, 1, 2, 9, 10, LAST], KEYS = Object.keys(BASE);
// the faces for standing still, and the two for letting go of the gas
const FACE = { smirk: { w: .27, curve: .55, skew: -.1, my: .36, lid: .32, brow: 1, bl: -.05, br: .15, tl: -.1, tr: .16 }, side: { w: .2, curve: -.12, my: .42, white: 1, eye: 1.05, gx: .085, brow: 1, bl: .02, br: .02, lid: .12 }, roll: { w: .2, curve: -.3, my: .43, white: 1, eye: 1.1, gx: .05, gy: -.1, brow: 1, bl: .12, br: .12 }, flat: { w: .26, curve: 0, my: .42, lid: .5, brow: 1, bl: -.08, br: -.08 },
  brow: { w: .2, curve: .1, skew: .05, my: .4, brow: 1, bl: -.05, br: .24, tr: .1, tl: -.15 }, laugh: { w: .5, curve: .9, open: 1, my: .16, arc: 1, shake: .4 }, wow: { w: .17, open: .8, round: 1, my: .44, white: 1, eye: 1.3, brow: 1, bl: .18, br: .18 }, wince: { w: .4, curve: 0, box: 1, my: .36, eye: .9, lid: .55, brow: 1, bl: -.04, br: -.04, tl: -.28, tr: -.28, sweat: .8, shake: .4 },
  cool: { w: .3, curve: .7, skew: -.07, my: .36, shade: 1 }, yawn: { w: .2, open: 1, round: 1, my: .42, lid: .8, brow: 1, bl: .08, br: .08, tl: .1, tr: .1, tear: .5 }, rest: { w: .22, curve: .3, my: .38, lid: .22, brow: 1, bl: 0, br: .06 },
  up: { w: .2, curve: .2, open: .45, round: 1, my: .42, white: .9, eye: 1.22, brow: 1, bl: .15, br: .15, shake: .5 }, phew: { w: .1, open: .25, round: 1, my: .44, lid: .75, brow: 1, bl: .06, br: .06, tl: .22, tr: .22, sweat: 1, blush: .4 }, aww: { w: .24, curve: -.75, my: .46, brow: 1, bl: .06, br: .06, tl: .32, tr: .32, gloss: 1, eye: 1.15 } };
for (const k in FACE) FACE[k] = { ...BASE, ...FACE[k] };
const PHEW = ['Phew.', 'Oh, thank you.', 'I can breathe again!', 'My stomach is still back there.', 'Slower. Yes. Good.'], AWW = ['Hey! Why did you stop?', 'Do it again!', 'No no no, more!', 'Boo! Press it again!'];
const L = Lab, $ = L.$, box = $('rider'), cv = $('riderFace'), say = $('riderSay'), btn = $('secret'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let on = false, mood = 0, brave = false, now = { ...MOODS[0] }, low = 0, high = 0, ready = true, held = 0, quiet = 0, talk = 0, gear = 0, nod = 0, push = 0, pop = 0, yell = 0, last = 0, t = 0;
let slow = 0, climb = 0, fall = 0, act = null, actFor = 0, bored = 0, capped = 0, saidAt = -9, top = 0, was = '', fresh = 0, off = 0, clock = 0, reading = 0; const used = new Set(), R = globalThis.RiderLines;
try { on = localStorage.getItem('engine-lab-rider') === '1'; } catch {}
const speak = (words, secs) => { if (say.textContent !== words) say.textContent = words; say.classList.add('in'); talk = secs; };
const go = i => { if (i === mood) return; mood = i; if (i === LAST) brave = true; speak(MOODS[i].say, i === LAST ? 3 : 2.4); };
const steps = () => brave ? BRAVE : MOODS.map((_, i) => i);
const more = () => { quiet = 0; pop = 1; if (mood === LAST) { yell = 1; speak(MOODS[LAST].say, 3); return; } go(steps().find(i => i > mood)); };
const less = () => { const s = steps().filter(i => i < mood); if (s.length) go(s[s.length - 1]); };
// standing still: pick a remark that fits this car and what is bolted to it. No line comes back until its group has been used up
const about = () => { const S = L.S, E = L.E, c = Famous[S.car], id = E.id, plane = /^(merlin|griffon|h24|x24|w12n|w3|r\d+|gnome|jumo)$/.test(id), n = E.kind === 'wankel' || plane ? 0 : E.live.length; return { car: S.car, make: c && c.make, eng: id, n, crank: S.crank, flat: /^f\d/.test(id), rotor: E.kind === 'wankel', plane, odd: /^(h16|u16|x8|duke|bristol|deltic|a57|sq4|w8)$/.test(id), diesel: S.fuel === 'diesel', none: S.air === 'none', sc: ['sc', 'twincharge'].includes(S.air), turbo: !['none', 'sc'].includes(S.air), flutter: ['fast', 'flutter', 'chop'].includes(S.bov), turbos: ['quad', 'quadseq'].includes(S.air) ? 4 : 1, boost: S.air === 'none' ? 0 : S.bar / 10, stage: S.stage, loud: ['straight', 'stubs'].includes(S.sil), quiet: S.sil === 'stock', bangs: S.over === 'bangs' && S.fuel !== 'diesel', hybrid: S.hybrid !== 'none', nos: S.nos !== 'off', cold: S.temp !== 'warm' && L.st.temp < .5, drag: S.box === 'multi', hp: L.hp() }; };
const draw = list => { let left = list.filter(x => !used.has(x)); if (!left.length) { list.forEach(x => used.delete(x)); left = list.filter(x => x !== was); if (!left.length) left = list; } const x = left[Math.floor(Math.random() * left.length)]; used.add(x); return was = x; };
const remark = list => { const [f, words] = draw(list).split('|'); act = f; actFor = Math.max(3.2, 1.6 + words.length * .055); speak(words, actFor); saidAt = clock; reading = actFor; bored = 0; };
const pick = () => { const c = about(), mine = [...(R.CAR[c.car] || []), ...(R.MAKE[c.make] || [])], fits = R.SETUP.filter(([f]) => f(c)).flatMap(x => x[1]); if (c.make && c.car !== pick.car) { pick.car = c.car; fresh = 2; } if (!c.make) pick.car = ''; // a new car gets its own jokes first
  const any = l => l.some(x => !used.has(x)); if (![mine, fits, R.ANY].some(any)) [mine, fits, R.ANY].flat().forEach(x => used.delete(x)); // everything has been said once, so start again
  const left = [[mine, fresh > 0 ? 9 : .42], [fits, .38], [R.ANY, .2]].filter(([l]) => any(l)); fresh--; let u = Math.random() * left.reduce((s, x) => s + x[1], 0); return (left.find(x => (u -= x[1]) <= 0) || left[0])[0]; };
const parked = () => L.on && !L.st.gear && L.st.v < 1;
// the revs themselves: climb and fall are how fast they are going up or down, from 0 to 1
function follow(dt, x) { clock += dt; slow += (x - slow) * Math.min(1, dt * 3.2); const d = x - slow; climb += (Math.max(0, Math.min(1, d * 3.4 - .1)) - climb) * Math.min(1, dt * 12); fall += (Math.max(0, Math.min(1, -d * 3.4 - .1)) - fall) * Math.min(1, dt * 9); actFor -= dt; if (actFor < 0) act = null; const lift = (L.st.thr || 0) < .15;
  top = Math.max(top, x); const drop = lift && top > .45 && top - x > .22; if (parked()) { if (drop) { top = x; if (clock - saidAt > reading - .3) remark(pick()); /* never before the last one could be read */ else if (!act) { act = 'roll'; actFor = 1; } }
      capped = x > .93 ? capped + dt : 0; if (capped > 1.6 && clock - saidAt > 3) { capped = -4; remark(R.LIMIT); } bored = x > .4 ? 0 : bored + dt; if (bored > 16) { remark(R.IDLE); bored = -14; } }
  else { bored = capped = 0; if (act && L.st.v > 1) { act = null; say.classList.remove('in'); } if (drop) { top = x; off = 1.4; if (clock - saidAt > 5 && mood > 2) { saidAt = clock; const list = mood > 8 ? AWW : PHEW; speak(list[Math.floor(Math.random() * list.length)], 2.2); } } }
  if (climb > .3 && !lift) top = Math.max(top, x); off -= dt; }
// a rev is a climb of about a third of the rev range. A long time near the limit counts as well
function feel(dt) { const st = L.st, run = L.on && st.rpm > 0, x = run ? st.rpm / L.redline() : 0;
  follow(dt, x); if (parked()) { quiet = held = 0; ready = true; low = x; } else if (ready) { low = Math.min(low, x); if (x - low > .32 && x > .45) { ready = false; high = x; more(); } } else { high = Math.max(high, x); if (high - x > .14) { ready = true; low = x; } } // one step for each rev: the revs must drop before the next one counts
  if (!parked()) held = x > .85 ? held + dt : 0; if (held > 3) { held = 0; more(); }
  if (!parked()) quiet = x > .4 ? 0 : quiet + dt; if (quiet > 9) { quiet = 4; less(); }
  if (run && st.gear !== gear) { if (st.gear > 0) nod = 1; gear = st.gear; }
  push += ((run ? (st.thr || 0) * Math.min(1, .25 + x) : 0) - push) * Math.min(1, dt * 7); nod *= Math.exp(-dt * 7); pop *= Math.exp(-dt * 6); yell *= Math.exp(-dt * .9);
  return x; }
function frame(ms) { requestAnimationFrame(frame); if (!on || L.tab !== 'drive' || document.hidden) { last = ms; return; } const dt = Math.min(.05, (ms - last) / 1000); last = ms; t += dt; const x = feel(dt), p = parked(), to = p ? FACE[act || 'rest'] : MOODS[mood], k = 1 - Math.exp(-dt * (6.5 + 7 * Math.max(climb, fall)));
  // revs going up pull the face open, revs going down let it go again
  const u = p ? Math.min(1, climb * 1.3) * (act && L.st.thr < .15 ? .2 : 1) : climb * (mood === LAST ? .2 : .55), d = p ? 0 : Math.max(fall * .8, off > 0 ? .85 : 0), low2 = mood > 8 ? FACE.aww : mood > 2 ? FACE.phew : FACE.rest;
  for (const n of KEYS) { let v = to[n] + (FACE.up[n] - to[n]) * (!p && 'rgb'.includes(n) ? 0 : u); if (!'rgb'.includes(n)) v += (low2[n] - v) * d; now[n] += (v - now[n]) * k; } talk -= dt; if (talk < 0) say.classList.remove('in'); paint(x); }
function paint(x) { const w = cv.clientWidth || 104, d = Math.min(3, devicePixelRatio || 1); if (cv.width !== Math.round(w * d)) cv.width = cv.height = Math.round(w * d);
  const c = cv.getContext('2d'), f = now, S = Math.sin, still = calm.matches, q = still ? 0 : (f.shake * .5 + .5) * x * x, blink = Math.max(0, 1 - Math.abs((t % 3.7) - .1) / .09), shout = mood === LAST ? (still ? .5 : .5 + .5 * S(t * 17)) * Math.min(1, yell + x) : 0;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); const R = cv.width * .335 * (1 + .1 * pop + .03 * shout + (still ? 0 : .07 * climb - .05 * fall)); c.translate(cv.width / 2 + S(t * 61) * q * R * .06, cv.height * .55 + (S(t * 47) * q * .06 + nod * .12 + (still ? 0 : .1 * fall - .08 * climb)) * R); c.rotate((S(t * 2.1) * .03 + S(t * 38) * q * .05 + (still ? 0 : push * .13))); c.scale(R, R); c.lineCap = c.lineJoin = 'round';
  const ink = '#3b2410', ell = (px, py, rx, ry) => { c.beginPath(); c.ellipse(px, py, Math.max(.001, rx), Math.max(.001, ry), 0, 0, 7); }, A = (a, g) => { if (a < .02) return; c.save(); c.globalAlpha = Math.min(1, a); g(); c.restore(); }, half = v => Math.min(1, Math.abs(v - .5) * 2.6 + .06), flat = (x0, y0, k, g) => { c.save(); c.translate(x0, y0); c.scale(1, k); c.translate(-x0, -y0); g(); c.restore(); }, tone = (m, warm = 0) => `rgb(${[f.r * (1 + warm * .12), f.g, f.b * (1 - warm * .3)].map(v => Math.max(0, Math.min(255, Math.round(v * m)))).join()})`;
  // horns and the burst sit behind the head
  if (f.horn > .02) for (const s of [-1, 1]) { c.fillStyle = tone(.72); c.beginPath(); c.moveTo(s * .42, -.78); c.quadraticCurveTo(s * .62, -.98, s * (.72 + .08 * f.horn), -.8 - .62 * f.horn); c.quadraticCurveTo(s * 1.02, -.9, s * .8, -.5); c.fill(); }
  if (f.blow > .06) A(1, () => { const u = still ? 1 : 1 + .06 * S(t * 23); for (const [n, r1, r2, col] of [[11, .92, .5, '#ff7a1a'], [9, .66, .36, '#ffd21f'], [7, .38, .2, '#fff6cf']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= n; i++) { const a = Math.PI * (1.08 + .84 * i / n), b = a + Math.PI * .42 / n, r = r1 * u * f.blow * (i % 2 ? .86 : 1); c.lineTo(Math.cos(a) * r, -.62 + S(a) * r); if (i < n) c.lineTo(Math.cos(b) * (r1 + r2) / 2 * f.blow, -.62 + S(b) * (r1 + r2) / 2 * f.blow); } c.fill(); } });
  const g = c.createRadialGradient(-.28, -.42, .05, 0, 0, 1.08); g.addColorStop(0, tone(1.16)); g.addColorStop(.6, tone(1)); g.addColorStop(1, tone(.86, 1)); c.fillStyle = g; c.beginPath(); // the top of the head opens when the mind is blown
  const cut = .62 * f.blow; if (cut > .02) { const a = Math.asin(Math.min(1, .62 + (1 - f.blow) * .38)); c.arc(0, 0, 1, -a, Math.PI + a); const y = -S(a), X = Math.cos(a); for (let i = 1; i < 8; i++) c.lineTo(-X + 2 * X * i / 8, y + (i % 2 ? .12 : -.02) * f.blow); c.closePath(); } else c.arc(0, 0, 1, 0, 7); c.fill();
  A(f.blush * .55, () => { c.fillStyle = '#ff4a3d'; for (const s of [-1, 1]) { ell(s * .6, .26, .2, .13); c.fill(); } });
  // eyes: dot, wide white eye, or a happy arc
  for (const s of [-1, 1]) { const ex = s * .35, ey = -.16 - .03 * f.white, wide = f.eye * (1 + .12 * x), shut = Math.max(blink * (1 - f.arc), f.lid);
    const open = half(f.arc), wh = Math.min(1, f.white * 1.15); if (f.arc < .5 && wh > .35) flat(ex, ey, open, () => { c.fillStyle = '#fff'; ell(ex, ey, .2 * wide * wh, .22 * wide * wh * (1 - blink * .9)); c.fill(); });
    if (f.arc < .5) flat(ex, ey, open, () => { const m = 1 - .32 * f.white; c.fillStyle = ink; const jx = still ? 0 : S(t * 9 + s) * .015 * q; ell(ex + jx + f.gx, ey + f.gy, .105 * wide * m * (1 + .2 * f.gloss), .155 * wide * m * Math.max(.1, 1 - shut * .9) * (1 + .05 * f.gloss)); c.fill(); if (shut < .7) { c.fillStyle = '#fff'; ell(ex + f.gx - .035, ey + f.gy - .055 * wide, .03 + .018 * f.gloss, .035 + .018 * f.gloss); c.fill(); A(f.gloss, () => { ell(ex + .04, ey + .06, .025, .025); c.fill(); }); } });
    if (f.arc >= .5) flat(ex, ey, open, () => { c.strokeStyle = ink; c.lineWidth = .085; c.beginPath(); c.moveTo(ex - s * -.15, ey - .13); c.lineTo(ex - s * .12, ey); c.lineTo(ex - s * -.15, ey + .13); c.stroke(); });
    A(f.brow > .3 ? 1 : 0, () => { const up = s < 0 ? f.bl : f.br, tilt = (s < 0 ? f.tl : f.tr) * s, y = -.46 - up; c.strokeStyle = f.horn > .5 ? '#2c0f45' : ink; c.lineWidth = .075; c.beginPath(); c.moveTo(ex - .17, y - tilt * .3); c.quadraticCurveTo(ex, y - .05, ex + .17, y + tilt * .3); c.stroke(); }); }
  // mouth
  const op = Math.min(1.15, f.open + shout * .3), my = f.my, W = f.w, cy = my + f.curve * .2, dy = f.curve * .13;
  const kind = f.box > .5 && f.box >= f.round ? 'box' : f.round > .5 ? 'round' : 'line', top = Math.max(f.box, f.round), k = kind === 'line' ? half(top) : half(kind === 'box' ? f.box : f.round);
  if (kind === 'line') flat(0, my, k, () => { const m = new Path2D(), lo = cy + op * .56; m.moveTo(-W, my - dy - f.skew); m.quadraticCurveTo(0, cy + (op > .05 ? -.02 : .12) * f.curve, W, my - dy + f.skew);
    if (op > .05) { m.bezierCurveTo(W * 1.02, my + (lo - my) * .7, W * .6, lo, 0, lo); m.bezierCurveTo(-W * .6, lo, -W * 1.02, my + (lo - my) * .7, -W, my - dy - f.skew); m.closePath(); c.fillStyle = '#5a1717'; c.fill(m); c.save(); c.clip(m); c.fillStyle = '#f0605c'; ell(0, lo + .02, W * .62, .17); c.fill(); if (W > .3) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-W, my - dy - .1); c.lineTo(W, my - dy - .1); c.lineTo(W, my - dy + .08); c.quadraticCurveTo(0, cy + .13, -W, my - dy + .08); c.fill(); } c.restore(); }
    c.strokeStyle = ink; c.lineWidth = op > .05 ? .045 : .085; c.stroke(m); });
  if (kind === 'round') flat(0, my, k, () => { c.fillStyle = '#5a1717'; c.strokeStyle = ink; c.lineWidth = .05; ell(0, my, W, .06 + .24 * op); c.fill(); c.stroke(); });
  if (kind === 'box') flat(0, my, k, () => { const h = .19, bw = W, y0 = my - h; c.fillStyle = '#fff'; c.strokeStyle = ink; c.lineWidth = .06; c.beginPath(); c.roundRect(-bw, y0, bw * 2, h * 2, .15); c.fill(); c.stroke(); c.lineWidth = .035; c.beginPath(); c.moveTo(-bw, my); c.lineTo(bw, my); for (let i = -2; i <= 2; i++) { c.moveTo(i * bw / 3, y0); c.lineTo(i * bw / 3, y0 + h * 2); } c.stroke(); });
  if (f.tongue > .3 && kind === 'line') A(1, () => { const l = (f.tongue - .3) / .7 * .34 + (still ? 0 : .04 * S(t * 14)); c.fillStyle = '#ff7f8c'; c.strokeStyle = '#a8323f'; c.lineWidth = .03; c.beginPath(); c.moveTo(-.14, my + .22); c.lineTo(-.14, my + .22 + l * .6); c.arc(0, my + .22 + l * .6, .14, Math.PI, 0, true); c.lineTo(.14, my + .22); c.closePath(); c.fill(); c.stroke(); });
  // sunglasses drop down for a compliment
  if (f.shade > .04) A(1, () => { const y = -.17 - 1.15 * (1 - Math.min(1, f.shade)); c.fillStyle = '#15161a'; c.strokeStyle = '#15161a'; c.lineWidth = .07; c.beginPath(); c.moveTo(-.93, y - .1); c.lineTo(.93, y - .1); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * .37 - .27, y - .15, .54, .34, [.05, .05, .16, .16]); c.fill(); c.save(); c.globalAlpha *= .4; c.strokeStyle = '#fff'; c.lineWidth = .05; c.beginPath(); c.moveTo(s * .37 - .13, y + .09); c.lineTo(s * .37 + .01, y - .07); c.stroke(); c.restore(); } });
  // tears and sweat run down and start again
  const drop = (px, py, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(px, py - s * 1.7); c.quadraticCurveTo(px + s * 1.2, py - s * .2, px + s * .85, py + s * .3); c.arc(px, py + s * .3, s * .85, 0, Math.PI); c.quadraticCurveTo(px - s * 1.2, py - s * .2, px, py - s * 1.7); c.fill(); };
  A(f.tear > .3 ? 1 : 0, () => { const p = still ? .5 : (t * .7) % 1; c.globalAlpha *= Math.min(1, (1 - p) * 4); drop(.44, .08 + p * .6, .1, '#3fa9f5'); });
  A(f.sweat > .3 ? 1 : 0, () => { for (const [px, o] of [[-.78, 0], [.82, .5]]) { const p = still ? .4 : (t * .55 + o) % 1; c.save(); c.globalAlpha *= Math.min(1, (1 - p) * 4); drop(px, -.42 + p * .6, .095, '#6cc3ff'); c.restore(); } });
}
const set = v => { on = v; box.hidden = !v; btn.setAttribute('aria-pressed', v); try { localStorage.setItem('engine-lab-rider', v ? '1' : '0'); } catch {} };
btn.onclick = () => { set(!on); if (!on) return; mood = 0; brave = false; now = { ...MOODS[0] }; low = high = quiet = held = 0; ready = true; L.show('drive'); pop = 1; speak(MOODS[0].say, 3); };
set(on); if (on) speak(MOODS[0].say, 3); requestAnimationFrame(frame);
L.rider = { info: () => ({ act, climb, fall, off, words: say.textContent, parked: parked() }), look(n) { on = false; Object.assign(now, FACE[n]); mood = 0; paint(0); }, pools: () => { const c = about(); return R.SETUP.filter(([f]) => f(c)).flatMap(x => x[1]); }, mood: () => mood, brave: () => brave, feel, more, peek(i, x = 0) { on = false; Object.assign(now, MOODS[i]); mood = i; paint(x); }, mix(a, b, u) { on = false; const p = FACE[a] || MOODS[a], q = FACE[b] || MOODS[b]; for (const n of KEYS) now[n] = p[n] * (1 - u) + q[n] * u; mood = 0; paint(0); } };
})();
