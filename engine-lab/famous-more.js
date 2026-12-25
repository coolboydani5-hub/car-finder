// More ready-made cars: Volvo, Saab and the well-known supercars. Loaded straight after famous.js and before app.js.
// Each row: brand, id, name, published peaks [hp, from rpm, to rpm, Nm, from rpm, to rpm], litres, rev limit, engine, gearbox, extras.
// Power and torque are published figures (sources: engine-lab-reports/volvo-saab-supercar-figures.md). Rev limits marked ~, boost and gearbox feel are estimates.
// Hybrids have the petrol engine's own figures, without the electric motors.
(function (C) {
const add = (make, id, name, pub, L, red, eng, box, extra) => { C[id] = { make, name, hp: pub[0], L, red, eng, box, air: 'none', ...extra, pub }; };
const turbo = (bar, extra) => ({ air: 'single', bar, ...extra }), twin = (bar, extra) => ({ air: 'twin', bar, ...extra });
const vvt = { vvt: 'phase' }, flat = { crank: 1 };
const oil = { fuel: 'diesel', dz: 'car', over: 'fuelcut', sil: 'stock' };

add('Volvo', 'p1800', 'P1800 S (1967)', [102, 5600, 5600, 147, 3500, 3500], 1.8, 6200 /*~*/, 'i4', 'man4');
add('Volvo', 'v240t', '240 Turbo (1982)', [153, 5500, 5500, 240, 3750, 3750], 2.1, 6200 /*~*/, 'i4', 'man5', turbo(6));
add('Volvo', 'v740t', '740 Turbo (1989)', [163, 4800, 4800, 264, 3450, 3450], 2.3, 6200 /*~*/, 'i4', 'man5', turbo(7, { bov: 'flutter' }));
add('Volvo', 's60r', 'S60 R and V70 R (2003)', [296, 5500, 5500, 400, 2000, 5250], 2.5, 6600 /*~*/, 'i5', 'man6c', turbo(11, vvt));
add('Volvo', 'xc90v8', 'XC90 V8 (2005)', [311, 5850, 5850, 440, 3900, 3900], 4.4, 6400 /*~*/, 'v8', 'at6', vvt);
add('Volvo', 'c30t5', 'C30 T5 (2007)', [227, 5000, 5000, 320, 1500, 5000], 2.5, 6500 /*~*/, 'i5', 'hpat', turbo(8, vvt));
add('Volvo', 'polestar', 'S60 and V60 Polestar (2014)', [345, 5250, 5250, 500, 3000, 4750], 3, 6500 /*~*/, 'i6', 'at6', turbo(12, vvt));
add('Volvo', 'd5', 'V70 2.4 D5 diesel (2005)', [182, 4000, 4000, 400, 2000, 2750], 2.4, 4700 /*~*/, 'i5', 'hpat', { ...oil, air: 'vgt', bar: 14 });

add('Saab', 's99t', '99 Turbo (1978)', [143, 5000, 5000, 236, 3000, 3000], 2, 6000 /*~*/, 'i4', 'man4', turbo(7, { bov: 'flutter' }));
add('Saab', 's900t', '900 Turbo 16S (1984)', [173, 5300, 5300, 272, 3000, 3000], 2, 6000 /*~*/, 'i4', 'man5', turbo(9));
add('Saab', 's9000a', '9000 Aero (1993)', [222, 5500, 5500, 342, 1950, 1950], 2.3, 6200 /*~*/, 'i4', 'man5', turbo(11));
add('Saab', 'viggen', '9-3 Viggen (1999)', [227, 5500, 5500, 350, 2500, 2500], 2.3, 6200 /*~*/, 'i4', 'man5', turbo(12));
add('Saab', 's95a', '9-5 Aero (2002)', [247, 5300, 5300, 350, 1900, 1900], 2.3, 6200 /*~*/, 'i4', 'man5', turbo(12));
add('Saab', 'turbox', '9-3 Turbo X (2008)', [276, 5500, 5500, 400, 2150, 2150], 2.8, 6500 /*~*/, 'v6', 'man6c', turbo(9, vvt));
add('Saab', 'ttid', '9-3 1.9 TTiD diesel (2008)', [178, 4000, 4000, 400, 2000, 2500], 1.9, 4800 /*~*/, 'i4', 'hpat', { ...oil, air: 'sequential', bar: 16 });

add('Lamborghini', 'miura', 'Miura SV (1971)', [380, 7850, 7850, 400, 5750, 5750], 3.9, 8000 /*~*/, 'v12', 'man5');
add('Lamborghini', 'countach', 'Countach 5000 QV (1985)', [449, 7000, 7000, 500, 5200, 5200], 5.2, 7500 /*~*/, 'v12', 'man5');
add('Lamborghini', 'diablo', 'Diablo GT (1999)', [567, 7300, 7300, 630, 5500, 5500], 6, 7700 /*~*/, 'v12', 'man5');
add('Lamborghini', 'gallardo', 'Gallardo (2003)', [493, 7800, 7800, 510, 4500, 4500], 5, 8200 /*~*/, 'v10', 'man6x', vvt);
add('Lamborghini', 'murci', 'Murciélago LP640 (2006)', [631, 8000, 8000, 660, 6000, 6000], 6.5, 8300 /*~*/, 'v12', 'man6x', vvt);
add('Lamborghini', 'huracan', 'Huracán (2014)', [602, 8250, 8250, 560, 6500, 6500], 5.2, 8500 /*~*/, 'v10', 'dct7', { crank: 2, ...vvt });
add('Lamborghini', 'svj', 'Aventador SVJ (2018)', [759, 8500, 8500, 720, 6750, 6750], 6.5, 8700 /*~*/, 'v12', 'smg7', vvt);
add('Lamborghini', 'revuelto', 'Revuelto, engine only (2023)', [814, 9250, 9250, 725, 6750, 6750], 6.5, 9500 /*~*/, 'v12', 'pdk8', vvt);

add('Ferrari', 'testarossa', 'Testarossa (1984)', [385, 6300, 6300, 490, 4500, 4500], 4.9, 6800 /*~*/, 'f12', 'man5');
add('Ferrari', 'f355', 'F355 (1994)', [375, 8250, 8250, 363, 6000, 6000], 3.5, 8500, 'v8', 'man6s', flat);
add('Ferrari', 'f50', 'F50 (1995)', [513, 8500, 8500, 471, 6500, 6500], 4.7, 8640, 'v12', 'man6x');
add('Ferrari', 'f360', '360 Modena (1999)', [395, 8500, 8500, 373, 4750, 4750], 3.6, 8600 /*~*/, 'v8', 'man6s', { ...flat, ...vvt });
add('Ferrari', 'enzo', 'Enzo (2002)', [651, 7800, 7800, 657, 5500, 5500], 6, 8200 /*~*/, 'v12', 'smg', vvt);
add('Ferrari', 'f430', 'F430 (2004)', [483, 8500, 8500, 465, 5250, 5250], 4.3, 8600 /*~*/, 'v8', 'smg', { ...flat, ...vvt });
add('Ferrari', 'laferrari', 'LaFerrari, engine only (2013)', [789, 9000, 9000, 700, 6750, 6750], 6.3, 9250 /*~*/, 'v12', 'dct7x', vvt);
add('Ferrari', 'f488', '488 GTB (2015)', [661, 8000, 8000, 760, 3000, 3000], 3.9, 8050 /*~*/, 'v8', 'dct7x', twin(13, { ...flat, ...vvt }));
add('Ferrari', 'f812', '812 Superfast (2017)', [789, 8500, 8500, 718, 6750, 6750], 6.5, 8900 /*~*/, 'v12', 'dct7x', vvt);

add('Lexus', 'isf', 'IS F (2008)', [417, 6600, 6600, 503, 5200, 5200], 5, 6800, 'v8', 'at8s', vvt);
add('Lexus', 'lfa', 'LFA (2010)', [552, 8700, 8700, 480, 7000, 7000], 4.8, 9000, 'v10', 'smg', { crank: 1, ...vvt });

add('McLaren', 'mcf1', 'F1 (1993)', [618, 7400, 7400, 650, 5600, 5600], 6.1, 7500, 'v12', 'man6x', vvt);
add('McLaren', 'mc12c', '12C (2011)', [592, 7000, 7000, 600, 3000, 3000], 3.8, 8500, 'v8', 'dct7x', twin(12, flat));
add('McLaren', 'mc720', '720S (2017)', [710, 7500, 7500, 770, 5500, 5500], 4, 8100 /*~*/, 'v8', 'dct7x', twin(14, flat));

add('Porsche', 'p959', '959 (1986)', [444, 6500, 6500, 500, 5000, 5000], 2.8, 7300 /*~*/, 'f6', 'man6x', { air: 'sequential', bar: 10 });
add('Porsche', 'p918', '918 Spyder, engine only (2013)', [599, 8700, 8700, 540, 6700, 6700], 4.6, 9200, 'v8', 'dct7', flat);
add('Porsche', 'p992ts', '911 Turbo S (2020)', [641, 6750, 6750, 800, 2500, 4000], 3.7, 7200, 'f6', 'pdk8', twin(14, vvt));
add('Ford', 'gt05', 'GT (2005)', [550, 6500, 6500, 678, 4500, 4500], 5.4, 6800 /*~*/, 'v8', 'man6x', { air: 'sc', sct: 'screw', bar: 8 });
add('Ford', 'gt17', 'GT (2017)', [647, 6250, 6250, 746, 5900, 5900], 3.5, 7000 /*~*/, 'v6', 'dct7x', twin(15));
add('Chevrolet', 'z06', 'Corvette Z06 (C8, 2023)', [670, 8400, 8400, 624, 6300, 6300], 5.5, 8600, 'v8', 'pdk8', { ...flat, ...vvt });
add('Mercedes', 'sls', 'SLS AMG (2010)', [563, 6800, 6800, 650, 4750, 4750], 6.2, 7200 /*~*/, 'v8', 'dct7x', vvt);
add('Jaguar', 'xj220', 'XJ220 (1992)', [542, 7200, 7200, 644, 4500, 4500], 3.5, 7400, 'v6', 'man5', twin(11, flat));
add('Aston Martin', 'v12van', 'V12 Vantage (2009)', [510, 6500, 6500, 560, 5750, 5750], 5.9, 7000 /*~*/, 'v12', 'man6x');
add('Maserati', 'mc20', 'MC20 (2020)', [621, 7500, 7500, 730, 3000, 5500], 3, 8000, 'v6', 'pdk8', twin(16, flat));
add('Pagani', 'zonda', 'Zonda F (2005)', [594, 6150, 6150, 760, 4000, 4000], 7.3, 6800 /*~*/, 'v12', 'man6x');
add('Pagani', 'huayra', 'Huayra (2011)', [730, 5800, 5800, 1000, 2250, 4500], 6, 6500 /*~*/, 'v12', 'smg7', twin(11));
add('Koenigsegg', 'agera', 'Agera R (2011)', [1140, 7100, 7100, 1200, 4100, 4100], 5, 7500, 'v8', 'dct7h', twin(14));
})(globalThis.Famous);
