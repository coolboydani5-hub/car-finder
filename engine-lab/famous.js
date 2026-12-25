// Famous cars for the drop-down. Engine size, power and gearbox type come from published figures (mostly Wikipedia).
// Rev limits marked ~ are estimates. The app makes every sound itself; nothing is recorded from these cars.
(function (G) {
const C = {}, add = (make, id, name, hp, L, red, eng, box, extra = {}) => { C[id] = { make, name, hp, L, red, eng, box, air: 'none', ...extra }; };
const turbo = (bar, extra) => ({ air: 'single', bar, ...extra }), twin = (bar, extra) => ({ air: 'twin', bar, ...extra }), blown = (sct, bar) => ({ air: 'sc', sct, bar });
add('BMW', 'm3e30', 'M3 (E30, 1986)', 197, 2.3, 7250, 'i4', 'dog5');
add('BMW', 'm3e46', 'M3 (E46, 2000)', 338, 3.2, 8000, 'i6', 'man6s', { vvt: 'phase' });
add('BMW', 'm5e60', 'M5 V10 (E60, 2005)', 500, 5, 8250 /*~*/, 'v10', 'smg7', { crank: 2, vvt: 'phase' });
add('BMW', 'm3g80', 'M3 (G80, 2020)', 503, 3, 7200 /*~*/, 'i6', 'at8s', twin(13));
add('Porsche', 'p930', '911 Turbo (1978)', 296, 3.3, 6800, 'f6', 'man4', turbo(8));
add('Porsche', 'gt3', '911 GT3 (2021)', 503, 4, 9000, 'f6', 'dct7', { vvt: 'phase' });
add('Porsche', 'cgt', 'Carrera GT (2003)', 603, 5.7, 8400, 'v10', 'man6x', { crank: 1 });
add('Honda', 'ek9', 'Civic Type R (EK9, 1997)', 182, 1.6, 8400, 'i4', 'man5', { vvt: 'lift', vvtAt: 70, limDrop: 200, limRate: 18 });
add('Honda', 's2000', 'S2000 (1999)', 237, 2, 8800, 'i4', 'hpat', { vvt: 'lift', vvtAt: 68, limDrop: 200, limRate: 18 });
add('Honda', 'nsx', 'NSX (1990)', 270, 3, 8000, 'v6', 'man5', { vvt: 'lift', vvtAt: 72, limDrop: 200, limRate: 18 });
add('Honda', 'fk8', 'Civic Type R (FK8, 2017)', 316, 2, 7000 /*~*/, 'i4', 'hpat', turbo(16));
add('Nissan', 'r34', 'Skyline GT-R (R34, 1999)', 276, 2.6, 8000 /*~*/, 'i6', 'hpat', twin(9, { bov: 'flutter' }));
add('Nissan', 'r35', 'GT-R (R35, 2016)', 562, 3.8, 7100, 'v6', 'dq250', twin(12));
add('Nissan', 's15', 'Silvia (S15, 1999)', 247, 2, 7200 /*~*/, 'i4', 'hpat', turbo(9, { bov: 'fast' }));
add('Nissan', 'z33', '350Z (2002)', 287, 3.5, 6600 /*~*/, 'v6', 'hpat', { vvt: 'phase' });
add('Ford', 'cossie', 'Sierra RS Cosworth (1986)', 201, 2, 6800, 'i4', 'man5', turbo(8, { bov: 'flutter' }));
add('Ford', 'focus', 'Focus RS (2009)', 301, 2.5, 7050, 'i5', 'hpat', turbo(14, { over: 'bangs' }));
add('Ford', 'fiesta', 'Fiesta ST (2018)', 197, 1.5, 6500 /*~*/, 'i3', 'hpat', turbo(16));
add('Ford', 'mustang', 'Mustang GT V8 (2018)', 460, 5, 7500, 'v8', 'man6x', { vvt: 'phase' });
add('Toyota', 'supra', 'Supra Turbo (1993)', 326, 3, 6800 /*~*/, 'i6', 'hpat', { air: 'twinseq', bar: 8, hand: 58, bov: 'flutter' });
add('Subaru', 'sti', 'Impreza STI (2001)', 261, 2, 7500 /*~*/, 'f4', 'man6c', turbo(11, { uneq: true }));
add('Mitsubishi', 'evo6', 'Lancer Evo VI (1999)', 276, 2, 7000 /*~*/, 'i4', 'man5a', turbo(13, { bov: 'fast', over: 'bangs' }));
add('Mazda', 'rx7', 'RX-7 (1992)', 236, 1.3, 8000 /*~*/, 'wk2', 'man5', { air: 'twinseq', bar: 7, hand: 55 });
add('Mazda', 'mx5', 'MX-5 (1989)', 113, 1.6, 7200, 'i4', 'man5');
add('Volkswagen', 'gti', 'Golf GTI (2013)', 217, 2, 6900, 'i4', 'dq250', turbo(12));
add('Volkswagen', 'r32', 'Golf R32 (2002)', 238, 3.2, 6700 /*~*/, 'vr6', 'dq250', { vvt: 'phase' });
add('Volkswagen', 'gtd', 'Golf GTD (2013)', 181, 2, 5000 /*~*/, 'i4', 'dq250', { air: 'vgt', bar: 16, fuel: 'diesel', dz: 'car' });
add('Audi', 'quattro', 'Quattro (1980)', 197, 2.1, 6800 /*~*/, 'i5', 'man5a', turbo(9, { over: 'bangs' }));
// Fabia: the supercharger clutch joins at 1,500 rpm and lets go at 3,500 at the latest. Its rotors turn five times for each crank turn
add('Skoda', 'fabia', 'Fabia vRS (Mk2, 2010)', 177, 1.4, 7000 /*~*/, 'i4', 'dq200', { air: 'twincharge', sct: 'roots', bar: 15, hand: 50, clutch: true, scIn: 21, turns: 5, scTone: .74, scSoft: .5 });
add('Audi', 'r8', 'R8 V10 (2015)', 602, 5.2, 8700 /*~*/, 'v10', 'dct7', { crank: 2 });
add('Mercedes', 'c63', 'C63 AMG (2008)', 451, 6.2, 7200 /*~*/, 'v8', 'at6', { vvt: 'phase' });
add('Mini', 'mini', 'Cooper S (2002)', 161, 1.6, 6950, 'i4', 'hpat', blown('roots', 8));
add('Ferrari', 'f40', 'F40 (1987)', 471, 2.9, 7750 /*~*/, 'v8', 'man5', twin(11, { crank: 1 }));
add('Ferrari', 'f458', '458 Italia (2009)', 562, 4.5, 9000, 'v8', 'dct7', { crank: 1 });
add('Lamborghini', 'aventador', 'Aventador (2011)', 690, 6.5, 8500 /*~*/, 'v12', 'smg7');
add('Bugatti', 'veyron', 'Veyron (2005)', 987, 8, 6300, 'w16', 'dct7h', { air: 'quad', bar: 11 });
add('Bugatti', 'chiron', 'Chiron (2016)', 1479, 8, 6700, 'w16', 'dct7h', { air: 'quadseq', bar: 18, hand: 57 }); // second pair joins at about 3,800 rpm
add('Dodge', 'viper', 'Viper (1992)', 400, 8, 6000 /*~*/, 'v10', 'man6x', { crank: 2 });
add('Dodge', 'hellcat', 'Challenger Hellcat (2015)', 707, 6.2, 6200 /*~*/, 'v8', 'at8h', blown('screw', 8));
// The most tuned cars from around the world
add('Toyota', 'ae86', 'Corolla AE86 (1985)', 122, 1.6, 7700 /*~*/, 'i4', 'man5');
add('Toyota', 'jzx100', 'Chaser and Mark II (JZX100, 1996)', 276, 2.5, 7200 /*~*/, 'i6', 'man5', turbo(9, { bov: 'flutter' }));
add('Toyota', 'gt86', 'GT86 (2012)', 197, 2, 7400, 'f4', 'hpat', { vvt: 'phase' });
add('Toyota', 'a90', 'GR Supra (A90, 2019)', 335, 3, 7000 /*~*/, 'i6', 'at8s', turbo(10));
add('Toyota', 'gryaris', 'GR Yaris (2020)', 257, 1.6, 7200 /*~*/, 'i3', 'hpat', turbo(16));
add('Nissan', 's13', 'Silvia and 180SX (S13, 1991)', 202, 2, 7500 /*~*/, 'i4', 'man5', turbo(7, { bov: 'flutter' }));
add('Nissan', 'patrol', 'Patrol 4.8 (Y61, 2003)', 242, 4.8, 5500 /*~*/, 'i6', 'at5');
add('Honda', 'dc2', 'Integra Type R (DC2, 1995)', 197, 1.8, 8600, 'i4', 'man5', { vvt: 'lift', vvtAt: 70, limDrop: 200, limRate: 18 });
add('Mitsubishi', 'evo9', 'Lancer Evo IX (2005)', 276, 2, 7200 /*~*/, 'i4', 'man6c', turbo(13, { bov: 'fast', over: 'bangs' }));
add('BMW', 'n54', '335i (E92, 2006)', 302, 3, 7000 /*~*/, 'i6', 'hpat', twin(6));
add('Audi', 'rs3', 'RS3 (2017)', 394, 2.5, 7200 /*~*/, 'i5', 'dq500', turbo(14, { over: 'bangs' }));
add('Volkswagen', 'gti4', 'Golf GTI 1.8T (Mk4, 2001)', 178, 1.8, 6800 /*~*/, 'i4', 'hpat', turbo(8));
add('Volkswagen', 'golfr', 'Golf R (Mk7, 2013)', 296, 2, 6800 /*~*/, 'i4', 'dq381', turbo(12));
add('Volkswagen', 'gol', 'Gol 1.8 AP (Brazil, 2000)', 98, 1.8, 6300 /*~*/, 'i4', 'man5');
add('Mercedes', 'a45', 'A45 AMG (2013)', 355, 2, 6700, 'i4', 'dct7', turbo(18, { over: 'bangs' }));
add('Chevrolet', 'c6', 'Corvette (C6, 2008)', 430, 6.2, 6600 /*~*/, 'v8', 'man6x');
add('Chevrolet', 'camaro', 'Camaro SS (2018)', 455, 6.2, 6500, 'v8', 'man6x', { vvt: 'phase' });
add('Ford', 'foxbody', 'Mustang 5.0 (Fox body, 1987)', 225, 4.9, 5500 /*~*/, 'v8', 'man5');
add('Ford', 'escos', 'Escort RS Cosworth (1992)', 224, 2, 7000 /*~*/, 'i4', 'man5a', turbo(8, { bov: 'flutter' }));
add('Ford', 'barra', 'Falcon XR6 Turbo (Australia, 2008)', 362, 4, 6000 /*~*/, 'i6', 'at6', turbo(7));
add('Holden', 'commodore', 'Commodore SS (Australia, 2014)', 362, 6, 6000 /*~*/, 'v8', 'man6x');
add('Lancia', 'delta', 'Delta HF Integrale Evo (1993)', 212, 2, 6700 /*~*/, 'i4', 'man5a', turbo(10, { bov: 'flutter' }));
add('Abarth', 'a595', '595 Competizione (2016)', 178, 1.4, 6500 /*~*/, 'i4', 'man5', turbo(12));
add('Peugeot', 'p205', '205 GTI 1.9 (1987)', 128, 1.9, 6800 /*~*/, 'i4', 'man5');
add('Renault', 'megane', 'Megane RS 265 (2012)', 261, 2, 6500 /*~*/, 'i4', 'hpat', turbo(15));
add('Volvo', 't5r', '850 T-5R (1995)', 237, 2.3, 6500 /*~*/, 'i5', 'man5', turbo(9));
add('Vauxhall', 'vxr', 'Astra VXR (2005)', 237, 2, 6500 /*~*/, 'i4', 'hpat', turbo(11));
add('Hyundai', 'i30n', 'i30 N (2017)', 271, 2, 6700 /*~*/, 'i4', 'hpat', turbo(13, { over: 'bangs' }));
add('Lada', 'lada', '2107 (1982)', 78, 1.6, 6000 /*~*/, 'i4', 'man5');
// Ready-made diesels. Size, power and turbo come from published figures. Rev limits marked ~, boost and gearboxes are estimates.
const oil = (make, id, name, hp, L, red, eng, box, extra) => add(make, id, name, hp, L, red, eng, box, { group: 'Diesel', fuel: 'diesel', dz: 'truck', lim: 'soft', over: 'fuelcut', sil: 'straight', ...extra });
oil('Cummins', 'c6bt', '6BT 5.9 (1989 pickup)', 160, 5.9, 2700, 'i6', 'man5', { ...turbo(12), dz: 'old' });
oil('Cummins', 'c67', '6.7 High Output (2025 pickup)', 430, 6.7, 3200 /*~*/, 'i6', 'at8h', { air: 'vgt', bar: 24, sil: 'sport' });
oil('Cummins', 'x15', 'X15 (big truck)', 605, 14.9, 2100, 'i6', 'smg12', { ...turbo(26), fly: 'heavy' });
oil('Caterpillar', 'c15', 'C15 (big truck)', 595, 15.2, 2100, 'i6', 'smg12', { ...turbo(26), fly: 'heavy' });
oil('Caterpillar', 'cat3408', '3408 V8 (bulldozer)', 535, 18, 2100 /*~*/, 'v8', 'smg12', { ...twin(16), fly: 'heavy' });
oil('Caterpillar', 'cat3512', '3512 V12 (ships and power)', 1500, 51.8, 1800, 'v12', 'giant', { ...twin(22), fly: 'heavy' });
oil('Perkins', 'p4236', '4.236 (tractor)', 81, 3.9, 2800, 'i4', 'man5', { dz: 'old', fly: 'heavy' });
oil('Perkins', 'p6354', 'T6.3544 (truck and boat)', 155, 5.8, 2600 /*~*/, 'i6', 'man5', { ...turbo(8), dz: 'old' });
oil('Perkins', 'pv8', 'V8.540 (1973 truck)', 168, 8.8, 2600, 'v8', 'man5', { dz: 'old', fly: 'heavy' });
oil('Ford', 'ps73', '7.3 Power Stroke (2001 pickup)', 275, 7.3, 3400, 'v8', 'man6x', { ...turbo(12), dz: 'old', sil: 'sport' });
oil('Ford', 'ps67', '6.7 Power Stroke (2023 pickup)', 500, 6.7, 3300 /*~*/, 'v8', 'at8h', { air: 'vgt', bar: 26, sil: 'sport' });
oil('Ford', 'tran', 'Transit 2.5 DI (1986 van)', 69, 2.5, 4200 /*~*/, 'i4', 'man5', { dz: 'old', sil: 'stock' });
oil('Volkswagen', 'tdi19', '1.9 TDI PD130 (Golf Mk4, 2001)', 129, 1.9, 4800 /*~*/, 'i4', 'hpat', { air: 'vgt', bar: 13, dz: 'car', sil: 'stock' });
// Pickups from the Thai tuning scene
const pick = { dz: 'car' };
oil('BMW', 'm57', '330d (E46, 2003)', 201, 3, 4800 /*~*/, 'i6', 'man6x', { air: 'vgt', bar: 13, dz: 'car', sil: 'stock' });
oil('Isuzu', 'dmax25', 'D-Max 2.5 pickup (4JK1, 2008)', 134, 2.5, 4400 /*~*/, 'i4', 'man5', { ...turbo(12), ...pick, sil: 'sport' });
oil('Isuzu', 'dmax30', 'D-Max 3.0 pickup (4JJ1, 2012)', 175, 3, 4400 /*~*/, 'i4', 'man5', { air: 'vgt', bar: 14, ...pick, sil: 'sport' });
oil('Isuzu', 'dmax19', 'D-Max 1.9 pickup (RZ4E, 2019)', 148, 1.9, 4400 /*~*/, 'i4', 'hpat', { air: 'vgt', bar: 15, ...pick, sil: 'sport' });
oil('Isuzu', 'dmax33', 'D-Max 3.0 pickup (4JJ3, 2020)', 187, 3, 4400 /*~*/, 'i4', 'at6', { air: 'vgt', bar: 15, ...pick, sil: 'sport' });
// 800 hp is the most that is reported for a Thai drag truck. The rest of this one is an estimate
oil('Isuzu', 'dmaxdrag', 'D-Max 3.0 drag truck (Thailand)', 800, 3, 5500 /*~*/, 'i4', 'dog5', { ...turbo(40), ...pick, bov: 'flutter' });
oil('Toyota', 'vigo', 'Hilux Vigo 3.0 pickup (2008)', 169, 3, 4400 /*~*/, 'i4', 'man5', { air: 'vgt', bar: 13, ...pick, sil: 'sport' });
// Published peaks: power hp, from rpm, to rpm, torque Nm, from rpm, to rpm. Sources and gaps are in the figures report
const PUB = { ae86: [122, 6600, 6600, 142, 5200, 5200], jzx100: [276, 6200, 6200, 378, 2400, 2400], gt86: [197, 7000, 7000, 205, 6400, 6600], a90: [335, 5000, 6500, 500, 1600, 4500], gryaris: [257, 6500, 6500, 360, 3000, 4600], s13: [202, 6000, 6000, 275, 4000, 4000], patrol: [242, 4800, 4800, 400, 3600, 3600], dc2: [197, 8000, 8000, 181, 7500, 7500], evo9: [276, 6500, 6500, 355, 3500, 3500], n54: [302, 5800, 5800, 400, 1300, 5000], rs3: [394, 5850, 7000, 480, 1700, 5850], gti4: [178, 5500, 5500, 235, 1950, 1950], golfr: [296, 5500, 6200, 380, 1800, 5500], gol: [98, 5250, 5250, 152, 3000, 3000], a45: [355, 6000, 6000, 450, 2250, 5000], c6: [430, 5900, 5900, 585, 4600, 4600], camaro: [455, 5700, 5700, 617, 4600, 4600], foxbody: [225, 4200, 4200, 407, 3200, 3200], escos: [224, 6250, 6250, 310, 3500, 3500], barra: [362, 5250, 5250, 533, 2000, 4750], commodore: [362, 5600, 5600, 530, 4400, 4400], delta: [212, 5750, 5750, 308, 2500, 2500], a595: [178, 5500, 5500, 250, 3000, 3000], p205: [128, 6000, 6000, 161, 4750, 4750], megane: [261, 5500, 5500, 360, 3000, 5000], t5r: [237, 5600, 5600, 330, 3000, 3000], vxr: [237, 5600, 5600, 320, 2400, 2400], i30n: [271, 6000, 6000, 353, 1450, 4500], lada: [78, 5400, 5400, 116, 3000, 3000], m57: [201, 4000, 4000, 410, 1500, 1500], dmax25: [134, 3600, 3600, 280, 1800, 1800], dmax30: [175, 3600, 3600, 380, 1800, 2800], dmax19: [148, 3600, 3600, 350, 1800, 2600], dmax33: [187, 3600, 3600, 450, 1600, 2600], vigo: [169, 3600, 3600, 343, 1400, 3200],
   fabia: [177, 6200, 6200, 250, 2000, 4500], tdi19: [129, 4000, 4000, 310, 1900, 1900], m3e30: [197, 6750, 6750, 240, 4750, 4750],
  m3e46: [338, 7900, 7900, 365, 4900, 4900],
  m5e60: [500, 7750, 7750, 520, 6100, 6100],
  m3g80: [503, 6250, 6250, 650, 2750, 5500],
  p930: [296, 5500, 5500, 412, 4000, 4000],
  gt3: [503, 8400, 8400, 470, 6100, 6100],
  cgt: [603, 8000, 8000, 590, 5750, 5750],
  gti: [217, 4500, 6200, 350, 1500, 4400],
  r32: [238, 6250, 6250, 320, 2800, 3200],
  gtd: [181, 3500, 4000, 380, 1750, 3250],
  quattro: [197, 5500, 5500, 285, 3500, 3500],
  r8: [602, 8250, 8250, 560, 6500, 6500],
  c63: [451, 6800, 6800, 600, 5000, 5000],
  mini: [161, 6000, 6000, 210, 4000, 4000],
  ek9: [182, 8200, 8200, 160, 7500, 7500],
  s2000: [237, 8300, 8300, 208, 7500, 7500],
  nsx: [270, 7300, 7300, 284, 5400, 5400],
  fk8: [316, 6500, 6500, 400, 2500, 4500],
  r34: [276, 6800, 6800, 392, 4400, 4400],
  s15: [247, 6400, 6400, 275, 4800, 4800],
  z33: [287, 6200, 6200, 371, 4800, 4800],
  sti: [261, 6000, 6000, 343, 4000, 4000],
  evo6: [276, 6500, 6500, 373, 2750, 3250],
  rx7: [236, 6500, 6500, 294, 5000, 5000],
  cossie: [201, 6000, 6000, 278, 4500, 4500],
  focus: [301, 6500, 6950, 440, 2300, 4500],
  fiesta: [197, 6000, 6000, 290, 1600, 4000],
  f40: [471, 7000, 7000, 577, 4000, 4000],
  f458: [562, 9000, 9000, 540, 6000, 6000],
  aventador: [690, 8250, 8250, 690, 5500, 5500],
  veyron: [987, 6000, 6000, 1250, 2200, 5500],
  chiron: [1479, 6700, 6700, 1600, 2000, 6000],
  viper: [400, 4600, 4600, 630, 3600, 3600],
  hellcat: [707, 6000, 6000, 881, 4800, 4800],
  c6bt: [160, 2500, 2500, 542, 1600, 1600],
  cat3512: [1500, 1800, 1800, 6210, 1400, 1400],
  c67: [430, 2800, 2800, 1458, 1800, 1800],
  mx5: [113, 6500, 6500, 135, 5500, 5500],
  r35: [562, 6800, 6800, 637, 3300, 5800],
  p4236: [81, 2800, 2800, 267, 1350, 1350],
  ps67: [500, 2600, 2600, 1627, 1600, 1600],
  supra: [326, 5600, 5600, 440, 4800, 4800],
  mustang: [460, 7000, 7000, 569, 4600, 4600],
  c15: [595, 1800, 2100, 2717, 1400, 1400],
  cat3408: [535, 2100, 2100, 2217, 1400, 1400],
  pv8: [168, 2600, 2600, 540, 1650, 1650],
  ps73: [275, 2800, 2800, 705, 1600, 1600] };
for (const k in PUB) C[k].pub = PUB[k];
G.Famous = C;
})(globalThis);
