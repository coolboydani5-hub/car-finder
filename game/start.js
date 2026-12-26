// Two sounds that both games share with the Engine lab: the starting clip of the engine, and the effects of the Sound studio.
// The clips are the Engine lab's own files (engine-lab/start/). dsp.js plays them and fades to the engine. No clip = the engine starts at once.
(G => {
'use strict';
const HOME = '../engine-lab/start/', KEY = 'car-app-race-fx', PLANES = /^(merlin|griffon|h24|x24|w12n|w3|u16|r\d+|gnome|jumo)$/, BIKES = /^(i1|i2|v2|v4|f2|sq4|rg|tt)$/;
// which clip suits an engine: the same rule as startAs() in the Engine lab
function clip(id, c) {
  if (!c || c.hybrid === 'full') return ''; const n = c.fires.length;
  return c.kind === 'wankel' ? 'rotary' : PLANES.test(id) ? 'plane' : c.diesel ? (c.litres > 5.5 ? 'truck' : 'diesel') : (BIKES.test(id) && c.litres < 1.9) || c.litres < .9 ? 'motorbike'
    : n >= 12 ? 'v12' : n === 10 ? 'v10' : n >= 8 ? 'v8' : /^f[46]$/.test(id) ? 'boxer' : /^(v6|vr6)$/.test(id) ? 'v6' : /^(i5|i6|vr5)$/.test(id) ? 'straight-six' : 'petrol';
}
const files = {}, ready = {};
const file = n => files[n] ||= fetch(HOME + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete files[n]; return null; });
const unpack = (ctx, n) => ready[n] ||= file(n).then(b => b && ctx.decodeAudioData(b.slice(0))).then(a => { if (!a) throw 0; const l = a.getChannelData(0).slice(); return { l, r: a.numberOfChannels > 1 ? a.getChannelData(1).slice() : l, rate: a.sampleRate }; }).catch(() => { delete ready[n]; return null; });
// gives the clip to the engine model. It waits a short time at most, so a slow connection never holds up a race
async function load(ctx, n, send, most = 700) { if (!n) return false; const d = await Promise.race([unpack(ctx, n), new Promise(r => setTimeout(r, most, null))]); if (d) send({ clips: { [n]: d } }); return !!d; }
// the effects make the phone work harder, so they have their own switch
const NONE = { exp: [], echo: [], delay: [], ess: [], kind: 'brown', noise: 0 }; let on = true; try { on = localStorage.getItem(KEY) !== 'false'; } catch {}
let out = null; const push = () => { if (out && G.Eq && Eq.effects) out({ studio: on ? Eq.effects() : NONE }); };
G.StartSound = { clip, load, early: n => { if (n) file(n); }, wire(ctx, to, send) { out = send; return G.Eq ? Eq.wire(ctx, to, push) : to; }, push, get fx() { return on; }, set fx(v) { on = !!v; try { localStorage.setItem(KEY, on); } catch {} push(); } };
const box = document.getElementById('fx'); if (box) { box.checked = on; box.onchange = () => { G.StartSound.fx = box.checked; }; }
})(globalThis);
