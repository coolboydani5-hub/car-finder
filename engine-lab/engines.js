// Engine catalogue and geometry.
// Every engine is a list of cylinders. Each cylinder knows its crank, its bank angle and its firing angle.
// The crank pin angle is worked out from those two, so the moving model always matches the firing order.
(function (G) {
const mod = (x, m) => ((x % m) + m) % m;
const seq = (o, iv, cycle) => { // '1-3-4-2' + intervals -> {cyl: firing angle}
  const f = {}; let t = 0;
  o.split('-').forEach((c, i) => { f[c] = t; t += iv[i % iv.length]; });
  if (Math.abs(t - cycle) > 0.5) throw Error('intervals do not add up: ' + o + ' = ' + t);
  return f;
};
// Shares firing out when only the crank is known: cylinders that reach TDC together are split 360 degrees apart.
const share = (cyls, cycle) => {
  const g = new Map();
  cyls.forEach(c => { const k = Math.round(mod(c.tdc, 360) * 10) / 10; (g.get(k) || g.set(k, []).get(k)).push(c); });
  let odd = 0;
  [...g.keys()].sort((a, b) => a - b).forEach(k => g.get(k).forEach(c => { c.fire = k + (cycle === 720 && odd++ % 2 ? 360 : 0); }));
};
const SP = 1.28; // cylinder spacing, in bores
const row = (n, a, bank, num, o = {}) => Array.from({ length: n }, (_, i) => ({
  n: num(i), a, bank, z: (i - (n - 1) / 2) * SP + (o.dz || 0), st: i, k: o.k || 0 }));
const inline = n => row(n, 0, 0, i => i + 1);
const vee = (per, ang, alt) => alt
  ? [...row(per, ang / 2, 0, i => 2 * i + 1), ...row(per, -ang / 2, 1, i => 2 * i + 2, { dz: .3 })]
  : [...row(per, -ang / 2, 0, i => i + 1), ...row(per, ang / 2, 1, i => per + i + 1, { dz: .3 })];
const vr = (n, base, half, bank, first, k) => Array.from({ length: n }, (_, i) => ({
  n: first + i, a: base + (i % 2 ? half : -half), bank, z: (i - (n - 1) / 2) * .92, st: i, k: k || 0, vr: i % 2 ? 1 : -1 }));
const one = [{ x: 0, y: 0, d: 1 }];

const E = [];
const add = (id, fam, name, eg, spec) => E.push({ id, fam, name, eg, ...spec });
const base = (idle, red, L, revT, more) => ({ idle, red, L, revT, ...more });

// --- one row
add('i1', 'Inline', 'Single cylinder', 'BMW R25, most small bikes', { ...base(1300, 7500, .5, .7), cyl: () => inline(1), cranks: [['Single throw', [['1', [720], 1]]]] });
add('i2', 'Inline', 'Straight-2', 'Fiat TwinAir, Yamaha MT-07', { ...base(1200, 9000, .7, .55), cyl: () => inline(2), cranks: [
  ['360° crank (even)', [['1-2', [360]]]], ['180° crank', [['1-2', [180, 540]]]], ['270° crank (V-twin feel)', [['1-2', [270, 450]]]]] });
add('i3', 'Inline', 'Straight-3', 'Ford 1.0 EcoBoost, Toyota GR Yaris', { ...base(900, 7000, 1.2, .6), cyl: () => inline(3), cranks: [
  ['120° crank (even)', [['1-3-2', [240], 1], ['1-2-3', [240], 1]]], ['T-plane crank (uneven)', [['1-3-2', [180, 270, 270]]]]] });
add('i4', 'Inline', 'Straight-4', 'Most cars. VW EA888, Honda K20', { ...base(850, 7200, 2, .6), cyl: () => inline(4), cranks: [
  ['Flat-plane crank', [['1-3-4-2', [180], 1], ['1-2-4-3', [180], 1]]], ['Cross-plane crank (Yamaha R1)', [['1-3-2-4', [270, 180, 90, 180]]]]] });
add('i5', 'Inline', 'Straight-5', 'Audi Quattro, RS3, Focus RS, Volvo 850', { ...base(800, 7200, 2.5, .65), cyl: () => inline(5), cranks: [
  ['72° crank', [['1-2-4-5-3', [144], 1], ['1-5-2-3-4', [144]]]]] });
add('i6', 'Inline', 'Straight-6', 'BMW M3, Toyota Supra 2JZ', { ...base(750, 7600, 3.2, .65), cyl: () => inline(6), cranks: [
  ['120° crank', [['1-5-3-6-2-4', [120], 1], ['1-2-4-6-5-3', [120], 1]]]] });
add('i8', 'Inline', 'Straight-8', 'Bugatti Type 35, Mercedes 300 SLR', { ...base(700, 6500, 3, .9), cyl: () => inline(8), cranks: [
  ['90° crank', [['1-6-2-5-8-3-7-4', [90]]]]] });

// --- narrow angle
add('v4n', 'Narrow V (VR)', 'Narrow V4', 'Lancia Fulvia, 13°', { ...base(900, 6800, 1.6, .6), cyl: () => vr(4, 0, 6.5, 0, 1), cranks: [['Four offset pins', [['1-3-4-2', [180]]]]] });
add('vr5', 'Narrow V (VR)', 'VR5', 'VW Golf Mk4, Bora 2.3, 15°', { ...base(750, 6600, 2.3, .65), cyl: () => vr(5, 0, 7.5, 0, 1), cranks: [['Five offset pins', [['1-2-4-5-3', [144]]]]] });
add('vr6', 'Narrow V (VR)', 'VR6', 'Golf VR6, Corrado, R32, 15°', { ...base(720, 7000, 2.9, .65), cyl: () => vr(6, 0, 7.5, 0, 1), cranks: [['Six offset pins', [['1-5-3-6-2-4', [120], 1]]]] });

// --- V
add('v2', 'V', 'V-twin', 'Harley 45°, Ducati 90°', { ...base(950, 8000, 1.2, .55), cranks: [
  ['45° V, shared pin (Harley)', [['1-2', [315, 405]]], () => vee(1, 45, true)], ['90° V, shared pin (Ducati)', [['1-2', [270, 450]]], () => vee(1, 90, true)]] });
add('v4', 'V', 'V4', 'Honda VFR, Aprilia RSV4', { ...base(1100, 12500, 1, .45), cyl: () => vee(2, 90, false).map(c => ({ ...c, n: [1, 3, 2, 4][c.n - 1] })), cranks: [
  ['180° crank', [['1-3-2-4', [180, 270, 180, 90]]]], ['360° crank', [['1-2-3-4', [90, 270, 90, 270]]]]] });
add('v6', 'V', 'V6', 'Alfa Busso, Nissan VQ, Audi 2.7T', { ...base(750, 7200, 3, .6), cranks: [
  ['60° V, split pins (even)', [['1-2-3-4-5-6', [120], 1]], () => vee(3, -60, true)],
  ['90° V, split pins (even)', [['1-4-3-6-2-5', [120], 1]], () => vee(3, 90)],
  ['90° V, shared pins (uneven, old Buick)', [['1-6-5-4-3-2', [150, 90]]], () => vee(3, 90, true)]] });
add('v8', 'V', 'V8', 'Mustang, Corvette, Ferrari 458', { ...base(700, 7000, 5, .65), cranks: [
  ['Cross-plane crank (muscle car)', [['1-8-4-3-6-5-7-2', [90]], ['1-8-7-2-6-5-4-3', [90]]], () => vee(4, 90, true)],
  ['Flat-plane crank (Ferrari)', [['1-5-3-7-4-8-2-6', [90]]], () => vee(4, 90)]] });
add('lmc55r', 'V', 'Cadillac Le Mans V8', 'Cadillac V-Series.R: 5.5 litre, cross-plane crank', { ...base(1500, 8800, 5.5, .4, { mep: 1.07 }), cranks: [
  ['Cross-plane crank', [['1-8-7-2-6-5-4-3', [90]]], () => vee(4, 90, true)]] });
add('v10', 'V', 'V10', 'Lamborghini Huracán, BMW M5, Lexus LFA', { ...base(900, 8700, 5.2, .5), cranks: [
  ['90° V, split pins (even)', [['1-6-5-10-2-7-3-8-4-9', [72]]], () => vee(5, 90)],
  ['72° V, shared pins (even)', [['1-6-5-10-2-7-3-8-4-9', [72]]], () => vee(5, 72)],
  ['90° V, shared pins (uneven, Viper)', [['1-10-9-4-3-6-5-8-7-2', [54, 90]]], () => vee(5, 90, true)]] });
add('v12', 'V', 'V12', 'Ferrari 812, Lamborghini Aventador', { ...base(900, 8800, 6.5, .5), cyl: () => vee(6, 60), cranks: [
  ['120° crank, 60° V', [['1-7-5-11-3-9-6-12-2-8-4-10', [60]], ['1-12-5-8-3-10-6-7-2-11-4-9', [60]]]]] });
add('v16', 'V', 'V16', 'BRM Type 15 (135° V), 1.5 litre', { ...base(1800, 12000, 1.5, .5, { sc: 'centrifugal' }), cyl: () => vee(8, 135), cranks: [['Eight pins', 'auto', null, i => [0, 270, 90, 180, 180, 90, 270, 0][i]]] });

// --- aircraft V12
const merlinBanks = () => vee(6, 60).map(c => ({ ...c, n: (c.st + 1) + (c.bank ? 'B' : 'A') }));
add('merlin', 'Aircraft V12', 'Rolls-Royce Merlin', 'Spitfire, Hurricane, Lancaster. 27.0 litres', { ...base(600, 3000, 27, 1.5, { sc: 'centrifugal', scRatio: 8.15, stubs: 1 }), cyl: merlinBanks, cranks: [
  ['120° crank, 60° V', [['1A-6B-4A-3B-2A-5B-6A-1B-3A-4B-5A-2B', [60], 1]]]] });
add('griffon', 'Aircraft V12', 'Rolls-Royce Griffon', 'Later Spitfires (XIV on), Shackleton. 36.7 litres', { ...base(600, 2750, 36.7, 1.7, { sc: 'centrifugal', scRatio: 7.06, stubs: 1 }), cyl: merlinBanks, cw: 1, cranks: [
  ['120° crank, 60° V, turns the other way', [['1A-3B-4A-5B-2A-1B-6A-4B-3A-2B-5A-6B', [60]]]]] });

// --- flat
const flat = (per, num) => [...row(per, -90, 0, i => num ? num[0][i] : i + 1), ...row(per, 90, 1, i => num ? num[1][i] : per + i + 1, { dz: .45 })];
add('f2', 'Flat and boxer', 'Flat-twin boxer', 'BMW R bikes, Citroën 2CV', { ...base(900, 8000, 1.2, .55), cyl: () => flat(1), cranks: [['Two pins, 180° apart', [['1-2', [360]]]]] });
add('f4', 'Flat and boxer', 'Flat-4 boxer', 'Subaru Impreza, VW Beetle', { ...base(800, 7200, 2.2, .6, { uneq: 1 }), cyl: () => flat(2, [[1, 3], [2, 4]]), cranks: [['Four pins', [['1-3-2-4', [180]], ['1-2-3-4', [180]]]]] });
add('f6', 'Flat and boxer', 'Flat-6 boxer', 'Porsche 911', { ...base(850, 8600, 3.8, .5), cyl: () => flat(3), cranks: [['Six pins', [['1-6-2-4-3-5', [120]]]]] });
add('f8', 'Flat and boxer', 'Flat-8', 'Porsche 908', { ...base(1000, 8500, 3, .45), cyl: () => flat(4), cranks: [['Paired pins at 90°', 'auto', null, (i, c) => [0, 90, 270, 180][i] + (c.bank ? 180 : 0)]] });
add('f12', 'Flat and boxer', 'Flat-12 (180° V)', 'Ferrari Testarossa, Porsche 917', { ...base(900, 8000, 5, .5), cyl: () => flat(6), cranks: [['Six shared pins', 'auto', null, i => [0, 240, 120, 120, 240, 0][i]]] });

// --- W
const w = (rows) => rows.flat();
add('w3', 'W', 'W3', 'Anzani, first Channel flight, 1909', { ...base(500, 2200, 3.4, 1), cyl: () => [-60, 0, 60].map((a, i) => ({ n: i + 1, a, bank: i === 2 ? 1 : 0, z: 0, st: 0, k: 0 })), cranks: [['One shared pin', 'auto', null, () => 0]] });
add('w12n', 'W', 'W12, three banks', 'Napier Lion aircraft engine. 24 litres', { ...base(600, 2600, 24, 1.4, { stubs: 1 }), cyl: () => w([row(4, -60, 0, i => i + 1), row(4, 0, 0, i => i + 5), row(4, 60, 1, i => i + 9)]), cranks: [['Four pins, flat-plane', 'auto', null, i => [0, 180, 180, 0][i]]] });
const wvr = (per, ang) => w([vr(per, -ang / 2, 7.5, 0, 1), vr(per, ang / 2, 7.5, 1, per + 1)]);
add('w8', 'W', 'W8, two VR4s', 'VW Passat W8', { ...base(700, 6500, 4, .6), cyl: () => wvr(4, 72), cranks: [['Eight offset pins', 'even']] });
add('w12', 'W', 'W12, two VR6s', 'Bentley Continental GT', { ...base(650, 6300, 6, .65, { boost: 'twin' }), cyl: () => wvr(6, 72), cranks: [['Twelve offset pins', 'even']] });
add('w16', 'W', 'W16, two VR8s', 'Bugatti Veyron and Chiron', { ...base(700, 6800, 8, .6, { boost: 'twin' }), cyl: () => wvr(8, 90), cranks: [['Sixteen offset pins', 'even']] });

// --- H
const H = (per, gap, phase, pins) => ({ cr: [{ x: 0, y: gap, d: 1 }, { x: 0, y: -gap, d: 1 }], cy: [0, 1].flatMap(k => [
  ...row(per, -90, 0, i => (k ? 'B' : 'T') + (i + 1), { k }), ...row(per, 90, 1, i => (k ? 'B' : 'T') + (per + i + 1), { k, dz: .3 })]), pin: (i, c) => pins[i] + (c.k ? phase : 0) });
const h16 = H(4, 1, 90, [0, 180, 180, 0]), h16b = H(4, 1, 45, [0, 90, 270, 180]), h24 = H(6, 1, 0, []);
add('h16', 'H', 'H16', 'BRM Formula 1, 1966. Two flat-8s stacked', { ...base(1800, 10500, 3, .45), cr: h16.cr, cyl: () => h16.cy.map(c => ({ ...c })), cranks: [
  ['Flat cranks: fires in pairs', 'auto', null, h16.pin], ['Cross cranks, 45° apart: 16 separate bangs', 'auto', null, h16b.pin]] });
add('h24', 'H', 'H24', 'Napier Sabre: Hawker Typhoon, Tempest. 36.7 litres', { ...base(700, 4000, 36.7, 1.5, { sc: 'centrifugal', scRatio: 4.48, stubs: 1 }), cr: h24.cr, cyl: () => h24.cy.map(c => ({ ...c })), cranks: [
  ['Two cranks, 180° apart: 12 double bangs', [['T1+B6-T9+B10-T5+B2-T12+B7-T3+B4-T8+B11-T6+B1-T10+B9-T2+B5-T7+B12-T4+B3-T11+B8', [60], 1]]]] });

// --- U and square
const U = (per, gap, off, pins) => ({ cr: [{ x: -gap, y: 0, d: 1 }, { x: gap, y: 0, d: -1 }], cy: () => [row(per, 0, 0, i => i + 1), row(per, 0, 1, i => per + i + 1, { k: 1 })].flat(), pin: (i, c) => pins[i] + (c.k ? off : 0) });
const add2 = (id, name, eg, b, u, lab) => add(id, 'U and square', name, eg, { ...b, cr: u.cr, cyl: u.cy, cranks: [[lab, 'auto', null, u.pin]] });
add2('sq4', 'Square four', 'Ariel Square Four, 1931 to 1959', base(800, 5800, 1, .7), U(2, .72, 180, [0, 180]), 'Two cranks geared together');
add2('rg', 'Square four, two-stroke', 'Suzuki RG500', base(1500, 11000, .5, .35, { two: 1 }), U(2, .72, 0, [0, 180]), 'Two cranks, two-stroke');
add2('tt', 'Tandem twin, two-stroke', 'Kawasaki KR250 race bike', base(1600, 12500, .25, .3, { two: 1 }), U(1, .72, 0, [0]), 'Two cranks, both fire together');
add2('u16', 'U16', 'Bugatti aircraft engine, 1916', base(600, 2200, 24, 1.3), U(8, .72, 45, [0, 270, 90, 180, 180, 90, 270, 0]), 'Two straight-8s, 45° apart');

// --- X
const X = per => [45, -45, -135, 135].flatMap((a, b) => row(per, a, b === 0 || b === 3 ? 1 : 0, i => b * per + i + 1, { dz: b % 2 ? .3 : 0 }));
add('x8', 'X', 'X8', 'Ford prototype, 1920s', { ...base(700, 5000, 4, .7), cyl: () => X(2), cranks: [['Two shared pins', 'auto', null, i => [0, 180][i]]] });
add('x24', 'X', 'X24', 'Rolls-Royce Vulture, Avro Manchester. 42.5 litres', { ...base(600, 3200, 42, 1.6, { sc: 'centrifugal', stubs: 1 }), cyl: () => X(6), cranks: [['Six shared pins', 'auto', null, i => [0, 240, 120, 120, 240, 0][i]]] });

// --- radial
const radial = (N, rows = 1, off = 180 / N) => Array.from({ length: rows }, (_, r) => Array.from({ length: N }, (_, i) => ({
  n: r * N + i + 1, a: i * 360 / N + r * off, bank: i * 360 / N + r * off < 180 ? 1 : 0, z: (r - (rows - 1) / 2) * 1.35, st: r, k: 0, rad: 1, i }))).flat();
const radFire = (N, rows, step) => c => mod((c.i % 2 ? c.i * 360 / N + 360 : c.i * 360 / N) + c.st * step, 720);
const rad = (id, name, eg, N, rows, b, step) => add(id, 'Radial and rotary', name, eg, { ...b, cyl: () => radial(N, rows), cranks: [[rows > 1 ? rows + ' pins, one per row' : 'One pin, master rod', 'fn', null, radFire(N, rows, step)]] });
rad('r3', 'Radial 3', 'Small light aircraft', 3, 1, base(600, 2600, 2.5, .9, { stubs: 1 }), 0);
rad('r5', 'Radial 5', 'Kinner trainers', 5, 1, base(600, 2200, 6, 1, { stubs: 1 }), 0);
rad('r7', 'Radial 7', 'Jacobs, Wright J-6', 7, 1, base(550, 2300, 12, 1.2, { stubs: 1 }), 0);
rad('r9', 'Radial 9', 'Bristol Pegasus, Wright Cyclone', 9, 1, base(500, 2500, 28, 1.4, { stubs: 1, sc: 'centrifugal' }), 0);
rad('r14', 'Radial 14, two rows', 'BMW 801, Twin Wasp', 7, 2, base(500, 2700, 30, 1.4, { stubs: 1, sc: 'centrifugal' }), 180 / 7 - 180);
rad('r18', 'Radial 18, two rows', 'Double Wasp: Corsair, Thunderbolt. 46 litres', 9, 2, base(500, 2800, 46, 1.6, { stubs: 1, sc: 'centrifugal' }), 200);
rad('r28', 'Radial 28, four rows', 'Wasp Major "corncob". 71 litres', 7, 4, base(500, 2700, 71, 1.8, { stubs: 1, sc: 'centrifugal' }), 720 / 28);
add('gnome', 'Radial and rotary', 'Spinning rotary 9', 'Le Rhône, Sopwith Camel type. The cylinders spin, the crank is fixed', { ...base(450, 1350, 11, 1.8, { stubs: 1 }), cyl: () => radial(9), spin: 1, cranks: [['Fixed crank', 'fn', null, radFire(9, 1, 0)]] });

// --- opposed piston, delta, multibank
const half = (n, a, k, z, f, bank, silent) => ({ n, a, k, z, st: 0, bank, fireAt: f, op: 1, silent });
add('jumo', 'Opposed piston and delta', 'Opposed-piston 6', 'Junkers Jumo 205 diesel. 12 pistons, no head', { ...base(600, 2800, 16.6, 1.2, { two: 1, diesel: 1 }), cr: [{ x: 0, y: -2.9, d: 1 }, { x: 0, y: 2.9, d: -1 }],
  cyl: () => [0, 1, 2, 3, 4, 5].flatMap(i => { const z = (i - 2.5) * SP, f = [0, 240, 120, 180, 60, 300][i]; return [half(i + 1, 0, 0, z, f, i % 2), half(i + 1, 180, 1, z, f, i % 2, 1)]; }), cranks: [['Two cranks, geared', 'fn', null, c => c.fireAt]] });
const R3 = 3.35; // Deltic triangle, apex down
const dcr = [{ x: 0, y: -R3, d: -1 }, { x: -R3 * Math.cos(Math.PI / 6), y: R3 / 2, d: 1 }, { x: R3 * Math.cos(Math.PI / 6), y: R3 / 2, d: 1 }];
add('deltic', 'Opposed piston and delta', 'Deltic 18', 'Napier Deltic: Class 55 trains, patrol boats. 36 pistons', { ...base(600, 2000, 88, 1.6, { two: 1, diesel: 1 }), cr: dcr,
  cyl: () => [[0, 1], [1, 2], [2, 0]].flatMap(([p, q], b) => [0, 1, 2, 3, 4, 5].flatMap(i => {
    const A = dcr[p], B = dcr[q], a = Math.atan2(B.x - A.x, B.y - A.y) * 180 / Math.PI, f = mod([0, 240, 120, 180, 60, 300][i] + b * 20, 360), n = b * 6 + i + 1, z = (i - 2.5) * SP;
    return [half(n, a, p, z, f, b % 2), half(n, a + 180, q, z, f, b % 2, 1)]; })), cranks: [['Three cranks, one at each corner', 'fn', null, c => c.fireAt]] });
const mb = [-112, -56, 0, 56, 112];
add('a57', 'Opposed piston and delta', 'Multibank 30', 'Chrysler A57, Sherman tank. Five straight-6s', { ...base(700, 3200, 20.5, 1.2), cr: mb.map(a => ({ x: Math.sin(a * Math.PI / 180) * 1.35, y: Math.cos(a * Math.PI / 180) * 1.35, d: 1 })),
  cyl: () => mb.flatMap((a, k) => row(6, a, a > 0 ? 1 : 0, i => k * 6 + i + 1, { k }).map(c => ({ ...c, f: mod([0, 480, 240, 600, 120, 360][c.st] + k * 24, 720) }))), cranks: [['Five cranks into one gear', 'fn', null, c => c.f]] });

// --- axial
add('duke', 'Axial (barrel)', 'Duke axial 5', 'Duke Engines, New Zealand. No valves', { ...base(900, 6500, 3, .55), kind: 'axial', N: 5, rel: 1.2, group: -.2, cycle: 600, cranks: [['Z-crank, cylinders turn backwards at 20%', 'axial']] });
add('bristol', 'Axial (barrel)', 'Wobble-plate 9', 'Bristol axial, bus engine, 1930s', { ...base(600, 2900, 7, .9), kind: 'axial', N: 9, rel: 1, group: 0, cycle: 720, cranks: [['Z-crank and wobble plate', 'axial']] });

// --- Wankel
const wk = (N, name, eg, red, L) => add('wk' + N, 'Wankel', name, eg, { ...base(850, red, L, .4), kind: 'wankel', N, cycle: 360, cranks: [[N > 1 ? N + ' eccentrics' : 'One eccentric', 'wankel']] });
wk(1, 'Wankel, 1 rotor', 'NSU Spider, Mazda MX-30 R-EV', 7000, .83); wk(2, 'Wankel, 2 rotors', 'Mazda RX-7, RX-8', 9000, 1.3);
wk(3, 'Wankel, 3 rotors', 'Eunos Cosmo 20B', 8500, 2); wk(4, 'Wankel, 4 rotors', 'Mazda 787B, Le Mans 1991', 9500, 2.6);

// Named engines: published size, top speed and power. bar = boost in tenths of a bar. pub = [hp, from rpm, to rpm, Nm, from rpm, to rpm]. Sources are in the figures report
const REAL = {
  merlin: { hp: 1705, bar: 12, of: 'Merlin 66 at 3,000 rpm' }, griffon: { hp: 2035, bar: 12, of: 'Griffon at 2,750 rpm' }, h24: { hp: 3040, bar: 9, of: 'Sabre at 4,000 rpm, emergency power' },
  x24: { hp: 1780, red: 2850, L: 42.5, bar: 4, of: 'Vulture at 2,850 rpm' }, w12n: { hp: 580, L: 23.9, of: 'Lion XIA at 2,585 rpm' }, u16: { hp: 410, L: 24.3, of: 'Bugatti U-16 at 2,000 rpm' },
  w3: { hp: 24, red: 1600, L: 3.5, of: 'early Anzani at 1,400 to 1,600 rpm' }, gnome: { hp: 92, red: 1300, L: 10.9, of: 'Le Rhône 9C at 1,300 rpm' },
  r9: { hp: 1200, L: 29.9, of: 'Wright R-1820-97' }, r14: { hp: 1200, of: 'Twin Wasp at 2,700 rpm' }, r18: { hp: 2000, red: 2700, L: 45.9, of: 'Double Wasp at 2,700 rpm' }, r28: { hp: 3000, L: 71.5, of: 'Wasp Major at 2,700 rpm' },
  jumo: { hp: 690, red: 2500, of: 'Jumo 205 at 2,500 rpm' }, deltic: { hp: 2730, L: 88.2, of: 'Deltic 18 at 2,000 rpm' }, a57: { hp: 445, red: 2400, of: 'Chrysler A57 at 2,400 rpm' },
  v16: { hp: 600, of: 'BRM V16 at 12,000 rpm' }, h16: { hp: 420, of: 'later BRM H16 at 10,500 rpm' }, sq4: { hp: 40, of: 'Ariel 4G at 5,800 rpm' }, rg: { hp: 95, of: 'RG500 road bike at 9,500 rpm' },
  bristol: { hp: 145, of: 'Bristol axial at 2,900 rpm' }, duke: { hp: 215, red: 4500, of: 'Duke test engine at 4,500 rpm' },
  wk3: { hp: 276, boost: 'twinseq', bar: 7, pub: [276, 6500, 6500, 402, 3000, 3000], of: 'Cosmo 20B at 6,500 rpm' }, wk4: { hp: 690, pub: [690, 9000, 9000, 608, 6500, 6500], of: 'R26B at 9,000 rpm' } };
for (const e of E) if (REAL[e.id]) { const { of, hp, ...x } = REAL[e.id]; Object.assign(e, x, { realHp: hp, realOf: of }); }
function build(id, ci = 0, oi = 0) {
  const e = E.find(x => x.id === id), cr = e.cranks[ci] || e.cranks[0], how = cr[1], cycle = e.cycle || (e.two ? 360 : 720);
  let cyls, order, checked = 0, auto = 1;
  if (e.kind) {
    cyls = Array.from({ length: e.N }, (_, i) => ({ n: i + 1, i, bank: e.kind === 'wankel' ? 0 : i % 2 }));
    if (e.kind === 'wankel') cyls.forEach(c => c.fire = c.i * 360 / e.N);
    else cyls.forEach(c => c.fire = mod((c.i % 2 ? c.i + e.N : c.i) * 360 / e.N, 720) / e.rel);
  } else {
    cyls = (cr[2] || e.cyl)();
    const cranks = e.cr || one, dir = c => cranks[c.k].d * (e.cw ? -1 : 1);
    if (Array.isArray(how)) {
      auto = 0;
      let [o, iv, ok] = how[oi] || how[0]; checked = ok || 0;
      const f = {}; let t = 0;
      o.split('-').forEach((g, i) => { g.split('+').forEach(c => f[c] = t); t += iv[i % iv.length]; });
      if (Math.abs(t - cycle) > .5) throw Error(id + ' intervals add to ' + t);
      cyls.forEach(c => { if (f[c.n] == null) throw Error(id + ' no firing for ' + c.n); c.fire = f[c.n]; });
    } else if (how === 'auto') { cyls.forEach(c => c.tdc = dir(c) * c.a - cr[3](c.st, c)); share(cyls, cycle); }
    else if (how === 'fn') cyls.forEach(c => c.fire = cr[3](c));
    else if (how === 'even') { // two banks take turns, evenly spaced
      const per = cyls.length / 2, o = { 4: [0, 2, 3, 1], 6: [0, 4, 2, 5, 1, 3], 8: [0, 5, 1, 4, 7, 2, 6, 3] }[per], iv = 720 / cyls.length;
      cyls.forEach((c, i) => { c.fire = (o.indexOf(i % per) * 2 + (i >= per ? 1 : 0)) * iv; });
    }
    cyls.forEach(c => { c.dir = dir(c); c.pin = mod(c.dir * c.a - c.fire, 360); });
  }
  const live = cyls.filter(c => !c.silent), t = [...live].sort((a, b) => a.fire - b.fire), groups = [];
  t.forEach(c => { const g = groups[groups.length - 1]; g && Math.abs(g.f - c.fire) < .2 ? g.c.push(c.n) : groups.push({ f: c.fire, c: [c.n] }); });
  order = groups.map(g => g.c.join('+')).join('-');
  const gaps = groups.map((g, i) => (i + 1 < groups.length ? groups[i + 1].f : cycle + groups[0].f) - g.f);
  return { ...e, cyls, live, cranksAt: e.cr || one, cycle, order, gaps, groups, auto, checked, crankName: cr[0], twoBanks: new Set(live.map(c => c.bank)).size > 1 };
}

// --- flat drawings for the gallery. view: 'top' or 'end'
const R0 = 1.15, R1 = 2.75, wide = e => { const n = Math.max(0, ...e.cyls.map(c => c.rad ? c.i + 1 : 0)); return n > 5 ? Math.max(0, .57 / Math.sin(Math.PI / n) - R0) : 0; };
function draw(id, view, ci) {
  const e = build(id, ci), P = [], ln = (x1, y1, x2, y2, w, c) => `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke-width="${w}" class="${c}"/>`;
  let mx = 1, my = 1; const see = (x, y) => { mx = Math.max(mx, Math.abs(x)); my = Math.max(my, Math.abs(y)); };
  if (e.kind === 'wankel') {
    if (view === 'top') { for (let i = 0; i < e.N; i++) { const y = (i - (e.N - 1) / 2) * 1.3; P.push(`<rect x="-2" y="${y - .5}" width="4" height="1" rx=".12" class="cyl"/>`); see(2.1, y + .6); } P.unshift(ln(0, -my - .5, 0, my + .5, .4, 'shaft')); my += .7; }
    else { const p = []; for (let t = 0; t < 360; t += 6) { const r = t * Math.PI / 180; p.push((.3 * Math.cos(3 * r) + 2 * Math.cos(r)).toFixed(2) + ',' + (.3 * Math.sin(3 * r) + 2 * Math.sin(r)).toFixed(2)); }
      P.push(`<polygon points="${p.join(' ')}" class="cyl"/><path d="M1.95 .3Q.9 1.35-.68 2-.95 .3-.68-1.35.9-1 1.95 .3Z" class="hot"/>`); see(2.5, 2.2); }
  } else if (e.kind === 'axial') {
    const R = e.N > 6 ? 1.7 : 1.25;
    const pos = e.cyls.map((c, i) => [Math.sin(i * 2 * Math.PI / e.N) * R, Math.cos(i * 2 * Math.PI / e.N) * R]).sort((a, b) => a[1] - b[1]);
    if (view === 'top') { P.push(ln(0, -2.6, 0, 2.6, .4, 'shaft')); pos.forEach(([x]) => P.push(`<rect x="${(x - .5).toFixed(2)}" y="-1.4" width="1" height="2.2" rx=".12" class="cyl"/>`)); P.push(`<path d="M${-R - .3} 1.5L${R + .3} 1.1" stroke-width=".3" class="shaft"/>`); see(R + .7, 2.7); }
    else { pos.forEach(([x, y]) => P.push(`<circle cx="${x.toFixed(2)}" cy="${(-y).toFixed(2)}" r=".5" class="cyl"/>`)); P.push('<circle r=".3" class="hot"/>'); see(R + .7, R + .7); }
  } else {
    const W = wide(e), it = e.cyls.map(c => { const k = e.cranksAt[c.k], s = Math.sin(c.a * Math.PI / 180), q = Math.cos(c.a * Math.PI / 180); return { c, s, q, x0: k.x + s * (R0 + W), y0: k.y + q * (R0 + W), x1: k.x + s * (R1 + W), y1: k.y + q * (R1 + W) }; });
    if (view === 'top') {
      const zs = it.map(i => i.c.z), zm = Math.max(...zs.map(Math.abs)) + .8;
      new Set(e.cranksAt.map(k => k.x.toFixed(2))).forEach(x => P.push(ln(+x, -zm, +x, zm, .42, 'shaft'))); see(.8, zm);
      it.sort((a, b) => a.y1 - b.y1).forEach(i => { const r = .52, w = Math.abs(i.q) * r;
        const x0 = i.x0, x1 = i.x1, z = i.c.z;
        P.push(`<path d="M${x0.toFixed(2)} ${(z - r).toFixed(2)}L${x1.toFixed(2)} ${(z - r).toFixed(2)}L${x1.toFixed(2)} ${(z + r).toFixed(2)}L${x0.toFixed(2)} ${(z + r).toFixed(2)}Z" class="cyl"/><ellipse cx="${x1.toFixed(2)}" cy="${z.toFixed(2)}" rx="${Math.max(w, .07).toFixed(2)}" ry="${r}" class="hot" data-n="${i.c.n}"/>`);
        see(Math.max(Math.abs(x0), Math.abs(x1)) + .55, Math.abs(z) + .6); });
    } else {
      const seen = new Set();
      it.forEach(i => { const key = [i.x1, i.y1].map(v => v.toFixed(1)).join(); if (seen.has(key)) return; seen.add(key);
        P.push(ln(i.x0, -i.y0, i.x1, -i.y1, 1, 'cylline'), ln(i.x1 - i.s * .22, -(i.y1 - i.q * .22), i.x1, -i.y1, 1, 'hotline')); see(i.x1 + Math.sign(i.x1) * .5, 0); see(0, Math.abs(i.y1) + .5); });
      e.cranksAt.forEach(k => { P.push(`<circle cx="${k.x.toFixed(2)}" cy="${(-k.y).toFixed(2)}" r=".62" class="shaftfill"/>`); see(Math.abs(k.x) + .7, Math.abs(k.y) + .7); });
    }
  }
  const m = Math.max(mx, my) + .15;
  return `<svg viewBox="${-m} ${-m} ${2 * m} ${2 * m}" role="img" aria-label="${e.name}, ${view} view">${P.join('')}</svg>`;
}
G.Engines = { list: E, build, draw, mod, R0, R1, wide };
})(globalThis);
