// The labelled 3D parts. Every model is drawn here from simple shapes; no outside models are used.
// Each builder returns { parts: {id: group}, pins: {id: [x, y, z]}, apart: {id: [x, y, z]}, view: [turn, tilt], step(time, dt, state) }.
const Models = (() => {
  const T = THREE, PI = Math.PI, TAU = PI * 2, D = { side: T.DoubleSide };
  // two drawing styles: comic (flat colour in three steps, a hard glint and ink lines) or real
  const COMIC = document.documentElement.dataset.look === 'comic';
  let ramp = null; if (COMIC) { ramp = new T.DataTexture(new Uint8Array([105, 178, 255]), 3, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true; }
  class Flat extends T.MeshToonMaterial {
    constructor(o) { super(o); if (o) this.gradientMap = ramp; if (this.userData.glint === undefined) this.userData.glint = .4; }
    onBeforeCompile(q) { const g = this.userData.glint; q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `vec3 vv = normalize(vViewPosition); float gl = dot(normal, normalize(vv + vec3(-.35, .75, .55))); outgoingLight = mix(outgoingLight, vec3(1.), step(.965, gl) * ${g.toFixed(2)}); ${g > .6 ? 'float bd = normal.y; outgoingLight *= 1. - .42 * step(-.34, bd) * step(bd, -.12);' : ''}\n#include <opaque_fragment>`); }
    customProgramCacheKey() { return 'flat' + this.userData.glint; }
  }
  const pop = c => { const k = new T.Color(c), h = k.getHSL({}); return h.s < .15 ? k.setHSL(.61, h.l > .95 ? h.s : .17, Math.min(1, h.l + .03)) : k.setHSL(h.h, Math.min(1, h.s * 1.25), h.l); };
  const std = ({ metalness = 0, roughness = 1, color = 0xffffff, ...o }) => COMIC ? new Flat({ color: pop(color), userData: { glint: o.transparent ? .5 : roughness > .8 ? 0 : metalness > .75 ? .9 : .4 }, ...o }) : new T.MeshStandardMaterial({ color, metalness, roughness, ...o });
  const mat = (color, metalness, roughness, more = {}) => std({ color, metalness, roughness, ...more });
  const M = {
    steel: mat(0xd6dade, 1, .27, D), alu: mat(0xc0c4ca, .85, .42, D), cast: mat(0x9298a1, .7, .6, D), iron: mat(0x55585e, .75, .55, D),
    dark: mat(0x1b1c1f, .3, .6, D), red: mat(0xc0201c, .25, .45, D), brass: mat(0xd0a245, 1, .3, D), copper: mat(0xc7774a, 1, .3, D),
    white: mat(0xf4f3ee, 0, .28), rubber: mat(0x1d1e20, 0, .9, D), hot: mat(0x7a4a34, .7, .55, D), lining: mat(0x7d5b41, .05, .95), yellow: mat(0xf2b705, .2, .45, D), green: mat(0x2f8f5b, .1, .6, D)
  };
  if (COMIC) { const C = { steel: [0xe3e9f2, 1], alu: [0xc9d2df, 1], cast: [0x9aa7bb, .35], iron: [0x4d5870, .3], dark: [0x20232d, .3], red: [0xe8202c, .5], brass: [0xf2b632, .8], copper: [0xe08a4f, .8], white: [0xffffff, .3], rubber: [0x262a35, 0], hot: [0xb9704a, .4], lining: [0xb07a4e, 0], yellow: [0xffd21f, .4], green: [0x27a35f, .4] }; for (const n in C) { M[n].color.setHex(C[n][0]); M[n].userData.glint = C[n][1]; } }
  // fine surface textures drawn in code: rough casting, brushed metal and rubber grain
  const grain = (kind, n = 128) => {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, row = Array.from({ length: n }, rnd), a = Array.from({ length: n * n }, rnd);
    const at = (i, j) => a[((j + n) % n) * n + (i + n) % n];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const soft = (at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1)) / 4, v = kind === 'brush' ? .78 * row[j] + .22 * at(i, j) : kind === 'cast' ? soft * .7 + .3 * at(i >> 1, j >> 1) : at(i, j) * .6 + .2, k = (j * n + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255 * v; d.data[k + 3] = 255; }
    x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(kind === 'brush' ? 1 : 3, kind === 'brush' ? 2 : 3); t.anisotropy = 4; return t;
  };
  if (!COMIC) { const cast = grain('cast'), brush = grain('brush'), rub = grain('rubber'), put = (m, map, bump, rough) => { m.bumpMap = map; m.bumpScale = bump; if (rough) { m.roughnessMap = map; m.roughness = Math.min(1, m.roughness * 1.7); } };
    put(M.cast, cast, 1.1); put(M.iron, cast, 1.3); put(M.hot, cast, 1.2); put(M.alu, brush, .35, true); put(M.steel, brush, .22, true); put(M.rubber, rub, .8); put(M.lining, cast, 1.6); }
  const v2 = list => list.map(p => new T.Vector2(...p));
  const mesh = (group, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); group.add(o); return o; };
  const rod = (group, m, axis, r, len, x = 0, y = 0, z = 0, sides = 40, r2 = r) => { const o = mesh(group, new T.CylinderGeometry(r2, r, len, sides), m, x, y, z); if (axis === 'x') o.rotation.z = -PI / 2; if (axis === 'z') o.rotation.x = PI / 2; return o; };
  const box = (group, m, w, h, d, x = 0, y = 0, z = 0) => mesh(group, new T.BoxGeometry(w, h, d), m, x, y, z);
  const turned = (group, m, axis, pts, n = 56, from = 0, sweep = TAU) => { const o = mesh(group, new T.LatheGeometry(v2(pts), n, from, sweep), m); if (axis === 'x') o.rotation.z = -PI / 2; if (axis === 'z') o.rotation.x = PI / 2; return o; };
  const slab = (group, m, shape, depth, z = 0, bevel = .02) => mesh(group, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 40 }), m, 0, 0, z);
  const pipe = (group, m, pts, r) => mesh(group, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, r, 16), m);
  const coil = (r, wire, turns, h) => { class C extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * turns * TAU; return o.set(r * Math.cos(a), h * t, r * Math.sin(a)); } } return new T.TubeGeometry(new C(), turns * 28, wire, 10); };
  const ring = (r0, r1, a0 = 0, a1 = TAU) => { const s = new T.Shape(); if (a1 - a0 >= TAU) { s.absarc(0, 0, r1, 0, TAU); const h = new T.Path(); h.absarc(0, 0, r0, 0, TAU); s.holes.push(h); } else { s.absarc(0, 0, r1, a0, a1); s.absarc(0, 0, r0, a1, a0, true); s.closePath(); } return s; };
  // a ring of hexagon bolt heads, facing along an axis
  const bolts = (g, axis, n, R, size, x = 0, y = 0, z = 0, from = 0) => { for (let i = 0; i < n; i++) { const a = from + i / n * TAU, u = R * Math.cos(a), w = R * Math.sin(a), p = axis === 'x' ? [x, y + u, z + w] : axis === 'y' ? [x + u, y, z + w] : [x + u, y + w, z]; rod(g, M.steel, axis, size, size * 1.1, ...p, 6); rod(g, M.dark, axis, size * .45, size * 1.16, ...p, 6); } };
  const bolt = (g, axis, size, x, y, z) => { rod(g, M.steel, axis, size * 1.5, size * .4, x, y, z, 20); rod(g, M.steel, axis, size, size * 1.4, x, y, z, 6); };
  const clip = (g, axis, r, x, y, z) => { rod(g, M.steel, axis, r, .06, x, y, z, 28); };
  const parts = ids => Object.fromEntries(ids.map(id => [id, new T.Group()]));

  function cylinder() {
    const P = parts(['plug', 'inlet', 'exhaust', 'piston', 'rod', 'crank', 'bore']), R = .6, L = 1.9, top = 2.97;
    // block and head, cut in half; the cut faces are red
    const half = mesh(P.bore, new T.CylinderGeometry(.8, .8, 1.9, 48, 1, true, PI / 2, PI), M.alu, 0, 2.02, 0);
    half.material = mat(0xd3d7dc, .8, .3, D);
    [-1, 1].forEach(s => { box(P.bore, M.cast, .42, 1.86, .95, s * 1.02, 2.03, -.5); box(P.bore, M.red, .42, 1.86, .03, s * 1.02, 2.03, -.012); for (let i = 0; i < 3; i++) box(P.bore, M.dark, .16, .34, .02, s * 1.04, 1.5 + i * .52, .008); });
    box(P.bore, M.cast, 2.46, 1.06, .9, 0, 3.5, -.52); box(P.bore, M.red, 2.46, 1.06, .03, 0, 3.5, -.06);
    const well = new T.Shape(); well.absarc(0, 0, 1.24, PI * 1.02, PI * 1.98); well.absarc(0, 0, 1.12, PI * 1.98, PI * 1.02, true); slab(P.bore, M.cast, well, .9, -.95).position.y = .35;
    const gas = mesh(new T.Group(), new T.CylinderGeometry(.77, .77, 1, 40), new T.MeshBasicMaterial({ color: 0x5aa9ff, transparent: true, opacity: .4, depthWrite: false }));
    P.bore.add(gas); gas.userData.keep = true;
    const valve = (g, s, m) => {
      const move = new T.Group(); g.add(move); move.position.x = s * .46;
      turned(move, m, 'y', [[0, 2.98], [.32, 2.98], [.33, 3.03], [.1, 3.2], [.055, 3.35], [.055, 4.42], [0, 4.42]], 32);
      mesh(g, coil(.15, .025, 4, .3), M.steel, s * .46, 4.05, 0);
      pipe(g, m === M.steel ? M.alu : M.hot, [[s * .52, 3.12, -.2], [s * .75, 3.4, -.2], [s * 1.25, 3.5, -.2], [s * 1.75, 3.55, -.2]], .2);
      const cam = new T.Shape(); cam.absarc(0, 0, .2, .35, PI - .35); cam.quadraticCurveTo(-.17, -.2, -.07, -.38); cam.quadraticCurveTo(0, -.44, .07, -.38); cam.quadraticCurveTo(.17, -.2, .188, .069);
      const lobe = new T.Group(); lobe.position.set(s * .5, 4.68, 0); g.add(lobe); slab(lobe, M.steel, cam, .2, -.1); rod(lobe, M.steel, 'z', .1, 1, 0, 0, -.3);
      return { move, lobe };
    };
    const inn = valve(P.inlet, -1, M.steel), out = valve(P.exhaust, 1, mat(0xb98a6a, .9, .35));
    turned(P.plug, M.steel, 'y', [[0, 3], [.06, 3], [.09, 3.05], [.09, 3.5], [.13, 3.52], [.13, 3.72], [.08, 3.76]], 24); turned(P.plug, M.white, 'y', [[.07, 3.76], [.065, 4.4], [.04, 4.42], [.04, 4.52], [0, 4.52]], 24);
    const spark = mesh(P.plug, new T.SphereGeometry(.13, 16, 12), new T.MeshBasicMaterial({ color: 0xfff3b0, transparent: true }), 0, 2.93, 0); spark.userData.keep = true;
    turned(P.piston, M.steel, 'y', [[0, .36], [.74, .36], [.77, .33], [.77, .27], [.73, .26], [.73, .22], [.77, .21], [.77, .15], [.73, .14], [.73, .1], [.77, .09], [.77, -.3], [.7, -.34], [.7, -.1], [0, -.05]], 48); rod(P.piston, M.dark, 'z', .15, 1.56, 0, -.02, 0);
    box(P.rod, M.cast, .2, L - .4, .16, 0, L / 2, 0); box(P.rod, M.dark, .08, L - .75, .18, 0, L / 2, 0); slab(P.rod, M.alu, ring(.19, .33), .22, -.11); slab(P.rod, M.alu, ring(.13, .24), .22, -.11).position.y = L;
    rod(P.crank, M.steel, 'z', .24, 1, 0, 0, -.8); const web = new T.Shape(); web.absarc(0, R, .27, 0, PI); web.lineTo(-.34, 0); web.absarc(0, -.05, .82, PI + .25, TAU - .25); web.lineTo(.27, R); slab(P.crank, M.iron, web, .16, -.38); rod(P.crank, M.steel, 'z', .185, .56, 0, R, 0); rod(P.crank, M.steel, 'z', .24, .1, 0, R, .2);
    rod(P.crank, M.iron, 'z', 1.02, .16, 0, 0, -1.2, 64);
    const names = [['Suck', 'Air and fuel come in'], ['Squeeze', 'The piston squeezes them'], ['Bang', 'The spark lights the fuel'], ['Blow', 'Burnt gas goes out']], tint = [0x5aa9ff, 0x8f7dff, 0xff7a1a, 0x8a8a8a];
    let a = 40;
    return {
      parts: P, view: [.38, .12], speed: 95,
      pins: { plug: [0, 4.35, .1], inlet: [-.46, 4.1, .15], exhaust: [.46, 4.1, .15], piston: [.4, .1, .72], rod: [0, L * .5, .1], crank: [0, -.45, -.2], bore: [-.95, 2.3, .02] },
      step(t, dt, s) {
        a = (s.at ?? a + dt * 95) % 720; s.at = undefined; const r = a * PI / 180, x = R * Math.sin(r), y = R * Math.cos(r), h = y + Math.sqrt(L * L - x * x), k = Math.floor(a / 180);
        P.piston.position.y = h; P.rod.position.set(x, y, 0); P.rod.rotation.z = Math.atan2(x, h - y); P.crank.rotation.z = -r;
        const lift = (c) => { const d = ((a - c + 1080) % 720) - 360; return Math.abs(d) < 110 ? Math.cos(d / 110 * PI / 2) ** 2 * .24 : 0; };
        inn.move.position.y = -lift(90); out.move.position.y = -lift(630); inn.lobe.rotation.z = -(a - 90) / 2 * PI / 180; out.lobe.rotation.z = -(a - 630) / 2 * PI / 180;
        const crown = h + .37, tall = Math.max(.03, top - crown); gas.position.y = crown + tall / 2; gas.scale.y = tall; gas.material.color.setHex(tint[k]); gas.material.opacity = k === 1 ? .3 + .35 * (a - 180) / 180 : k === 2 ? .85 - .5 * (a - 360) / 180 : .35;
        spark.material.opacity = a > 350 && a < 392 ? 1 : 0; s.note = names[k]; s.stage = k;
      }
    };
  }

  function sparkPlug() {
    const P = parts(['terminal', 'insulator', 'shell', 'washer', 'centre', 'earth', 'gap']);
    turned(P.terminal, M.steel, 'y', [[0, 3.55], [.2, 3.55], [.27, 3.48], [.27, 3.3], [.19, 3.22], [.19, 3.12], [.27, 3.05], [.27, 2.92], [0, 2.92]], 32);
    const w = [[.0, 2.92], [.36, 2.92]]; for (let i = 0; i < 5; i++) { const y = 2.8 - i * .2; w.push([.43, y], [.43, y - .07], [.35, y - .1], [.35, y - .13]); } w.push([.42, 1.8], [.46, 1.1], [.46, .3], [.34, .1], [.3, -.9], [.17, -1.5], [.1, -1.54], [0, -1.54]); turned(P.insulator, M.white, 'y', w.reverse(), 48);
    const hex = new T.Shape(); for (let i = 0; i < 6; i++) hex[i ? 'lineTo' : 'moveTo'](.86 * Math.cos(i * PI / 3), .86 * Math.sin(i * PI / 3)); hex.closePath(); const hole = new T.Path(); hole.absarc(0, 0, .5, 0, TAU); hex.holes.push(hole); const h = slab(P.shell, M.steel, hex, .5, 0, .04); h.rotation.x = -PI / 2; h.position.y = .72;
    turned(P.shell, M.steel, 'y', [[.5, 1.4], [.6, 1.34], [.64, 1.25], [.64, .7], [.74, .66], [.74, .36], [.6, .3], [.5, .26]], 48);
    const th = [[.38, -1.42], [.5, -1.42]]; for (let i = 0; i < 15; i++) { const y = -1.38 + i * .1; th.push([.51, y], [.57, y + .05]); } th.push([.51, .14], [.51, .3], [.4, .3]); turned(P.shell, M.alu, 'y', th, 48);
    turned(P.washer, M.copper, 'y', [[.6, .2], [.76, .2], [.8, .26], [.76, .32], [.6, .32], [.6, .2]], 48);
    turned(P.centre, M.copper, 'y', [[0, -1.72], [.075, -1.72], [.085, -1.7], [.085, -1.5], [0, -1.5]], 24);
    const e = pipe(P.earth, M.iron, [[.46, -1.4, 0], [.46, -1.7, 0], [.42, -1.88, 0], [.28, -1.93, 0], [-.08, -1.93, 0]], .075); e.scale.z = 1.7;
    const glow = mesh(P.gap, new T.SphereGeometry(.2, 20, 14), new T.MeshBasicMaterial({ color: 0xffd84a, transparent: true, depthWrite: false }), 0, -1.79, 0), core = mesh(P.gap, new T.SphereGeometry(.07, 12, 10), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }), 0, -1.79, 0); glow.userData.keep = core.userData.keep = true;
    return {
      parts: P, view: [.35, .1], pins: { terminal: [0, 3.35, .2], insulator: [0, 2.2, .4], shell: [0, .95, .75], washer: [.5, .26, .6], centre: [0, -1.62, .08], earth: [.44, -1.75, .1], gap: [0, -1.8, .05] },
      apart: { terminal: [0, 2.1, 0], insulator: [0, 1.5, 0], centre: [0, 1.15, 0], gap: [0, -.6, 0], washer: [0, -.35, 0], shell: [0, -.6, 0], earth: [0, -.6, 0] },
      step(t, dt, s) { const f = t % 1.1, on = f < .3 && !s.open ? (Math.sin(t * 90) > -.3 ? 1 : .35) : 0; glow.material.opacity = on * .75; core.material.opacity = on; glow.scale.setScalar(.8 + on * .5); }
    };
  }

  // a snail-shaped housing: a tube that grows as it goes round
  function volute(R, r0, r1) {
    const n = 80, m = 20, p = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = r0 + (r1 - r0) * i / n, c = R + r * .8; for (let j = 0; j <= m; j++) { const b = j / m * TAU, q = c + r * Math.cos(b); p.push(r * Math.sin(b), q * Math.cos(a), q * Math.sin(a)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function wheel(group, m, n, big, small, len, dir) { // big end sits at x = 0, small end at x = dir * len
    turned(group, m, 'x', dir > 0 ? [[0, 0], [big, 0], [big, .05], [small * .5, len * .55], [small * .32, len], [0, len + .06]] : [[0, -len - .06], [small * .32, -len], [small * .5, -len * .55], [big, -.05], [big, 0], [0, 0]], 48);
    for (let k = 0; k < n; k++) {
      const p = [], ix = [], U = 10, V = 4;
      for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { const u = i / U, w = j / V, hub = small * .32 + (big - small * .32) * (1 - u) ** 2.4, tip = small + (big - small) * (1 - u) ** 4, r = hub + (tip - hub) * w, a = k / n * TAU + u * u * .9 * dir - (1 - u) ** 2 * .35 * dir, x = dir * (.05 + u * len * .95 + (1 - u) * .16 * w); p.push(x, r * Math.cos(a), r * Math.sin(a)); }
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = mesh(group, g, m.clone()); o.material.side = T.DoubleSide;
    }
  }
  function turbo() {
    const P = parts(['cold', 'compressor', 'shaft', 'middle', 'turbine', 'hot']), iron = mat(0x6e5648, .7, .6, D);
    const shell = (g, m, x, dir, r0, r1) => {
      const o = mesh(g, volute(.82, r0, r1), m, x, 0, 0); if (dir < 0) o.scale.z = 1;
      const c = .82 + r1 * .8; const out = rod(g, m, 'z', r1 * .98, 1, x, c, -.5, 32); out.material = m; const lip = rod(g, m, 'z', r1 * 1.2, .12, x, c, -1.02, 32);
      turned(g, m, 'x', (dir > 0 ? [[.98, .1], [.74, .2], [.64, .45], [.64, .8], [.72, .82], [.72, .95], [.58, .95], [.58, .3], [.8, .02]] : [[.98, -.1], [.74, -.2], [.64, -.45], [.64, -.8], [.72, -.82], [.72, -.95], [.58, -.95], [.58, -.3], [.8, -.02]])).position.x = x;
    };
    shell(P.cold, M.alu, -1.05, -1, .2, .38); shell(P.hot, iron, 1.05, 1, .2, .34);
    wheel(P.compressor, mat(0xe4e7ea, .95, .22), 12, .78, .54, .62, -1); P.compressor.children.forEach(o => o.position.x = -.95); rod(P.compressor, M.brass, 'x', .1, .16, -1.68, 0, 0, 6);
    wheel(P.turbine, mat(0xa77a5e, .85, .38), 10, .74, .54, .58, 1); P.turbine.children.forEach(o => o.position.x = .95);
    rod(P.shaft, M.steel, 'x', .1, 1.95); [-.28, .28].forEach(x => rod(P.shaft, M.brass, 'x', .17, .22, x));
    turned(P.middle, M.cast, 'x', [[.8, -.68], [.86, -.62], [.86, -.52], [.5, -.42], [.42, -.2], [.42, .2], [.5, .42], [.8, .52], [.8, .66], [.2, .66]]); box(P.middle, M.cast, .42, .36, .42, 0, .5, 0); rod(P.middle, M.brass, 'y', .12, .22, 0, .76, 0, 6); rod(P.middle, M.cast, 'y', .2, .3, 0, -.5, 0);
    const dots = []; const flow = new T.Group(); P.cold.add(flow); for (let i = 0; i < 22; i++) { const hot = i % 2, o = mesh(hot ? P.hot : P.cold, new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: hot ? 0xffa15a : 0xbfe3ff, transparent: true })); o.userData.keep = true; dots.push({ o, hot, a: i * 2.4, r: .15 + .3 * ((i * 7 % 11) / 11), k: i / 22 }); }
    const spin = [P.compressor, P.turbine, P.shaft];
    return {
      parts: P, wide: true, view: [.62, .2], pins: { cold: [-1.05, 1, .35], compressor: [-1.5, 0, .3], shaft: [.05, 0, .12], middle: [0, -.3, .4], turbine: [1.4, .1, .3], hot: [1.05, -.75, .4] },
      apart: { cold: [-2.1, 0, 0], compressor: [-1.15, 0, 0], middle: [0, 0, 0], shaft: [.95, 0, 0], turbine: [1.5, 0, 0], hot: [2.5, 0, 0] }, 
      step(t, dt) { spin.forEach(g => { g.rotation.x += dt * 9; }); dots.forEach(d => { const k = (t * .55 + d.k) % 1, x = d.hot ? 1.9 + k * 1.1 : -3 + k * 1.1; d.o.position.set(x, d.r * Math.cos(d.a), d.r * Math.sin(d.a)); d.o.material.opacity = Math.sin(k * PI); }); }
    };
  }

  function clutch() {
    const P = parts(['flywheel', 'disc', 'plate', 'spring', 'bearing', 'shaft']);
    const fw = ring(.35, 1.5); const f = slab(P.flywheel, M.steel, fw, .2, 0, .02); f.rotation.y = PI / 2; const teeth = new T.InstancedMesh(new T.BoxGeometry(.18, .09, .055), M.iron, 90), q = new T.Object3D(); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; q.position.set(.1, 1.55 * Math.cos(a), 1.55 * Math.sin(a)); q.rotation.x = a; q.updateMatrix(); teeth.setMatrixAt(i, q.matrix); } P.flywheel.add(teeth); rod(P.flywheel, M.iron, 'x', .42, .3, -.1); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(P.flywheel, M.dark, 'x', .06, .1, .24, .27 * Math.cos(a), .27 * Math.sin(a), 12); }
    const lin = slab(P.disc, M.lining, ring(.85, 1.32), .12, -.06, .01); lin.rotation.y = PI / 2; const hubd = slab(P.disc, M.alu, ring(.22, .88), .04, -.02, 0); hubd.rotation.y = PI / 2; const hb = slab(P.disc, M.steel, ring(.17, .3), .34, -.17, .01); hb.rotation.y = PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, s = mesh(P.disc, coil(.085, .028, 5, .34), M.yellow); s.position.set(0, .57 * Math.cos(a), .57 * Math.sin(a)); s.rotation.x = a + PI / 2; s.translateY(-.17); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box(P.disc, M.dark, .13, .46, .025, 0, 1.085 * Math.cos(a), 1.085 * Math.sin(a)).rotation.x = a; }
    const pp = slab(P.plate, M.iron, ring(.8, 1.34), .16, -.08, .015); pp.rotation.y = PI / 2; turned(P.plate, M.cast, 'x', [[1.38, .0], [1.46, .02], [1.46, .3], [1.3, .46], [.95, .5], [.95, .46], [1.28, .42], [1.41, .28], [1.41, .04], [1.38, 0]]);
    const fingers = []; for (let i = 0; i < 16; i++) { const h = new T.Group(); h.rotation.x = i / 16 * TAU; P.spring.add(h); const b = box(h, M.steel, .035, .66, .17, .12, .62, 0); b.geometry.translate(0, 0, 0); fingers.push(b); }
    turned(P.bearing, M.steel, 'x', [[.2, 0], [.4, 0], [.44, .05], [.44, .2], [.36, .26], [.36, .5], [.2, .5], [.2, 0]]);
    rod(P.shaft, M.steel, 'x', .15, 1.7, .85); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box(P.shaft, M.steel, .7, .05, .035, .4, .155 * Math.cos(a), .155 * Math.sin(a)).rotation.x = a; } box(P.shaft, M.red, .1, .2, .06, 1.65, .15, 0);
    let press = 0, w = 6; const base = { flywheel: -.6, disc: -.27, plate: 0, spring: .3, bearing: .52, shaft: -.1 };
    return {
      parts: P, wide: true, view: [.72, .2], base,  pins: { flywheel: [.1, 1.2, .8], disc: [0, -.75, .8], plate: [.1, 1.2, .5], spring: [.14, -.55, .35], bearing: [.3, .3, .3], shaft: [1.45, 0, .1] },
      apart: { flywheel: [-1.5, 0, 0], disc: [-.62, 0, 0], plate: [.25, 0, 0], spring: [.7, 0, 0], bearing: [1.35, 0, 0], shaft: [2.1, 0, 0] },
      step(t, dt, s) {
        press += ((s.press ? 1 : 0) - press) * Math.min(1, dt * 8); w += ((s.press ? 0 : 6) - w) * Math.min(1, dt * (s.press ? 1.6 : 3));
        ['flywheel', 'plate', 'spring', 'bearing'].forEach(k => P[k].rotation.x += dt * 6); ['disc', 'shaft'].forEach(k => P[k].rotation.x += dt * w);
        P.plate.position.x += press * .2; P.disc.position.x += press * .09; P.bearing.position.x -= press * .14; fingers.forEach(b => b.rotation.z = -.12 + press * .3);
        s.note = s.press ? ['Pedal down', 'The engine spins on its own'] : ['Pedal up', 'Engine and gearbox turn together'];
      }
    };
  }

  function gearShape(n, mod, hole) {
    const s = new T.Shape(), rp = n * mod / 2, ro = rp + mod * .92, ri = rp - mod * 1.12, st = TAU / n, at = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    for (let i = 0; i < n; i++) { const a = i * st, pts = [[ri, a - st * .33], [rp, a - st * .235], [ro, a - st * .11], [ro, a + st * .11], [rp, a + st * .235], [ri, a + st * .33]]; pts.forEach((p, j) => s[i || j ? 'lineTo' : 'moveTo'](...at(...p))); } s.closePath();
    const h = new T.Path(); h.absarc(0, 0, hole, 0, TAU); s.holes.push(h); return s;
  }
  function gearbox() {
    const P = parts(['input', 'driver', 'driven', 'collar', 'fork', 'output']), mod = .1, dist = 48 * mod / 2, set = [[12, 36], [18, 30], [24, 24]], xs = [-1.5, 0, 1.55], th = .42, y0 = dist / 2;
    rod(P.input, M.steel, 'x', .2, 5, -.35, y0); rod(P.output, M.steel, 'x', .22, 5, .35, -y0); const inA = new T.Group(), outA = new T.Group(); inA.position.y = y0; outA.position.y = -y0; P.input.add(inA); P.output.add(outA);
    [[inA, -2.7], [outA, 2.7]].forEach(([g, x]) => { const c = slab(g, M.iron, ring(.12, .5), .16, 0, .02); c.rotation.y = PI / 2; c.position.x = x; box(g, M.red, .2, .3, .14, x + .08, .4, 0); });
    const pair = set.map(([a, b], i) => {
      const A = new T.Group(), B = new T.Group(); A.position.set(xs[i], y0, 0); B.position.set(xs[i], -y0, 0); P.driver.add(A); P.driven.add(B); const ga = new T.Group(), gb = new T.Group(); A.add(ga); B.add(gb); ga.rotation.y = gb.rotation.y = PI / 2;
      slab(ga, M.alu, gearShape(a, mod, .18), th, -th / 2, .012); const m = mat(0xb9a27c, .9, .35, D); const o = slab(gb, m, gearShape(b, mod, .26), th, -th / 2, .012); slab(gb, M.iron, ring(.26, .46), .1, i === 2 ? -th / 2 - .1 : i ? -th / 2 - .1 : th / 2, .01);
      return { A: ga, B: gb, m, r: a / b, off: PI / 2 + PI / b };
    });
    const collar = (x) => { const g = new T.Group(); g.position.set(x, -y0, 0); P.collar.add(g); turned(g, M.brass, 'x', [[.24, -.17], [.5, -.17], [.5, -.07], [.42, -.07], [.42, .07], [.5, .07], [.5, .17], [.24, .17]]); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; box(g, M.steel, .38, .05, .05, 0, .46 * Math.cos(a), .46 * Math.sin(a)); }
      const f = new T.Group(); f.position.set(x, -y0, 0); P.fork.add(f); const s = slab(f, M.red, ring(.45, .62, -.3, PI + .3), .11, -.055, .01); s.rotation.set(0, PI / 2, 0); s.rotation.order = 'YXZ'; s.rotation.z = PI; box(f, M.red, .11, .75, .14, 0, -.95, 0); return { g, f, x, home: x }; };
    const C = [collar(-.75), collar(.95)]; rod(P.fork, M.steel, 'x', .07, 3.4, .1, -y0 - 1.38);
    let a = 0, out = 0;
    return {
      parts: P, wide: true, view: [.5, .22], pins: { input: [-2.4, y0, .2], driver: [-1.5, y0 + .5, .2], driven: [-1.5, -y0 - 1.2, 1.2], collar: [-.75, -y0 + .3, .4], fork: [.95, -y0 - .95, .1], output: [2.3, -y0, .2] },
      step(t, dt, s) {
        const g = s.gear || 0, r = pair[g].r; a += dt * 1.9; out -= dt * 1.9 * r; inA.rotation.x = a; outA.rotation.x = out;
        pair.forEach((p, i) => { p.A.rotation.set(0, PI / 2, 0); p.A.children[0].rotation.z = -PI / 2 + a; p.B.children.forEach(o => o.rotation.z = p.off - a * p.r); p.m.color.setHex(i === g ? 0xf2a51f : 0x8e939b); });
        const want = [g === 0 ? -1.12 : g === 1 ? -.38 : -.75, g === 2 ? 1.17 : .95]; C.forEach((c, i) => { c.x += (want[i] - c.x) * Math.min(1, dt * 7); c.g.position.x = c.f.position.x = c.x; c.g.rotation.x = out; });
        s.note = [['1st gear', '3 engine turns make 1 turn out: slow but strong'], ['2nd gear', '5 engine turns make 3 turns out'], ['3rd gear', '1 engine turn makes 1 turn out: faster, less push']][g];
      }
    };
  }

  function brake() {
    const P = parts(['disc', 'hub', 'caliper', 'pads', 'piston', 'hose']), a0 = .12, a1 = 1.25;
    const face = ring(.95, 1.7); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = 1.12 + (i % 3) * .2, h = new T.Path(); h.absarc(r * Math.cos(a), r * Math.sin(a), .035, 0, TAU); face.holes.push(h); }
    const shine = mat(0xcfd3d8, .95, .3, { emissive: 0xff3300, emissiveIntensity: 0, ...D }); slab(P.disc, shine, face, .07, .07, 0); slab(P.disc, shine, face, .07, -.14, 0); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, b = box(P.disc, M.iron, .72, .03, .16, 1.32 * Math.cos(a), 1.32 * Math.sin(a), 0); b.rotation.z = a; }
    turned(P.disc, M.iron, 'z', [[1, .12], [.86, .12], [.82, .5], [.76, .54], [.25, .54]]);
    rod(P.hub, M.steel, 'z', .26, .5, 0, 0, .5); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; rod(P.hub, M.steel, 'z', .06, .5, .52 * Math.cos(a), .52 * Math.sin(a), .75, 16); }
    const seg = (g, m, r0, r1, z, d, b0 = a0, b1 = a1) => slab(g, m, ring(r0, r1, b0, b1), d, z, .025);
    seg(P.caliper, M.red, 1.0, 1.86, .36, .3); seg(P.caliper, M.red, 1.0, 1.86, -.78, .42); seg(P.caliper, M.red, 1.78, 1.95, -.7, 1.3, a0, a0 + .26); seg(P.caliper, M.red, 1.78, 1.95, -.7, 1.3, a1 - .26, a1);
    const pad = [new T.Group(), new T.Group()]; P.pads.add(...pad); [1, -1].forEach((s, i) => { seg(pad[i], M.lining, 1.06, 1.66, s > 0 ? 0 : -.09, .09, a0 + .2, a1 - .2); seg(pad[i], M.dark, 1.04, 1.7, s > 0 ? .1 : -.14, .04, a0 + .18, a1 - .18); });
    const m = (a0 + a1) / 2; const pi = rod(P.piston, M.steel, 'z', .22, .5, 1.38 * Math.cos(m), 1.38 * Math.sin(m), 0);
    pipe(P.hose, M.dark, [[1.3 * Math.cos(m), 1.3 * Math.sin(m), -.8], [1.1, 1.1, -1.2], [.6, 1.5, -1.5], [.1, 1.9, -1.5]], .055); rod(P.hose, M.brass, 'z', .1, .14, 1.3 * Math.cos(m), 1.3 * Math.sin(m), -.84, 6);
    let w = 5, sq = 0, heat = 0; const out = [Math.cos(m), Math.sin(m)];
    return {
      parts: P, wide: true, view: [-.72, .16], pins: { disc: [-1.2, -.7, .15], hub: [-.1, -.25, .7], caliper: [1.62 * Math.cos(1), 1.62 * Math.sin(1), .7], pads: [1.35 * Math.cos(.4), 1.35 * Math.sin(.4), .25], piston: [1.38 * out[0], 1.38 * out[1], -.3], hose: [.5, 1.55, -1.5] },
      apart: { disc: [0, 0, 0], hub: [0, 0, .7], caliper: [out[0] * 1.1, out[1] * 1.1, 0], pads: [0, 0, .01], piston: [0, 0, -1.3], hose: [out[0] * 1.1, out[1] * 1.1 + .1, 0] },
      step(t, dt, s, k) {
        sq += ((s.press ? 1 : 0) - sq) * Math.min(1, dt * 9); w += ((s.press ? 0 : 5) - w) * Math.min(1, dt * (s.press ? 1.3 : 1.6)); heat += ((s.press && w > .6 ? 1 : 0) - heat) * Math.min(1, dt * .9); P.disc.rotation.z -= dt * w; P.hub.rotation.z = P.disc.rotation.z;
        const gap = .06 * (1 - sq); pad[0].position.z = .145 + gap + k * .95; pad[1].position.z = -.145 - gap - k * .75; pi.position.z = -.56 - gap; shine.emissiveIntensity = heat * .7; shine.color.setRGB(.62 - heat * .2, .65 - heat * .5, .69 - heat * .58);
        s.note = s.press ? ['Pedal down', w > .4 ? 'The pads squeeze. The disc gets hot' : 'The wheel has stopped'] : ['Pedal up', 'The wheel turns freely'];
      }
    };
  }

  function suspension() {
    const P = parts(['mount', 'spring', 'rod', 'damper', 'arm', 'hub']);
    turned(P.mount, M.dark, 'y', [[0, 3.1], [.3, 3.1], [.36, 3.02], [.78, 2.94], [.8, 2.86], [.2, 2.84], [0, 2.84]], 48); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; rod(P.mount, M.steel, 'y', .05, .3, .58 * Math.cos(a), 3.05, .58 * Math.sin(a), 12); }
    rod(P.rod, M.steel, 'y', .1, 1.9, 0, 1.95, 0);
    turned(P.damper, M.yellow, 'y', [[0, -.6], [.27, -.6], [.27, .72], [.75, .8], [.78, .88], [.26, .9], [.26, 1.12], [.12, 1.16]], 40); const sp = mesh(P.spring, coil(.58, .085, 6, 1.9), M.red, 0, .9, 0);
    const kn = rod(P.hub, M.iron, 'x', .55, .3, .62, -.75, 0); rod(P.hub, M.steel, 'x', .7, .1, .84, -.75, 0, 48); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; rod(P.hub, M.steel, 'x', .05, .34, 1.0, -.75 + .42 * Math.cos(a), .42 * Math.sin(a), 12); } box(P.hub, M.iron, .5, .62, .4, .3, -.6, 0);
    const arm = new T.Group(); arm.position.set(-2.3, -1.3, 0); P.arm.add(arm); [-1, 1].forEach(s => { const b = box(arm, M.cast, 2.75, .13, .2, 1.32, 0, s * .32); b.rotation.y = s * .22; rod(arm, M.dark, 'z', .17, .34, .02, 0, s * .62, 24); }); rod(arm, M.steel, 'y', .17, .3, 2.65, .05, 0, 24);
    let y = 0, v = 0, next = .6;
    return {
      parts: P, view: [.5, .1], pins: { mount: [0, 3, .4], spring: [-.4, 1.9, .45], rod: [0, 2.35, .1], damper: [0, .1, .27], arm: [-1.3, -1.3, .4], hub: [1, -.75, .5] },
      step(t, dt, s) {
        next -= dt; if (next <= 0) { v += 5.2; next = 3.4; } const c = s.press ? .35 : 6.5; for (let i = 0; i < 4; i++) { v += (-70 * y - c * v) * dt / 4; y += v * dt / 4; } y = Math.max(-.55, Math.min(.62, y));
        [P.damper, P.hub].forEach(g => g.position.y = y); sp.position.y = .9 + y; sp.scale.y = (1.9 - y) / 1.9; arm.rotation.z = Math.atan2(y, 2.65);
        s.note = s.press ? ['Worn-out damper', 'The wheel keeps on bouncing'] : ['Good damper', 'One bump, then it settles'];
      }
    };
  }

  function tyre() {
    const P = parts(['tread', 'belts', 'plies', 'liner', 'bead', 'sidewall']);
    // half profile in (radius, across). Each layer goes round less far than the one below, so all of them show.
    const lay = (g, m, pts, from, to) => { const o = mesh(g, new T.LatheGeometry(v2(pts), 90, from, to - from), m); o.rotation.x = PI / 2; return o; };
    const loop = (t) => { const o = []; for (let i = 0; i <= 28; i++) { const u = i / 28 * 2 - 1, k = Math.abs(u), x = Math.sign(u) * (k < .55 ? k / .55 * .6 : .6 + .14 * Math.sin((k - .55) / .45 * PI)), r = k < .55 ? 2.12 - .05 * (k / .55) ** 2 : 2.07 - (k - .55) / .45 * .82; o.push([r - t, x * (1 - t * .5)]); } return o; };
    const solid = (a, b) => { const o = loop(a), n = loop(b).reverse(), l = [...o, ...n]; l.push(l[0]); return l; };
    const S = .5, E = TAU; lay(P.liner, mat(0x4b5563, .1, .7, D), solid(.1, .13), S, E); lay(P.plies, mat(0xe0c9a0, 0, .8, D), solid(.05, .095), S + .32, E);
    const flat = (r0, r1, w) => [[r0, -w], [r1 + .03, -w], [r1 + .05, 0], [r1 + .03, w], [r0, w], [r0 + .02, 0], [r0, -w]]; lay(P.belts, mat(0xb9c0c8, .95, .3, D), flat(2.075, 2.1, .56), S + .64, E); lay(P.belts, mat(0xe39a3b, .3, .5, D), flat(2.13, 2.15, .5), S + .9, E);
    const tr = [[2.15, -.66]]; const edge = [-.66, -.4, -.34, -.14, -.08, .08, .14, .34, .4, .66]; for (let i = 0; i < edge.length; i += 2) { tr.push([2.31 - Math.abs(edge[i]) * .08, edge[i]], [2.31 - Math.abs(edge[i + 1]) * .08, edge[i + 1]]); if (i < 8) tr.push([2.2, edge[i + 1] + .005], [2.2, edge[i + 2] - .005]); } tr.push([2.15, .66], [2.15, -.66]); lay(P.tread, M.rubber, tr, S + 1.18, E);
    const n = 76, cut = new T.InstancedMesh(new T.BoxGeometry(.05, .012, .2), mat(0x050505, 0, 1), n * 2), q = new T.Object3D(); let k = 0; for (let i = 0; i < n; i++) { const a = S + 1.2 + i / n * (E - S - 1.22); [-1, 1].forEach(s => { q.position.set(2.27 * Math.sin(a), -2.27 * Math.cos(a), s * .53); q.rotation.set(0, 0, a - PI / 2); q.updateMatrix(); cut.setMatrixAt(k++, q.matrix); }); } P.tread.add(cut);
    [-1, 1].forEach(s => { const w = []; for (let i = 0; i <= 12; i++) { const u = i / 12; w.push([2.17 - u * .93, s * (.66 + .13 * Math.sin(u * PI))]); } for (let i = 12; i >= 0; i--) { const u = i / 12; w.push([2.12 - u * .85, s * (.6 + .13 * Math.sin(u * PI))]); } w.push(w[0]); lay(P.sidewall, M.rubber, w, S + 1.18, E); });
    [-1, 1].forEach(s => { const b = mesh(P.bead, new T.TorusGeometry(1.24, .075, 12, 90, E - S - .06), M.copper, 0, 0, s * .58); b.rotation.z = S - PI / 2 + .06; });
    // raised white size letters on the side
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.translate(512, 512); x.fillStyle = '#f4f3ee'; x.font = '800 74px Figtree, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const write = (text, mid) => { const w = [...text].map(ch => x.measureText(ch).width + 5), all = w.reduce((p, n) => p + n, 0); let a = mid - all / 2 / 395; [...text].forEach((ch, i) => { a += w[i] / 2 / 395; x.save(); x.rotate(a); x.translate(0, -395); x.fillText(ch, 0, 0); x.restore(); a += w[i] / 2 / 395; }); }; write('205/55 R16 91V', 0); 
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const pl = mesh(P.sidewall, new T.PlaneGeometry(4.5, 4.5), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, 0, .81); pl.userData.keep = true;
    const at = (a, r, z) => [r * Math.sin(a), -r * Math.cos(a), z];
    return { parts: P, view: [.62, .16], turn: 0, pins: { liner: at(S + .16, 2, .1), plies: at(S + .48, 2.07, .1), belts: at(S + .78, 2.12, .1), tread: at(S + 1.9, 2.3, .1), sidewall: at(4.4, 1.75, .8), bead: at(S + .3, 1.24, .62) }, step() {} };
  }

  function motor() {
    const P = parts(['case', 'stator', 'coils', 'rotor', 'magnets', 'shaft', 'inverter']), hv = mat(0xf07a12, .1, .5), len = 1.7;
    const open = .95, from = PI / 2 - open / 2 + open, sweep = TAU - open * 1.9; // the case is cut away at the front and top
    turned(P.case, M.alu, 'x', [[1.62, -1.25], [1.78, -1.25], [1.78, 1.25], [1.62, 1.25], [1.62, -1.25]], 64, from, sweep); for (let i = 0; i < 7; i++) turned(P.case, M.alu, 'x', [[1.76, -1.05 + i * .33], [1.9, -1.03 + i * .33], [1.9, -.97 + i * .33], [1.76, -.95 + i * .33]], 64, from, sweep);
    turned(P.case, M.cast, 'x', [[.3, -1.4], [.55, -1.42], [1.78, -1.3], [1.78, -1.2], [.55, -1.3], [.3, -1.3], [.3, -1.4]]);
    const n = 24, st = new T.Shape(), at = (r, a) => [r * Math.cos(a), r * Math.sin(a)]; st.absarc(0, 0, 1.6, 0, TAU); const inner = new T.Path(); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; [[1.03, a - w * .3], [1.36, a - w * .22], [1.36, a + w * .22], [1.03, a + w * .3], [1.03, a + w * .5]].forEach((p, j) => inner[i || j ? 'lineTo' : 'moveTo'](...at(...p))); } inner.closePath(); st.holes.push(inner);
    slab(P.stator, M.iron, st, len, -len / 2, 0).rotation.y = PI / 2; P.stator.children[0].position.set(-len / 2, 0, 0);
    const wires = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, m = mat(0xc9733f, .9, .32); const o = box(P.coils, m, len + .3, .27, .13, 0, 1.2 * Math.cos(a), 1.2 * Math.sin(a)); o.rotation.x = a; wires.push(m); }
    [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) { const o = mesh(P.coils, new T.TorusGeometry(1.14 + i * .09, .075, 10, 72), M.copper, s * (len / 2 + .12 + (i % 2) * .05), 0, 0); o.rotation.y = PI / 2; } for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, o = rod(P.coils, M.copper, 'x', .06, .1, s * (len / 2 + .24), 1.22 * Math.cos(a), 1.22 * Math.sin(a), 10); } });
    rod(P.rotor, M.cast, 'x', .97, len, 0, 0, 0, 64); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rod(P.rotor, M.dark, 'x', .13, len + .02, 0, .45 * Math.cos(a), .45 * Math.sin(a), 20); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, m = i % 2 ? mat(0x2f6df0, .2, .4) : mat(0xd8282f, .2, .4); [-1, 1].forEach(s => { const h = new T.Group(); h.rotation.x = a; P.magnets.add(h); const b = box(h, m, len + .05, .1, .3, 0, .8, s * .15); b.rotation.x = s * .42; }); }
    rod(P.shaft, M.steel, 'x', .2, 3.7, .35); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box(P.shaft, M.steel, .5, .05, .05, 1.95, .2 * Math.cos(a), .2 * Math.sin(a)).rotation.x = a; } box(P.shaft, M.red, .1, .2, .08, 1.5, .24, 0);
    box(P.inverter, M.cast, 1.7, .42, 1.3, -.1, 2.2, -.25); box(P.inverter, M.dark, 1.5, .04, 1.1, -.1, 2.43, -.25); [-.5, -.1, .3].forEach(x => pipe(P.inverter, hv, [[x, 2.05, .3], [x, 1.9, .5], [x - .1, 1.75, .45], [x - .2, 1.45, .35]], .065)); [0, .3].forEach(z => pipe(P.inverter, hv, [[-.9, 2.2, -.4 + z], [-1.3, 2.2, -.4 + z], [-1.6, 2.35, -.4 + z]], .08));
    let a = 0, w = 7, f = 0;
    return {
      parts: P, wide: true, view: [.7, .2], pins: { case: [-.9, .3, 1.8], stator: [.86, .55, 1.4], coils: [1.05, -.4, 1.15], rotor: [.86, -.25, .55], magnets: [.88, .55, .5], shaft: [2, 0, .2], inverter: [.3, 2.25, .4] },
      apart: { case: [-2.4, 0, 0], stator: [-.3, 0, 0], coils: [-.3, 0, 0], rotor: [2.3, 0, 0], magnets: [2.3, 0, 0], shaft: [2.6, 0, 0], inverter: [-.6, .9, 0] },
      step(t, dt, s) {
        w += ((s.press ? 1.6 : 7) - w) * Math.min(1, dt * .7); a += dt * w; f += dt * w; ['rotor', 'magnets', 'shaft'].forEach(k => P[k].rotation.x = a);
        wires.forEach((m, i) => { const g = Math.max(0, Math.cos(i / n * TAU * 4 - f * 4 - .6)) ** 2; m.color.setHex(0xc9733f).lerp(tint.setHex(s.press ? 0x47e08a : 0x6fc3ff), g * .85); });
        s.note = s.press ? ['Slowing down', 'The motor makes electricity and tops up the battery'] : ['Speeding up', 'The magnets chase the moving pull of the coils'];
      }
    };
  }
  const tint = new T.Color();

  function battery() {
    const P = parts(['lid', 'modules', 'cells', 'control', 'cooling', 'tray']), hv = mat(0xf07a12, .1, .5), blue = mat(0x3f6fb5, .3, .5), W = 4.6, Z = 2.7;
    const plate = (w, d, r) => { const s = new T.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
    const flat = (g, m, w, d, h, y, bevel = .03) => { const o = slab(g, m, plate(w, d, .18), h, 0, bevel); o.rotation.x = -PI / 2; o.position.y = y; return o; };
    flat(P.tray, M.cast, W + .5, Z + .5, .1, -.2); [-1, 1].forEach(s => { box(P.tray, M.alu, W + .3, .62, .1, 0, .15, s * (Z / 2 + .16)); box(P.tray, M.alu, .1, .62, Z + .3, s * (W / 2 + .16), .15, 0); });
    flat(P.cooling, M.alu, W, Z, .05, -.03, .01); for (let i = 0; i < 7; i++) rod(P.cooling, blue, 'x', .045, W - .2, 0, .045, -1.05 + i * .35, 12); [-.3, .3].forEach(z => rod(P.cooling, blue, 'x', .07, .5, -W / 2 - .25, .06, z, 16));
    flat(P.lid, M.dark, W + .5, Z + .5, .1, .56); for (let i = 0; i < 4; i++) box(P.lid, M.dark, .5, .05, Z - .1, -1.6 + i * 1.06, .7, 0);
    const X = [-1.35, -.3, .75], fill = []; X.forEach((x, i) => [-1, 1].forEach(s => { if (i === 2 && s > 0) return; box(P.modules, M.alu, .95, .38, 1.22, x, .28, s * .67); box(P.modules, M.dark, .8, .03, 1.05, x, .485, s * .67); box(P.modules, hv, .1, .035, .9, x - .3, .51, s * .67); box(P.modules, hv, .1, .035, .9, x + .3, .51, s * .67); }));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const m = mat(0x55d187, .3, .4), x = .35 + i * .2, z = .16 + j * .172; rod(P.cells, m, 'y', .078, .4, x, .29, z, 20); rod(P.cells, M.steel, 'y', .04, .04, x, .51, z, 12); fill.push(m); }
    box(P.control, M.dark, .62, .34, 1.9, 1.82, .26, 0); box(P.control, M.green, .4, .03, .8, 1.82, .445, -.4); [-.15, .15].forEach(z => rod(P.control, hv, 'x', .09, .5, 2.4, .25, z, 20));
    let full = .7;
    return {
      parts: P, wide: true, view: [.55, .5], pins: { lid: [-1, .72, .7], modules: [-1.35, .5, .9], cells: [.75, .5, 1.1], control: [1.82, .45, .3], cooling: [1.6, .06, 1.25], tray: [-1.6, 0, 1.6] },
      apart: { lid: [0, 1.9, 0], modules: [0, .75, 0], cells: [0, .75, 0], control: [0, .75, 0], cooling: [0, -.25, 0], tray: [0, -1, 0] },
      step(t, dt, s) { full = Math.max(.08, Math.min(1, full + dt * (s.press ? .16 : -.05))); fill.forEach((m, i) => { m.color.setHex(i < fill.length * full ? (full > .25 ? 0x45cf7d : 0xf0603a) : 0x7c828b); }); const n = Math.round(full * 100); s.note = s.press ? [`Charging: ${n}%`, 'Electricity goes in'] : [`Driving: ${n}%`, 'Electricity goes to the motor']; }
    };
  }

  function powertrain() {
    const P = parts(['body', 'engine', 'gearbox', 'tank', 'exhaust', 'starter', 'motor', 'battery', 'port']), glass = (c, o) => std({ color: c, transparent: true, opacity: o, depthWrite: false, roughness: .2, metalness: 0, side: T.DoubleSide }), hv = mat(0xf07a12, .1, .5), blue = mat(0x2fb7d6, .25, .4), Wd = 1.7;
    // see-through body, front to the left
    const b = new T.Shape(); b.moveTo(-2.5, .42); b.lineTo(-2.54, .8); b.quadraticCurveTo(-2.5, 1.08, -2.15, 1.14); b.lineTo(-1.25, 1.27); b.quadraticCurveTo(-.7, 1.75, -.3, 1.87); b.quadraticCurveTo(.7, 1.98, 1.6, 1.8); b.quadraticCurveTo(2.05, 1.5, 2.25, 1.2); b.quadraticCurveTo(2.42, .9, 2.36, .42); b.lineTo(1.98, .36); b.absarc(1.5, .4, .47, 0, PI); b.lineTo(-1.07, .36); b.absarc(-1.55, .4, .47, 0, PI); b.closePath();
    const o = slab(P.body, glass(0xffffff, .2), b, Wd, -Wd / 2, .05); const line = new T.LineSegments(new T.EdgesGeometry(new T.ExtrudeGeometry(b, { depth: Wd, bevelEnabled: false, curveSegments: 14 }), 35), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); line.position.z = -Wd / 2; P.body.add(line);
    const win = new T.Shape(); win.moveTo(-1.02, 1.27); win.quadraticCurveTo(-.6, 1.66, -.25, 1.76); win.quadraticCurveTo(.6, 1.86, 1.5, 1.7); win.quadraticCurveTo(1.8, 1.45, 1.92, 1.25); win.closePath(); slab(P.body, glass(0x0b1a3a, .22), win, Wd + .04, -Wd / 2 - .02, 0);
    const wheels = []; [-1.55, 1.5].forEach(x => [-1, 1].forEach(s => { const g = new T.Group(); g.position.set(x, .4, s * .78); P.body.add(g); const ty = mesh(g, new T.TorusGeometry(.3, .11, 14, 40), M.rubber); ty.scale.z = 1.1; rod(g, M.alu, 'z', .2, .16, 0, 0, 0, 32); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; box(g, M.dark, .05, .12, .18, .12 * Math.cos(a), .12 * Math.sin(a), 0).rotation.z = a + PI / 2; } wheels.push(g); })); rod(P.body, M.iron, 'z', .035, 1.5, -1.55, .4, 0, 12); rod(P.body, M.iron, 'z', .035, 1.5, 1.5, .4, 0, 12);
    box(P.engine, M.cast, .5, .5, .72, -1.75, .72, .2); box(P.engine, M.red, .3, .14, .66, -1.75, 1.03, .2); for (let i = 0; i < 4; i++) rod(P.engine, M.steel, 'y', .035, .08, -1.75, 1.13, -.02 + i * .15, 10); rod(P.engine, M.dark, 'z', .15, .06, -1.75, .62, .6, 24); pipe(P.engine, M.alu, [[-1.95, .9, 0], [-2.1, .95, .1], [-2.1, .95, .4]], .07);
    box(P.gearbox, M.alu, .44, .42, .42, -1.68, .6, -.4); rod(P.gearbox, M.alu, 'z', .2, .3, -1.55, .5, -.3, 24);
    const tk = slab(P.tank, M.yellow, (() => { const s = new T.Shape(); s.moveTo(.55, .32); s.lineTo(1.05, .32); s.lineTo(1.05, .66); s.lineTo(.75, .66); s.lineTo(.55, .52); return s; })(), 1, -.5, .04); pipe(P.tank, M.dark, [[1, .6, -.45], [1.4, .85, -.65], [1.75, 1.05, -.84]], .035);
    pipe(P.exhaust, M.hot, [[-1.5, .7, .35], [-1.2, .35, .3], [-.4, .24, .3], [.6, .22, .3], [1.3, .24, .4], [1.75, .3, .45]], .045); rod(P.exhaust, M.hot, 'x', .09, .4, -.7, .25, .3, 24); rod(P.exhaust, M.steel, 'x', .13, .5, 1.95, .34, .45, 24); rod(P.exhaust, M.steel, 'x', .045, .3, 2.3, .32, .45, 16);
    rod(P.starter, blue, 'z', .12, .24, -2.02, .55, .42, 28);
    const em = new T.Group(); P.motor.add(em); rod(em, blue, 'z', .24, .42, 0, 0, 0, 36); for (let i = 0; i < 4; i++) rod(em, M.alu, 'z', .26, .03, 0, 0, -.15 + i * .1, 36);
    const packs = { mild: [.36, .2, .3, .2, .55, .5], full: [.42, .24, .9, 1.25, .52, 0], plug: [.95, .24, 1.1, -.05, .36, 0], electric: [2.1, .16, 1.42, 0, .3, 0] }, pack = {}; Object.entries(packs).forEach(([k, [w, h, d, x, y, z]]) => { const g = new T.Group(); P.battery.add(g); box(g, blue, w, h, d, x, y, z); const nn = Math.max(1, Math.round(w / .3)); for (let i = 0; i < nn; i++) box(g, M.dark, w / nn - .06, .02, d - .1, x - w / 2 + (i + .5) * w / nn, y + h / 2 + .01, z); pack[k] = g; });
    const wire = pipe(P.motor, hv, [[-1.45, .45, -.15], [-1.1, .32, -.2], [-.6, .3, -.2], [0, .34, -.2]], .028);
    rod(P.port, M.green, 'z', .11, .06, 1.75, 1.0, .88, 28); rod(P.port, M.white, 'z', .06, .08, 1.75, 1.0, .89, 20); pipe(P.port, hv, [[1.75, 1, .84], [1.6, .75, .7], [1.1, .45, .5], [.5, .36, .3]], .028);
    const modes = [
      ['petrol', 'engine gearbox tank exhaust', [['Petrol or diesel', 'The engine does all the work', 'f']]],
      ['mild', 'engine gearbox tank exhaust starter battery', [['Mild hybrid: speeding up', 'A small motor helps the engine a little', 'fe'], ['Mild hybrid: slowing down', 'It saves a little energy in a small battery', 'r']]],
      ['full', 'engine gearbox tank exhaust motor battery', [['Full hybrid: setting off', 'The motor can move the car on its own', 'e'], ['Full hybrid: speeding up', 'Engine and motor work together', 'fe'], ['Full hybrid: slowing down', 'The motor charges the battery', 'r']]],
      ['plug', 'engine gearbox tank exhaust motor battery port', [['Plug-in: battery full', 'It drives like an electric car', 'e'], ['Plug-in: battery low', 'The engine takes over, like a full hybrid', 'fe'], ['Plug-in: slowing down', 'The motor charges the battery', 'r']]],
      ['electric', 'motor battery port', [['Electric: driving', 'The battery runs the motor. No engine', 'e'], ['Electric: slowing down', 'The motor charges the battery', 'r']]]
    ];
    const curve = l => new T.CatmullRomCurve3(l.map(p => new T.Vector3(...p))), fuel = curve([[.6, .5, .1], [0, .34, .1], [-1, .4, .15], [-1.75, .75, .2], [-1.6, .5, -.3], [-1.55, .4, .75]]), power = { mild: curve([[.2, .6, .5], [-.7, .35, .5], [-1.5, .4, .5], [-2.02, .55, .42]]), full: curve([[1.25, .55, 0], [.4, .36, -.2], [-.8, .32, -.2], [-1.45, .5, -.1], [-1.55, .4, -.75]]), plug: curve([[.3, .5, 0], [-.4, .36, -.2], [-.9, .32, -.2], [-1.45, .5, -.1], [-1.55, .4, -.75]]), electric: curve([[.8, .42, 0], [-.4, .42, -.1], [-1, .4, -.1], [-1.55, .5, -.1], [-1.55, .4, -.75]]) };
    const dots = [], dot = (c, k) => { const q = mesh(P.body, new T.SphereGeometry(.05, 10, 8), new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); q.renderOrder = 5; q.userData.keep = true; dots.push({ q, c, k }); }; for (let i = 0; i < 12; i++) { dot(0xffc21a, i / 12); dot(0x7df0ff, i / 12); }
    let now = -1, clock = 0; const model = {
      parts: P, wide: true, view: [-.62, .3], pins: { engine: [-1.75, 1, .5], gearbox: [-1.68, .7, -.5], tank: [.8, .6, .3], exhaust: [1.95, .36, .5], starter: [-2.02, .55, .55], motor: [-1.5, .5, .1], battery: [.2, .6, .4], port: [1.75, 1, .92] },
      step(t, dt, s) {
        const g = s.gear || 0, [name, has, phases] = modes[g]; if (g !== now) { now = g; clock = 0; const l = has.split(' '); Object.keys(P).forEach(k => { P[k].visible = k === 'body' || l.includes(k); }); Object.entries(pack).forEach(([k, q]) => { q.visible = k === name; }); em.position.set(-1.55, .5, name === 'electric' ? 0 : -.08); em.scale.setScalar(name === 'electric' ? 1.25 : .8); const q = packs[name]; if (q) model.pins.battery = [q[3], q[4] + q[1] / 2, q[5] + q[2] * .3]; model.changed = true; }
        clock += dt; const p = phases[Math.floor(clock / 4) % phases.length], back = p[2] === 'r'; wheels.forEach(q => { q.rotation.z += dt * (back ? 2.2 : 5); });
        dots.forEach(d => { const el = d.c === 0x7df0ff, on = el ? p[2] !== 'f' && power[name] : p[2].includes('f'); d.q.visible = !!on; if (!on) return; let k = (d.k + clock * .28) % 1; if (back && el) k = 1 - k; (el ? power[name] : fuel).getPoint(k, d.q.position); d.q.material.color.setHex(back ? 0x5dffa0 : d.c); });
        s.note = [p[0], p[1]];
      }
    }; return model;
  }

  // radial, axial and raxial flux motors: same parts, different direction for the magnet pull
  function motorTypes() {
    const P = parts(['stator', 'coils', 'magnets', 'rotor', 'pull', 'shaft']), kinds = [{}, {}, {}], N = mat(0xd8282f, .2, .4), S = mat(0x2f6df0, .2, .4), wire = mat(0xc9733f, .9, .32), glow = new T.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false });
    const sub = (k, id) => { const g = new T.Group(); P[id].add(g); (kinds[k][id] ??= []).push(g); return g; };
    const disc = (g, m, r0, r1, x, d) => { const o = slab(g, m, ring(r0, r1), d, 0, .01); o.rotation.y = PI / 2; o.position.x = x; return o; };
    const sector = (g, m, r0, r1, a0, a1, x, d) => { const o = slab(g, m, ring(r0, r1, a0, a1), d, 0, .012); o.rotation.y = PI / 2; o.position.x = x; return o; };
    // an arrow: along x (axial) or out from the middle (radial)
    const arrow = (g, axis, a, r, x, len, flip) => { const h = new T.Group(); h.position.set(x, r * Math.cos(a), r * Math.sin(a)); const q = new T.Group(); h.add(q); rod(q, glow, 'y', .045, len * .6, 0, -len * .15, 0, 10); const c = mesh(q, new T.ConeGeometry(.125, len * .45, 14), glow, 0, len * .32, 0); if (axis === 'x') q.rotation.z = flip ? PI / 2 : -PI / 2; else { q.rotation.x = a; if (flip) q.rotation.x += PI; } g.add(h); };
    const teeth = (g, cg, n, r0, r1, len) => { disc(g, M.iron, r1, r1 + .22, -len / 2, len); for (let i = 0; i < n; i++) { const a = i / n * TAU, h = new T.Group(); h.rotation.x = a; g.add(h); box(h, M.iron, len, r1 - r0 + .04, .16, 0, (r0 + r1) / 2, 0); box(h, M.iron, len, .06, .34, 0, r0 + .03, 0); const c = new T.Group(); c.rotation.x = a; cg.add(c); [-1, 1].forEach(s => { box(c, wire, len + .16, r1 - r0 - .1, .09, 0, (r0 + r1) / 2 + .03, s * .135); }); [-1, 1].forEach(s => box(c, wire, .09, r1 - r0 - .1, .3, s * (len / 2 + .045), (r0 + r1) / 2 + .03, 0)); } };
    const segs = (g, cg, n, r0, r1, x, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; sector(g, M.iron, r0 + .1, r1 - .1, a + w * .2, a + w * .8, x - d / 2 - .02, d + .04); sector(cg, wire, r0, r1, a + w * .05, a + w * .95, x - d / 2 + .03, d - .06); } };
    const faces = (g, n, r0, r1, x, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; sector(g, i % 2 ? N : S, r0, r1, a + w * .06, a + w * .94, x, d); } };
    // radial: a drum inside a ring
    teeth(sub(0, 'stator'), sub(0, 'coils'), 15, 1.0, 1.4, 1.5); rod(sub(0, 'rotor'), M.cast, 'x', .84, 1.5, 0, 0, 0, 48); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(kinds[0].rotor[0], M.dark, 'x', .13, 1.52, 0, .5 * Math.cos(a), .5 * Math.sin(a), 18); }
    { const g = sub(0, 'magnets'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, w = TAU / 10; sector(g, i % 2 ? N : S, .84, .95, a + w * .06, a + w * .94, -.75, 1.5); } const f = sub(0, 'pull'); for (let i = 0; i < 10; i++) arrow(f, 'r', (i + .5) / 10 * TAU, 1.0, .98, .5, i % 2); }
    // axial: flat discs either side of a flat ring of coils
    segs(sub(1, 'stator'), sub(1, 'coils'), 15, .75, 1.6, 0, .34);
    [-1, 1].forEach(s => { disc(sub(1, 'rotor'), M.cast, .2, 1.6, s > 0 ? .42 : -.52, .1); faces(sub(1, 'magnets'), 10, .8, 1.55, s > 0 ? .3 : -.4, .1); });
    { const f = sub(1, 'pull'), g = sub(1, 'pull'); for (let i = 0; i < 10; i++) { arrow(f, 'x', (i + .5) / 10 * TAU, 1.2, -.27, .4, i % 2); arrow(g, 'x', (i + .5) / 10 * TAU, 1.2, .27, .4, i % 2); } }
    // raxial: mostly axial, with a wider rotor whose rim pulls on an outer ring too
    disc(sub(2, 'rotor'), M.dark, .2, 1.42, -.08, .16); { const g = sub(2, 'magnets'); faces(g, 10, .7, 1.4, .09, .07); faces(g, 10, .7, 1.4, -.16, .07); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, w = TAU / 10; sector(g, i % 2 ? N : S, 1.42, 1.5, a + w * .06, a + w * .94, -.13, .26); } }
    [-1, 1].forEach(s => segs(sub(2, 'stator'), sub(2, 'coils'), 15, .7, 1.42, s * .42, .26)); teeth(sub(2, 'stator'), sub(2, 'coils'), 15, 1.56, 1.8, .3);
    { const f = sub(2, 'pull'), g = sub(2, 'pull'); for (let i = 0; i < 10; i++) { arrow(f, 'x', (i + .5) / 10 * TAU, 1.08, .22, .4, i % 2); arrow(g, 'r', i / 10 * TAU, 1.58, .3, .36, i % 2); } }
    rod(P.shaft, M.steel, 'x', .2, 3, .35); box(P.shaft, M.red, .1, .2, .08, 1.6, .24, 0);
    const go = [ // how far each piece slides when taken apart: [stator, coils, magnets, rotor, pull, shaft]
      { stator: [-1.5], coils: [-1.5], magnets: [1.5], rotor: [1.5], pull: [-1.3], shaft: 1.7 },
      { stator: [0], coils: [0], magnets: [-1.4, 1.4], rotor: [-1.4, 1.4], pull: [-.7, .7], shaft: 1.2 },
      { stator: [-1.35, 1.35, -.0], coils: [-1.35, 1.35, -.0], magnets: [0], rotor: [0], pull: [.62, 0], shaft: 1.2 }];
    const say = [['Radial flux', 'The pull goes out from the middle'], ['Axial flux', 'The pull goes along the shaft'], ['Raxial flux', 'Mostly along the shaft, and some outwards']]; let a = 0, now = -1;
    const model = { parts: P, wide: true, view: [.78, .2], pins: {}, apart: {},
      step(t, dt, s, k = 0) { const g = s.gear || 0, m = go[g]; a += dt * 1.6; if (g !== now) { now = g; model.changed = true; } model.pins = [
          { stator: [-1.5 * k + .3, 1.6, .2], coils: [-1.5 * k + .8, -.7, 1.0], magnets: [1.5 * k + .77, .3, .85], rotor: [1.5 * k + .77, -.2, .55], pull: [-1.3 * k + .98, .9, .4], shaft: [1.75 + 1.7 * k, 0, .1] },
          { stator: [.19, .2, 1.45], coils: [.19, -.9, 1.1], magnets: [-1.4 * k - .3, .8, .9], rotor: [1.4 * k + .53, .3, 1.2], pull: [.27 + .7 * k, .97, .7], shaft: [1.8 + 1.2 * k, 0, .1] },
          { stator: [1.35 * k + .56, .3, 1.1], coils: [-1.35 * k - .3, 1.25, .5], magnets: [.16, 1.0, .5], rotor: [.09, -.1, .5], pull: [.3, -.5, 1.5], shaft: [1.8 + 1.2 * k, 0, .1] }][g];
        kinds.forEach((q, i) => Object.entries(q).forEach(([id, l]) => l.forEach((o, j) => { o.visible = i === g; o.position.x = (go[i][id][j] ?? 0) * k; if (id === 'rotor' || id === 'magnets') o.rotation.x = a; }))); P.shaft.position.x = m.shaft * k * .6; P.shaft.children.forEach((o, i) => { if (i) { o.position.set(1.6, .24 * Math.cos(a), .24 * Math.sin(a)); o.rotation.x = a; } });
        model.pins.shaft[0] -= m.shaft * k; const beat = .75 + .25 * Math.sin(t * 5); glow.color.setRGB(1, .55 + .3 * beat, .03); s.note = say[g]; } };
    return model;
  }

  // ---- shared by the suspension models: a tyre that turns about x, and bars that follow two moving points
  const roadWheel = (g, m = M.rubber, r = 1, w = .52) => {
    turned(g, m, 'x', [[r * .66, -w / 2], [r * .9, -w / 2 - .02], [r * .985, -w / 2 + .06], [r, -w / 4], [r, w / 4], [r * .985, w / 2 - .06], [r * .9, w / 2 + .02], [r * .66, w / 2]], 64);
    turned(g, M.alu, 'x', [[r * .67, -w / 2 + .02], [r * .6, -w * .3], [r * .6, w * .3], [r * .67, w / 2 - .02]], 48); for (let i = 0; i < 5; i++) { const h = new T.Group(); h.rotation.x = i / 5 * TAU; g.add(h); box(h, M.alu, .07, r * .52, .15, w * .3, r * .36, 0); } rod(g, M.alu, 'x', r * .16, .1, w * .3); bolts(g, 'x', 5, r * .2, r * .035, w * .33); rod(g, M.dark, 'x', r * .07, .03, w * .42, 0, 0, 24); [-.3, -.1, .1, .3].forEach(k => turned(g, M.dark, 'x', [[r * 1.001, w * k - w * .022], [r * 1.004, w * k], [r * 1.001, w * k + w * .022]], 64)); const tread = new T.InstancedMesh(new T.BoxGeometry(w * .16, .012, r * .025), M.dark, 72), o3 = new T.Object3D(); for (let i = 0; i < 72; i++) { const a = (i >> 1) / 36 * TAU; o3.position.set((i % 2 ? 1 : -1) * w * .42, r * .992 * Math.cos(a), r * .992 * Math.sin(a)); o3.rotation.x = a; o3.updateMatrix(); tread.setMatrixAt(i, o3.matrix); } g.add(tread);
  };
  const UP = new T.Vector3(0, 1, 0), va = new T.Vector3(), vb = new T.Vector3();
  const span = (o, a, b) => { va.set(...a); vb.set(...b).sub(va); const l = vb.length(); o.position.copy(va).addScaledVector(vb, .5); o.quaternion.setFromUnitVectors(UP, vb.divideScalar(l)); o.scale.y = l; };
  const bar = (g, m, r) => rod(g, m, 'y', r, 1, 0, 0, 0, 18);
  // a spring and damper between two points; the spring squashes, the damper body does not
  const shock = (gs, gd, r = .24) => {
    const s = mesh(gs, coil(r, .042, 6, 1), M.red), body = rod(gd, M.yellow, 'y', .1, 1, 0, 0, 0, 24), pole = rod(gd, M.steel, 'y', .045, 1, 0, 0, 0, 16), seat = rod(gd, M.yellow, 'y', r + .05, .05, 0, 0, 0, 32);
    return (a, b, from, size) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(); d.divideScalar(l); const q = new T.Quaternion().setFromUnitVectors(UP, d), at = (o, k) => { o.position.copy(A).addScaledVector(d, k); o.quaternion.copy(q); }; at(s, from); s.scale.y = l - from - .04; at(body, size / 2); body.scale.y = size; at(pole, (size + l) / 2); pole.scale.y = l - size; at(seat, from); };
  };

  function suspensionTypes() {
    const P = parts(['spring', 'damper', 'upper', 'lower', 'links', 'beam', 'bush', 'ball', 'hub', 'body']), kinds = [{}, {}, {}, {}];
    const sub = (k, id) => { if (kinds[k][id]) return kinds[k][id]; const g = new T.Group(); P[id].add(g); return kinds[k][id] = g; };
    const LA = [-.4, -.4], L0 = [1.02, -.45], armL = Math.hypot(L0[0] - LA[0], L0[1] - LA[1]), UA = [.02, .5], U0 = [.98, .62], armU = Math.hypot(U0[0] - UA[0], U0[1] - UA[1]), post = Math.hypot(U0[0] - L0[0], U0[1] - L0[1]), top = [.72, 1.75];
    const low = y => { const v = L0[1] + y; return [LA[0] + Math.sqrt(armL ** 2 - (v - LA[1]) ** 2), v]; };
    // two arms and an upright make a four-bar linkage: find the top joint from the two lengths
    const high = l => { const dx = l[0] - UA[0], dy = l[1] - UA[1], d = Math.hypot(dx, dy), a = (armU ** 2 - post ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, armU ** 2 - a * a)), p = [UA[0] + a * dx / d, UA[1] + a * dy / d]; return [p[0] - h * dy / d, p[1] + h * dx / d]; };
    const turn = (a, b, c, d) => Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    // upright, hub and wheel, all built around the lower joint
    const corner = k => { const g = sub(k, 'hub'); const w = new T.Group(); w.position.set(1.5 - L0[0], -L0[1], 0); g.add(w); roadWheel(w); const h = new T.Group(); g.add(h); box(h, M.cast, .16, 1.02, .22, .1, .5, 0); rod(h, M.steel, 'x', .2, .5, .3, -L0[1], 0); rod(h, M.iron, 'x', .42, .06, .28, -L0[1], 0, 48); return w; };
    const wheels = [corner(0), corner(1), corner(2)];
    const mount = (k, id, x, y, z) => rod(sub(k, id), M.dark, 'z', .11, .2, x, y, z, 24), joint = (k, id) => mesh(sub(k, id), new T.SphereGeometry(.1, 20, 14), M.steel);
    const wish = (k, id) => { const g = sub(k, id), a = bar(g, M.cast, .06), b = bar(g, M.cast, .06); return (i, o, w) => { span(a, [...i, w], [...o, 0]); span(b, [...i, -w], [...o, 0]); }; };
    [0, 1, 2].forEach(k => { box(sub(k, 'body'), M.iron, .2, .28, 1.5, -.58, -.38, 0); });
    // 0: strut
    const s0 = shock(sub(0, 'spring'), sub(0, 'damper'), .27), a0 = wish(0, 'lower'), j0 = joint(0, 'ball'); [-1, 1].forEach(s => mount(0, 'bush', LA[0], LA[1], s * .48)); turned(sub(0, 'body'), M.dark, 'y', [[0, .1], [.2, .1], [.42, .02], [.42, -.04], [0, -.04]], 32).position.set(top[0], top[1], 0); box(sub(0, 'body'), M.iron, 1, .08, .9, .42, top[1] + .1, 0);
    // 1: two wishbones
    const s1 = shock(sub(1, 'spring'), sub(1, 'damper'), .2), a1 = wish(1, 'lower'), b1 = wish(1, 'upper'), j1 = [joint(1, 'ball'), joint(1, 'ball')]; [-1, 1].forEach(s => { mount(1, 'body', LA[0], LA[1], s * .55); mount(1, 'body', UA[0], UA[1], s * .42); }); box(sub(1, 'body'), M.iron, .16, .22, 1.2, UA[0] - .16, UA[1], 0); box(sub(1, 'body'), M.iron, .5, .1, .5, .1, 1.36, 0);
    // 2: five separate links, each a bar with a joint at both ends
    const bars = [[0, -.4, .55, 'l', .32], [0, -.4, -.5, 'l', -.18], [.02, .5, .45, 'u', .22], [.02, .5, -.45, 'u', -.2], [-.25, -.05, .62, 'm', .42]].map(([x, y, z, at, zo]) => ({ i: [at === 'l' ? LA[0] : x, y, z], at, zo, b: bar(sub(2, 'links'), M.alu, .052), e: joint(2, 'links'), m: mount(2, 'bush', at === 'l' ? LA[0] : x, y, z) }));
    const sp2 = mesh(sub(2, 'spring'), coil(.22, .045, 5, 1), M.red), db2 = bar(sub(2, 'damper'), M.yellow, .1), dr2 = bar(sub(2, 'damper'), M.steel, .045); box(sub(2, 'body'), M.iron, .16, .22, 1.3, UA[0] - .16, UA[1], 0); box(sub(2, 'body'), M.iron, 1.2, .08, .9, .35, 1.3, -.1);
    // 3: a beam that twists, with a wheel at each end
    const big = Object.fromEntries(['hub', 'beam', 'bush', 'spring', 'damper', 'body'].map(id => { const g = sub(3, id); g.scale.setScalar(.72); g.position.set(.55, -.1, 0); return [id, g]; }));
    const arms = [-1, 1].map(s => { const g = new T.Group(), h = new T.Group(); g.position.set(s * 1.05, -.1, 1.15); h.position.copy(g.position); big.beam.add(g); big.hub.add(h); const a = bar(g, M.cast, .1); span(a, [0, 0, 0], [0, 0, -1.25]); rod(h, M.steel, 'x', .1, .4, s * .2, 0, -1.25); const w = new T.Group(); w.position.set(s * .5, 0, -1.25); if (s < 0) w.rotation.y = PI; h.add(w); roadWheel(w, M.rubber, .8, .42); rod(big.bush, M.dark, 'x', .17, .28, s * 1.05, -.1, 1.15, 24); box(big.body, M.iron, .3, .3, .3, s * 1.05, .1, 1.2); return { g, h, w, sp: mesh(big.spring, coil(.19, .04, 5, 1), M.red), d: bar(big.damper, M.yellow, .085), r: bar(big.damper, M.steel, .04), s }; });
    const strip = Array.from({ length: 14 }, (_, i) => { const h = new T.Group(); h.position.set(-1.05 + (i + .5) * .15, -.1, 1.15); big.beam.add(h); const c = box(h, M.green, .152, .26, .05, 0, 0, -.62); box(h, M.green, .152, .05, .2, 0, .11, -.54); return h; }); box(big.body, M.iron, 2.3, .08, .5, 0, 1.05, -.15);
    const shows = [['spring', 'damper', 'lower', 'bush', 'ball', 'hub'], ['spring', 'damper', 'upper', 'lower', 'ball', 'hub'], ['spring', 'damper', 'links', 'bush', 'hub'], ['spring', 'damper', 'beam', 'bush', 'hub']];
    const say = [['MacPherson strut', 'One arm below, one strut above'], ['Double wishbone', 'Two arms keep the wheel more upright'], ['Multi-link', 'Lots of small links, each with its own job'], ['Twist beam', 'One wheel moves and the beam twists']]; let now = -1, spin = 0;
    const model = { parts: P, wide: true, view: [-.5, .16], pins: Object.fromEntries(Object.keys(P).map(k => [k, [0, 0, 0]])),
      step(t, dt, s) {
        const g = s.gear || 0, y = .2 * Math.sin(t * 2.1); spin += dt * 2.4; if (g !== now) { now = g; model.changed = true; Object.keys(P).forEach(id => { P[id].visible = id === 'body' || shows[g].includes(id); }); kinds.forEach((q, i) => Object.values(q).forEach(o => { o.visible = i === g; })); }
        const l = low(y), u = high(l), pin = model.pins; wheels.forEach(w => { w.rotation.x = spin; });
        const lean = g === 0 ? turn(L0, top, l, top) : turn(L0, U0, l, u); if (g < 3) { kinds[g].hub.position.set(l[0], l[1], 0); kinds[g].hub.rotation.z = lean; }
        const on = (x, h) => [l[0] + x * Math.cos(lean) - h * Math.sin(lean), l[1] + x * Math.sin(lean) + h * Math.cos(lean)];
        pin.hub = [1.5, .8 + y, .5]; pin.ball = [l[0], l[1], .1]; pin.lower = [.3, (l[1] + LA[1]) / 2, .24];
        if (g === 0) { a0(LA, l, .48); j0.position.set(l[0], l[1], 0); s0([...on(0, .08), 0], [...top, 0], 1.02, .98); pin.spring = [.62, 1.45, .28]; pin.damper = [...on(0, .75), .1]; pin.bush = [LA[0], LA[1], .58]; }
        if (g === 1) { a1(LA, l, .55); b1(UA, u, .42); j1[0].position.set(l[0], l[1], 0); j1[1].position.set(u[0], u[1], 0); const q = [LA[0] + .62 * (l[0] - LA[0]), LA[1] + .62 * (l[1] - LA[1]) + .06]; s1([...q, 0], [.12, 1.3, 0], .62, .75); pin.spring = [.2, 1.0, .2]; pin.damper = [q[0] - .08, q[1] + .35, .1]; pin.upper = [(UA[0] + u[0]) / 2, (UA[1] + u[1]) / 2, .2]; pin.ball = [u[0], u[1], .1]; }
        if (g === 2) { const mid = on(0, .4); bars.forEach(b => { const o = [...(b.at === 'l' ? l : b.at === 'u' ? u : mid), b.zo]; span(b.b, b.i, o); b.e.position.set(...o); }); const q = [LA[0] + .55 * (l[0] - LA[0]), LA[1] + .55 * (l[1] - LA[1])]; sp2.position.set(q[0], q[1] + .06, -.12); sp2.scale.y = 1.26 - q[1] - .06; const a = [...on(-.02, .2), -.42], b = [.68, 1.28, -.42], m = a.map((n, i) => n + (b[i] - n) * .55); span(db2, a, m); span(dr2, m, b); pin.spring = [q[0], .9, .1]; pin.damper = [.8, .75, -.35]; pin.links = [.45, (l[1] + LA[1]) / 2, .45]; pin.bush = [UA[0], UA[1], .55]; }
        if (g === 3) { const z = [Math.max(0, Math.sin(t * 1.7)) * .3, Math.max(0, -Math.sin(t * 1.7)) * .3]; arms.forEach((a, i) => { a.g.rotation.x = a.h.rotation.x = z[i]; a.w.rotation.x = (a.s < 0 ? -1 : 1) * spin; const h = -.1 + 1.0 * Math.sin(z[i]); a.sp.position.set(a.s * .82, h * .72, .3); a.sp.scale.y = 1.02 - h * .72; const e = [a.s * 1.0, h, -.25], f = [a.s * .92, 1.0, -.3], m = e.map((n, j) => n + (f[j] - n) * .58); span(a.d, e, m); span(a.r, m, f); }); strip.forEach((h, i) => { h.rotation.x = z[0] + (z[1] - z[0]) * (i + .5) / 14; });
          const w = (x, y, z) => [x * .72 + .55, y * .72 - .1, z * .72]; pin.beam = w(0, -.1, .62); pin.bush = w(1.05, -.1, 1.3); pin.spring = w(-.82, .6, .45); pin.damper = w(.95, .7, -.25); pin.hub = w(-1.5, .5, .5); }
        s.note = say[g];
      } };
    return model;
  }

  function wheelAngles() {
    const P = parts(['wheels', 'upright', 'lean', 'worn', 'front', 'trail']), yel = new T.MeshBasicMaterial({ color: 0xffc928, toneMapped: false }), wht = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), hot = mat(0xff3b30, 0, .6, { ...D, emissive: 0xff2010, emissiveIntensity: .55 });
    const side = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * 1.35, 0, 0); P.wheels.add(g); const w = new T.Group(); if (s < 0) w.rotation.y = PI; g.add(w); roadWheel(w); const e = new T.Group(); e.position.copy(g.position); P.worn.add(e); const edge = [-1, 1].map(k => turned(e, hot, 'x', [[.995, k * .12], [1.012, k * .13], [1.012, k * .19], [.998, k * .235], [.96, k * .27]], 64));
      const line = new T.Group(); line.position.copy(g.position); P.lean.add(line); const up = new T.Group(); up.position.copy(g.position); P.upright.add(up); return { s, g, w, e, edge, line, up, l: rod(line, yel, 'y', .035, 3, 0, 0, 0, 12), u: Array.from({ length: 9 }, (_, i) => rod(up, wht, 'y', .022, .2, 0, -1.4 + i * .35, 0, 10)) }; });
    rod(P.wheels, M.iron, 'x', .07, 2.2); box(P.wheels, M.iron, .9, .3, .5); const road = box(P.wheels, mat(0x3a3f4a, 0, .95), 4.2, .06, 3.2, 0, -1.05, 0); road.userData.keep = true;
    const nose = new T.Group(); nose.position.set(0, -.98, 1.0); P.front.add(nose); rod(nose, wht, 'z', .05, .7, 0, 0, -.1, 12); mesh(nose, new T.ConeGeometry(.16, .32, 18), wht, 0, 0, .4).rotation.x = PI / 2;
    const dot = rod(P.trail, yel, 'y', .09, .03, 1.35, -1.0, .3, 24), foot = rod(P.trail, hot, 'y', .09, .03, 1.35, -1.0, 0, 24);
    let now = -1, spin = 0; const looks = [[.12, .1], [PI / 2 - .22, .12], [.0, 1.12]];
    const model = { parts: P, wide: true, view: looks[0], pins: Object.fromEntries(Object.keys(P).map(k => [k, [0, 0, 0]])),
      step(t, dt, s) {
        const g = s.gear || 0, wave = Math.max(-1, Math.min(1, 1.6 * Math.sin(t * .9 + .9))), size = .2; spin += dt * 1.5;
        if (g !== now) { if (now >= 0) model.turn = looks[g]; now = g; model.changed = true; P.trail.visible = g === 1; P.worn.visible = g !== 1; P.front.visible = g > 0; side.forEach(q => { q.l.rotation.set(g === 2 ? PI / 2 : 0, 0, 0); q.u.forEach((o, i) => { o.rotation.x = g === 2 ? PI / 2 : 0; o.position.set(0, g === 2 ? 1.05 : -1.4 + i * .35, g === 2 ? -1.4 + i * .35 : 0); }); q.l.position.y = g === 2 ? 1.05 : 0; }); }
        const a = g === 1 ? size * (wave + 1) * .9 : size * wave;
        side.forEach(q => { [q.g, q.line, q.e].forEach(o => o.rotation.set(0, 0, 0)); if (g === 0) [q.g, q.line, q.e].forEach(o => { o.rotation.z = q.s * a; }); if (g === 1) q.line.rotation.x = -a; if (g === 2) [q.g, q.line, q.e].forEach(o => { o.rotation.y = -q.s * a; }); q.w.rotation.x = q.s * spin; const inner = g === 0 ? a > 0 : a < 0, show = Math.abs(a) > .06; q.edge.forEach((o, i) => { o.visible = show && (inner === ((i ? 1 : -1) !== q.s)); }); q.l.scale.y = g === 1 ? 1.0 : 1; });
        dot.position.z = Math.tan(a) * 1.0;
        const p = model.pins; p.wheels = g === 1 ? [1.62, .5, .75] : g === 2 ? [-1.35, .8, -.6] : [-1.35, .3, .9]; const q = 1.35;
        p.upright = g === 2 ? [q, 1.05, 1.35] : [q, 1.35, 0]; p.lean = g === 0 ? [-q + Math.sin(a) * 1.4, 1.4 * Math.cos(a), 0] : g === 1 ? [q, 1.4 * Math.cos(a), -1.4 * Math.sin(a)] : [-q + Math.sin(a) * 1.4, 1.05, 1.4 * Math.cos(a)];
        const out = (g === 0 ? a > 0 : a < 0) ? -1 : 1; p.worn = g === 2 ? [q + out * .2, .9, .4] : [q + out * .2, -.35, .93]; p.front = [0, -.95, 1.3]; p.trail = [q, -.97, Math.tan(a)];
        s.note = g === 0 ? (a > .06 ? ['Negative camber', 'The tops lean in'] : a < -.06 ? ['Positive camber', 'The tops lean out'] : ['Zero camber', 'The wheels stand straight up']) : g === 1 ? (a > .12 ? ['Positive caster', 'The steering line leans back'] : ['Almost no caster', 'The steering line is upright']) : (a > .06 ? ['Toe-in', 'The fronts point towards each other'] : a < -.06 ? ['Toe-out', 'The fronts point away from each other'] : ['Zero toe', 'Both wheels point straight ahead']);
      } };
    return model;
  }

  function refinery() {
    const ids = ['gas', 'petrol', 'kerosene', 'diesel', 'fueloil', 'bitumen'], P = parts(['furnace', 'column', ...ids]), tint = [0xbfe3ff, 0xf6c945, 0x7ed0a8, 0xe08a2e, 0x8a4b2a, 0x1a1a1c], ys = [4.55, 3.7, 2.85, 2.0, 1.15, .2], R = .85;
    // the tower, open at the front. Red is hot and blue is cool.
    const geo = new T.CylinderGeometry(R, R, 4.6, 48, 30, true, PI / 2 + .25, PI - .5), col = [], c = new T.Color(), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const k = (pos.getY(i) + 2.3) / 4.6; c.setHSL(k < .5 ? .02 + k * .2 : .52 + (k - .5) * .16, .75, .5); if (k > .38 && k < .62) c.lerpColors(new T.Color().setHSL(.1, .75, .5), new T.Color().setHSL(.54, .75, .5), (k - .38) / .24); col.push(c.r, c.g, c.b); } geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); mesh(P.column, geo, mat(0xffffff, .1, .6, { ...D, vertexColors: true }), 0, 2.3, 0);
    const back = mesh(P.column, new T.CylinderGeometry(R + .05, R + .05, 4.6, 48, 1, true, PI / 2 + .25, PI - .5), M.alu, 0, 2.3, 0); turned(P.column, M.alu, 'y', [[R + .05, 4.6], [R - .1, 4.85], [.35, 5.05], [0, 5.08]], 48, PI / 2 + .25, PI - .5); rod(P.column, M.alu, 'y', R + .06, .1, 0, -.05, 0, 48);
    for (let i = 1; i < 6; i++) { const y = ys[i] - .14; if (i < 5) { const f = slab(P.column, M.steel, ring(.02, R - .02, .25, PI - .25), .04, 0, 0); f.rotation.x = -PI / 2; f.position.y = y; for (let j = 0; j < 4; j++) rod(P.column, M.iron, 'y', .09, .1, -.48 + j * .32, y + .08, -.38, 14); } }
    [1.1, 2.1, 3.1, 4.1].forEach(y => { turned(P.column, M.steel, 'y', [[R + .055, y - .035], [R + .08, y], [R + .055, y + .035]], 48, PI / 2 + .25, PI - .5); }); [-1, 1].forEach(s => rod(P.column, M.steel, 'y', .018, 4.3, -.93 - .06, 2.3, -.35 + s * .1, 8)); for (let i = 0; i < 22; i++) rod(P.column, M.steel, 'z', .012, .2, -.99, .25 + i * .195, -.35, 6);
    // furnace on the left with the crude oil pipe running through it
    box(P.furnace, M.iron, 1.0, 1.1, .9, -1.6, .5, -.2); box(P.furnace, M.dark, .66, .5, .05, -1.6, .4, .27); rod(P.furnace, M.iron, 'y', .16, .9, -1.6, 1.45, -.3); const fire = mesh(P.furnace, new T.ConeGeometry(.2, .42, 16), new T.MeshBasicMaterial({ color: 0xff8a1e, toneMapped: false }), -1.6, .38, .3); pipe(P.furnace, M.dark, [[-1.2, .75, 0], [-1.0, .75, 0], [-.8, .75, 0]], .1); pipe(P.furnace, M.dark, [[-2.3, .2, 0], [-2.2, .2, 0], [-2.05, .2, 0]], .1);
    ids.forEach((id, i) => { const m = mat(tint[i], .05, .4, D), y = i ? ys[i] : 5.0; if (!i) pipe(P[id], M.alu, [[0, 5.0, 0], [0, 5.3, 0], [.25, 5.42, 0], [.8, 5.42, 0], [1.1, 5.42, 0]], .09); else rod(P[id], M.alu, 'x', .08, .5, 1.05, y, 0); const ty = i ? y : 5.42; if (!i) mesh(P[id], new T.SphereGeometry(.32, 28, 20), m, 1.4, ty - .05, 0); else { rod(P[id], m, 'y', .3, .52, 1.5, y, 0, 32); rod(P[id], M.alu, 'y', .32, .05, 1.5, y + .28, 0, 32); rod(P[id], M.alu, 'y', .32, .05, 1.5, y - .28, 0, 32); }
      if (i) { const pool = rod(P[id], m, 'y', R - .06, .07, 0, y - .07, 0, 40); pool.geometry = new T.CylinderGeometry(R - .06, R - .06, .07, 40, 1, false, PI / 2 + .3, PI - .6); } });
    const dots = Array.from({ length: 42 }, (_, n) => { const f = n % 6, o = mesh(P.column, new T.SphereGeometry(.045 + f * .012, 12, 8), new T.MeshBasicMaterial({ color: f === 5 ? 0x2b2b30 : tint[f], transparent: true, toneMapped: false })); o.userData.keep = true; return { o, f, k: (n * .618) % 1, x: ((n * 7) % 9 - 4) / 9, z: -.1 - ((n * 5) % 7) / 16 }; });
    return { parts: P, view: [.12, .08], pins: { furnace: [-1.6, 1.0, .3], column: [-.75, 4.0, .1], gas: [1.4, 5.45, .3], petrol: [1.5, ys[1], .3], kerosene: [1.5, ys[2], .3], diesel: [1.5, ys[3], .3], fueloil: [1.5, ys[4], .3], bitumen: [1.5, ys[5], .3] },
      step(t, dt, s) { fire.scale.set(1, .85 + .2 * Math.sin(t * 13), 1); dots.forEach(d => { const k = (t * .16 + d.k) % 1, y1 = d.f ? ys[d.f] + .02 : 5.2, a = Math.min(1, k / .62), b = Math.max(0, (k - .62) / .38); d.o.position.set(b ? d.x + (1.3 - d.x) * b : -.8 + (d.x + .8) * Math.min(1, a * 3), .75 + (y1 - .75) * a + (d.f ? 0 : b * .2), b ? d.z * (1 - b) : d.z * Math.min(1, a * 3)); d.o.material.opacity = Math.min(1, k * 12) * (b > .75 ? (1 - b) * 4 : 1); }); s.note = ['Hot at the bottom, cool at the top', 'Each fuel turns to liquid at its own height']; } };
  }

  // a bevel gear about the x axis, with its cone point at the origin. half = cone angle, from and to = distance from the point
  const bevel = (g, m, half, from, to, n) => {
    const sn = Math.sin(half), cs = Math.cos(half), wide = PI * to * sn / n, tall = wide * 1.05, geo = new T.BoxGeometry(to - from, tall, wide), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const l = p.getX(i) + (from + to) / 2, k = l / to, up = p.getY(i) > 0 ? .5 : -.62, w = p.getZ(i) * (up > 0 ? .62 : 1.25) * k, h = up * tall * k; p.setXYZ(i, l * cs - h * sn, l * sn + h * cs, w); } geo.computeVertexNormals();
    const o = new T.InstancedMesh(geo, m, n), q = new T.Object3D(); for (let i = 0; i < n; i++) { q.rotation.x = i / n * TAU; q.updateMatrix(); o.setMatrixAt(i, q.matrix); } g.add(o);
    const d = tall * .5, a = [from * cs + d * from / to * sn, from * sn - d * from / to * cs], b = [to * cs + d * sn, to * sn - d * cs]; turned(g, m, 'x', [[0, a[0]], [a[1], a[0]], [b[1], b[0]], [b[1] * .96, b[0] + .07], [0, b[0] + .07]], 48);
  };

  function differential() {
    const P = parts(['pinion', 'crown', 'planets', 'sides', 'shafts', 'clutch']), gold = mat(0xe0a02c, .85, .35, D), blue = mat(0x3f7fe8, .5, .35, D), green = mat(0x37a56b, .4, .4, D);
    // crown wheel (36 teeth) and pinion (10 teeth) share one cone point, so they really mesh
    const big = Math.atan(3.6), crown = new T.Group(); P.crown.add(crown); const face = new T.Group(); face.rotation.y = PI; crown.add(face); bevel(face, gold, big, .98, 1.36, 36); const hole = slab(crown, M.iron, ring(.3, 1.12), .08, 0, .01); hole.rotation.y = -PI / 2; hole.position.x = -.42;
    [-1, 1].forEach(s => { const e = slab(crown, M.cast, ring(.2, .74), .08, 0, .01); e.rotation.y = PI / 2; e.position.x = s * .74 - .04; box(crown, M.cast, 1.5, .12, .34, 0, s * .76, 0); });
    const pin = new T.Group(); pin.rotation.y = PI / 2; P.pinion.add(pin); const turnPin = new T.Group(); pin.add(turnPin); bevel(turnPin, gold, PI / 2 - big, .98, 1.36, 10); rod(turnPin, M.steel, 'x', .15, 1.5, 2.1); rod(turnPin, M.iron, 'x', .34, .1, 2.8); box(turnPin, M.red, .12, .1, .1, 2.8, .34, 0);
    bolts(crown, 'x', 10, .92, .05, -.47); bolts(crown, 'x', 6, .62, .045, .82);
    // two small gears on a cross pin, and a side gear for each wheel
    const ps = Math.atan(1.4), cross = new T.Group(); P.planets.add(cross); rod(cross, M.steel, 'y', .07, 1.5); const small = [1, -1].map(s => { const h = new T.Group(); h.rotation.z = s * PI / 2; cross.add(h); const g = new T.Group(); h.add(g); bevel(g, green, PI / 2 - ps, .34, .62, 10); return { g, s }; });
    const ends = [-1, 1].map(s => { const h = new T.Group(), a = new T.Group(); if (s < 0) h.rotation.y = a.rotation.y = PI; P.sides.add(h); P.shafts.add(a); const g = new T.Group(), q = new T.Group(); h.add(g); a.add(q); bevel(g, blue, ps, .34, .62, 14); rod(q, M.steel, 'x', .1, 1.9, 1.45); const w = new T.Group(); w.position.x = 2.4; q.add(w); roadWheel(w, M.rubber, .85, .4); box(w, M.red, .1, .16, .13, .2, .42, 0); return { g, q, s }; });
    const plates = [-1, 1].map(s => { const g = new T.Group(); P.clutch.add(g); for (let i = 0; i < 4; i++) { const o = slab(g, i % 2 ? M.steel : M.copper, ring(.16, i % 2 ? .5 : .58), .022, 0, 0); o.rotation.y = PI / 2; o.position.x = s * (.5 + i * .052) - .011; } return g; });
    const ice = mat(0xbfe6ff, .1, .15, { transparent: true, opacity: .75 }), road = mat(0x3a3f4a, 0, .95), pads = [-1, 1].map(s => { const o = box(P.shafts, road.clone(), 1.0, .07, 1.7, s * 2.4, -.9, 0); o.userData.keep = true; return o; });
    const speeds = [[1, 1], [.72, 1.28], [0, 2], [.92, 1.08]], say = [['Going straight', 'Both wheels turn at the same speed'], ['In a corner', 'The outside wheel turns faster'], ['One wheel on ice', 'It spins, and the other wheel stops'], ['Limited slip', 'Plates grip, so both wheels still pull']]; let now = -1, a = 0; const at = [0, 0]; let l = 1, r = 1;
    const model = { parts: P, wide: true, view: [.62, .42], pins: { pinion: [0, .15, -2.0], crown: [-.4, .9, .85], planets: [0, .5, .3], sides: [.5, -.2, .42], shafts: [1.5, 0, .1], clutch: [.6, -.35, .42] },
      step(t, dt, s) { const g = s.gear || 0; if (g !== now) { now = g; model.changed = true; P.clutch.visible = g === 3; pads.forEach((o, i) => { const c = g > 1 && i === 1; o.material.color.setHex(c ? 0xbfe6ff : 0x3a3f4a); o.material.roughness = c ? .1 : .95; }); }
        const e = Math.min(1, dt * 4), w = 1.15; l += (speeds[g][0] - l) * e; r += (speeds[g][1] - r) * e; a += dt * w; at[0] += dt * w * l; at[1] += dt * w * r; const d = (at[1] - at[0]) / 2;
        crown.rotation.x = a; cross.rotation.x = a; turnPin.rotation.x = 3.6 * a + PI / 10; ends.forEach((q, i) => { q.g.rotation.x = q.s * at[i]; q.q.rotation.x = q.s * at[i]; }); small.forEach(q => { q.g.rotation.x = q.s * -d * 1.4 + PI / 10; }); plates.forEach((q, i) => { q.rotation.x = at[i]; }); s.note = say[g]; } };
    return model;
  }

  function steering() {
    const P = parts(['wheel', 'column', 'pinion', 'rack', 'rods', 'arms', 'motor', 'tyres']), X = .65, pr = .17, arm = .5, base = 6, half = 1.62, ax = .42;
    // seen from behind the car, so left is left. The rack is ahead of the wheels.
    const wh = new T.Group(); wh.position.set(X, 1.5, 1.9); wh.rotation.x = -.42; P.wheel.add(wh); const rim = new T.Group(); wh.add(rim); mesh(rim, new T.TorusGeometry(.56, .055, 14, 60), M.dark); [0, PI, -PI / 2].forEach(a => { const h = new T.Group(); h.rotation.z = a; rim.add(h); box(h, M.cast, .5, .1, .04, .28, 0, 0); }); rod(rim, M.dark, 'z', .16, .1); box(rim, M.red, .1, .13, .13, 0, .56, 0);
    const col = [new T.Group(), new T.Group()], J = [X, .72, .75], C = [X, 1.5, 1.88], B = [X, .16, .17]; const shaft = (h, a, b) => { h.position.set(...a); h.quaternion.setFromUnitVectors(UP, new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); const n = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.Group(); h.add(g); rod(g, M.steel, 'y', .055, n, 0, n / 2); box(g, M.red, .03, n * .5, .03, 0, n * .5, .055); P.column.add(h); return g; }; const c1 = shaft(col[0], J, C), c2 = shaft(col[1], B, J); mesh(P.column, new T.SphereGeometry(.11, 20, 14), M.iron, ...J);
    [-.75, -.3].forEach(x => { box(P.rack, M.cast, .16, .34, .1, x, 0, -.13); bolt(P.rack, 'z', .035, x, .11, -.06); }); for (let i = 0; i < 4; i++) box(rim, M.dark, .03, .03, .02, .22 - i * .015, .05, .03);
    const eps = new T.Group(); eps.position.set(X, 1.1, 1.31); eps.quaternion.copy(col[0].quaternion); P.motor.add(eps); rod(eps, M.alu, 'y', .17, .24); rod(eps, M.alu, 'x', .17, .5, .36, 0, 0); rod(eps, M.dark, 'x', .18, .08, .64, 0, 0);
    const pg = new T.Group(); pg.position.set(X, 0, pr + .1); P.pinion.add(pg); const gz = slab(pg, M.brass, gearShape(10, pr * 2 / 10, .05), .26, -.13, .004); gz.rotation.x = PI / 2; rod(pg, M.steel, 'y', .05, .4, 0, .1, 0);
    const rk = new T.Group(); P.rack.add(rk); rod(rk, M.steel, 'x', .085, 2.1); const pitch = TAU * pr / 10; for (let i = -9; i <= 9; i++) box(rk, M.steel, pitch * .5, .16, .06, X + i * pitch, 0, .1); const tube = turned(P.rack, M.alu, 'x', [[.13, -1.15], [.15, -1.15], [.15, .12], [.13, .12], [.13, -1.15]], 40); [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) turned(P.rack, M.dark, 'x', [[.09, 0], [.17 - i * .012, .035], [.09, .07]], 24).position.x = s > 0 ? 1.06 + i * .055 : -1.13 - i * .055 - .07; });
    const side = [-1, 1].map(s => { const k = new T.Group(); k.position.set(s * half, 0, ax); P.arms.add(k); const w = new T.Group(); w.position.copy(k.position); P.tyres.add(w); const v = new T.Group(); v.position.x = s * .36; if (s < 0) v.rotation.y = PI; w.add(v); const spin = new T.Group(); v.add(spin); roadWheel(spin, M.rubber, .8, .42); rod(k, M.iron, 'y', .08, .6); box(k, M.iron, .1, .09, arm, 0, 0, -arm / 2); rod(k, M.iron, 'x', .09, .3, s * .15); const b = bar(P.rods, M.steel, .042), j = mesh(P.rods, new T.SphereGeometry(.075, 18, 12), M.brass); return { s, k, w, b, j }; });
    let d = 0; const say = [['Turning left', ''], ['Straight ahead', 'Both wheels point forwards'], ['Turning right', '']]; let first = true;
    return { parts: P, wide: true, view: [.3, .3], pins: { wheel: [X - .2, 2.0, 1.65], column: [X, .95, 1.1], pinion: [X, .05, .42], rack: [-.4, .1, .1], rods: [-1.3, .04, 0], arms: [half, .1, .2], motor: [X + .5, 1.1, 1.45], tyres: [-half - .36, .5, 1.05] },
      step(t, dt, s) { const g = s.gear ?? 1, want = (g - 1) * .5; if (first) { d = want; first = false; } d += (want - d) * Math.min(1, dt * 2.2); const x = arm * Math.sin(d), turnBy = x / pr; rk.position.x = x; pg.rotation.y = -turnBy; c1.rotation.y = c2.rotation.y = -turnBy; rim.rotation.z = -turnBy;
        // the inside wheel turns more than the outside one, so both follow circles round the same point
        const cot = 1 / Math.tan(Math.abs(d) || 1e-6), inner = Math.atan(1 / (cot - half / base)), outer = Math.atan(1 / (cot + half / base)); side.forEach(q => { const a = Math.sign(d) * (q.s === Math.sign(d) ? inner : outer); q.k.rotation.y = q.w.rotation.y = -a; const e = [q.s * half + arm * Math.sin(a), 0, ax - arm * Math.cos(a)]; span(q.b, [q.s * 1.12 + x, 0, 0], e); q.j.position.set(...e); });
        const deg = v => Math.round(v * 180 / PI); s.note = g === 1 ? say[1] : [say[g][0], `Inside wheel ${deg(inner)}°, outside wheel ${deg(outer)}°`]; } };
  }

  function cooling() {
    const P = parts(['radiator', 'fan', 'thermostat', 'pump', 'jacket', 'heater', 'tank']), glass = (c, o) => std({ color: c, transparent: true, opacity: o, depthWrite: false, roughness: .25, side: T.DoubleSide });
    const V = p => new T.Vector3(...p), hose = (g, pts, r = .11) => mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)), 40, r, 14), glass(0xdfe8f5, .38));
    const PU = [-.05, -.35, .66], ST = [-.05, 1.42, .66], top = [ST, [-.6, 1.62, .55], [-1.2, 1.5, .35], [-1.95, 1.3, .3]], low = [[-1.95, -.85, -.3], [-1.4, -.95, .1], [-.7, -.7, .55], PU], jack = [PU, [.4, -.38, .68], [1.45, -.3, .68], [1.5, .35, .68], [.4, .4, .68], [.4, .85, .68], [1.45, 1.0, .68], [.6, 1.4, .68], ST], by = [ST, [-.3, 1.0, .72], [-.32, .2, .72], PU], heat = [[1.45, 1.0, .68], [1.9, 1.15, .5], [2.45, 1.05, .3], [2.5, .55, .3], [2.4, .05, .3], [1.7, -.55, .6], [.6, -.72, .72], PU], rad = [[-1.95, 1.3, .3], [-1.95, .9, -.5], [-1.95, .5, .5], [-1.95, .1, -.5], [-1.95, -.3, .5], [-1.95, -.85, -.3]];
    hose(P.radiator, top); hose(P.radiator, low); hose(P.thermostat, by, .075); hose(P.heater, heat, .08);
    const core = mat(0xaab2bd, .6, .5, { transparent: true, opacity: .55, depthWrite: false }); box(P.radiator, core, .12, 1.9, 1.7, -1.95, .22, 0); for (let i = 0; i < 16; i++) { box(P.radiator, M.alu, .15, .035, 1.7, -1.95, -.68 + i * .12, 0); } { const fin = new T.InstancedMesh(new T.BoxGeometry(.1, 1.8, .008), M.iron, 56), o = new T.Object3D(); for (let i = 0; i < 56; i++) { o.position.set(-1.95, .22, -.82 + i * .03); o.updateMatrix(); fin.setMatrixAt(i, o.matrix); } P.radiator.add(fin); } [-1, 1].forEach(s => { box(P.radiator, M.alu, .2, 1.95, .05, -1.95, .22, s * .87); for (let i = 0; i < 9; i++) box(P.radiator, M.dark, .27, .22, .025, -1.95, .22 + s * 1.05, -.8 + i * .2); }); rod(P.radiator, M.dark, 'y', .1, .1, -1.95, 1.42, -.6); clip(P.radiator, 'x', .125, -1.72, 1.36, .32); clip(P.radiator, 'x', .125, -.36, 1.56, .61); clip(P.radiator, 'x', .125, -1.72, -.89, -.17); clip(P.radiator, 'x', .125, -.4, -.55, .6); [-1, 1].forEach(s => box(P.radiator, M.dark, .24, .2, 1.8, -1.95, .22 + s * 1.05, 0));
    const fan = new T.Group(); fan.position.set(-1.62, .22, 0); P.fan.add(fan); rod(fan, M.dark, 'x', .16, .14); for (let i = 0; i < 7; i++) { const h = new T.Group(); h.rotation.x = i / 7 * TAU; fan.add(h); const b = box(h, M.white, .03, .6, .24, 0, .42, 0); b.rotation.y = .6; } rod(fan, M.steel, 'x', .05, .2); [0, 1, 2].forEach(i => { const h = new T.Group(); h.position.set(-1.5, .22, 0); h.rotation.x = i / 3 * PI; P.fan.add(h); box(h, M.dark, .03, 1.55, .04); }); turned(P.fan, M.dark, 'x', [[.76, -1.68], [.82, -1.68], [.82, -1.5], [.76, -1.5], [.76, -1.68]], 48).position.y = .22;
    // engine block, with the water passages drawn on the front
    box(P.jacket, M.cast, 1.9, 1.3, 1.1, .85, -.05, .02); box(P.jacket, M.alu, 1.9, .62, 1.0, .85, .95, .02); box(P.jacket, M.dark, 1.8, .16, .85, .85, 1.34, .02); box(P.jacket, M.iron, 1.7, .3, .8, .85, -.84, .02); for (let i = 0; i < 4; i++) { const x = .19 + i * .44; box(P.jacket, M.iron, .035, 1.0, .04, x - .16, -.08, .58); rod(P.jacket, M.dark, 'y', .085, .16, x, 1.47, .02, 18); rod(P.jacket, M.steel, 'y', .04, .08, x, 1.58, .02, 6); bolt(P.jacket, 'y', .035, x + .2, 1.43, .34); bolt(P.jacket, 'y', .035, x + .2, 1.43, -.3); bolt(P.jacket, 'z', .035, x, -.8, .44); } box(P.jacket, M.dark, 1.94, .035, 1.12, .85, .62, .02); box(P.jacket, M.iron, 1.8, .035, 1.0, .85, -.69, .02); rod(P.jacket, M.yellow, 'y', .1, .07, 1.3, 1.46, .02, 24); rod(P.jacket, M.iron, 'x', .14, .3, 1.35, -.45, -.62, 24); rod(P.jacket, M.dark, 'y', .16, .34, 1.45, -.72, .58, 24); hose(P.jacket, jack.slice(0, -1).concat([ST]), .1);
    rod(P.pump, M.alu, 'z', .26, .2, PU[0], PU[1], .6); bolts(P.pump, 'z', 6, .22, .026, PU[0], PU[1], .71); const belt = new T.Group(); P.pump.add(belt); rod(belt, M.steel, 'z', .24, .1, PU[0], PU[1], .44); const imp = new T.Group(); imp.position.set(PU[0], PU[1], .74); P.pump.add(imp); rod(imp, M.steel, 'z', .07, .1); for (let i = 0; i < 6; i++) { const h = new T.Group(); h.rotation.z = i / 6 * TAU; imp.add(h); box(h, M.yellow, .04, .17, .08, 0, .13, 0); }
    mesh(P.thermostat, new T.SphereGeometry(.24, 28, 18), glass(0xfff0c8, .4), ...ST); bolts(P.thermostat, 'x', 2, .2, .03, ST[0] + .22, ST[1], ST[2]); const valve = new T.Group(); const spr = mesh(valve, coil(.09, .014, 4, .16), M.steel, .02, 0, 0); spr.rotation.z = -PI / 2; valve.position.set(...ST); P.thermostat.add(valve); rod(valve, M.copper, 'x', .19, .035, -.08); rod(valve, M.brass, 'x', .055, .22, .05);
    box(P.heater, M.dark, .42, .56, .12, 2.5, .55, .28); [-1, 1].forEach(s => box(P.heater, M.alu, .05, .64, .19, 2.5 + s * .24, .55, .28)); for (let i = 0; i < 15; i++) box(P.heater, M.alu, .45, .012, .17, 2.5, .29 + i * .037, .28);
    const tk = glass(0xffffff, .5); box(P.tank, tk, .55, .5, .4, -1.0, 2.2, -.35); box(P.tank, mat(0xe667a4, 0, .4), .5, .26, .35, -1.0, 2.1, -.35); rod(P.tank, M.dark, 'y', .12, .1, -1.0, 2.5, -.35, 14); rod(P.tank, M.dark, 'y', .145, .04, -1.0, 2.47, -.35, 24); [2.12, 2.32].forEach(y => box(P.tank, M.dark, .16, .014, .01, -.86, y, -.145)); [-1, 1].forEach(s => box(P.tank, tk, .08, .06, .3, -1 + s * .3, 2.36, -.35)); pipe(P.tank, M.dark, [[-1.0, 1.95, -.35], [-1.2, 1.7, -.35], [-1.7, 1.55, -.3], [-1.95, 1.3, -.3]], .035);
    const loop = l => new T.CatmullRomCurve3(l.flatMap((q, i) => i ? q.slice(1) : q).slice(0, -1).map(V), true), routes = [[loop([jack, top, rad, low]), 26], [loop([jack, by]), 16], [loop([jack.slice(0, 7), heat]), 14]];
    const hotC = new T.Color(0xf0200a), coldC = new T.Color(0x0a6cf0), warmC = new T.Color(0xffb02e), dots = routes.flatMap(([c, n], r) => { c.arcLengthDivisions = 400; const len = c.getLength(); return Array.from({ length: n }, (_, i) => { const o = mesh(P.jacket, new T.SphereGeometry(.066, 12, 8), new T.MeshBasicMaterial({ color: 0x2fa8ff, toneMapped: false, transparent: true, depthTest: false })); o.renderOrder = 5; o.userData.keep = true; return { o, r, c, len, k: i / n, h: 0 }; }); });
    const wind = Array.from({ length: 12 }, (_, i) => { const o = rod(P.radiator, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 }), 'x', .014, .34, 0, 0, 0, 6); o.userData.keep = true; return { o, k: i / 12, y: -.5 + (i * 5 % 12) / 8, z: -.7 + (i * 7 % 12) / 8.5 }; });
    let open = 0, sp = 0, now = -1; const v = new T.Vector3(), say = [['Cold engine', 'The thermostat is shut, so it warms up fast'], ['Hot engine', 'The thermostat opens and the radiator cools it'], ['Stuck in traffic', 'No wind, so the electric fan switches on']];
    const model = { parts: P, wide: true, view: [-.3, .2], pins: { radiator: [-1.95, .7, .86], fan: [-1.62, .5, .5], thermostat: [ST[0], ST[1], .86], pump: [PU[0], PU[1], .8], jacket: [1.45, .0, .78], heater: [2.6, .5, .38], tank: [-1.0, 2.2, -.15] },
      step(t, dt, s) { const g = s.gear || 0, e = Math.min(1, dt * 3); if (g !== now) { if (now < 0) open = g ? 1 : 0; now = g; } open += ((g ? 1 : 0) - open) * e; sp += ((g === 2 ? 14 : 0) - sp) * e; fan.rotation.x += dt * sp; imp.rotation.z -= dt * 6; valve.position.x = ST[0] + .1 - open * .14;
        dots.forEach(q => { q.k = (q.k + dt * .75 / q.len) % 1; q.c.getPointAt(q.k, v); q.o.position.copy(v); const inRad = v.x < -1.8, y = (1.3 - v.y) / 2.15, col = q.o.material.color; if (!q.r) { q.o.visible = open > .4; if (inRad) col.lerpColors(hotC, coldC, Math.max(0, Math.min(1, y))); else if (v.x < -.1 ? v.y < 0 : false) col.copy(coldC); else if (v.x < -.1) col.copy(hotC); else col.lerpColors(coldC, hotC, Math.max(0, Math.min(1, (v.y + .4) / 1.5))); } else { if (q.r === 1) q.o.visible = open < .6; col.copy(open > .5 ? hotC : warmC); } });
        wind.forEach(q => { const k = (t * (g === 2 ? .5 : .9) + q.k) % 1; q.o.visible = g > 0; q.o.position.set(-3.1 + k * 1.9, q.y + .1, q.z); q.o.material.opacity = Math.sin(k * PI) * .6; }); s.note = say[g]; } };
    return model;
  }

  function autoBoxes() {
    const ids = ['engine', 'clutch', 'clutch2', 'shaft', 'shaft2', 'gears', 'robot', 'pump', 'stator', 'turbine', 'planets', 'pulleys', 'belt', 'output'], P = parts(ids), kinds = [{}, {}, {}, {}], sub = (k, id) => kinds[k][id] ??= (g => { P[id].add(g); return g; })(new T.Group());
    const gold = mat(0xe0a02c, .8, .38, D), blue = mat(0x3f7fe8, .5, .38, D), grey = 0x9aa0a8, Y = .62, md = .05, live = 0xf2a51f;
    const fly = k => { const g = new T.Group(); sub(k, 'engine').add(g); const f = slab(g, M.steel, ring(.2, 1.02), .14, 0, .015); f.rotation.y = PI / 2; const teeth = new T.InstancedMesh(new T.BoxGeometry(.12, .07, .045), M.iron, 70), o = new T.Object3D(); for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; o.position.set(.07, 1.05 * Math.cos(a), 1.05 * Math.sin(a)); o.rotation.x = a; o.updateMatrix(); teeth.setMatrixAt(i, o.matrix); } g.add(teeth); rod(g, M.iron, 'x', .24, .5, -.2); bolts(g, 'x', 6, .32, .045, .17); return g; };
    // a pair of gears: the top one on its shaft, the bottom one on the output
    const pair = (k, a, b, x, m) => { const A = new T.Group(), B = new T.Group(); A.position.set(x, Y, 0); B.position.set(x, -Y + .02, 0); sub(k, 'gears').add(A, B); const ga = slab(A, m.clone(), gearShape(a, md, .09), .2, -.1, .006), mb = mat(grey, .85, .4, D), gb = slab(B, mb, gearShape(b, md, .1), .2, -.1, .006); A.rotation.y = B.rotation.y = PI / 2; const hubb = slab(B, M.iron, ring(.1, .2), .26, -.13, .004); return { ga, gb, mb, r: a / b, off: PI / 2 + PI / b }; };
    const turnPair = (q, a) => { q.ga.rotation.z = -PI / 2 + a; q.gb.rotation.z = q.off - a * q.r; };
    const plate = (g, m, r0, r1) => { const o = slab(g, m, ring(r0, r1), .06, -.03, .006); o.rotation.y = PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = (r0 + r1) / 2; box(g, M.dark, .075, r1 - r0, .02, 0, q * Math.cos(a), q * Math.sin(a)).rotation.x = a; } };
    // 0: one clutch, worked by a robot
    const f0 = fly(0); f0.position.set(-2.0, Y, 0); const c0 = new T.Group(); sub(0, 'clutch').add(c0); plate(c0, M.lining, .42, .92); { const o = slab(c0, M.alu, ring(.1, .44), .03, -.015, 0); o.rotation.y = PI / 2; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(c0, M.yellow, 'x', .05, .09, 0, .29 * Math.cos(a), .29 * Math.sin(a), 14); } }
    const s0 = new T.Group(); s0.position.y = Y; sub(0, 'shaft').add(s0); rod(s0, M.steel, 'x', .085, 3.3, .1); box(s0, M.red, .3, .03, .03, -1.1, .09, 0); const p0 = [[14, 34], [20, 28], [26, 22], [30, 18]].map(([a, b], i) => pair(0, a, b, -.55 + i * .62, gold)), o0 = new T.Group(); o0.position.y = -Y + .02; sub(0, 'output').add(o0); rod(o0, M.steel, 'x', .1, 3.4, .55); rod(o0, M.iron, 'x', .3, .12, 2.2); bolts(o0, 'x', 4, .2, .04, 2.28); box(o0, M.red, .1, .1, .1, 2.2, .3, 0);
    const rb = new T.Group(); sub(0, 'robot').add(rb); box(rb, M.dark, .7, .3, .42, .4, 1.72, -.1); box(rb, M.alu, .5, .05, .3, .4, 1.89, -.1); rod(rb, M.alu, 'x', .13, .6, -.32, 1.66, -.1); const ram = rod(rb, M.steel, 'x', .045, .7, -.8, 1.66, -.1); const lever = box(rb, M.red, .06, .95, .1, -1.15, 1.25, -.05); [0, 1, 2].forEach(i => pipe(rb, M.red, [[.2 + i * .15, 1.58, .1], [.2 + i * .15, 1.42, .16], [.1 + i * .3, 1.3, .1]], .02));
    // 1: two clutches, one shaft inside the other
    const f1 = fly(1); f1.position.set(-2.0, Y, 0); const cA = new T.Group(), cB = new T.Group(); sub(1, 'clutch').add(cA); sub(1, 'clutch2').add(cB); plate(cA, gold, .58, .94); plate(cB, blue, .24, .52);
    const sA = new T.Group(), sB = new T.Group(); sA.position.y = sB.position.y = Y; sub(1, 'shaft').add(sA); sub(1, 'shaft2').add(sB); rod(sA, gold, 'x', .06, 3.5, .15); { const o = slab(sA, gold, ring(.05, .6), .03, 0, 0); o.rotation.y = PI / 2; o.position.x = -1.62; } turned(sB, blue, 'x', [[.075, -1.5], [.13, -1.5], [.13, .22], [.075, .22], [.075, -1.5]], 32); box(sA, M.red, .16, .03, .03, 1.8, .07, 0); box(sB, M.white, .3, .03, .03, -1.0, .135, 0);
    const p1 = [[14, 34, 1.32, gold], [20, 28, -.42, blue], [26, 22, .7, gold], [30, 18, .1, blue]].map(([a, b, x, m]) => pair(1, a, b, x, m)), o1 = new T.Group(); o1.position.y = -Y + .02; sub(1, 'output').add(o1); rod(o1, M.steel, 'x', .1, 3.4, .55); rod(o1, M.iron, 'x', .3, .12, 2.2); bolts(o1, 'x', 4, .2, .04, 2.28); box(o1, M.red, .1, .1, .1, 2.2, .3, 0);
    // 2: torque converter: three bladed wheels in oil, then a planet gear set
    const vane = (id, m, x, dir, n, r0, r1, deep) => { const g = new T.Group(); g.position.x = x; sub(2, id).add(g); if (deep) turned(g, m, 'x', Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [(r0 + r1) / 2 - Math.cos(a) * (r1 - r0) / 2, dir * Math.sin(a) * deep]; }), 56); else { turned(g, m, 'x', [[r1, -.1], [r1 + .04, -.1], [r1 + .04, .1], [r1, .1]], 48); turned(g, m, 'x', [[r0 - .04, -.1], [r0, -.1], [r0, .1], [r0 - .04, .1]], 40); }
      for (let i = 0; i < n; i++) { const h = new T.Group(); h.rotation.x = i / n * TAU; g.add(h); const b = box(h, deep ? M.alu : m, deep ? deep * .8 : .2, r1 - r0 - .02, .018, deep ? dir * deep * .38 : 0, (r0 + r1) / 2, 0); b.rotation.y = deep ? 0 : .7; } return g; };
    const tu = vane('turbine', blue, -1.62, -1, 22, .3, 1.05, .34), st = vane('stator', mat(0x37a56b, .4, .4, D), -1.36, 1, 11, .2, .5, 0), pu = vane('pump', gold, -1.1, 1, 24, .3, 1.05, .34); rod(tu, M.steel, 'x', .09, 2.2, 1.0); rod(sub(2, 'engine'), M.iron, 'x', .2, .4, -2.2); const f2 = new T.Group(); sub(2, 'engine').add(f2); f2.position.x = -2.1; { const o = slab(f2, M.steel, ring(.15, .7), .06, 0, .01); o.rotation.y = PI / 2; bolts(f2, 'x', 6, .5, .045, .08); }
    const drops = Array.from({ length: 36 }, (_, i) => { const o = mesh(sub(2, 'pump'), new T.SphereGeometry(.03, 10, 8), new T.MeshBasicMaterial({ color: 0xffd84a, toneMapped: false })); o.userData.keep = true; return { o, k: i / 36 * TAU * 5, a: i / 36 * TAU }; });
    const gm = .045, ns = 20, np = 14, nr = 48, rad = gm * (ns + np) / 2, set = new T.Group(); set.position.x = 1.0; sub(2, 'planets').add(set); const sun = new T.Group(), carrier = new T.Group(); set.add(sun, carrier); { const o = slab(sun, blue, gearShape(ns, gm, .08), .24, -.12, .004); o.rotation.y = PI / 2; } const mini = [0, 1, 2].map(i => { const h = new T.Group(); h.rotation.x = i / 3 * TAU; carrier.add(h); const g = new T.Group(); g.position.y = rad; h.add(g); const o = slab(g, gold, gearShape(np, gm, .06), .24, -.12, .004); o.rotation.y = PI / 2; rod(g, M.steel, 'x', .055, .5, .1); return g; });
    { const R = gm * nr / 2, o = slab(set, M.iron, ring(R + .05, R + .19), .3, -.15, .008); o.rotation.y = PI / 2; const t = new T.InstancedMesh(new T.BoxGeometry(.28, .1, .06), M.iron, nr), q = new T.Object3D(); for (let i = 0; i < nr; i++) { const a = (i + .5) / nr * TAU; q.position.set(0, (R + .03) * Math.cos(a), (R + .03) * Math.sin(a)); q.rotation.x = a; q.updateMatrix(); t.setMatrixAt(i, q.matrix); } set.add(t); const e = slab(carrier, M.cast, ring(.09, rad + .16), .05, .17, .006); e.rotation.y = PI / 2; } const o2 = new T.Group(); sub(2, 'output').add(o2); rod(o2, M.steel, 'x', .1, 1.0, 1.75); rod(o2, M.iron, 'x', .3, .12, 2.25); bolts(o2, 'x', 4, .2, .04, 2.33); box(o2, M.red, .1, .1, .1, 2.25, .3, 0);
    // 3: a steel belt between two pairs of cones
    const cones = [1, -1].map(s => { const g = new T.Group(); g.position.y = s * .84; sub(3, s > 0 ? 'pulleys' : 'output').add(g); const m = s > 0 ? gold : blue, side = [-1, 1].map(d => { const h = new T.Group(); g.add(h); turned(h, m, 'x', d < 0 ? [[0, -.42], [.76, -.42], [.78, -.36], [.78, -.3], [.12, 0], [0, 0]] : [[0, 0], [.12, 0], [.78, .3], [.78, .36], [.76, .42], [0, .42]], 56); bolts(h, 'x', 6, .5, .035, d * .43); return h; }); rod(g, M.steel, 'x', .1, 3.0, s > 0 ? -.55 : .55); rod(g, M.iron, 'x', .3, .12, s > 0 ? -2.0 : 2.0); box(g, M.red, .1, .1, .1, s > 0 ? -2.0 : 2.0, .3, 0); return { g, side }; }), NB = 96, links = new T.InstancedMesh(new T.BoxGeometry(.3, .1, .034), M.steel, NB), bo = new T.Object3D(); sub(3, 'belt').add(links); links.userData.keep = true; links.frustumCulled = false;
    const shows = [['engine', 'clutch', 'shaft', 'gears', 'robot', 'output'], ['engine', 'clutch', 'clutch2', 'shaft', 'shaft2', 'gears', 'output'], ['engine', 'pump', 'stator', 'turbine', 'planets', 'output'], ['pulleys', 'belt', 'output']], K = [1.7, .7];
    let now = -1, gear = 0, wait = 0, e = 0, a1 = 0, a2 = 0, out = 0, cl = 0, cw = 1, bt = 0, tt = 0, ps = 0;
    const model = { parts: P, wide: true, view: [.55, .24], pins: Object.fromEntries(ids.map(k => [k, [0, 0, 0]])),
      step(t, dt, s) { const g = s.gear || 0, pin = model.pins; if (g !== now) { now = g; model.changed = true; gear = 0; wait = 0; cw = 1; ids.forEach(id => { P[id].visible = shows[g].includes(id); }); kinds.forEach((q, i) => Object.values(q).forEach(o => { o.visible = i === g; })); }
        wait += dt; const w = 1.5, ez = Math.min(1, dt * 7); pin.engine = [-2.0, g === 2 ? .5 : Y + .75, .35]; pin.output = [2.2, g === 3 ? -.75 : g === 2 ? 0 : -Y, .3];
        if (g === 0) { const open = wait > 2.4; if (wait > 3.3) { wait = 0; gear = (gear + 1) % 4; } cl += ((open ? 1 : 0) - cl) * ez; const v = w * (open ? .35 : 1); e += dt * 2.2 * (gear === 3 ? .85 : 1); a1 += dt * 2.2 * (1 - cl * .5); out += dt * v * p0[gear].r * 1.3; f0.rotation.x = e; c0.position.set(-1.72 + cl * .2, Y, 0); c0.rotation.x = s0.rotation.x = a1; o0.rotation.x = -out; p0.forEach((q, i) => { turnPair(q, a1); q.mb.color.setHex(i === gear && !open ? live : grey); }); ram.position.x = -.8 + cl * .16; lever.rotation.z = -cl * .16;
          pin.clutch = [-1.7 + cl * .2, Y + .6, .55]; pin.shaft = [-1.1, Y, .1]; pin.gears = [.7, .1, .45]; pin.robot = [.6, 1.75, .12]; s.note = open ? ['Changing gear', 'The clutch opens, so the push stops for a moment'] : [`Gear ${gear + 1}`, 'One clutch joins the engine to the gears']; }
        if (g === 1) { if (wait > 2.8) { wait = 0; gear = (gear + 1) % 4; } const odd = gear % 2 === 0, nx = (gear + 1) % 4, rO = p1[odd ? gear : nx].r, rE = p1[odd ? nx : gear].r; K[0] += (w / rO * .7 - K[0]) * ez; K[1] += (w / rE * .7 - K[1]) * ez; a1 += dt * K[0]; a2 += dt * K[1]; out += dt * w * .7; e += dt * (odd ? K[0] : K[1]); cl += ((odd ? 0 : 1) - cl) * ez; f1.rotation.x = e; cA.position.set(-1.72 + cl * .14, Y, 0); cB.position.set(-1.58 - cl * .14, Y, 0); sA.rotation.x = cA.rotation.x = a1; sB.rotation.x = cB.rotation.x = a2; o1.rotation.x = -out; p1.forEach((q, i) => { turnPair(q, i % 2 ? a2 : a1); q.mb.color.setHex(i === gear ? live : i === nx ? 0xffe2a0 : grey); });
          pin.clutch = [cA.position.x, Y + .7, .4]; pin.clutch2 = [-1.6, Y - .1, .42]; pin.shaft = [1.85, Y, .08]; pin.shaft2 = [-.95, Y, .14]; pin.gears = [.7, -.1, .4]; s.note = [`Gear ${gear + 1}, clutch ${odd ? 1 : 2}`, `Gear ${nx + 1} is ready and waiting`]; }
        if (g === 2) { tt = Math.min(1, wait / 5); if (wait > 7) wait = 0; const slip = .25 + .72 * tt; e += dt * 2.6; bt += dt * 2.6 * slip; f2.rotation.x = pu.rotation.x = e; tu.rotation.x = bt; st.rotation.x += dt * (slip > .88 ? 2.0 : 0); sun.rotation.x = bt; const c = bt * ns / (ns + nr); carrier.rotation.x = c; mini.forEach(m => { m.rotation.x = -(bt - c) * ns / np + PI / np; }); o2.rotation.x = c;
          drops.forEach(d => { const u = d.k + t * 3, x = -1.36 + Math.cos(u) * .36, r = .68 + Math.sin(u) * .3, a = d.a + e * .8; d.o.position.set(x, r * Math.cos(a), r * Math.sin(a)); }); pin.pump = [-.95, .75, .72]; pin.stator = [-1.36, -.3, .35]; pin.turbine = [-1.75, -.7, .72]; pin.planets = [1.05, .5, .3]; s.note = slip < .88 ? ['Pulling away', 'Oil from the pump wheel pushes the turbine'] : ['Cruising', 'Both wheels turn at nearly the same speed']; }
        if (g === 3) { const m = .5 + .5 * Math.sin(t * .7 - 1.4), r1 = .32 + .36 * m, r2 = .7 - .37 * m; [[0, r1], [1, r2]].forEach(([i, r]) => { cones[i].side.forEach((h, d) => { h.position.x = (d ? 1 : -1) * Math.max(.02, .17 - (r - .12) * .4545); }); }); const L = 1.68, b = Math.asin((r1 - r2) / L), run = L * Math.cos(b), A1 = PI + 2 * b, A2 = PI - 2 * b, all = r1 * A1 + r2 * A2 + 2 * run; bt = (bt + dt * 1.1) % (all / NB); ps += dt * 1.1 / r1; out += dt * 1.1 / r2; cones[0].g.rotation.x = ps; cones[1].g.rotation.x = out;
          for (let i = 0; i < NB; i++) { let u = i / NB * all + bt, y, z, h; if (u < r1 * A1) { h = -A1 / 2 + u / r1; y = .84 + r1 * Math.cos(h); z = r1 * Math.sin(h); } else if ((u -= r1 * A1) < run) { h = A1 / 2; const y0 = .84 + r1 * Math.cos(h), z0 = r1 * Math.sin(h), y1 = -.84 + r2 * Math.cos(h), z1 = r2 * Math.sin(h); y = y0 + (y1 - y0) * u / run; z = z0 + (z1 - z0) * u / run; } else if ((u -= run) < r2 * A2) { h = A1 / 2 + u / r2; y = -.84 + r2 * Math.cos(h); z = r2 * Math.sin(h); } else { u -= r2 * A2; h = -A1 / 2; const y1 = .84 + r1 * Math.cos(h), z1 = r1 * Math.sin(h), y0 = -.84 + r2 * Math.cos(h), z0 = r2 * Math.sin(h); y = y0 + (y1 - y0) * u / run; z = z0 + (z1 - z0) * u / run; } bo.position.set(0, y, z); bo.rotation.x = h; bo.updateMatrix(); links.setMatrixAt(i, bo.matrix); } links.instanceMatrix.needsUpdate = true;
          pin.pulleys = [-.35, 1.2, .5]; pin.belt = [.1, 0, r1 * .5 + r2 * .5 + .03]; pin.output = [.35, -1.1, .5]; s.note = r1 < r2 ? ['Low gear', 'Small circle on top, big circle below: strong but slow'] : ['High gear', 'Big circle on top, small circle below: fast and calm']; } } };
    return model;
  }

  function exhaust() {
    const P = parts(['manifold', 'sensor', 'cat', 'flexi', 'resonator', 'silencer', 'tip']), st = mat(0xbfc4ca, .92, .34, D), hotm = mat(0xa8805f, .9, .4, D), glow = mat(0x8c5f45, .85, .45, D), back = PI / 2 - .12, half = PI + .24; st.bumpMap = M.alu.bumpMap; st.bumpScale = .2;
    const tube = (g, m, pts, r = .15) => mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 50, r, 20), m), weld = (g, x, y, z, r = .165) => turned(g, M.iron, 'x', [[r - .02, x - .025], [r + .012, x], [r - .02, x + .025]], 32).position.set(0, y, z);
    // four pipes from the engine join into one
    const prim = [-.75, -.25, .25, .75].map((z, i) => { const pts = [[-2.95, .85, z], [-2.6, .8, z], [-2.25, .35, z * .6], [-1.95, .05, z * .22], [-1.7, 0, 0]]; tube(P.manifold, glow, pts, .115); return pts; }); box(P.manifold, M.iron, .1, .34, 1.95, -2.98, .85, 0); [-1, -.5, 0, .5, 1].forEach(z => [-1, 1].forEach(s => bolt(P.manifold, 'x', .035, -2.9, .85 + s * .11, z * .92))); turned(P.manifold, glow, 'x', [[.24, -1.86], [.2, -1.7], [.15, -1.5]], 32);
    tube(P.manifold, hotm, [[-1.6, 0, 0], [-1.4, 0, 0], [-1.2, 0, 0]]); rod(P.sensor, M.steel, 'y', .06, .2, -1.38, .22, 0, 6); rod(P.sensor, M.iron, 'y', .04, .18, -1.38, .4, 0, 16); pipe(P.sensor, M.dark, [[-1.38, .48, 0], [-1.36, .7, 0], [-1.2, .85, -.1], [-1.0, .95, -.3]], .022);
    // cat, cut open: a honeycomb
    turned(P.cat, hotm, 'x', [[.15, -1.22], [.38, -.98], [.38, -.38], [.15, -.14]], 48, back, half); { const brick = new T.Shape(); brick.absarc(0, 0, .35, PI * .5 - .1, PI * 1.5 + .1); const o = slab(P.cat, mat(0xcdb88c, .1, .8, D), ring(.01, .345, PI / 2 - .1, PI * 1.5 + .1), .5, 0, 0); o.rotation.y = PI / 2; o.position.x = -.93; for (let i = 0; i < 9; i++) box(P.cat, mat(0x8f7a50, .1, .8), .5, .012, .012, -.68, -.3 + i * .075, .035); for (let i = 0; i < 12; i++) box(P.cat, mat(0x8f7a50, .1, .8), .01, .64, .012, -.9 + i * .042, 0, .035); }
    // flexi pipe, then a small resonator
    { const pts = []; for (let i = 0; i <= 26; i++) pts.push([.16 + (i % 2) * .035, -.14 + i * .016]); turned(P.flexi, M.alu, 'x', pts, 40); weld(P.flexi, -.13, 0, 0, .19); weld(P.flexi, .29, 0, 0, .19); }
    tube(P.resonator, st, [[.27, 0, 0], [.4, 0, 0], [.55, 0, 0]]); turned(P.resonator, st, 'x', [[.15, .5], [.27, .6], [.27, 1.1], [.15, 1.2]], 40, back, half); turned(P.resonator, mat(0xe3c65f, 0, 1, D), 'x', [[.17, .64], [.25, .64], [.25, 1.06], [.17, 1.06], [.17, .64]], 40, back, half); const holes = (g, x0, x1, y, z, r) => { turned(g, st, 'x', [[r, x0], [r, x1]], 28).position.set(0, y, z); const n = Math.round((x1 - x0) / .075), im = new T.InstancedMesh(new T.CylinderGeometry(.016, .016, .02, 8), M.dark, n * 8), o = new T.Object3D(); for (let i = 0; i < n * 8; i++) { const a = (i % 8) / 8 * TAU + (i >> 3) * .4; o.position.set(x0 + .04 + (i >> 3) * .075, y + r * Math.cos(a), z + r * Math.sin(a)); o.rotation.x = a; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } g.add(im); }; holes(P.resonator, .55, 1.15, 0, 0, .13);
    // over the axle and into the silencer
    const over = [[1.15, 0, 0], [1.35, .04, 0], [1.6, .2, -.05], [1.85, .1, -.02], [2.02, 0, 0]]; tube(P.resonator, st, over); const sil = new T.Shape(); const rr = (w, h, r) => { sil.moveTo(-w + r, -h); sil.lineTo(w - r, -h); sil.absarc(w - r, -h + r, r, -PI / 2, 0); sil.lineTo(w, h - r); sil.absarc(w - r, h - r, r, 0, PI / 2); sil.lineTo(-w + r, h); sil.absarc(-w + r, h - r, r, PI / 2, PI); sil.lineTo(-w, -h + r); sil.absarc(-w + r, -h + r, r, PI, PI * 1.5); };
    rr(.52, .34, .2); const X0 = 2.0, X1 = 3.1, wall = (x, d = .025, m = st) => { const o = slab(P.silencer, m, sil, d, 0, 0); o.rotation.y = PI / 2; o.position.x = x; return o; }; box(P.silencer, st, X1 - X0, .025, .86, (X0 + X1) / 2, -.34, -.1); box(P.silencer, st, X1 - X0, .025, .7, (X0 + X1) / 2, .34, -.2); box(P.silencer, st, X1 - X0, .5, .025, (X0 + X1) / 2, 0, -.52); wall(X0); wall(X1); wall(2.36, .02, M.alu); wall(2.74, .02, M.alu); holes(P.silencer, 2.0, 2.74, 0, .22, .1); holes(P.silencer, 2.36, 2.74, 0, 0, .1); holes(P.silencer, 2.36, 3.1, 0, -.24, .1);
    [.1, -.34].forEach(z => { tube(P.tip, st, [[3.08, 0, z], [3.25, 0, z], [3.4, 0, z]], .11); turned(P.tip, M.steel, 'x', [[.125, 3.32], [.15, 3.34], [.15, 3.62], [.125, 3.62], [.125, 3.32]], 36).position.z = z; }); [[-.05, -.02], [1.3, 0], [2.55, 0]].forEach(([x], i) => { if (i) { box(P.silencer, M.dark, .12, .16, .05, x + (i === 1 ? .3 : 0), i === 1 ? .42 : .45, -.1); } });
    const pathTo = (p, z) => [...p, [-1.4, 0, 0], [-1, 0, .12], [-.4, 0, .12], [0, 0, 0], [.4, 0, 0], ...over.slice(0, 4), [2.05, 0, .2], [2.6, 0, .22], [2.85, 0, .2], [2.88, 0, .02], [2.6, 0, 0], [2.2, 0, -.02], [2.16, 0, -.22], [2.6, 0, -.24], [3.05, 0, z], [3.6, 0, z], [4.1, .03, z]], cs = prim.map((p, i) => new T.CatmullRomCurve3(pathTo(p, i % 2 ? .1 : -.34).map(q => new T.Vector3(...q)))), v = new T.Vector3(), H = new T.Color(0xff5a1f), Mx = new T.Color(0xffc04a), Cc = new T.Color(0xcfe0f2), order = [0, 2, 3, 1];
    const dots = Array.from({ length: 64 }, (_, i) => { const c = i % 4, o = mesh(P.tip, new T.SphereGeometry(.052, 10, 8), new T.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, depthTest: false, toneMapped: false })); o.renderOrder = 5; o.userData.keep = true; return { o, c, k: (Math.floor(i / 16) + order.indexOf(c) / 4) / 4 + (i >> 2) % 4 * .008 }; });
    return { parts: P, wide: true, view: [-.24, .34], pins: { manifold: [-2.45, .6, .5], sensor: [-1.38, .42, .06], cat: [-.68, .1, .1], flexi: [.07, .05, .19], resonator: [.85, .05, .2], silencer: [2.5, .1, .3], tip: [3.5, .05, .24] },
      step(t, dt, s) { dots.forEach(d => { const k = (d.k + t * .11) % 1; cs[d.c].getPointAt(k, v); d.o.position.copy(v); const c = d.o.material.color; k < .4 ? c.lerpColors(H, Mx, k / .4) : c.lerpColors(Mx, Cc, (k - .4) / .6); d.o.material.opacity = Math.min(1, k * 20, (1 - k) * 12); }); glow.emissive.setHex(0xff3a00); glow.emissiveIntensity = .12 + .04 * Math.sin(t * 6); s.note = ['Hot gas on its way out', 'It cools down and gets quieter as it goes']; } };
  }

  // engines by shape: every piston is placed from its real crank angle, so the timing is right
  function engineShapes() {
    const ids = ['pistons', 'rods', 'crank', 'block', 'valves', 'flywheel'], P = parts(ids), R = .3, L = .92, B = .27, H = 1.34;
    const glass = std({ color: 0xaecbe8, metalness: .1, roughness: .15, transparent: true, opacity: .24, depthWrite: false, side: T.DoubleSide }), lit = 0xff9a2e;
    // a = which way the cylinder leans, p = where its crank pin points, x = place along the crank, f = when it fires
    const list = [
      [0, 1, 2, 3].map(i => ({ a: 0, p: [0, PI, PI, 0][i], x: (i - 1.5) * .68, f: [0, 540, 180, 360][i] })),
      [0, 1, 2, 3].flatMap(i => [-1, 1].map(s => ({ a: s * PI / 4, p: [0, 90, 270, 180][i] * PI / 180, x: (i - 1.5) * .74 + s * .1, pair: 1 }))),
      [0, 1].flatMap(i => [-1, 1].map(s => ({ a: s * PI / 2, p: (i ? PI : 0) + s * PI / 2, x: (i - .5) * .95 + s * .2 }))),
      [0, 1, 2, 3, 4, 5].map(i => ({ a: (i % 2 ? 1 : -1) * 7.5 * PI / 180, x: (i - 2.5) * .44, f: [0, 480, 240, 600, 120, 360][i], vr: 1 }))];
    const kinds = list.map((cy, k) => {
      const G = Object.fromEntries(ids.map(id => { const g = new T.Group(); P[id].add(g); return [id, g]; })), spin = new T.Group(), half = Math.max(...cy.map(c => Math.abs(c.x))) + .38; G.crank.add(spin);
      if (k === 3) cy.forEach(c => { c.p = c.a - c.f * PI / 180; });
      // two cylinders reach the top together, so they take turns, one crank turn apart
      if (cy[0].f === undefined) { const seen = {}; cy.forEach(c => { const d = Math.round(((c.a - c.p) * 180 / PI % 360 + 360) % 360) % 360; c.f = d + (seen[d] ? 360 : 0); seen[d] = 1; }); }
      rod(spin, M.steel, 'x', .1, .3, -half - .05); rod(spin, M.steel, 'x', .1, .3, half + .05); const done = new Set();
      cy.forEach(c => { const key = c.pair ? Math.round((c.x - Math.sign(c.a) * .1) * 100) : c.x, w = c.pair ? .22 : .12, x = c.pair ? key / 100 : c.x; if (done.has(key)) return; done.add(key); rod(spin, M.steel, 'x', .075, w * 2 + .04, x, R * Math.cos(c.p), R * Math.sin(c.p), 24);
        [-1, 1].forEach(s => { const h = new T.Group(); h.position.x = x + s * (w + .03); h.rotation.x = c.p; spin.add(h); const sh = new T.Shape(); sh.moveTo(-.12, R + .08); sh.absarc(0, R, .12, PI, 0, true); sh.lineTo(.14, 0); sh.absarc(0, 0, .3, 0, -PI, true); sh.lineTo(-.12, R); const o = slab(h, M.iron, sh, .05, 0, .008); o.rotation.y = PI / 2; o.position.x = -.025; }); });
      const xs = [...new Set(cy.map(c => c.x))].sort((a, b) => a - b); for (let i = 1; i < xs.length; i++) rod(spin, M.steel, 'x', .085, .3, (xs[i] + xs[i - 1]) / 2, 0, 0, 24);
      cy.forEach(c => { const q = o => { o.rotation.x = c.a; return o; }, ps = q(new T.Group()); G.pistons.add(ps); c.ps = ps; const m = M.alu.clone(); c.m = m; rod(ps, m, 'y', B - .015, .3, 0, .06, 0, 36); [.1, .15].forEach(y => rod(ps, M.dark, 'y', B - .008, .02, 0, y, 0, 36)); rod(ps, M.steel, 'x', .05, .36, 0, 0, 0, 18);
        const r = new T.Group(); G.rods.add(r); c.rod = bar(r, M.cast, .05); c.big = slab(r, M.cast, ring(.075, .13), .1, -.05, .006); c.big.rotation.y = PI / 2;
        const bl = q(new T.Group()); bl.position.x = c.x; G.block.add(bl); const tube = mesh(bl, new T.CylinderGeometry(B, B, .86, 40, 1, true), glass, 0, H - .16, 0); tube.renderOrder = 3; [-.58, .27].forEach(y => { const o = slab(bl, M.cast, ring(B, B + .045), .05, 0, .006); o.rotation.x = -PI / 2; o.position.y = H + y - .02; });
        const fire = mesh(bl, new T.CylinderGeometry(B - .03, B - .03, .14, 30), new T.MeshBasicMaterial({ color: lit, transparent: true, opacity: 0, toneMapped: false }), 0, H + .17, 0); fire.userData.keep = true; c.fire = fire;
        const v = q(new T.Group()); v.position.x = c.x; G.valves.add(v); c.v = [-1, 1].map(s => { const h = new T.Group(); h.position.set(0, H + .3, s * .12); v.add(h); rod(h, s > 0 ? M.hot : M.steel, 'y', .095, .025, 0, -.02, 0, 22); rod(h, M.steel, 'y', .02, .34, 0, .15, 0, 10); rod(h, M.steel, 'y', .065, .03, 0, .32, 0, 18); const sp = mesh(h, coil(.05, .011, 4, .2), M.steel, 0, .1, 0); return h; }); });
      // cam shafts and head plates, one set for each row
      [...new Set(k === 3 ? [0] : cy.map(c => c.a))].forEach(a => { const row = cy.filter(c => k === 3 || c.a === a), x0 = Math.min(...row.map(c => c.x)) - .32, x1 = Math.max(...row.map(c => c.x)) + .32, h = new T.Group(); h.rotation.x = a; G.valves.add(h); [-1, 1].forEach(s => { const z = s * (k === 3 ? .22 : .12), cam = new T.Group(); cam.position.set(0, H + .74, z); h.add(cam); rod(cam, M.steel, 'x', .04, x1 - x0, (x0 + x1) / 2); row.forEach(c => { const sh = new T.Shape(); sh.absarc(0, 0, .065, .5, PI - .5, true); sh.absarc(0, .1, .028, PI - .5, .5, true); const o = slab(cam, M.iron, sh, .09, 0, .004); o.position.x = c.x - .045; const w = new T.Group(); w.rotation.x = 0; o.rotation.y = PI / 2; const u = new T.Group(); cam.remove(o); u.add(o); cam.add(u); (c.lobe ??= [])[s < 0 ? 0 : 1] = u; }); }); });
      const f = new T.Group(); f.position.x = half + .24; G.flywheel.add(f); { const o = slab(f, M.steel, ring(.12, .62), .1, 0, .012); o.rotation.y = PI / 2; const t = new T.InstancedMesh(new T.BoxGeometry(.09, .05, .03), M.iron, 60), q = new T.Object3D(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; q.position.set(.05, .64 * Math.cos(a), .64 * Math.sin(a)); q.rotation.x = a; q.updateMatrix(); t.setMatrixAt(i, q.matrix); } f.add(t); bolts(f, 'x', 6, .24, .035, .13); bolts(f, 'x', 6, .48, .025, .13); }
      return { cy, G, spin, f, half };
    });
    const name = ['In a row', 'V', 'Flat', 'Narrow V'], sayN = ['Four pistons stand in one line', 'Two rows share one crank', 'Pistons punch out sideways, like a boxer', 'Two rows, but so close that one lid fits both'], va3 = new T.Vector3();
    let now = -1, ang = 0; const pins = Object.fromEntries(ids.map(k => [k, [0, 0, 0]])), model = { parts: P, wide: true, fit: true, view: [.62, .3], pins,
      step(t, dt, s) { const g = s.gear || 0, K = kinds[g]; if (g !== now) { now = g; model.changed = true; kinds.forEach((q, i) => ids.forEach(id => { q.G[id].visible = i === g; })); }
        ang = (ang + dt * 2.4) % (4 * PI); K.spin.rotation.x = K.f.rotation.x = ang; const deg = ang * 180 / PI;
        K.cy.forEach(c => { const th = ang + c.p, y = R * Math.cos(th - c.a) + Math.sqrt(L * L - (R * Math.sin(th - c.a)) ** 2), pin = [c.x, R * Math.cos(th), R * Math.sin(th)]; c.ps.position.set(c.x, y * Math.cos(c.a), y * Math.sin(c.a)); span(c.rod, pin, [c.x, y * Math.cos(c.a), y * Math.sin(c.a)]); c.big.position.set(...pin);
          const since = ((deg - c.f) % 720 + 720) % 720; c.fire.material.opacity = since < 150 ? .85 * (1 - since / 150) : 0; const lift = (mid, w) => { const d = Math.abs(((since - mid + 1080) % 720) - 360); return d < w ? .5 + .5 * Math.cos(d / w * PI) : 0; }; [[470, 1], [250, 0]].forEach(([mid], i) => { c.v[i].position.y = H + .3 - .08 * lift(mid, 125); if (c.lobe?.[i]) c.lobe[i].rotation.x = PI + (since - mid) * PI / 360; }); });
        const c = K.cy, at = (q, r) => [q.x, r * Math.cos(q.a), r * Math.sin(q.a)], last = c[c.length - 1], front = c.filter(q => q.a >= 0), fr = front[0]; pins.pistons = [c[0].x, c[0].ps.position.y, c[0].ps.position.z + .1]; const mid = front[Math.floor(front.length / 2)]; pins.rods = at(mid, .72); pins.block = at(last, 1.05); pins.block[2] += .22; pins.valves = at(g === 3 ? c[2] : fr, H + .7); pins.crank = [-K.half + .25, -.18, .2]; pins.flywheel = [K.half + .3, -.35, .4]; s.note = [name[g], sayN[g]]; } };
    return model;
  }
  // three kinds of supercharger
  function supercharger() {
    const ids = ['pulley', 'rotors', 'case', 'inlet', 'outlet', 'gears'], P = parts(ids), gold = mat(0xe0a02c, .8, .35, D), blue = mat(0x4d86e0, .6, .35, D), gl = std({ color: 0xb9d2ea, metalness: .1, roughness: .12, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide });
    const kinds = [0, 1, 2].map(() => Object.fromEntries(ids.map(id => { const g = new T.Group(); P[id].add(g); return [id, g]; })));
    const twist = (g, m, prof, len, turn) => { const N = 120, S = 36, p = [], ix = []; for (let j = 0; j <= S; j++) for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = prof(a), b = a + turn * (j / S - .5); p.push((j / S - .5) * len, r * Math.cos(b), r * Math.sin(b)); } for (let j = 0; j < S; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      [0, S].forEach(j => { const c = p.length / 3; p.push((j / S - .5) * len, 0, 0); for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; j ? ix.push(c, a, a + 1) : ix.push(c, a + 1, a); } }); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return mesh(g, q, m); };
    const len = 2.1, half = .38, belt = (k, x, y) => { const g = new T.Group(); g.position.set(x, y, 0); kinds[k].pulley.add(g); turned(g, M.iron, 'x', [[.1, -.16], [.44, -.16], [.44, -.12], [.38, -.1], [.42, -.06], [.38, -.02], [.42, .02], [.38, .06], [.42, .1], [.44, .12], [.44, .16], [.1, .16]], 48); bolts(g, 'x', 5, .24, .035, -.17); box(g, M.red, .04, .1, .1, -.17, .33, 0); rod(g, M.steel, 'x', .08, .7, .3); return g; };
    const shapes = [[a => .372 + .125 * Math.cos(3 * a), a => .372 + .125 * Math.cos(3 * a), 1, PI / 3, 1.05, 1.05], [a => .43 + .115 * Math.cos(4 * a), a => .33 - .115 * Math.cos(6 * a), 4 / 6, 0, 2.9, 2.9 * 4 / 6]], pairs = shapes.map(([a, b, rt, off, ta, tb], k) => {
      const A = new T.Group(), Bb = new T.Group(); A.position.z = half; Bb.position.z = -half; kinds[k].rotors.add(A, Bb); twist(A, gold, a, len, ta); twist(Bb, blue, b, len, -tb); [A, Bb].forEach(g => rod(g, M.steel, 'x', .08, len + .5));
      const out = k ? [.56, .46] : [.52, .52], sh = new T.Shape(); sh.absarc(half, 0, out[0], -PI * .62, PI * .62); sh.absarc(-half, 0, out[1], PI * .38, PI * 1.62); const o = mesh(kinds[k].case, new T.ExtrudeGeometry(sh, { depth: len + .08, bevelEnabled: false, curveSegments: 40 }), gl); o.rotation.y = -PI / 2; o.position.x = (len + .08) / 2; o.renderOrder = 3;
      [-1, 1].forEach(s => { const e = slab(kinds[k].case, M.cast, sh, .07, 0, .01); e.rotation.y = -PI / 2; e.position.x = s * (len / 2 + .09) + .035; }); const gs = [[A, 1], [Bb, rt]].map(([g, r], i) => { const n = k ? [16, 24][i] : 20, q = slab(kinds[k].gears, i ? blue.clone() : gold.clone(), gearShape(n, half * 2 / (k ? 20 : 20), .08), .12, 0, .004), h = new T.Group(); h.position.set(len / 2 + .24, 0, i ? -half : half); kinds[k].gears.add(h); q.rotation.y = PI / 2; h.add(q); return h; });
      const pu = belt(k, -len / 2 - .45, 0); pu.position.z = half; const tube = (id, x, y, r, m) => { const h = kinds[k][id]; if (k === 0) { box(h, m, 1.3, .16, .62, x, y, 0); box(h, M.dark, 1.14, .17, .46, x, y + Math.sign(y) * .01, 0); } else { const o2 = turned(h, m, id === 'inlet' ? 'x' : 'y', [[r, -.2], [r + .06, -.2], [r + .06, .2], [r, .2]], 40); o2.position.set(x, y, 0); } }; if (k) { tube('inlet', len / 2 + .62, 0, .4, M.alu); tube('outlet', -len / 2 + .42, -.68, .3, M.alu); } else { tube('inlet', 0, .56, 0, M.alu); tube('outlet', 0, -.56, 0, M.alu); }
      return { A, Bb, rt, off, pu, gs, k };
    });
    // the round kind: a small fast wheel, driven through a pair of gears
    const c = kinds[2]; { const v = mesh(c.case, volute(.82, .2, .36), gl); v.renderOrder = 3; const pl = slab(c.case, M.cast, ring(.14, .95), .06, 0, .01); pl.rotation.y = PI / 2; pl.position.x = -.3; bolts(c.case, 'x', 10, .87, .03, -.33); const lip = turned(c.inlet, M.alu, 'x', [[.56, .55], [.64, .55], [.64, .95], [.72, .97], [.72, 1.06], [.56, 1.06]], 48); const q = rod(c.outlet, M.alu, 'z', .34, .8, 0, 1.11, -.55, 36); q.geometry = new T.CylinderGeometry(.34, .34, .8, 36, 1, true); rod(c.outlet, M.alu, 'z', .39, .09, 0, 1.11, -.95, 36); }
    const imp = new T.Group(); c.rotors.add(imp); wheel(imp, mat(0xe4e7ea, .95, .22), 12, .78, .5, .62, 1); imp.children.forEach(o => { o.position.x -= .15; }); rod(imp, M.steel, 'x', .08, .7, -.5);
    const big = new T.Group(), small = new T.Group(); c.gears.add(big, small); { const m = .04, a = slab(big, gold, gearShape(40, m, .1), .16, 0, .004), b = slab(small, blue, gearShape(12, m, .07), .16, 0, .004); a.rotation.y = b.rotation.y = PI / 2; big.position.set(-.72, -1.04, 0); small.position.set(-.72, 0, 0); rod(big, M.steel, 'x', .09, .6, -.1); } const pc = belt(2, -1.25, -1.04);
    const dots = Array.from({ length: 42 }, (_, i) => { const o = mesh(P.case, new T.SphereGeometry(.036, 8, 6), new T.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, toneMapped: false })); o.userData.keep = true; return { o, k: i / 42, s: i % 2 ? 1 : -1, x: ((i * 13) % 42) / 42 - .5 }; }), cold = new T.Color(0x9fd4ff), warm = new T.Color(0xff8a3a);
    const say = [['Roots', 'The lobes carry air round the outside and push it out'], ['Twin screw', 'The screws squeeze the air as it moves along'], ['Centrifugal', 'A fast wheel throws the air outwards']]; let now = -1, a = 0; const pins = Object.fromEntries(ids.map(k => [k, [0, 0, 0]])), model = { parts: P, wide: true, fit: true, view: [.7, .34], pins,
      step(t, dt, s) { const g = s.gear || 0; if (g !== now) { now = g; model.changed = true; kinds.forEach((q, i) => Object.values(q).forEach(o => { o.visible = i === g; })); } a += dt * 2.2;
        if (g < 2) { const q = pairs[g]; q.A.rotation.x = a; q.Bb.rotation.x = -a * q.rt + (g ? 0 : PI / 3) + (g ? PI : 0); q.pu.rotation.x = a; q.gs[0].rotation.x = a; q.gs[1].rotation.x = -a * q.rt + PI / (g ? 24 : 20); } else { pc.rotation.x = big.rotation.x = a * .8; small.rotation.x = -a * .8 * 40 / 12 + PI / 12; imp.rotation.x = small.rotation.x; }
        dots.forEach(d => { const k = (t * .28 + d.k) % 1, p = d.o.position; if (g === 0) { const y = k < .2 ? 1.0 - k / .2 * .5 : k > .8 ? -.5 - (k - .8) / .2 * .5 : 0, h = (k - .2) / .6; if (k >= .2 && k <= .8) { const an = PI * (.12 + .76 * h); p.set(d.x * 1.8, .5 * Math.cos(an), d.s * (half + .47 * Math.sin(an))); } else p.set(d.x * 1.1, y, d.s * .22); d.o.material.color.copy(k > .78 ? warm : cold); } else if (g === 1) { const u = Math.min(1, k / .8), an = u * 5 + d.x * 6; if (k < .8) p.set(1.7 - u * 2.4 - u * u * .1, d.s > 0 ? .5 * Math.sin(an) : .4 * Math.sin(-an), d.s * half + .45 * Math.cos(an) * .9); else p.set(-.63, -.45 - (k - .8) * 3, d.s * .15); d.o.material.color.copy(cold).lerp(warm, u); } else { if (k < .3) { const r = .12 + .36 * Math.abs(d.x) * 2 * .9; p.set(1.6 - k / .3 * 1.4, r * Math.cos(d.k * 40), r * Math.sin(d.k * 40)); } else { const u = (k - .3) / .7, an = d.k * 40 + u * 5.5, r = .45 + .65 * Math.min(1, u * 1.6); p.set(.05, r * Math.cos(an), r * Math.sin(an)); } d.o.material.color.copy(cold).lerp(warm, Math.max(0, (k - .3) / .7)); } d.o.material.opacity = Math.min(1, Math.min(k, 1 - k) * 8); });
        const X = len / 2; Object.assign(pins, g < 2 ? { pulley: [-X - .5, .3, half + .2], rotors: [-.3, .35, half + .2], case: [.5, -.1, half + .5], inlet: g ? [X + .7, .35, .2] : [.3, .64, .1], outlet: g ? [-X + .42, -.8, .3] : [-.3, -.64, .3], gears: [X + .28, -.25, half + .1] } : { pulley: [-1.3, -1.2, .3], rotors: [.3, .1, .4], case: [0, -.85, .35], inlet: [1, .3, .55], outlet: [0, 1.2, -.7], gears: [-.68, -.75, .3] }); s.note = say[g]; } };
    return model;
  }

  // two camshafts over four valves, driven by a chain from the crank
  const camTable = { ex: [250, 122, 8.5], in: [470, 122, 9], exBig: [250, 145, 11.5], inBig: [470, 145, 12] };
  const camLift = ([, half, top], d) => { const u = Math.abs(((d % 720) + 1080) % 720 - 360) / half; return u < 1 ? top * (.5 + .5 * Math.cos(u * PI)) : 0; };
  function cams() {
    const P = parts(['shaft', 'lobe', 'finger', 'spring', 'valve', 'chain', 'phaser', 'big', 'pin']), base = .24, rr = .1, mm = .015, cx = .95, lean = .16, yr = -(base + rr), arm = .42, reach = .26, zv = [.75, -.05], zm = .35, zc = -1.15, hotM = mat(0xb98a6a, .9, .35), blue = mat(0x4d86e0, .5, .35, D), orange = mat(0xf08a2c, .3, .45, D), glass = std({ color: 0xb9d2ea, metalness: .1, roughness: .12, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide });
    // the lobe is cut from the path of the roller, so the roller always touches it
    const lobe = (g, m, c, z, w) => { const N = 180, q = Array.from({ length: N }, (_, i) => { const a = i / N * TAU, r = base + rr + camLift(c, a * 360 / PI) * mm; return [r * Math.sin(a), -r * Math.cos(a)]; }), s = new T.Shape(); q.forEach((p, i) => { const a = q[(i + N - 1) % N], b = q[(i + 1) % N], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty); s[i ? 'lineTo' : 'moveTo'](p[0] - ty / l * rr, p[1] + tx / l * rr); }); s.closePath(); return slab(g, m, s, w - .02, z - w / 2 + .01, .01); };
    const side = (key, s) => {
      const at = id => { const g = new T.Group(); g.position.x = s * cx; g.rotation.z = -s * lean; P[id].add(g); return g; }, turn = id => { const g = new T.Group(); at(id).add(g); return g; }, small = camTable[key], large = camTable[key + 'Big'];
      const sh = turn('shaft'); rod(sh, M.steel, 'z', .13, 2.3, 0, 0, -.13); rod(sh, M.dark, 'z', .06, .02, 0, 0, 1.03); rod(sh, M.steel, 'z', .19, .1, 0, 0, -.62); const lb = turn('lobe'); zv.forEach(z => lobe(lb, s > 0 ? blue : orange, small, z, .22)); const bg = turn('big'); lobe(bg, M.yellow, large, zm, .24);
      const finger = (id, z, w) => { const g = new T.Group(); g.position.set(s * arm, yr, z); at(id).add(g); const len = arm + reach; box(g, M.iron, len, .07, w * .8, -s * len / 2, -.07, 0); rod(g, M.iron, 'z', .09, w * .8, 0, -.03, 0, 24); [-1, 1].forEach(q => box(g, M.iron, .2, .13, w * .16, -s * arm, -.02, q * w * .42)); rod(g, M.steel, 'z', rr, w * .62, -s * arm, 0, 0, 28); return g; };
      const fs = zv.map(z => finger('finger', z, .24)), mid = finger('big', zm, .24); const posts = at('finger'); zv.forEach(z => { rod(posts, M.steel, 'y', .075, .4, s * arm, yr - .28, z, 20); });
      const vs = zv.map(z => { const g = new T.Group(); g.position.set(-s * reach, 0, z); at('valve').add(g); turned(g, s > 0 ? M.steel : hotM, 'y', [[0, -1.98], [.29, -1.98], [.3, -1.93], [.12, -1.78], [.05, -1.62], [.05, yr - .1], [0, yr - .1]], 32); rod(g, M.dark, 'y', .19, .07, 0, yr - .2, 0, 28); return g; });
      const st = at('valve'), springs = zv.map(z => { const o = mesh(at('spring'), coil(.15, .046, 3, 1), M.red, -s * reach, -1.24, z); rod(st, M.iron, 'y', .2, .05, -s * reach, -1.265, z, 28); rod(st, M.brass, 'y', .085, .3, -s * reach, -1.42, z, 20); turned(st, M.iron, 'y', [[.24, -1.8], [.36, -1.8], [.36, -1.93], [.31, -1.93]], 36).position.set(-s * reach, 0, z); return o; });
      const curve = z => new T.CatmullRomCurve3([[-s * reach, -2.35], [-s * reach, -1.86], [-s * (reach - .1), -1.62], [s * .15, -1.5], [s * .8, -1.42]].map(([x, y]) => new T.Vector3(x, y, z))); zv.forEach(z => { const c = curve(z), o = mesh(st, new T.TubeGeometry(new T.CatmullRomCurve3([.36, .5, .7, .85, 1].map(u => c.getPoint(u))), 24, .22, 24), glass); o.renderOrder = 3; });
      const dg = at('valve'), dots = Array.from({ length: 20 }, (_, i) => { const o = mesh(dg, new T.SphereGeometry(.04, 10, 8), new T.MeshBasicMaterial({ color: s > 0 ? 0x8fd0ff : 0xff8a3a, transparent: true, toneMapped: false })); o.userData.keep = true; return { o, k: i / 20, c: curve(zv[i % 2] + (((i * 7) % 5) / 5 - .4) * .2) }; });
      return { s, small, large, sh, lb, bg, fs, mid, vs, springs, dots, run: 0 };
    };
    const ex = side('ex', -1), inn = side('in', 1);
    // the chain: a loop that hugs three sprockets. The crank one has half the teeth, so the cams turn at half speed
    const r1 = .5, r0 = .25, yc = -2.75, wheels = [[-cx, 0, r1], [cx, 0, r1], [0, yc, r0]], sprock = wheels.map(([x, y, r], i) => { const g = new T.Group(); g.position.set(x, y, zc); P.chain.add(g); slab(g, i < 2 ? M.steel : M.iron, gearShape(i < 2 ? 28 : 14, .0357, i < 2 ? .1 : .08), .07, -.035, .004); if (i < 2) [0, 1, 2, 3, 4].forEach(k => rod(g, M.dark, 'z', .075, .09, .28 * Math.cos(k * TAU / 5), .28 * Math.sin(k * TAU / 5), 0, 18)); rod(g, i < 2 ? M.steel : M.iron, 'z', .13, i < 2 ? .16 : .5, 0, 0, i < 2 ? 0 : .12); box(g, M.yellow, .05, .11, .085, 0, r * .8, 0); return g; });
    const loop = [], S = 1440; for (let i = 0; i < S; i++) { const a = -i / S * TAU, n = [Math.cos(a), Math.sin(a)], b = wheels.reduce((m, w) => w[0] * n[0] + w[1] * n[1] + w[2] > m[0] * n[0] + m[1] * n[1] + m[2] ? w : m); loop.push([b[0] + b[2] * n[0], b[1] + b[2] * n[1]]); } loop.push(loop[0]); const run = [0]; for (let i = 1; i < loop.length; i++) run.push(run[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1])); const L = run[S], n = Math.round(L / (TAU * r1 / 28) / 2) * 2;
    const links = Array.from({ length: n }, (_, i) => box(P.chain, i % 2 ? M.steel : M.dark, L / n * 1.08, .06, i % 2 ? .1 : .15, 0, 0, zc)), put = d => { d = ((d % L) + L) % L; let a = 0, b = S; while (b - a > 1) { const m = (a + b) >> 1; run[m] <= d ? a = m : b = m; } const u = (d - run[a]) / (run[b] - run[a] || 1), p = loop[a], q = loop[b]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, Math.atan2(q[1] - p[1], q[0] - p[0])]; };
    // the sliding part: the outer half turns with the chain, the inner half with the cam
    const ph = new T.Group(), vane = new T.Group(); P.phaser.add(ph, vane); ph.position.set(cx, 0, -.96); vane.position.copy(ph.position); slab(ph, M.dark, ring(.37, .45), .2, -.1, .01); const v3 = new T.Shape(), v0 = new T.Shape(); v3.absarc(0, 0, .36, -.16, .16); v3.absarc(0, 0, .15, .16, -.16, true); v3.closePath(); v0.absarc(0, 0, .38, -.3, .3); v0.absarc(0, 0, .22, .3, -.3, true); v0.closePath(); [0, 1, 2].forEach(i => { slab(ph, M.dark, v0, .18, -.09, .005).rotation.z = i * TAU / 3 + 1.05; slab(vane, blue, v3, .19, -.09, .005).rotation.z = i * TAU / 3; }); rod(vane, blue, 'z', .21, .2);
    const pins2 = [ex, inn].map(b => { const g = new T.Group(); g.position.x = b.s * cx; g.rotation.z = -b.s * lean; P.pin.add(g); return rod(g, M.yellow, 'z', .042, .5, b.s * .2, yr - .055, 0, 16); });
    const W = (s, x, y, z) => [s * cx + x * Math.cos(lean) + s * y * Math.sin(lean), -s * x * Math.sin(lean) + y * Math.cos(lean), z];
    let deg = 380, sh = 0, lock = 0, was = -1, trav = 0;
    const model = { parts: P, wide: true, view: [.4, .22], pins: { shaft: [-cx, 0, 1.03], lobe: [cx - .05, -.2, .87], finger: W(-1, 0, yr - .07, .87), spring: W(-1, .3, -.85, .85), valve: W(-1, .26, -1.95, .95), chain: [.83, -1.5, zc], phaser: [cx + .1, .4, -.85], big: [cx, .2, zm + .1], pin: W(1, .2, yr - .06, .6) },
      step(t, dt, s) {
        const g = s.gear || 0, rpm = s.rpm || 2000, sm = (x, a, b) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); }, ease = dt ? Math.min(1, dt * 5) : 1;
        if (g !== was) { was = g; model.changed = true; P.phaser.visible = g === 1; P.big.visible = P.pin.visible = g === 2; }
        const want = g === 1 ? -30 * sm(rpm, 1500, 3500) + 22 * sm(rpm, 4500, 6500) : 0, hi = g === 2 && rpm >= 5500; sh += (want - sh) * ease; lock += ((hi ? 1 : 0) - lock) * ease; if (Math.abs(lock - (hi ? 1 : 0)) < .01) lock = hi ? 1 : 0;
        const add = dt * (50 + rpm / 28); deg = (deg + add) % 720; trav += add * PI / 180 * r0; s.deg = deg; s.shift = sh; s.lock = lock;
        sprock[0].rotation.z = sprock[1].rotation.z = -trav / r1; sprock[2].rotation.z = -trav / r0; links.forEach((o, i) => { const p = put(trav + i / n * L); o.position.set(p[0], p[1], zc); o.rotation.z = p[2]; });
        [[ex, 250], [inn, 470 + sh]].forEach(([b, peak]) => { const d = deg - peak, a = -d * PI / 360, lo = camLift(b.small, d) * mm, up = camLift(b.large, d) * mm, l = lo + (Math.max(lo, up) - lo) * lock, bend = b.s * l / arm, down = l * (arm + reach) / arm; b.sh.rotation.z = b.lb.rotation.z = b.bg.rotation.z = a; b.fs.forEach(f => { f.rotation.z = bend; }); b.mid.rotation.z = b.s * up / arm; b.vs.forEach(v => { v.position.y = -down; }); b.springs.forEach(o => { o.scale.y = -1.24 * -1 + yr - .235 - down; });
          b.run += dt * down * 3.2; b.dots.forEach(q => { const k = (b.run + q.k) % 1; q.c.getPoint(b.s > 0 ? 1 - k : k, q.o.position); q.o.material.opacity = Math.min(1, down * 12) * Math.min(1, Math.min(k, 1 - k) * 8); }); b.pin = down; });
        ph.rotation.z = -trav / r1; vane.rotation.z = -trav / r1 + sh * PI / 360 - .35; pins2.forEach(p => { p.position.z = 1.1 - lock * .75; });
        const e = ex.pin > .02, i = inn.pin > .02; s.note = g === 1 ? (sh < -8 ? ['Inlet cam moved early', 'It shuts early too, so no air is pushed back'] : sh > 8 ? ['Inlet cam moved late', 'At high revs the fast air keeps piling in'] : ['Inlet cam in the middle', 'Rev it up and watch the blue cam move']) : g === 2 ? (lock > .5 ? ['Big lobe', 'The pin is in, so the big lobe works the valves'] : ['Small lobes', 'The big lobe is not joined up yet']) : e && i ? ['Overlap', 'Both sets are open for a moment'] : e ? ['Exhaust valves open', 'Burnt gas goes out'] : i ? ['Inlet valves open', 'Fresh air comes in'] : ['All shut', 'Squeeze and bang happen now'];
      } };
    return model;
  }

  // a Wankel engine: the rotor rolls round a small fixed gear, and its three tips follow the case
  function wankel() {
    const P = parts(['house', 'rotor', 'seals', 'shaft', 'gears', 'inlet', 'outlet', 'plugs']), R = 1.4, E = .2, rim = (a, off = 0) => { const p = [-(E * Math.sin(3 * a) + R * Math.sin(a)), E * Math.cos(3 * a) + R * Math.cos(a)]; if (!off) return p; const tx = -(3 * E * Math.cos(3 * a) + R * Math.cos(a)), ty = -3 * E * Math.sin(3 * a) - R * Math.sin(a), l = Math.hypot(tx, ty); return [p[0] + ty / l * off, p[1] - tx / l * off]; };
    const line = (o, off) => { for (let i = 0; i < 160; i++) o[i ? 'lineTo' : 'moveTo'](...rim(i / 160 * TAU, off)); o.closePath(); return o; }, wall = (a, b) => { const s = line(new T.Shape(), b); s.holes.push(line(new T.Path(), a)); return s; };
    slab(P.house, M.alu, wall(.05, .34), .88, -.44, .01); slab(P.house, M.steel, wall(0, .05), .9, -.45, 0); const back = line(new T.Shape(), .34), bh = new T.Path(); bh.absarc(0, 0, .24, 0, TAU); back.holes.push(bh); slab(P.house, M.iron, back, .08, -.55, .01); for (let i = 0; i < 14; i++) { const p = rim((i + .5) / 14 * TAU, .2); rod(P.house, M.steel, 'z', .055, .06, p[0], p[1], .47, 6); }
    const tip = i => [-R * Math.sin(i * TAU / 3), R * Math.cos(i * TAU / 3)], ctl = i => { const a = (i + .5) * TAU / 3, b = R * 62 / 70; return [-b * Math.sin(a), b * Math.cos(a)]; };
    const rs = new T.Shape(); rs.moveTo(...tip(0).map(v => v * .985)); [0, 1, 2].forEach(i => rs.quadraticCurveTo(...ctl(i), ...tip((i + 1) % 3).map(v => v * .985))); const hole = new T.Path(); hole.absarc(0, 0, .67, 0, TAU); rs.holes.push(hole);
    const spin = id => { const g = new T.Group(); P[id].add(g); return g; }, rt = spin('rotor'), sl = spin('seals'); slab(rt, M.cast, rs, .78, -.39, .02); const inner = new T.Shape(); inner.absarc(0, 0, .69, 0, TAU); inner.holes.push(new T.Path(gearShape(36, 1.2 / 36, .1).getPoints())); slab(rt, M.steel, inner, .26, .1, 0);
    [0, 1, 2].forEach(i => { const a = (i + .5) * TAU / 3, g = new T.Group(); g.rotation.z = a; rt.add(g); box(g, M.dark, .56, .04, .3, 0, .945, 0); const q = new T.Group(); q.rotation.z = i * TAU / 3; sl.add(q); box(q, M.red, .07, .17, .84, 0, R - .08, 0); [-1, 1].forEach(z => rod(q, M.red, 'z', .05, .03, 0, R - .16, z * .41, 16)); }); rod(rt, M.yellow, 'z', .1, .03, -.82 * Math.sin(TAU / 6), .82 * Math.cos(TAU / 6), .415, 24);
    const sh = spin('shaft'), gold = mat(0xf08a2c, .5, .35, D); rod(sh, M.steel, 'z', .17, 2.5, 0, 0, .05); rod(sh, gold, 'z', .64, .42, 0, E, -.17, 56); rod(sh, M.dark, 'z', .06, .02, 0, 0, 1.31); box(sh, M.yellow, .05, .1, .3, 0, .15, 1.15);
    slab(P.gears, M.brass, gearShape(24, .8 / 24, .21), .24, .12, .004); turned(P.gears, M.brass, 'z', [[.21, .34], [.3, .34], [.3, .62], [.42, .62], [.42, .7], [.21, .7]], 48);
    const port = (id, y, m) => { const g = P[id]; const o = rod(g, m, 'x', .23, .62, -1.72, y, 0, 36); o.geometry = new T.CylinderGeometry(.23, .23, .62, 36, 1, true); const f = turned(g, m, 'x', [[.23, -.05], [.34, -.05], [.34, .05], [.23, .05]], 36); f.position.set(-2.03, y, 0); rod(g, M.dark, 'x', .19, .03, -1.225, y, 0, 32); }; port('inlet', -.5, M.alu); port('outlet', .5, M.hot);
    [-1, 1].forEach(s => { const y = s * .25; rod(P.plugs, M.steel, 'x', .1, .4, 1.42, y, 0, 24); rod(P.plugs, M.steel, 'x', .15, .12, 1.62, y, 0, 6); rod(P.plugs, M.white, 'x', .075, .36, 1.84, y, 0, 20); rod(P.plugs, M.steel, 'x', .05, .1, 2.06, y, 0, 16); });
    const sparks = [-1, 1].map(s => { const o = mesh(P.plugs, new T.SphereGeometry(.12, 16, 12), new T.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, depthWrite: false, toneMapped: false }), 1.14, s * .25, 0); o.userData.keep = true; return o; });
    const N = 32, tint = [0x5aa9ff, 0x9b6bd6, 0xff7a1a, 0x9aa0a8].map(c => new T.Color(c)), jobs = [['Suck', 'The space grows and pulls in air and fuel'], ['Squeeze', 'The space gets smaller'], ['Bang', 'Two sparks light it and the gas pushes'], ['Blow', 'The burnt gas goes out']];
    const rooms = [0, 1, 2].map(i => { const geo = new T.BufferGeometry(), ix = []; for (let j = 0; j < N; j++) ix.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((N + 1) * 6), 3)); geo.setIndex(ix); const o = mesh(P.house, geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); o.userData.keep = true; o.frustumCulled = false; o.renderOrder = 2; return { i, o, dots: Array.from({ length: 12 }, (_, d) => { const q = mesh(P.house, new T.SphereGeometry(.036, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false })); q.userData.keep = true; q.renderOrder = 4; return { q, u: (d + .5) / 12, w: .25 + ((d * 5) % 7) / 12, z: (((d * 3) % 5) / 5 - .4) * .6 }; }) }; });
    const puff = [['inlet', -.5, 0x8fd0ff, 1], ['outlet', .5, 0xff9a5a, -1]].map(([id, y, c, dir]) => ({ dir, y, d: Array.from({ length: 9 }, (_, i) => { const q = mesh(P[id], new T.SphereGeometry(.045, 8, 6), new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false })); q.userData.keep = true; return { q, k: i / 9, z: (((i * 4) % 5) / 5 - .4) * .28, y: (((i * 7) % 5) / 5 - .4) * .24 }; }) }));
    let a = 225; const pins = { house: [1.24, .85, .45], rotor: [0, .8, .42], seals: [0, 1.3, .42], shaft: [0, 0, 1.28], gears: [.3, -.12, .7], inlet: [-1.8, -.6, .2], outlet: [-1.8, .6, .2], plugs: [1.7, .25, .1] };
    return { parts: P, swing: .55, pins, wide: true, view: [.3, .12], apart: { rotor: [0, 0, 1.5], seals: [0, 0, 1.5], shaft: [0, 0, 3.3], gears: [0, 0, 4.4] },
      step(t, dt, s, k) {
        if (s.at !== undefined) { a = 225 + 270 * Math.floor(s.at / 180); s.at = undefined; } if (s.hand !== undefined) { a = s.hand; s.hand = undefined; } a = (a + dt * 130) % 1080; s.deg = a;
        const f = a / 3 * PI / 180, w = a * PI / 180, c = [-E * Math.sin(w), E * Math.cos(w)]; [rt, sl].forEach(g => { g.rotation.z = f; g.position.set(c[0], c[1], 0); }); sh.rotation.z = w; const shut = Math.max(0, 1 - (k || 0) * 3); let fire = 0; const cs = Math.cos(f), sn = Math.sin(f), go = ([x, y]) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs], top = go(tip([0, 1, 2].find(i => { const q = (a / 3 + i * 120) % 360; return q >= 25 && q < 145; }) ?? 0)); pins.seals[0] = top[0] * .95; pins.seals[1] = top[1] * .95; pins.rotor[0] = c[0] + .5; pins.rotor[1] = c[1] + .66;
        rooms.forEach(r => { const mid = ((a / 3 + r.i * 120 + 60 - 90) % 360 + 360) % 360, job = Math.floor(mid / 90) % 4, in4 = mid / 90 % 1, A = go(tip(r.i)), B = go(tip((r.i + 1) % 3)), C = go(ctl(r.i)), pos = r.o.geometry.attributes.position, edge = u => { const p = rim(f + (r.i + u) * TAU / 3), q = [0, 1].map(n => (1 - u) ** 2 * A[n] + 2 * u * (1 - u) * C[n] + u * u * B[n]); return [p, q]; };
          for (let j = 0; j <= N; j++) { const [p, q] = edge(j / N); pos.setXYZ(j * 2, p[0], p[1], .36); pos.setXYZ(j * 2 + 1, q[0], q[1], .36); } pos.needsUpdate = true;
          const next = Math.max(0, (in4 - .8) / .2); r.o.material.color.copy(tint[job]).lerp(tint[(job + 1) % 4], next * .5); if (job === 2) { fire = Math.max(fire, in4 < .16 ? 1 : 0); r.o.material.color.lerp(new T.Color(0xffe27a), Math.max(0, .7 - in4 * 2)); } r.o.material.opacity = shut * (job === 3 ? .62 : .8); r.o.visible = shut > .01;
          r.dots.forEach(d => { const u = .06 + .88 * ((d.u + (job === 2 ? in4 * .15 : 0)) % 1), [p, q] = edge(u); d.q.position.set(p[0] + (q[0] - p[0]) * d.w, p[1] + (q[1] - p[1]) * d.w, d.z); d.q.material.opacity = shut * .85; d.q.visible = shut > .01; });
          if (!r.i) { s.stage = job; s.note = jobs[job]; } });
        sparks.forEach(o => { o.material.opacity = fire * shut; o.scale.setScalar(.8 + fire * .5); });
        puff.forEach(({ dir, y, d }) => d.forEach(e => { const u = (t * .7 + e.k) % 1, x = dir > 0 ? -2.6 + u * 1.3 : -1.3 - u * 1.3; e.q.position.set(x, y + e.y, e.z); e.q.material.opacity = shut * Math.min(1, Math.min(u, 1 - u) * 6); }));
      } };
  }

  const make = { 'valve-timing': cams, rotary: wankel, 'engine-shapes': engineShapes, supercharger, 'auto-boxes': autoBoxes, exhaust, differential, steering, cooling, 'suspension-types': suspensionTypes, 'wheel-angles': wheelAngles, 'crude-oil': refinery, 'motor-types': motorTypes, 'types-of-car': powertrain, 'electric-motor': motor, 'battery-pack': battery, 'inside-a-cylinder': cylinder, 'spark-plug': sparkPlug, turbo, clutch, gearbox, 'disc-brake': brake, suspension, tyre };

  // ---- the stage: camera, light, labels, dragging
  function stage(box3d, onPick) {
    const canvas = box3d.querySelector('canvas'), lines = box3d.querySelector('svg'), holder = box3d.querySelector('.labels');
    const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 200), room = new T.Scene();
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: 0x7d828c, side: T.BackSide })));
    [[9, 4, 4, 11, 7, 6], [3, 10, -12, 3, 3, 4], [3, 9, 12, 1, 2, 3], [14, 2, 0, 4, 13, 2]].forEach(([w, h, x, y, z, k]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(0xffffff).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); });
    const pm = new T.PMREMGenerator(ren), env = pm.fromScene(room, .03); scene.environment = env.texture; pm.dispose();
    const key = new T.DirectionalLight(0xffffff, 2); key.position.set(3, 7, 8); scene.add(key, new T.HemisphereLight(0xffffff, 0x445066, .6));
    if (COMIC) { ren.toneMapping = T.NoToneMapping; scene.environment = null; key.intensity = 2.7; scene.children[1].color.set(0xeef2ff); scene.children[1].groundColor.set(0x3a3630); scene.children[1].intensity = 1.05; }
    // the ink: one pass finds the edges of every part, the next draws them over the picture
    let rt = null, took = 16, seenFrames = 0, ink = COMIC; const quad = !COMIC ? null : (() => { const u = { c: { value: null }, n: { value: null }, z: { value: null }, px: { value: new T.Vector2() }, near: { value: .1 }, far: { value: 200 }, w: { value: 1 } };
      const m = new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: T.NoBlending, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
        varying vec2 v; uniform sampler2D c, n, z; uniform vec2 px; uniform float near, far, w;
        float D(vec2 p){ float d = texture2D(z, p).x; return near * far / (far - d * (far - near)); }
        void main(){ vec4 a = texture2D(c, v); float d0 = D(v), e = 0.; vec4 n0 = texture2D(n, v);
          for (int i = 0; i < 8; i++) { float t = float(i) * .7854; vec2 o = vec2(cos(t), sin(t)) * px * w; float d1 = D(v + o); vec4 n1 = texture2D(n, v + o);
            float gap = abs(d1 - d0) / min(d0, d1); e = max(e, smoothstep(.012, .022, gap)); if (n0.a > .5 && n1.a > .5) e = max(e, smoothstep(.55, .95, length(n1.xyz - n0.xyz) * 2.) * .9); }
          vec3 q = a.a > 0. ? a.rgb / max(a.a, .001) : vec3(0.); q = pow(clamp(q, 0., 1.), vec3(1. / 2.2));
          float al = max(a.a, e); gl_FragColor = vec4(mix(q, vec3(.035, .04, .06), e) * al, al); }` });
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(); q.frustumCulled = false; sc.add(q); return { u, sc, cm: new T.Camera(), nm: new T.MeshNormalMaterial({ side: T.DoubleSide }), done() { m.dispose(); q.geometry.dispose(); this.nm.dispose(); } }; })();
    const wipe = () => { if (rt) { rt.a.dispose(); rt.b.dispose(); rt = null; } };
    const draw = () => { if (!ink) { ren.render(scene, cam); return; } const S = ren.getDrawingBufferSize(new T.Vector2()), u = quad.u; if (!rt || rt.a.width !== S.x || rt.a.height !== S.y) { wipe(); rt = { a: new T.WebGLRenderTarget(S.x, S.y, { type: T.HalfFloatType, samples: 4 }), b: new T.WebGLRenderTarget(S.x, S.y, { samples: 4, depthTexture: new T.DepthTexture(S.x, S.y) }) }; }
      ren.setClearColor(0, 0); ren.setRenderTarget(rt.a); ren.clear(); ren.render(scene, cam); const off = []; scene.traverse(o => { if ((o.isMesh || o.isLine) && o.visible && (o.isLine || o.material.transparent || o.material.isMeshBasicMaterial)) { o.visible = false; off.push(o); } });
      scene.overrideMaterial = quad.nm; ren.setRenderTarget(rt.b); ren.clear(); ren.render(scene, cam); scene.overrideMaterial = null; off.forEach(o => { o.visible = true; });
      u.c.value = rt.a.texture; u.n.value = rt.b.texture; u.z.value = rt.b.depthTexture; u.px.value.set(1 / S.x, 1 / S.y); u.w.value = ren.getPixelRatio() * (model.thumb ? 1.1 : .95); ren.setRenderTarget(null); ren.clear(); ren.render(quad.sc, quad.cm); };
    // a very slow phone drops the ink lines, so the part still turns smoothly
    let sharp = 0; const pace = ms => { if (ms > 400) return; took += (ms - took) * .05; if (++seenFrames > 40 && took > 27 && sharp < 2) { sharp++; seenFrames = 0; took = 16; ren.setPixelRatio(Math.min([2, 1.5, 1.2][sharp], devicePixelRatio || 1)); size(); dirty = true; return; } if (!ink) return; if (seenFrames > 90 && took > Models.slowAt) { ink = false; wipe(); } };
    const v = new T.Vector3(); let model, root, state, yaw, tilt, home, shade, k = 0, W = 0, H = 0, sizes, info = [], tags = [], links = [], chosen = null, raf = 0, last = 0, clock = 0, dirty = true, dead = false, drag = null, settle = 0;
    const place = () => Object.entries(model.parts).forEach(([id, g]) => { const a = model.apart?.[id] || [0, 0, 0], b = model.base?.[id] || 0; g.position.set(b + a[0] * k, a[1] * k, a[2] * k); });
    const measure = open => { const keep = k; k = open; place(); model.step(0, 0, state, k); root.updateMatrixWorld(true); const b = new T.Box3(), t = new T.Box3(); root[model.fit ? 'traverseVisible' : 'traverse'](o => { if (o.isMesh && !o.userData.keep) { t.setFromObject(o); b.union(t); } }); k = keep; return b; };
    function load(id, list, st) {
      model = make[id](); state = st; root = new T.Group(); Object.values(model.parts).forEach(g => root.add(g)); scene.add(root);
      // each part gets its own copy of the shared materials, so one part can light up alone
      const shared = new Set(Object.values(M));
      Object.values(model.parts).forEach(g => { const copy = new Map(), all = new Set(); g.traverse(o => { if (!o.isMesh || o.userData.keep) return; if (shared.has(o.material)) { if (!copy.has(o.material)) copy.set(o.material, o.material.clone()); o.material = copy.get(o.material); } if (o.material.emissive) all.add(o.material); }); g.userData.mats = [...all]; });
      sizes = [measure(0), measure(model.apart ? 1 : 0)]; if (!model.thumb) { const b = sizes[model.apart && state.open ? 1 : 0], c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,20,.42)'); gr.addColorStop(.6, 'rgba(0,0,20,.16)'); gr.addColorStop(1, 'rgba(0,0,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const f = new T.Mesh(new T.PlaneGeometry((b.max.x - b.min.x) * 1.25, (b.max.z - b.min.z) * 1.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); f.rotation.x = -PI / 2; f.position.set((b.min.x + b.max.x) / 2, b.min.y - .04, (b.min.z + b.max.z) / 2); f.renderOrder = -1; f.userData.keep = true; root.add(f); shade = { f, w: b.max.x - b.min.x, d: b.max.z - b.min.z }; } k = state.open ? 1 : 0; [yaw, tilt] = home = model.view.slice();
      info = list; holder.innerHTML = list.map(p => `<button type="button" data-part="${p[0]}">${p[1]}</button>`).join(''); lines.innerHTML = list.map(() => '<g><path/><circle r="4"/></g>').join(''); tags = [...holder.children]; links = [...lines.children]; size(); side(true); dirty = true;
    }
    function size() { W = box3d.clientWidth; H = box3d.clientHeight; if (!W) return; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); tags.forEach(t => { t.w = t.offsetWidth; t.h = t.offsetHeight; }); dirty = true; }
    function aim() {
      const a = sizes[0], b = sizes[1], lo = a.min.clone().lerp(b.min, k), hi = a.max.clone().lerp(b.max, k), mid = lo.clone().add(hi).multiplyScalar(.5), c = Math.cos(tilt), f = new T.Vector3(Math.sin(yaw) * c, Math.sin(tilt), Math.cos(yaw) * c), r = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = new T.Vector3().crossVectors(f, r), tv = Math.tan(13 * PI / 180), th = tv * cam.aspect; let d = 0;
      const wide = model.thumb ? .96 : model.wide ? .88 : Math.max(.42, Math.min(.72, 1 - 208 / W)), high = model.thumb ? .96 : model.wide ? 1 - 132 / H : .88; for (let i = 0; i < 8; i++) { v.set(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).sub(mid); const z = v.dot(f); d = Math.max(d, z * .6 + Math.abs(v.dot(r)) / (th * wide), z * .6 + Math.abs(v.dot(u)) / (tv * high)); }
      cam.position.copy(mid).addScaledVector(f, d); cam.lookAt(mid);
    }
    // a label points at a place on its part, but does not spin round with it
    const spot = i => { const id = info[i][0], g = model.parts[id]; v.set(...model.pins[id]); if (id === 'rod') g.localToWorld(v); else v.add(g.position); v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    function side(fresh) { aim(); cam.updateMatrixWorld(); root.updateMatrixWorld(true); const n = model.wide ? 2 : 1, seen = i => model.parts[info[i][0]].visible; tags.forEach((t, i) => { t.hidden = !seen(i); links[i].style.display = seen(i) ? '' : 'none'; t.w = t.offsetWidth; t.h = t.offsetHeight; }); const at = info.map((p, i) => [i, ...spot(i)]).filter(p => seen(p[0])).sort((a, b) => a[n] - b[n]), half = Math.ceil(at.length / 2); at.forEach((p, n) => { tags[p[0]].side = n < half ? 0 : 1; }); if (fresh) tags.forEach(t => t.y = t.x = undefined); }
    function label(dt) {
      const at = info.map((p, i) => spot(i)), ease = Math.min(1, dt * 7), join = (i, x, y) => { const g = links[i], [px, py] = at[i].map(n => n.toFixed(1)); g.children[0].setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${px} ${py}`); g.children[1].setAttribute('cx', px); g.children[1].setAttribute('cy', py); };
      // wide models have their labels in a row above and a row below
      if (model.wide) { [0, 1].forEach(s => { const l = tags.map((t, i) => i).filter(i => !tags[i].hidden && tags[i].side === s).sort((a, b) => at[a][0] - at[b][0]), pos = l.map(i => Math.max(8, Math.min(W - 8 - tags[i].w, at[i][0] - tags[i].w / 2)));
          const full = l.reduce((a, i) => a + tags[i].w, 0) + (l.length - 1) * 5 > W - 12, gap = l.reduce((a, i) => a + tags[i].w + 8, 0) > W - 8 ? 5 : 8, step = full ? 2 : 1; for (let q = 0; q < step; q++) { for (let n = q + step; n < l.length; n += step) pos[n] = Math.max(pos[n], pos[n - step] + tags[l[n - step]].w + gap); let end = W - 6; for (let n = l.length - 1 - (l.length - 1 - q) % step; n >= 0; n -= step) { pos[n] = Math.min(pos[n], end - tags[l[n]].w); end = pos[n] - gap; } }
          l.forEach((i, n) => { const t = tags[i]; t.x = t.x === undefined ? pos[n] : t.x + (pos[n] - t.x) * ease; const low = full && n % 2 ? 46 : 0, y = s ? H - 8 - t.h - low : 8 + low; t.style.transform = `translate(${t.x.toFixed(1)}px,${y}px)`; join(i, t.x + t.w / 2, s ? y : y + t.h); }); }); return; }
      [0, 1].forEach(s => { const l = tags.map((t, i) => i).filter(i => !tags[i].hidden && tags[i].side === s).sort((a, b) => at[a][1] - at[b][1]); const from = 10, to = H - 10; const pos = l.map(i => Math.max(from, Math.min(to - tags[i].h, at[i][1] - tags[i].h / 2)));
        for (let n = 1; n < l.length; n++) pos[n] = Math.max(pos[n], pos[n - 1] + tags[l[n - 1]].h + 8); let end = to; for (let n = l.length - 1; n >= 0; n--) { pos[n] = Math.min(pos[n], end - tags[l[n]].h); end = pos[n] - 8; }
        l.forEach((i, n) => { const t = tags[i]; t.y = t.y === undefined ? pos[n] : t.y + (pos[n] - t.y) * ease; const x = s ? W - 10 - t.w : 10; t.style.transform = `translate(${x.toFixed(1)}px,${t.y.toFixed(1)}px)`; join(i, s ? x : x + t.w, t.y + t.h / 2); });
      });
    }
    function frame(run, dt) {
      const want = state.open ? 1 : 0; const k0 = k; k += (want - k) * Math.min(1, dt * 5); if (Math.abs(want - k) < .002) k = want; if (model.swing) yaw += (k - k0) * model.swing; place(); model.step(clock, run, state, k); aim(); if (model.changed) { model.changed = false; if (model.fit) { const b = measure(0); model.changed = false; sizes = [b, b]; if (shade) { shade.f.scale.set((b.max.x - b.min.x) / shade.w, (b.max.z - b.min.z) / shade.d, 1); shade.f.position.set((b.min.x + b.max.x) / 2, b.min.y - .04, (b.min.z + b.max.z) / 2); } aim(); } if (model.turn) { [yaw, tilt] = home = model.turn.slice(); model.turn = null; } side(true); } cam.updateMatrixWorld(); root.updateMatrixWorld(true); label(dt); draw();
    }
    function loop(now) { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden) return; const gone = now - last, dt = Math.min(.05, gone / 1000 || 0); last = now; if (state?.play) pace(gone); const run = state.play ? dt : 0; clock += run; const moving = Math.abs((state.open ? 1 : 0) - k) > .001; if (dirty || moving || drag) settle = 30; dirty = false; if (!run && settle <= 0) return; settle--;
      frame(run, dt);
      onPick.note?.(state); }
    const pick = id => { chosen = id; info.forEach((p, i) => { const on = p[0] === id; tags[i].setAttribute('aria-pressed', on); links[i].classList.toggle('on', on); model.parts[p[0]].userData.mats.forEach(m => { if (m === undefined) return; if (m.userData.e === undefined) { m.userData.e = m.emissive.getHex(); m.userData.i = m.emissiveIntensity; } if (on) { m.emissive.setHex(0xffa200); m.emissiveIntensity = m.metalness > .5 ? .5 : .38; } else { m.emissive.setHex(m.userData.e); m.emissiveIntensity = m.userData.i; } }); }); dirty = true; };
    holder.addEventListener('click', e => { const b = e.target.closest('button'); if (b) onPick.part(b.dataset.part); });
    canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * .009; tilt = Math.max(-.6, Math.min(1.2, tilt + (e.clientY - drag[1]) * .007)); drag = [e.clientX, e.clientY]; dirty = true; });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { if (drag) { drag = null; side(); dirty = true; } }));
    canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; if (!d) return; e.preventDefault(); yaw += d[0]; tilt = Math.max(-.6, Math.min(1.2, tilt + d[1])); side(); dirty = true; });
    const ro = new ResizeObserver(() => { size(); if (model) side(true); }); ro.observe(box3d); raf = requestAnimationFrame(loop);
    return { load, pick, has: id => model.parts[id].visible, wake() { dirty = true; }, reset() { [yaw, tilt] = home; if (model.swing) yaw += k * model.swing; side(); dirty = true; }, settle() { k = state.open ? 1 : 0; side(true); dirty = true; }, close() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); root?.traverse(o => { o.geometry?.dispose(); }); wipe(); quad?.done(); env.dispose(); ren.dispose(); ren.forceContextLoss(); } };
  }
  return { stage, make, slowAt: 70 };
})();
