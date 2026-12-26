// Sliders that are hard to knock by accident. A finger that scrolls the page never moves one: only a sideways slide does.
// A slide starts from where the setting is now, and each step is about 5 percent. The minus and plus buttons move one step.
{
const STEP = { bar2: 2, limRate: 2, flut: 1, limDrop: 50 }, step = x => +x.dataset.step || STEP[x.id] || 5;
const put = (x, v) => { v = Math.max(+x.min, Math.min(+x.max, v)); if (v === +x.value) return; x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); };
const nudge = (x, d) => { const s = step(x), v = +x.value; put(x, d > 0 ? (Math.floor(v / s + 1e-6) + 1) * s : (Math.ceil(v / s - 1e-6) - 1) * s); };
document.querySelectorAll('input[type=range]').forEach(x => {
  const w = document.createElement('div'); w.className = 'rng'; x.replaceWith(w); w.innerHTML = '<button type="button" data-n="-1" tabindex="-1" aria-hidden="true">−</button><span class="rail"></span><button type="button" data-n="1" tabindex="-1" aria-hidden="true">+</button>'; const rail = w.children[1]; rail.append(x);
  let t = 0; const stop = () => { clearInterval(t); t = 0; };
  w.querySelectorAll('button').forEach(b => { b.onclick = e => { e.preventDefault(); nudge(x, +b.dataset.n); }; });
  let g = null; rail.addEventListener('pointerdown', e => { if (g || x.disabled) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, v: +x.value, on: false }; });
  rail.addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x;
    if (!g.on) { if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * Math.abs(e.clientY - g.y)) return; g.on = true; g.x = e.clientX; try { rail.setPointerCapture(g.id); } catch {} rail.classList.add('grab'); return; }
    const s = step(x), px = Math.max(8, (rail.clientWidth - 34) * s / (x.max - x.min)), n = Math.round(dx / px); put(x, n ? Math.round((g.v + n * s) / s) * s : g.v); });
  const end = e => { if (g && e.pointerId === g.id) { g = null; rail.classList.remove('grab'); } }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) rail.addEventListener(k, end);
  x.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); nudge(x, d); } });
});
}
