// The drawing style: comic (ink lines and flat colour) or real. Runs first, so the page never shows the wrong one
{ const K = 'engine-lab-look', H = document.documentElement; let v = 'comic'; try { v = localStorage.getItem(K) === 'real' ? 'real' : 'comic'; } catch {} H.dataset.look = v;
  // the 3D engine is made for one style, so changing it loads the page again. The build is saved first
  globalThis.Look = { get: () => v, set(n) { if (n === v) return; try { localStorage.setItem(K, n); } catch { return; } Lab.save(); location.reload(); } };
  addEventListener('DOMContentLoaded', () => { const b = document.getElementById('looks'); if (!b) return; const at = [...b.children]; at.forEach(x => x.setAttribute('aria-pressed', x.dataset.look === v)); b.onclick = e => { const x = e.target.closest('button'); if (x) Look.set(x.dataset.look); }; }); }
