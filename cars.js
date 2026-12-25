/* Side views of the example cars, nose to the left, all at one scale so sizes compare.
   Use: CarArt.svg('golf', '#b3141c', 'VW Golf GTI') returns an <svg> string. Any colour works. */
(function () {
  // mm from the front bumper (x) and from the road (z). len, height, wheelbase, front overhang.
  // hood: bonnet front height. cowl: windscreen base. top: windscreen top. end: rear of roof.
  // deck: base of rear glass. tail: top corner of the back. glass: rear end of side windows.
  // belt: window line height, front and back. pil: pillar positions. lamp/rear: light styles.
  const M = {
    golf:    { d: [4213, 1469, 2578, 880], hood: 770, cowl: [1210, 990], top: [1830, 1400], end: [3450, 1415], deck: [4080, 1050], tail: [4185, 900], glass: [3430, 1110], belt: [960, 1070], pil: [2420], rg: 'thick', lamp: 'swept', rear: 'block', doors: 5 },
    bmw:     { d: [4531, 1421, 2760, 760], hood: 720, cowl: [1500, 990], top: [2180, 1385], end: [3240, 1370], deck: [3820, 1075], tail: [4500, 1020], glass: [3640, 1090], belt: [965, 1055], pil: [2620], rg: 'kink', lamp: 'twin', rear: 'wrap', doors: 4, nose: 'upright' },
    fiesta:  { d: [3950, 1481, 2489, 820], hood: 750, cowl: [1070, 990], top: [1800, 1420], end: [3090, 1420], deck: [3820, 1110], tail: [3920, 960], glass: [3200, 1200], belt: [940, 1130], pil: [2300], rg: 'point', lamp: 'long', rear: 'high', doors: 5 },
    octavia: { d: [4597, 1465, 2578, 910], hood: 750, cowl: [1300, 990], top: [1950, 1400], end: [4040, 1410], deck: [4480, 1070], tail: [4570, 950], glass: [4040, 1140], belt: [965, 1055], pil: [2500, 3420], rg: 'round', lamp: 'block', rear: 'block', doors: 5, rails: 1 },
    mx5:     { d: [4020, 1245, 2330, 820], hood: 660, cowl: [1520, 900], top: [2070, 1215], end: [2650, 1225], deck: [3100, 920], tail: [3980, 860], glass: [2720, 960], belt: [885, 930], pil: [], rg: 'soft', lamp: 'almond', rear: 'round', doors: 2, soft: 1, flare: 1 },
    civic:   { d: [4300, 1470, 2595, 910], hood: 730, cowl: [1020, 970], top: [1900, 1420], end: [2840, 1430], deck: [4160, 1160], tail: [4270, 1040], glass: [3300, 1210], belt: [920, 1120], pil: [2330], rg: 'point', lamp: 'long', rear: 'spoiler', doors: 5 },
    polo:    { d: [3970, 1462, 2470, 820], hood: 750, cowl: [1100, 980], top: [1720, 1400], end: [3220, 1405], deck: [3850, 1060], tail: [3945, 900], glass: [3220, 1120], belt: [960, 1070], pil: [2300], rg: 'thick', lamp: 'block', rear: 'block', doors: 5 },
    corsa:   { d: [3999, 1488, 2511, 820], hood: 760, cowl: [1020, 990], top: [1800, 1435], end: [3070, 1425], deck: [3880, 1100], tail: [3975, 930], glass: [3200, 1190], belt: [950, 1110], pil: [2310], rg: 'point', lamp: 'swept', rear: 'high', doors: 5 },
    yaris:   { d: [3885, 1510, 2510, 740], hood: 750, cowl: [930, 1000], top: [1700, 1460], end: [3090, 1450], deck: [3790, 1090], tail: [3865, 920], glass: [3230, 1190], belt: [950, 1100], pil: [2230], rg: 'point', lamp: 'long', rear: 'high', doors: 5 },
    jazz:    { d: [3900, 1525, 2500, 780], hood: 780, cowl: [830, 1020], top: [1700, 1485], end: [3330, 1480], deck: [3810, 1130], tail: [3885, 930], glass: [3450, 1180], belt: [960, 1090], pil: [2210, 3040], fq: 1330, rg: 'point', lamp: 'long', rear: 'tall', doors: 5 },
    swift:   { d: [3890, 1510, 2430, 760], hood: 760, cowl: [1100, 990], top: [1620, 1440], end: [3200, 1450], deck: [3730, 1110], tail: [3865, 940], glass: [3150, 1160], belt: [955, 1080], pil: [2250], rg: 'float', lamp: 'swept', rear: 'high', doors: 5 },
    focus:   { d: [4362, 1484, 2648, 930], hood: 750, cowl: [1210, 990], top: [1960, 1420], end: [3420, 1410], deck: [4190, 1100], tail: [4330, 930], glass: [3560, 1170], belt: [945, 1100], pil: [2500], rg: 'point', lamp: 'long', rear: 'spoiler', doors: 5 },
    astra:   { d: [4370, 1485, 2662, 900], hood: 740, cowl: [1180, 980], top: [1980, 1425], end: [3340, 1415], deck: [4230, 1080], tail: [4340, 920], glass: [3620, 1150], belt: [950, 1080], pil: [2500], rg: 'float', lamp: 'swept', rear: 'wrap', doors: 5 },
    mazda3:  { d: [4465, 1450, 2700, 940], hood: 730, cowl: [1430, 985], top: [2150, 1400], end: [3440, 1395], deck: [4300, 1090], tail: [4430, 940], glass: [3660, 1140], belt: [945, 1085], pil: [2670], rg: 'point', lamp: 'swept', rear: 'wrap', doors: 5, flare: 1 },
    leon:    { d: [4263, 1459, 2636, 850], hood: 730, cowl: [1210, 975], top: [1950, 1405], end: [3310, 1400], deck: [4110, 1070], tail: [4235, 920], glass: [3450, 1130], belt: [945, 1075], pil: [2460], rg: 'point', lamp: 'swept', rear: 'block', doors: 5 },
    a3:      { d: [4310, 1425, 2636, 850], hood: 730, cowl: [1230, 965], top: [2000, 1370], end: [3370, 1365], deck: [4150, 1050], tail: [4280, 910], glass: [3520, 1100], belt: [940, 1040], pil: [2480], rg: 'round', lamp: 'block', rear: 'wrap', doors: 5 },
    a4:      { d: [4703, 1427, 2808, 880], hood: 730, cowl: [1500, 985], top: [2250, 1390], end: [3250, 1385], deck: [4030, 1090], tail: [4665, 1020], glass: [3730, 1095], belt: [960, 1060], pil: [2720], rg: 'round', lamp: 'block', rear: 'wrap', doors: 4 },
    c220:    { d: [4591, 1447, 2760, 790], hood: 740, cowl: [1460, 990], top: [2180, 1405], end: [3200, 1400], deck: [3900, 1080], tail: [4555, 1010], glass: [3660, 1095], belt: [965, 1055], pil: [2640], rg: 'kink', lamp: 'almond', rear: 'wrap', doors: 4, nose: 'upright' },
    mondeo:  { d: [4867, 1500, 2850, 960], hood: 750, cowl: [1420, 1000], top: [2250, 1440], end: [4200, 1420], deck: [4740, 1100], tail: [4835, 960], glass: [4330, 1180], belt: [970, 1090], pil: [2720, 3720], rg: 'point', lamp: 'swept', rear: 'wrap', doors: 5, rails: 1 },
    v50:     { d: [4522, 1457, 2640, 870], hood: 730, cowl: [1280, 975], top: [2000, 1405], end: [3900, 1400], deck: [4430, 1100], tail: [4495, 930], glass: [3960, 1150], belt: [950, 1060], pil: [2500, 3400], rg: 'round', lamp: 'block', rear: 'pillar', doors: 5, rails: 1 },
    i30:     { d: [4485, 1500, 2650, 890], hood: 750, cowl: [1200, 990], top: [1960, 1440], end: [3920, 1435], deck: [4380, 1100], tail: [4455, 930], glass: [4000, 1190], belt: [955, 1085], pil: [2460, 3390], rg: 'point', lamp: 'long', rear: 'tall', doors: 5, rails: 1 },
    z4:      { d: [4091, 1299, 2495, 780], hood: 670, cowl: [1900, 955], top: [2430, 1270], end: [2900, 1280], deck: [3300, 950], tail: [4050, 920], glass: [2960, 990], belt: [920, 960], pil: [], rg: 'soft', lamp: 'twin', rear: 'wrap', doors: 2, soft: 1, flare: 1 },
    tt:      { d: [4178, 1358, 2468, 890], hood: 690, cowl: [1450, 940], top: [2140, 1320], end: [2720, 1340], deck: [3320, 1000], tail: [4130, 930], glass: [2850, 1010], belt: [915, 990], pil: [], rg: 'soft', lamp: 'block', rear: 'wrap', doors: 2, soft: 1, flare: 1 },
    clio:    { d: [4062, 1448, 2589, 830], hood: 740, cowl: [1150, 975], top: [1900, 1400], end: [3040, 1390], deck: [3910, 1080], tail: [4040, 900], glass: [3200, 1140], belt: [935, 1090], pil: [2370], rg: 'point', lamp: 'almond', rear: 'high', doors: 5, flare: 1 }
  };
  const S = .078, GROUND = 146, R = 318;
  let n = 0;

  // The Golf drawing shared with the style pictures, scaled to the same mm as the rest.
  const GOLF = "<defs><linearGradient id=\"__K__a\" x2=\"0\" y2=\"1\"><stop stop-color=\"#fff\" stop-opacity=\".42\"/><stop offset=\".3\" stop-color=\"#fff\" stop-opacity=\".12\"/><stop offset=\".42\" stop-color=\"#fff\" stop-opacity=\".22\"/><stop offset=\".47\" stop-color=\"#000\" stop-opacity=\".03\"/><stop offset=\".72\" stop-color=\"#000\" stop-opacity=\".22\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".6\"/></linearGradient><linearGradient id=\"__K__g\" x1=\".1\" x2=\".6\" y2=\"1\"><stop stop-color=\"#6d7f8a\"/><stop offset=\".45\" stop-color=\"#27323a\"/><stop offset=\"1\" stop-color=\"#11171b\"/></linearGradient><radialGradient id=\"__K__s\"><stop stop-opacity=\".6\"/><stop offset=\".75\" stop-opacity=\".3\"/><stop offset=\"1\" stop-opacity=\"0\"/></radialGradient><clipPath id=\"__K__c\"><path d=\"M21 127C16 124 14.500 118 15 110L16.500 95C17 88 20 83.500 27 80.500C48 72 80 65.500 113 62.500C131 47 150 33 171 24.500C183 19.800 204 17 232 16.500C268 16 306 18.500 333 24.500L346 27.500C356 38 365 50 371 63C378 68 382 76 383.500 88L385.500 108C386 118 384 124 379 127.500L352 130A33.500 33.500 0 1 0 286 130L125 131A33.500 33.500 0 1 0 59 129Z\"/></clipPath></defs><ellipse cx=\"203\" cy=\"146\" rx=\"194\" ry=\"7\" fill=\"url(#__K__s)\"/><path d=\"M56 126V96H128V126ZM283 126V96H355V126Z\" fill=\"#0c0d0e\"/><path d=\"M21 127C16 124 14.500 118 15 110L16.500 95C17 88 20 83.500 27 80.500C48 72 80 65.500 113 62.500C131 47 150 33 171 24.500C183 19.800 204 17 232 16.500C268 16 306 18.500 333 24.500L346 27.500C356 38 365 50 371 63C378 68 382 76 383.500 88L385.500 108C386 118 384 124 379 127.500L352 130A33.500 33.500 0 1 0 286 130L125 131A33.500 33.500 0 1 0 59 129Z\" fill=\"__C__\"/><path d=\"M21 127C16 124 14.500 118 15 110L16.500 95C17 88 20 83.500 27 80.500C48 72 80 65.500 113 62.500C131 47 150 33 171 24.500C183 19.800 204 17 232 16.500C268 16 306 18.500 333 24.500L346 27.500C356 38 365 50 371 63C378 68 382 76 383.500 88L385.500 108C386 118 384 124 379 127.500L352 130A33.500 33.500 0 1 0 286 130L125 131A33.500 33.500 0 1 0 59 129Z\" fill=\"url(#__K__a)\"/><g clip-path=\"url(#__K__c)\"><path d=\"M0 121C120 126 280 126 400 119V135H0Z\" fill=\"#131416\" opacity=\".85\"/><path d=\"M27 88C120 78 280 76 380 84\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"1.200\"/><path d=\"M40 92C130 83 280 81 372 89L372 96C280 88 130 90 40 98Z\" fill=\"#000\" opacity=\".14\"/><path d=\"M12 104H40L36 118H12Z\" fill=\"#141517\"/><path d=\"M12 90 30 88 27 93 12 95Z\" fill=\"#141517\"/></g><path d=\"M127 61.500C142 47.500 157 36.500 175 29C190 24.500 210 23 234 23C264 23 292 24.500 312 28.500C321 36 328 45 332 54.500C262 57 190 59.500 127 61.500Z\" fill=\"#0e1012\" stroke=\"#0e1012\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M133 60C147 47.500 161 38 177 31.500 189 27.500 205 26 220 25.800L222 57.300Z\" fill=\"url(#__K__g)\"/><path d=\"M229 25.700C262 25.500 288 27 306 30.500 309 38 311 46 311 54.500L231 57Z\" fill=\"url(#__K__g)\"/><path d=\"M314 32.500C321 39 325 46 328 53.700L316 54.200C316 46 315.500 39 314 32.500Z\" fill=\"url(#__K__g)\"/><path d=\"M178 32C170 40 163 50 158 59.500L172 59C178 48 186 38 196 28Z\" fill=\"#fff\" opacity=\".13\"/><g fill=\"none\" stroke=\"#000\" stroke-opacity=\".42\" stroke-width=\"1.100\"><path d=\"M140 61C137 80 138 104 145 126\"/><path d=\"M224 23.500 226 57.500C228 82 227 104 225 129\"/><path d=\"M145 126 286 128\"/><path d=\"M311 55C312 70 306 84 295 95C290 101 287 108 286 118\"/></g><path d=\"M200 78h17q2 0 2 2t-2 2h-17q-2 0-2-2t2-2zM285 76h17q2 0 2 2t-2 2h-17q-2 0-2-2t2-2z\" fill=\"__C__\" stroke=\"#000\" stroke-opacity=\".4\"/><path d=\"M143 66C141 58 146 54 153 54 159 54 162 57 161 63 156 67 149 68 143 66Z\" fill=\"__C__\" stroke=\"#000\" stroke-opacity=\".35\"/><path d=\"M25 83C36 78 49 74.500 62 72.500 58 80 48 87 31 89.500 27 89 24.500 86.500 25 83Z\" fill=\"#dfe8ee\" stroke=\"#15181a\" stroke-width=\"1.600\"/><circle cx=\"37\" cy=\"83.500\" r=\"3.500\" fill=\"#59666e\"/><circle cx=\"46.500\" cy=\"80\" r=\"3\" fill=\"#59666e\"/><path d=\"M362 66C368 65 372 66 375 69 379 74 380.500 80 381 86 375 86 368 84 363 80Z\" fill=\"#a80f14\" stroke=\"#4d0508\" stroke-width=\"1\"/><path d=\"M364 71C370 70 375 72 378 76\" stroke=\"#ff8a7a\" stroke-width=\"1.500\" fill=\"none\"/><path d=\"M333 24.500 350 26.500 346 29.500 331 27.500Z\" fill=\"#17181a\"/><circle cx=\"92\" cy=\"118\" r=\"28.500\" fill=\"#141517\"/><circle cx=\"92\" cy=\"118\" r=\"28\" fill=\"none\" stroke=\"#34363a\" stroke-width=\"1\"/><circle cx=\"92\" cy=\"118\" r=\"21.500\" fill=\"#24262a\"/><circle cx=\"92\" cy=\"118\" r=\"14\" fill=\"#4b4e53\"/><circle cx=\"92\" cy=\"118\" r=\"21\" fill=\"none\" stroke=\"#d5d8dc\" stroke-width=\"1.800\"/><path d=\"M89.4 114.9L87.1 98.1L90.6 97.6L91.6 109.0L92.4 109.0L93.4 97.6L96.9 98.1L94.6 114.9Z\" fill=\"#d9dce0\"/><path d=\"M94.1 114.6L109.4 107.2L111.0 110.3L100.4 114.8L100.7 115.7L111.9 113.0L112.4 116.5L95.7 119.5Z\" fill=\"#d9dce0\"/><path d=\"M95.9 119.0L107.6 131.2L105.2 133.7L97.6 125.0L96.9 125.5L102.9 135.4L99.8 137.0L91.7 122.0Z\" fill=\"#d9dce0\"/><path d=\"M92.3 122.0L84.2 137.0L81.1 135.4L87.1 125.5L86.4 125.0L78.8 133.7L76.4 131.2L88.1 119.0Z\" fill=\"#d9dce0\"/><path d=\"M88.3 119.5L71.6 116.5L72.1 113.0L83.3 115.7L83.6 114.8L73.0 110.3L74.6 107.2L89.9 114.6Z\" fill=\"#d9dce0\"/><circle cx=\"92\" cy=\"118\" r=\"4.500\" fill=\"#aeb2b7\"/><circle cx=\"92\" cy=\"118\" r=\"2\" fill=\"#4b4e53\"/><circle cx=\"319\" cy=\"118\" r=\"28.500\" fill=\"#141517\"/><circle cx=\"319\" cy=\"118\" r=\"28\" fill=\"none\" stroke=\"#34363a\" stroke-width=\"1\"/><circle cx=\"319\" cy=\"118\" r=\"21.500\" fill=\"#24262a\"/><circle cx=\"319\" cy=\"118\" r=\"14\" fill=\"#4b4e53\"/><circle cx=\"319\" cy=\"118\" r=\"21\" fill=\"none\" stroke=\"#d5d8dc\" stroke-width=\"1.800\"/><path d=\"M316.4 114.9L314.1 98.1L317.6 97.6L318.6 109.0L319.4 109.0L320.4 97.6L323.9 98.1L321.6 114.9Z\" fill=\"#d9dce0\"/><path d=\"M321.1 114.6L336.4 107.2L338.0 110.3L327.4 114.8L327.7 115.7L338.9 113.0L339.4 116.5L322.7 119.5Z\" fill=\"#d9dce0\"/><path d=\"M322.9 119.0L334.6 131.2L332.2 133.7L324.6 125.0L323.9 125.5L329.9 135.4L326.8 137.0L318.7 122.0Z\" fill=\"#d9dce0\"/><path d=\"M319.3 122.0L311.2 137.0L308.1 135.4L314.1 125.5L313.4 125.0L305.8 133.7L303.4 131.2L315.1 119.0Z\" fill=\"#d9dce0\"/><path d=\"M315.3 119.5L298.6 116.5L299.1 113.0L310.3 115.7L310.6 114.8L300.0 110.3L301.6 107.2L316.9 114.6Z\" fill=\"#d9dce0\"/><circle cx=\"319\" cy=\"118\" r=\"4.500\" fill=\"#aeb2b7\"/><circle cx=\"319\" cy=\"118\" r=\"2\" fill=\"#4b4e53\"/>";
  const golf = (u, colour, name) => `<svg viewBox="0 0 400 156" role="img" aria-label="Drawing of the ${name || 'VW Golf'}"><g transform="translate(200 146) scale(.887) translate(-200 -146)">${GOLF.split('__C__').join(colour).split('__K__').join(u)}</g></svg>`;

  function svg(id, colour, name) {
    if (id === 'golf') return golf('car' + (++n), colour, name);
    const m = M[id] || M.golf, [L, H, WB, FO] = m.d, u = 'car' + (++n);
    const X = x => +(200 - L * S / 2 + x * S).toFixed(1), Y = z => +(GROUND - z * S).toFixed(1);
    const P = (x, z) => `${X(x)} ${Y(z)}`;
    const w1 = FO, w2 = FO + WB, arch = R + 55, sill = 215, [cx, cz] = m.cowl, [tx, tz] = m.top, [ex, ez] = m.end, [dx, dz] = m.deck, [kx, kz] = m.tail, [gx, gz] = m.glass;
    const saloon = m.doors === 4, up = m.nose === 'upright';
    const roofPeak = H + (H - Math.max(tz, ez)) * .15;
    const hatch = !m.soft && m.doors === 5 && !m.rails && !m.fq;
    const roofLine = `C${P(tx + (ex - tx) * .28, roofPeak + 12)} ${P(tx + (ex - tx) * .68, roofPeak + 6)} ${P(ex, ez)}`;
    const archPath = x => `L${P(x + arch, sill)}C${P(x + arch, sill + arch * 1.25)} ${P(x - arch, sill + arch * 1.25)} ${P(x - arch, sill)}`;
    // nose, bonnet
    let body = `M${P(150, 190)}C${P(40, 200)} ${P(5, 300)} ${P(8, 420)}C${P(up ? 0 : 15, m.hood - 160)} ${P(up ? 25 : 60, m.hood - 40)} ${P(up ? 110 : 210, m.hood)}`;
    body += `C${P(cx * .42, m.hood + (cz - m.hood) * .72)} ${P(cx * .72, cz - 25)} ${P(cx, cz)}`;
    // screen, roof, back
    if (m.soft) body += `L${P(dx, dz)}`;
    else body += `L${P(tx - 130, tz - 62)}Q${P(tx - 20, tz + 5)} ${P(tx + 110, tz + 10)}${roofLine}` +
      (saloon ? `C${P(ex + 260, ez - 45)} ${P(dx - 140, dz + 45)} ${P(dx, dz)}` : `Q${P(ex + 90, ez - 10)} ${P(ex + 150, ez - 75)}L${P(dx, dz)}`);
    if (saloon || m.soft) body += `C${P(dx + (kx - dx) * .4, dz + 25)} ${P(kx - 180, kz + 45)} ${P(kx - 45, kz)}Q${P(kx, kz - 20)} ${P(kx, kz - 110)}`;
    else body += `Q${P(kx - 20, kz + 45)} ${P(kx, kz)}`;
    body += `C${P(L + 10, 700)} ${P(L + 8, 480)} ${P(L - 25, 330)}Q${P(L - 60, 215)} ${P(L - 200, 205)}`;
    body += `${archPath(w2)}${archPath(w1)}Z`;

    // side windows
    const bf = m.belt[0] - (hatch ? 35 : 0), br = m.belt[1] - (hatch ? 35 : 0), a0 = cx + 150;
    let dlo;
    const rearEnd = {
      thick: `L${P(gx - 40, gz + 170)}Q${P(gx + 60, gz + 20)} ${P(gx - 40, br)}`,
      kink: `C${P(gx - 190, gz + 230)} ${P(gx - 90, gz + 130)} ${P(gx, gz)}Q${P(gx - 40, br - 5)} ${P(gx - 130, br)}`,
      round: `Q${P(gx + 10, gz + 110)} ${P(gx, gz - 20)}Q${P(gx - 20, br)} ${P(gx - 110, br)}`,
      point: `L${P(gx, gz)}L${P(gx - 260, br)}`,
      float: `L${P(gx - 20, gz + 120)}L${P(gx + 40, gz + 40)}L${P(gx - 190, br - 10)}`,
      soft: `Q${P(gx - 40, gz + 180)} ${P(gx, br)}`
    }[m.rg];
    const th = m.soft ? tz - 50 : tz - 75, eh = m.soft ? ez - 55 : ez - 85;
    const e2 = m.soft ? ex - 60 : Math.min(ex - 60, gx - 120);
    dlo = `M${P(a0, bf)}L${P(tx - 10, th - 35)}Q${P(tx + 60, th + 5)} ${P(tx + 190, th + 8)}C${P(tx + (e2 - tx) * .35, Math.max(th + 22, roofPeak - 75))} ${P(tx + (e2 - tx) * .72, Math.max(th + 18, roofPeak - 80))} ${P(e2, eh)}${rearEnd}Z`;

    const top = m.soft
      ? `<path d="M${P(tx - 20, tz)}C${P(tx + 200, H + 40)} ${P(ex - 100, H + 30)} ${P(ex + 80, ez - 40)}C${P(ex + 250, ez - 130)} ${P(dx - 90, dz + 90)} ${P(dx, dz)}L${P(gx - 100, br - 40)}L${P(e2, eh)}Z" fill="#26272a"/><path d="M${P(cx, cz)}L${P(tx, tz + 10)}L${P(tx + 90, tz - 5)}" fill="none" stroke="#c3c8cc" stroke-width="3.2" stroke-linejoin="round"/>` : '';

    const pillars = m.pil.map((x, i) => `<path d="M${P(x - (i ? 45 : 20), br + (i ? 0 : -60))}L${P(x + (i ? 45 : 90), roofPeak)}" stroke="#15181b" stroke-width="${i ? 3 : 5}"/>`).join('') + (m.fq ? `<path d="M${P(m.fq - 60, bf - 20)}L${P(m.fq + 250, th)}" stroke="#15181b" stroke-width="3"/>` : '');

    // door shut lines and handles
    const b = m.pil[0] || cx + 1200, front = Math.max(cx - 10, w1 + arch + 20), rearDoor = Math.min(m.doors >= 4 ? b + 900 : b, w2 - 120);
    const two = m.doors >= 4;
    let shut = two
      ? `M${P(front, cz - 40)}C${P(front - 60, 750)} ${P(front - 40, 450)} ${P(front + 20, 300)}L${P(rearDoor - 260, 300)}M${P(b, br - 10)}L${P(b - 30, 310)}M${P(rearDoor + 40, br - 10)}C${P(rearDoor + 70, 760)} ${P(rearDoor - 30, 700)} ${P(rearDoor - 260, 300)}`
      : `M${P(front, cz - 40)}C${P(front - 60, 750)} ${P(front - 40, 450)} ${P(front + 20, 300)}L${P(Math.min(gx - 250, w2 - arch - 60), 300)}Q${P(Math.min(gx, w2 - arch + 60), 500)} ${P(Math.min(gx + 30, w2 - arch + 60), br - 30)}`;
    const hz = x => bf + (br - bf) * (x - a0) / (gx - a0) - 130;
    const handle = x => `<rect x="${X(x)}" y="${Y(hz(x))}" width="14" height="3.4" rx="1.7" fill="#000" opacity=".3"/><rect x="${X(x)}" y="${Y(hz(x)) - .8}" width="14" height="1.6" rx=".8" fill="#fff" opacity=".55"/>`;
    const handles = two ? handle(b - 250) + handle(rearDoor - 190) : handle(Math.min(gx - 350, w2 - 750));

    // lights
    const h = m.hood, lamps = {
      swept: `M${P(60, h - 100)}C${P(160, h - 20)} ${P(380, h + 15)} ${P(600, h + 40)}C${P(480, h - 80)} ${P(260, h - 130)} ${P(70, h - 150)}Z`,
      long: `M${P(80, h - 70)}C${P(250, h + 10)} ${P(520, h + 70)} ${P(820, h + 110)}C${P(640, h - 50)} ${P(330, h - 130)} ${P(75, h - 150)}Z`,
      twin: `M${P(35, h - 60)}Q${P(200, h - 10)} ${P(440, h - 5)}Q${P(400, h - 150)} ${P(240, h - 150)}L${P(40, h - 160)}Z`,
      block: `M${P(55, h - 70)}Q${P(200, h)} ${P(450, h + 15)}L${P(400, h - 120)}L${P(45, h - 150)}Z`,
      almond: `M${P(90, h - 60)}C${P(230, h + 40)} ${P(480, h + 60)} ${P(640, h + 50)}C${P(500, h - 90)} ${P(250, h - 140)} ${P(90, h - 60)}Z`
    }[m.lamp];
    const tails = {
      block: `M${P(kx - 190, kz + 60)}L${P(kx - 10, kz + 20)}L${P(L - 5, kz - 190)}L${P(kx - 170, kz - 160)}Z`,
      wrap: `M${P(kx - 420, kz + 15)}Q${P(kx - 150, kz + 20)} ${P(kx - 15, kz - 15)}L${P(kx - 5, kz - 160)}Q${P(kx - 230, kz - 150)} ${P(kx - 420, kz + 15)}Z`,
      high: `M${P(dx - 190, dz + 130)}Q${P(dx + 10, dz + 40)} ${P(kx - 10, kz + 10)}L${P(L - 8, kz - 150)}Q${P(kx - 190, kz - 60)} ${P(dx - 190, dz + 130)}Z`,
      tall: `M${P(ex + 130, ez - 90)}L${P(dx, dz + 20)}L${P(L - 5, kz - 180)}L${P(kx - 110, kz - 160)}L${P(dx - 110, dz)}Z`,
      pillar: `M${P(ex + 40, ez - 60)}C${P(ex + 250, ez - 150)} ${P(dx - 60, dz + 130)} ${P(kx - 5, kz)}L${P(L - 10, kz - 170)}L${P(kx - 120, kz - 130)}C${P(dx - 110, dz + 60)} ${P(ex + 200, ez - 250)} ${P(ex + 40, ez - 60)}Z`,
      spoiler: `M${P(dx - 430, dz + 60)}L${P(kx, kz + 20)}L${P(L - 5, kz - 130)}Q${P(kx - 260, kz - 90)} ${P(dx - 430, dz + 60)}Z`,
      round: `M${P(kx - 260, kz - 10)}Q${P(kx - 100, kz + 50)} ${P(kx - 5, kz - 40)}Q${P(kx - 10, kz - 200)} ${P(kx - 150, kz - 180)}Q${P(kx - 270, kz - 150)} ${P(kx - 260, kz - 10)}Z`
    }[m.rear];

    const spoke = `<path d="M-3-2.6-4.9-16.4H-1.3L-.5-8H.5L1.3-16.4H4.9L3-2.6Z"/>`;
    const wheel = x => `<g transform="translate(${X(x)} ${Y(R)})"><circle r="${(R * S).toFixed(1)}" fill="#18191b"/><circle r="${(R * S - 2.5).toFixed(1)}" fill="none" stroke="#34373a" stroke-width="1.4"/><circle r="17.6" fill="#2a2e31"/><g fill="url(#${u}m)">${[0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})">${spoke}</g>`).join('')}</g><circle r="17" fill="none" stroke="url(#${u}m)" stroke-width="1.8"/><circle r="4.2" fill="#c2c7cb"/><circle r="1.7" fill="#474c51"/></g>`;
    const well = x => `<path d="M${P(x - arch, sill)}C${P(x - arch, sill + arch * 1.25)} ${P(x + arch, sill + arch * 1.25)} ${P(x + arch, sill)}Z" fill="#0e0f11"/>`;
    const lip = x => `<path d="M${P(x - arch - 45, sill)}C${P(x - arch - 45, sill + arch * 1.38)} ${P(x + arch + 45, sill + arch * 1.38)} ${P(x + arch + 45, sill)}" fill="none" stroke="#000" stroke-opacity="${m.flare ? .22 : .13}" stroke-width="1.6"/>`;
    const mx = cx + 200;

    return `<svg viewBox="0 0 400 156" role="img" aria-label="Drawing of the ${name || id}">
<defs><linearGradient id="${u}l" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(H)}" x2="0" y2="${Y(190)}"><stop stop-color="#fff" stop-opacity=".42"/><stop offset=".36" stop-color="#fff" stop-opacity=".06"/><stop offset=".41" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
<linearGradient id="${u}g" x2=".7" y2="1"><stop stop-color="#a7bbc8"/><stop offset=".45" stop-color="#4d606d"/><stop offset="1" stop-color="#232e36"/></linearGradient>
<linearGradient id="${u}m" x2="0" y2="1"><stop stop-color="#f4f6f7"/><stop offset="1" stop-color="#9aa1a7"/></linearGradient>
<radialGradient id="${u}s"><stop stop-opacity=".5"/><stop offset=".7" stop-opacity=".25"/><stop offset="1" stop-opacity="0"/></radialGradient><clipPath id="${u}c"><path d="${body}"/></clipPath></defs>
<ellipse cx="200" cy="${GROUND}" rx="${(L * S / 2 + 6).toFixed(1)}" ry="6.5" fill="url(#${u}s)"/>
${well(w1)}${well(w2)}<path d="${body}" fill="${colour}"/>
<g clip-path="url(#${u}c)"><rect x="0" y="0" width="400" height="156" fill="url(#${u}l)"/>
<path d="M${P(0, 330)}L${P(L + 50, 350)}V${GROUND + 5}H0Z" fill="#141619" opacity=".78"/>
<path d="M${P(250, m.hood - 130)}C${P(cx, bf - 110)} ${P(gx - 800, br - 110)} ${P(L, br - 130)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.3"/>
<path d="M${P(w1 + arch, 470)}Q${P((w1 + w2) / 2, 400)} ${P(w2 - arch, 520)}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/>
<path d="M${P(0, 360)}L${P(330, 340)}L${P(300, 470)}L${P(0, 500)}Z" fill="#141619" opacity=".7"/></g>
<path d="${body}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width=".9"/>
${lip(w1)}${lip(w2)}${top}
<path d="${dlo}" fill="url(#${u}g)" stroke="#15181b" stroke-width="2.6" stroke-linejoin="round"/><clipPath id="${u}d"><path d="${dlo}"/></clipPath><g clip-path="url(#${u}d)">${pillars}</g>
<path d="${shut}" fill="none" stroke="#000" stroke-opacity=".36" stroke-width="1.1"/>${handles}
${hatch ? `<path d="M${P(ex - 90, ez + 12)}L${P(ex + 175, ez - 55)}L${P(ex + 90, ez - 75)}L${P(ex - 110, ez - 28)}Z" fill="#17181a"/>` : ''}
${m.rails ? `<path d="M${P(tx + 250, H + 25)}Q${P((tx + ex) / 2, H + 75)} ${P(ex - 120, ez + 30)}" fill="none" stroke="#b9bec3" stroke-width="2.4" stroke-linecap="round"/>` : ''}
<path d="M${P(mx - 30, bf - 40)}C${P(mx - 40, bf + 110)} ${P(mx + 90, bf + 130)} ${P(mx + 190, bf + 85)}L${P(mx + 170, bf - 20)}Q${P(mx + 60, bf - 60)} ${P(mx - 30, bf - 40)}Z" fill="${colour}" stroke="#000" stroke-opacity=".45" stroke-width=".9"/>
<path d="${lamps}" fill="#eef4f7" stroke="#2b3136" stroke-width="1.2"/><path d="${tails}" fill="#b40f17" stroke="#5c060a" stroke-width=".8"/>
${wheel(w1)}${wheel(w2)}</svg>`;
  }
  const api = { svg, ids: Object.keys(M) };
  if (typeof window !== 'undefined') window.CarArt = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
