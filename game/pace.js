// Keeps the menus quick. The 3D car behind the menu is a lot of work for a phone, so this decides how often and how sharp it is drawn.
// Pace.make(canvas) gives { due(now), ratio }. Pace.merge(group) joins small still pieces, so the phone draws a few big ones instead of hundreds.
(function (G) {
const KEY = 'car-app-pace', STEPS = [2, 1.5, 1.2, 1], DAY = 864e5;
const saved = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.at < DAY && STEPS[v.n] ? v.n : 0; } catch { return 0; } };
function make(canvas) {
  let n = saved(), seen = true, busy = -1e9, held = false, touched = -1e9, last = -1e9, before = 0, took = 16, count = 0;
  if ('IntersectionObserver' in G) new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; }).observe(canvas);
  // a tap or a scroll on the menu goes first: the car is drawn less often for a moment
  const menu = e => { if (e.target !== canvas) busy = performance.now(); }; for (const k of ['click', 'scroll', 'toggle', 'touchmove']) addEventListener(k, menu, { capture: true, passive: true });
  canvas.addEventListener('pointerdown', () => { held = true; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (held) touched = performance.now(); held = false; }, true);
  return {
    // true = draw now. A finger on the car gets every frame, a quiet menu 30 a second, a busy menu 12
    due(now) {
      const gap = now - before; before = now; if (!seen) { count = 0; return false; }
      if (gap < 400) { took += (Math.min(gap, 120) - took) * .12; if (++count > 25 && took > 27 && n < STEPS.length - 1) { n++; count = 0; took = 16; try { localStorage.setItem(KEY, JSON.stringify({ n, at: Date.now() })); } catch {} } } else count = 0;
      const wait = held || now - touched < 900 ? 0 : now - busy < 380 ? 80 : 30; if (now - last < wait - 2) return false; last = now; return true;
    },
    get ratio() { return Math.min(devicePixelRatio || 1, STEPS[n]); }, get level() { return n; }
  };
}
// pieces that move by themselves have userData.move. The rest may be joined when they have the same paint
function merge(root) {
  const T = G.THREE, sets = new Map(), inv = new T.Matrix4(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  const walk = o => { if (o !== root && (o.userData.move || !o.visible)) return; for (const c of o.children) walk(c); if (!o.isMesh || o === root || o.isInstancedMesh || o.children.length || Array.isArray(o.material)) return;
    const g = o.geometry, m = o.material, A = g.attributes, N = (g.index || A.position).count; if (N > 1200 || Object.keys(A).some(k => !['position', 'normal', 'uv'].includes(k)) || !A.normal || !A.uv || m.transparent || m.vertexColors || Object.hasOwn(m, 'onBeforeCompile')) return;
    const key = [m.type, m.color?.getHex(), m.map?.uuid, m.emissive?.getHex(), m.emissiveIntensity, m.emissiveMap?.uuid, m.side, m.fog, m.toneMapped, m.gradientMap?.uuid, m.depthWrite, m.polygonOffset, m.roughness, m.metalness, o.renderOrder, o.layers.mask].join(); (sets.get(key) || sets.set(key, []).get(key)).push(o); };
  walk(root); let joined = 0;
  for (const l of sets.values()) { if (l.length < 2) continue; const P = [], N = [], U = [], I = [], v = new T.Vector3(), M = new T.Matrix4(), nm = new T.Matrix3();
    for (const o of l) { const g = o.geometry, A = g.attributes, base = P.length / 3; M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M); const neg = M.determinant() < 0;
      for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(A.uv.getX(i), A.uv.getY(i)); }
      const n = g.index ? g.index.count : A.position.count, at = i => base + (g.index ? g.index.getX(i) : i); for (let i = 0; i < n; i += 3) neg ? I.push(at(i), at(i + 2), at(i + 1)) : I.push(at(i), at(i + 1), at(i + 2)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new T.Mesh(g, l[0].material); m.renderOrder = l[0].renderOrder; m.layers.mask = l[0].layers.mask; root.add(m); for (const o of l) o.removeFromParent(); joined += l.length; }
  return joined;
}
G.Pace = { make, merge, STEPS };
})(globalThis);
