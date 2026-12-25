// Legendary race cars. Loaded straight after famous-more.js and before app.js. Grouped by kind of racing instead of by brand.
// Each row: group, id, name, power, litres, rev limit, engine, gearbox, extras.
// power is [hp, from rpm, to rpm, Nm, from rpm, to rpm] when all of it is published, or just hp when it is not.
// Sources: engine-lab-reports/race-car-figures.md. Rev limits marked ~, boost, idle speed and gearbox feel are estimates.
(function (C) {
const add = (make, id, name, p, L, red, eng, box, extra) => { C[id] = { make, name, hp: p[0] || p, L, red, eng, box, air: 'none', sil: 'straight', ...extra, ...(p[0] ? { pub: p } : {}) }; };
const single = (bar, extra) => ({ air: 'single', bar, ...extra }), twin = (bar, extra) => ({ air: 'twin', bar, ...extra }), blown = (sct, bar) => ({ air: 'sc', sct, bar });
const flat = { crank: 1 }, F1 = 'Formula 1', LM = 'Le Mans', RA = 'Rally', RC = 'Race cars';

add(F1, 'f250', 'Maserati 250F (1954)', 217, 2.5, 7600 /*~*/, 'i6', 'man4');
add(F1, 'w196', 'Mercedes W196 (1954)', 257, 2.5, 8700 /*~*/, 'i8', 'man5');
add(F1, 'brm16', 'BRM V16 (1953)', 600, 1.5, 12000, 'v16', 'man5', blown('centrifugal', 40));
add(F1, 'ra272', 'Honda RA272 (1965)', 230, 1.5, 12500 /*~*/, 'v12', 'man6s');
add(F1, 'lotus49', 'Lotus 49, Cosworth DFV (1967)', [408, 9000, 9000, 370, 7000, 7000], 3, 9500 /*~*/, 'v8', 'man5', flat);
add(F1, 'f312t', 'Ferrari 312T (1975)', 510, 3, 12600 /*~*/, 'f12', 'man5');
add(F1, 'rs10', 'Renault RS10 Turbo (1979)', 500, 1.5, 11500 /*~*/, 'v6', 'man6s', twin(16, { ...flat, surge: 'mild' }));
add(F1, 'bt52', 'Brabham BT52, BMW turbo (1983)', 640, 1.5, 11200 /*~*/, 'i4', 'man5', single(24, { surge: 'mild', over: 'bangs' }));
add(F1, 'mp44', 'McLaren MP4/4, Honda turbo (1988)', [675, 12500, 12500, 424, 10000, 10000], 1.5, 12800 /*~*/, 'v6', 'man6s', twin(15, flat));
add(F1, 'mp46', 'McLaren MP4/6, Honda V12 (1991)', 725, 3.5, 14000, 'v12', 'man6s');
add(F1, 'fw14b', 'Williams FW14B, Renault V10 (1992)', 750, 3.5, 14800 /*~*/, 'v10', 'f1', { ...flat, idle: 4000 });
add(F1, 'f412t2', 'Ferrari 412 T2, the last V12 (1995)', 750, 3, 17200 /*~*/, 'v12', 'f1', { idle: 4000 });
add(F1, 'fw25', 'Williams FW25, BMW V10 (2003)', 940, 3, 19300 /*~*/, 'v10', 'f1', { idle: 4000 });
add(F1, 'f2004', 'Ferrari F2004 (2004)', 865, 3, 18800, 'v10', 'f1', { idle: 4000 });
add(F1, 'r25', 'Renault R25 (2005)', 900, 3, 19200 /*~*/, 'v10', 'f1', { ...flat, idle: 4000 });
add(F1, 'brawn', 'Brawn BGP 001, Mercedes V8 (2009)', 750, 2.4, 18000, 'v8', 'f1', { ...flat, idle: 4000 });
add(F1, 'w11', 'Mercedes W11, engine and hybrid (2020)', 1025, 1.6, 15000, 'v6', 'f1', single(35, { ...flat, idle: 4000 }));

add(LM, 'gt40', 'Ford GT40 Mk II (1966)', [485, 6200, 6200, 644, 3200, 3600], 7, 6600 /*~*/, 'v8', 'man4');
add(LM, 'f330p4', 'Ferrari 330 P4 (1967)', 450, 4, 8200 /*~*/, 'v12', 'man5');
add(LM, 'p917k', 'Porsche 917 K (1970)', [572, 8400, 8400, 510, 6800, 6800], 4.5, 8700 /*~*/, 'f12', 'man5');
add(LM, 'p956', 'Porsche 956 (1982)', [620, 8200, 8200, 600, 5000, 5000], 2.65, 8500 /*~*/, 'f6', 'man5', twin(12));
add(LM, 'xjr9', 'Jaguar XJR-9 (1988)', [750, 7200, 7200, 828, 5500, 5500], 7, 7600 /*~*/, 'v12', 'man5');
add(LM, 'c9', 'Sauber-Mercedes C9 (1989)', [720, 7000, 7000, 784, 3000, 6000], 5, 7300 /*~*/, 'v8', 'man5', twin(9));
add(LM, 'm787b', 'Mazda 787B (1991)', [691, 9000, 9000, 608, 6500, 6500], 2.6, 9100 /*~*/, 'wk4', 'man5');
add(LM, 'p905', 'Peugeot 905 (1991)', 641, 3.5, 12800 /*~*/, 'v10', 'seq', flat);
add(LM, 'gtone', 'Toyota GT-One (1998)', 600, 3.6, 7000 /*~*/, 'v8', 'seq', twin(12, flat));
add(LM, 'r8lmp', 'Audi R8 race car (2000)', 610, 3.6, 7200 /*~*/, 'v8', 'seq', twin(13, flat));
add(LM, 'r10', 'Audi R10 TDI diesel (2006)', 641, 5.5, 5200 /*~*/, 'v12', 'seqx', twin(19, { fuel: 'diesel', dz: 'car', over: 'fuelcut' }));
add(LM, 'p919', 'Porsche 919, engine only (2015)', 500, 2, 9000, 'v4', 'lmdh', single(25));

add(RA, 'stratos', 'Lancia Stratos Group 4 (1975)', 275, 2.4, 8500 /*~*/, 'v6', 'man5');
add(RA, 's1e2', 'Audi Sport Quattro S1 E2 (1985)', 473, 2.1, 8200 /*~*/, 'i5', 'dog5', single(20, { bov: 'flutter', over: 'bangs' }));
add(RA, 't16', 'Peugeot 205 T16 Evolution 2 (1985)', 440, 1.8, 8000 /*~*/, 'i4', 'dog5', single(26, { bov: 'flutter', over: 'bangs' }));
add(RA, 'metro', 'MG Metro 6R4 (1985)', [410, 9000, 9000, 366, 6500, 6500], 3, 9500 /*~*/, 'v6', 'dog5', flat);
add(RA, 'deltas4', 'Lancia Delta S4 (1985)', [480, 8400, 8400, 490, 5000, 5000], 1.8, 8700 /*~*/, 'i4', 'dog5', { air: 'twincharge', sct: 'roots', bar: 20, hand: 52, over: 'bangs' });

add(RC, 'typec', 'Auto Union Type C V16 (1936)', 513, 6, 5300 /*~*/, 'v16', 'man5', { ...blown('roots', 9), idle: 800 });
add(RC, 'slr300', 'Mercedes 300 SLR (1955)', [306, 7400, 7400, 311, 5950, 5950], 3, 7800 /*~*/, 'i8', 'man5');
add(RC, 'p91730', 'Porsche 917/30 Can-Am (1973)', [1100, 7800, 7800, 1110, 6400, 6400], 5.4, 8000 /*~*/, 'f12', 'man4', twin(14, { surge: 'mild' }));
add(RC, 'btcc850', 'Volvo 850 Estate touring car (1994)', 280, 2, 8700 /*~*/, 'i5', 'seq');
add(RC, 'pc23', 'Penske PC-23 Indy 500 (1994)', 1024, 3.4, 10000 /*~*/, 'v8', 'seqx', single(9, flat));
add(RC, 'r32a', 'Nissan Skyline GT-R Group A (1993)', 543, 2.6, 8000 /*~*/, 'i6', 'dog5', twin(15, { bov: 'flutter' }));
add(RC, 'a155', 'Alfa Romeo 155 V6 TI touring car (1993)', 420, 2.5, 11900 /*~*/, 'v6', 'seq');
})(globalThis.Famous);
