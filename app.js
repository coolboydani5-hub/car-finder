{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
const num = n => n.toLocaleString('en-GB');
const FUEL_PRICE = 1.4, ULEZ_DAY = 12.5, AVG_THEFT = 1.6;

const ICONS = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>',
  idea: '<path d="M9 18h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0c-.6.5-1 1-1 1.500V16h-5c0-.6-.4-1-1-1.500Z"/>',
  plate: '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 10.500v3M10 10.500v3M14 10.500v3M18 10.500v3"/>',
  engine: '<path d="M7 9h8l3 3h2v5h-2l-2 2H8l-2-2H4v-6h1ZM8 9V6M6 6h6M2 11v6"/>',
  heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z"/>',
  car: '<path d="M4 16v-4l2-5h12l2 5v4ZM4 12h16M6 16v3M18 16v3"/>',
  leaf: '<path d="M5 19C4 9 10 5 20 4c0 10-4 15-13 13M5 20c2-5 5-8 9-10"/>',
  warn: '<path d="M12 4 2.500 20h19ZM12 10v4M12 17v.1"/>',
  pound: '<path d="M17 7a4 4 0 0 0-7.500 2v6c0 2-1 4-2.500 4h11M6.500 13h8"/>',
  bolt: '<path d="M13 2 5 14h6l-1 8 8-12h-6Z"/>',
  tick: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  cross: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3Z"/><circle cx="12" cy="13" r="3.500"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  book: '<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500ZM12 6.500V20"/>',
  sliders: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.500"/><circle cx="8" cy="16" r="2.500"/>',
  home: '<path d="M3 11 12 4l9 7M5 10v10h14V10M9 20v-6h6v6"/>',
  swipe: '<rect x="7" y="3" width="10" height="14" rx="2"/><path d="M4 21h16M4 21l3-3M4 21l3 2M20 21l-3-3M20 21l-3 2"/>',
  compare: '<path d="M12 3v18M3 7h6v10H3zM15 7h6v10h-6z"/>',
  undo: '<path d="M9 8 4 12l5 4M4 12h10a6 6 0 0 1 6 6"/>',
  cog: '<circle cx="12" cy="12" r="3.500"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
  shield: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6Z"/>'
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// ---------- Saved settings (kept on this phone only) ----------
const DEFAULTS = {
  f: { q: '', budget: 8000, area: '', distance: 0, fuel: 'Any', ulez: false, gearbox: 'Any', body: 'Any', make: 'Any', year: 0, miles: 150000, sort: 'price' },
  p: { budget: 6000, fuel: 'Any', size: 'Any', ulez: true, use: 'Everyday', tune: false },
  saved: ['golf'], motion: true, skipped: [], pair: ['golf', 'fiesta'], own: { miles: 8000, days: 0 }, quote: {}, price: {}
};
const S = structuredClone(DEFAULTS);
try {
  const old = JSON.parse(localStorage.getItem('carfinder')) || {};
  for (const k in DEFAULTS) if (old[k] !== undefined) S[k] = Array.isArray(DEFAULTS[k]) || typeof DEFAULTS[k] !== 'object' ? old[k] : { ...DEFAULTS[k], ...old[k] };
} catch { /* first visit, or storage is off */ }
S.saved = S.saved.filter(id => CARS.some(c => c.id === id)); S.pair = S.pair.map((id, i) => CARS.some(c => c.id === id) ? id : CARS[i].id);
// What each filter is when it is switched off.
const DEFAULTS_OFF = { q: '', budget: 15000, distance: 0, ulez: false, fuel: 'Any', gearbox: 'Any', body: 'Any', make: 'Any', year: 0, miles: 150000 };
const budgetText = v => v >= 15000 ? 'Any price' : gbp(v);
const milesText = v => v >= 150000 ? 'Any' : v.toLocaleString('en-GB');
const keep = () => { try { localStorage.setItem('carfinder', JSON.stringify(S)); } catch { /* storage is off */ } };

// ---------- Sums ----------
const passes = c => c.euro >= (c.fuel === 'Diesel' ? 6 : 4);
const priceOf = c => S.price[c.id] ?? c.price;
const running = c => [['Fuel', S.own.miles / c.mpg * 4.546 * FUEL_PRICE], ['Insurance', S.quote[c.id] ?? c.insurance], ['Car tax', c.tax], ['Service and MOT', c.servicing], ...(passes(c) ? [] : [['ULEZ charges', S.own.days * 52 * ULEZ_DAY]])];
const runYear = c => running(c).reduce((n, r) => n + Math.round(r[1]), 0);
const yearOne = c => priceOf(c) + runYear(c);
const theftWord = c => c.theft > AVG_THEFT * 1.2 ? 'High' : c.theft < AVG_THEFT * .8 ? 'Low' : 'Average';

// Score out of 100. The same four parts for every car, so it can be checked by hand.
const score = c => {
  const run = runYear(c), cost = Math.round(Math.max(0, Math.min(35, 35 * (4000 - run) / 2500)));
  const lost = c.faults.reduce((n, f) => n + ({ High: 12, Medium: 6, Low: 3 }[f.level]), 0);
  const parts = [['Running costs', cost, 35, gbp(run) + ' a year'], ['Known faults', Math.max(0, 35 - lost), 35, `${c.faults.length} to check`], ['ULEZ', passes(c) ? 20 : 0, 20, passes(c) ? 'Passes' : 'Fails'], ['Theft risk', { Low: 10, Average: 6, High: 2 }[theftWord(c)], 10, theftWord(c)]];
  const total = parts.reduce((n, x) => n + x[1], 0);
  return { total, parts, kind: total >= 70 ? 'ok' : total >= 45 ? 'warn' : 'bad', word: total >= 70 ? 'Good buy' : total >= 45 ? 'Check first' : 'Take care' };
};

// ---------- Small pieces ----------
const MARK = { ok: 'tick', bad: 'cross', warn: 'warn' };
const tuneKind = c => ({ Good: 'ok', Limited: 'warn' }[c.rating] || 'bad');
const tag = (kind, text) => `<span class="tag ${kind}">${icon(MARK[kind])}${text}</span>`;
const tags = c => `<div class="row wrap">${passes(c) ? tag('ok', 'ULEZ pass') : tag('bad', 'ULEZ fail')}${tag(tuneKind(c), { Good: 'Good to tune', Limited: 'Limited tuning' }[c.rating] || 'Not for tuning')}</div>`;
const dial = (c, big) => { const s = score(c); return `<span class="dial ${s.kind}${big ? ' big' : ''}" style="--v:${s.total}" role="img" aria-label="Score ${s.total} out of 100, ${s.word}"><b${big ? ` data-count="${s.total}"` : ''}>${s.total}</b></span>`; };
const gauge = c => { const s = score(c);
  const at = (a, r) => `${(100 + r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(100 + r * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
  const arc = k => `M${at(135, 84)}A84 84 0 ${270 * k > 180 ? 1 : 0} 1 ${at(135 + 270 * k, 84)}`;
  const ticks = Array.from({ length: 11 }, (_, i) => `M${at(135 + 27 * i, 70)}L${at(135 + 27 * i, i % 5 ? 66 : 63)}`).join('');
  return `<span class="gauge ${s.kind}" role="img" aria-label="Score ${s.total} out of 100, ${s.word}"><svg viewBox="0 0 200 200" aria-hidden="true"><path class="track" d="${arc(1)}"/>${s.total ? `<path class="value" d="${arc(s.total / 100)}"/>` : ''}<path class="ticks" d="${ticks}"/></svg><span aria-hidden="true"><b data-count="${s.total}">${s.total}</b><small>out of 100</small></span></span>`; };
const factRow = (label, value, go) => go ? `<button type="button" class="fact" data-go="${go}"><span>${label}</span><b>${value}${icon('next')}</b></button>` : `<span class="fact"><span>${label}</span><b>${value}</b></span>`;
const scoreCard = c => { const s = score(c); return `<div class="card"><details class="how"><summary>How it is worked out${icon('next')}</summary><ul class="lines">${s.parts.map(([a, n, max, why]) => `<li><span>${a}<br><small class="soft">${why}</small></span><span>${n} of ${max}</span></li>`).join('')}<li class="sum"><b>Total</b><span>${s.total} of 100</span></li></ul><p class="small soft">Running costs score full marks at £1,500 a year or less, and none at £4,000. A high fault takes 12 points from 35, a medium one 6, a low one 3.</p></details></div>`; };
const credit = c => c.photo ? `<a class="credit" href="#/credits">Photo: ${esc(c.photo.by)}, ${esc(c.photo.licence)}</a>` : '';
const saveBtn = c => { const on = S.saved.includes(c.id); return `<button type="button" class="save" data-save="${c.id}" aria-pressed="${on}" aria-label="Save ${c.name}">${icon('heart')}<span>${on ? 'Saved' : 'Save'}</span></button>`; };
const opts = (list, now) => list.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`; }).join('');
const chips = (name, label, list, now) => `<fieldset><legend>${label}</legend><div class="chips" style="--n:${list.length === 4 ? 2 : Math.min(3, list.length)}">${list.map(v => `<label><input type="radio" name="${name}" value="${v}"${v === now ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>`;
const toggle = (name, label, on) => `<label class="switch">${label}<input type="checkbox" role="switch" name="${name}"${on ? ' checked' : ''}></label>`;
const slider = (name, label, min, max, step, now, show) => `<div><label class="row between" for="r-${name}"><span>${label}</span><output id="o-${name}">${show(now)}</output></label><input id="r-${name}" type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${now}" style="--p:${(now - min) / (max - min) * 100}%"></div>`;
const bars = rows => { const top = Math.max(...rows.map(r => r[1]), 1); return `<div class="bars">${rows.map(([a, n, show, base]) => `<div><span>${a}</span><span>${show}</span><i${base ? ' class="base"' : ''} style="width:${n / top * 100}%"></i></div>`).join('')}</div>`; };
const lines = rows => `<ul class="lines">${rows.map(([a, b, sum]) => `<li${sum ? ' class="sum"' : ''}><span>${sum ? `<b>${a}</b>` : a}</span><span>${b}</span></li>`).join('')}</ul>`;
const spec = rows => `<dl class="spec">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const ukPlate = p => `<span class="uk"><i>UK</i><span>${p}</span></span>`;
PlateCheck.setup({ icon, tag, spec, lines, ukPlate });

const picture = c => c.photo ? `<span class="pic photo"><img src="${c.photo.src}" alt="${c.name}. Stock photo of this model, not the car for sale." draggable="false" loading="lazy"></span>` : drawing(c);
const drawing = c => `<span class="pic">${CarArt.svg(c.id, c.colour, c.name)}</span>`;

const trio = c => `<dl class="trio"><div><dt>Year</dt><dd>${c.year}</dd></div><div><dt>Driven</dt><dd>${num(c.miles)} miles</dd></div><div><dt>Where</dt><dd>${placeText(c)}</dd></div></dl>`;
const carCard = (c, middle = `<p class="soft small">${c.year}, ${num(c.miles)} miles, ${placeText(c)}</p>`) => `<article class="car"><a href="#/car/${c.id}/overview">${picture(c)}${gauge(c)}<div class="in"><p class="verdictword">${score(c).word}</p>
<div><h3>${c.name}, ${gbp(priceOf(c))}</h3><p class="soft small">${c.engine}. Example car.</p></div><div class="facts">${factRow('True cost, first year', gbp(yearOne(c)))}${factRow('ULEZ', passes(c) ? 'Passes' : 'Fails')}</div>${middle}</div></a>${saveBtn(c)}</article>`;

// The car as a line drawing, with a numbered pin for each fault.
const faultMap = c => {
  const x0 = 200 - 165, n = c.faults.length;
  const spot = (f, i) => /clutch|gear|flywheel/i.test(f.name) ? [150, 116] : /spring|brake|susp|tyre|arm/i.test(f.name) ? [105, 119] : /rust|boot|rear|tail/i.test(f.name) ? [330, 100] : /window|door|roof|electric|screen|lock|air con|heater/i.test(f.name) ? [215, 72] : [[88, 92], [128, 90], [66, 104]][i % 3];
  const art = CarArt.svg(c.id, c.colour, c.name).replace('<svg ', '<svg class="art" x="0" y="0" width="400" height="156" ').replace('role="img"', 'aria-hidden="true"');
  return `<svg viewBox="0 -44 400 202" role="img" aria-label="Where to look on the ${c.name}. ${c.faults.map((f, i) => `${i + 1}, ${f.name}.`).join(' ')}">${art}${c.faults.map((f, i) => { const [x, y] = spot(f, i), px = x0 + (n > 1 ? i * 330 / Math.max(n - 1, 3) : 60);
    return `<path class="lead" d="M${px} -11L${x} ${y}"/><circle cx="${x}" cy="${y}" r="3" fill="var(--mark)"/><g class="pin"><circle cx="${px}" cy="-25" r="14"/><text x="${px}" y="-19">${i + 1}</text></g>`; }).join('')}</svg>`;
};

// ---------- Screens ----------
const BODY = { Any: null, Small: 'small', Hatchback: 'hatch', Saloon: 'saloon', Estate: 'estate', Convertible: 'roadster' };
const SORTS = [['price', 'Lowest price'], ['away', 'Nearest'], ['miles', 'Fewest miles'], ['year', 'Newest'], ['score', 'Best score']];
const areaCode = text => (String(text).toUpperCase().match(/^[A-Z]{1,2}/) || [''])[0];
const home = () => AREAS[areaCode(S.f.area)];
const milesAway = c => { const h = home(), t = AREAS[c.where]; if (!h || !t) return null; const r = Math.PI / 180, x = (t[1] - h[1]) * r * Math.cos((h[0] + t[0]) * r / 2), y = (t[0] - h[0]) * r; return Math.round(Math.hypot(x, y) * 3959); };
const placeText = c => { const m = milesAway(c); return m === null ? AREAS[c.where][2] : m < 5 ? `${AREAS[c.where][2]}, near you` : `${AREAS[c.where][2]}, ${m} miles`; };
// Every rule in one place: [filter name, is it switched on, does a car pass, words for the tag]
const rules = f => [
  ['q', f.q.trim() !== '', c => f.q.trim().toLowerCase().split(/\s+/).every(w => `${c.make} ${c.name} ${c.engine} ${c.year}`.toLowerCase().includes(w)), `“${esc(f.q.trim())}”`],
  ['budget', f.budget < 15000, c => priceOf(c) <= f.budget, `Up to ${gbp(f.budget)}`],
  ['distance', f.distance > 0 && !!home(), c => milesAway(c) <= f.distance, `Within ${f.distance} miles`],
  ['ulez', f.ulez, passes, 'ULEZ pass'],
  ['fuel', f.fuel !== 'Any', c => c.fuel === f.fuel, f.fuel],
  ['gearbox', f.gearbox !== 'Any', c => c.gearbox === f.gearbox, f.gearbox],
  ['body', f.body !== 'Any', c => c.shape === BODY[f.body], f.body],
  ['make', f.make !== 'Any', c => c.make === f.make, esc(f.make)],
  ['year', f.year > 0, c => c.year >= f.year, `${f.year} or newer`],
  ['miles', f.miles < 150000, c => c.miles <= f.miles, `Under ${num(f.miles)} miles`]
].filter(r => r[1]);
const matching = f => { const on = rules(f); return CARS.filter(c => on.every(r => r[2](c))); };
const findCars = () => {
  const f = S.f;
  const by = { price: priceOf, away: c => milesAway(c) ?? 0, miles: c => c.miles, year: c => -c.year, score: c => -score(c).total }[f.sort] || priceOf;
  return matching(f).sort((a, b) => by(a) - by(b) || priceOf(a) - priceOf(b));
};
const carsWord = n => `${n} ${n === 1 ? 'car' : 'cars'}`;
const searchModes = on => `<div class="modes" role="navigation" aria-label="Ways to search">${[['search', 'List'], ['swipe', 'Swipe'], ['pick', 'Help me pick']].map(([k, t]) => `<a href="#/${k}"${k === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
const areaNote = () => !S.f.area ? 'Type your postcode area to see distances.' : home() ? `Distances from ${home()[2]}, in a straight line.` : 'That postcode area is not known. Try letters like M, LS or SW.';
const activeTags = () => { const on = rules(S.f); return on.length ? `<div class="quick" role="group" aria-label="Filters in use. Press one to remove it">${on.map(r => `<button type="button" data-drop="${r[0]}">${r[3]}${icon('cross')}</button>`).join('')}</div>` : ''; };
const searchTop = () => `<div class="finder"><label class="vh" for="q">Search by make or model</label><input id="q" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Make or model" value="${esc(S.f.q)}">
  <button type="button" class="btn" id="filters">${icon('sliders')}Filters</button></div>`;
const emptyHelp = () => { const help = rules(S.f).map(r => [r, matching({ ...S.f, [r[0]]: DEFAULTS_OFF[r[0]] }).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `<div class="card empty"><h3>No example cars match</h3><p>${help.length ? 'Try removing one filter:' : 'Several filters are too tight together.'}</p>${help.map(([r, n]) => `<button type="button" class="btn alt" data-drop="${r[0]}">Remove ${r[3]} (${carsWord(n)})</button>`).join('')}<button type="button" class="btn" data-reset>Clear all filters</button></div>`; };
const searchResults = () => {
  const list = findCars();
  return `<div id="tags">${activeTags()}</div><div class="row between wrap"><h2 role="status">${carsWord(list.length)} found</h2><form data-form="f" class="row"><label class="vh" for="sort">Sort by</label><select class="mini" id="sort" name="sort">${opts(SORTS.filter(x => x[0] !== 'away' || home()), S.f.sort)}</select></form></div>
  <p class="soft small">All cars here are examples, not real adverts.</p>` + (list.length ? `<div class="list">${list.map(c => carCard(c)).join('')}</div>` : emptyHelp());
};
const filterSheet = () => { const f = S.f; return `<form class="stack" data-form="f"><div class="sheettop"><h2 id="sheet-t">Filters</h2><button type="button" class="round" data-close aria-label="Close filters">${icon('cross')}</button></div>
  ${slider('budget', 'Budget, up to', 1000, 15000, 250, f.budget, budgetText)}
  <div class="two"><div><label for="area">Your postcode area</label><input id="area" name="area" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="e.g. M1" value="${esc(f.area)}"></div>
  <div><label for="distance">Distance</label><select id="distance" name="distance">${opts([[0, 'Anywhere'], [10, '10 miles'], [25, '25 miles'], [50, '50 miles'], [100, '100 miles'], [200, '200 miles']], f.distance)}</select></div></div>
  <p class="soft small" id="areanote" style="margin-top:-12px">${areaNote()}</p>
  ${toggle('ulez', 'Must pass ULEZ', f.ulez)}
  ${chips('fuel', 'Fuel', ['Any', 'Petrol', 'Diesel'], f.fuel)}
  ${chips('gearbox', 'Gearbox', ['Any', 'Manual', 'Automatic'], f.gearbox)}
  ${chips('body', 'Body', Object.keys(BODY), f.body)}
  <div class="two"><div><label for="make">Make</label><select id="make" name="make">${opts(['Any', ...[...new Set(CARS.map(c => c.make))].sort()], f.make)}</select></div>
  <div><label for="year">Year from</label><select id="year" name="year">${opts([[0, 'Any'], [2009, '2009'], [2011, '2011'], [2013, '2013'], [2015, '2015']], f.year)}</select></div></div>
  ${slider('miles', 'Miles driven, up to', 40000, 150000, 5000, f.miles, milesText)}
  <div class="sheetend"><button type="button" class="btn alt" data-reset>Clear all</button><button type="button" class="btn" data-close id="showcars">Show ${carsWord(findCars().length)}</button></div></form>`; };

const FIT = { Everyday: c => c.mpg >= 42 ? 'Good on fuel' : '', 'Long trips': c => c.mpg >= 44 ? 'Good on fuel for long trips' : '', Family: c => c.size !== 'Small' ? 'Room for a family' : '', Fun: c => c.fun ? 'Fun to drive' : '' };
const picks = () => {
  const p = S.p;
  return CARS.filter(c => c.price <= p.budget && (p.fuel === 'Any' || c.fuel === p.fuel) && (!p.ulez || passes(c)) && (p.size === 'Any' || c.size === p.size)).map(c => {
    const fit = FIT[p.use](c), why = ['Fits your budget'];
    if (fit) why.push(fit);
    if (p.tune && c.rating === 'Good') why.push('Strong tuning potential');
    return { c, why, score: (fit ? 2 : 0) + (p.tune ? { Good: 3, Limited: 1 }[c.rating] || 0 : 0) - c.jobs[0][1] / 2000 };
  }).sort((a, b) => b.score - a.score).slice(0, 5);
};
const pickResults = () => {
  const list = picks();
  return list.length ? `<div><h2 role="status">${carsWord(list.length)} to look for</h2><p class="soft">Best match first</p></div><div class="list">${list.map(({ c, why }) => carCard(c, `<ul class="why">${why.map(w => `<li>${icon('tick')}${w}</li>`).join('')}</ul><p><b>Watch for:</b> ${c.faults[0].name.toLowerCase()}</p>`)).join('')}</div>` : '<div class="card empty"><h2 role="status">No match yet</h2><p>Try a bigger budget. Or pick “Any” for size and fuel.</p></div>';
};

const TABS = [['overview', 'Overview', 'car'], ['ulez', 'ULEZ', 'leaf'], ['faults', 'Faults', 'warn'], ['cost', 'True cost', 'pound'], ['tuning', 'Tuning', 'bolt']];
const deck = () => findCars().filter(c => !S.saved.includes(c.id) && !S.skipped.includes(c.id));
let history_ = [];
const swipeBody = () => {
  const list = deck(), c = list[0];
  if (!c) return `<div class="card empty"><h2>That is all of them</h2><p>You have been through every car that fits your filters.</p><button type="button" class="btn" data-again>Start again</button><a class="btn alt" href="#/garage">See your garage</a></div>`;
  return `<p class="soft" role="status">${carsWord(list.length)} left. Swipe right to save, left to skip.</p>
    <div class="deck">${list[1] ? `<div class="car under" aria-hidden="true">${picture(list[1])}</div>` : ''}<article class="car top" id="swipecard" data-id="${c.id}">${picture(c)}${gauge(c)}<span class="stamp yes">Save</span><span class="stamp no">Skip</span><div class="in"><p class="verdictword">${score(c).word}</p><div><h3>${c.name}, ${gbp(priceOf(c))}</h3><p class="soft small">${c.year}, ${c.engine}</p></div><div class="facts">${factRow('True cost, first year', gbp(yearOne(c)))}${factRow('ULEZ', passes(c) ? 'Passes' : 'Fails')}</div><a class="btn alt" href="#/car/${c.id}/overview">See details</a></div></article></div>
    <div class="swipebtns"><button type="button" class="btn alt" data-swipe="no">${icon('cross')}Skip</button><button type="button" class="btn alt" data-undo aria-label="Undo"${history_.length ? '' : ' disabled'}>${icon('undo')}</button><button type="button" class="btn" data-swipe="yes">${icon('heart')}Save</button></div>`;
};
let busy = false;
const decide = yes => {
  const el = $('#swipecard'); if (!el || busy) return;
  busy = true; const id = el.dataset.id;
  el.style.transition = 'transform .25s ease-in, opacity .25s';
  el.style.transform = `translateX(${yes ? 120 : -120}%) rotate(${yes ? 14 : -14}deg)`; el.style.opacity = 0; tap();
  setTimeout(() => {
    busy = false;
    (yes ? S.saved : S.skipped).push(id); history_.push([id, yes]); keep();
    if (last?.page === 'swipe') $('#swipe').innerHTML = swipeBody();
  }, still() ? 0 : 240);
};
const undo = () => { const h = history_.pop(); if (!h) return; const [id, yes] = h; const k = yes ? 'saved' : 'skipped'; S[k] = S[k].filter(x => x !== id); keep(); $('#swipe').innerHTML = swipeBody(); };
let drag = null;
document.addEventListener('pointerdown', ev => { const el = ev.target.closest('#swipecard'); if (!el || busy || ev.target.closest('a,button')) return; drag = { el, x: ev.clientX, dx: 0 }; el.setPointerCapture(ev.pointerId); el.style.transition = 'none'; });
document.addEventListener('pointermove', ev => { if (!drag) return; drag.dx = ev.clientX - drag.x; drag.el.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx / 22}deg)`; $('.stamp.yes', drag.el).style.opacity = Math.max(0, drag.dx / 90); $('.stamp.no', drag.el).style.opacity = Math.max(0, -drag.dx / 90); });
const drop = ev => { if (!drag) return; const { el, dx } = drag; drag = null; if (ev.type === 'pointerup' && Math.abs(dx) > 90) return decide(dx > 0); el.style.transition = 'transform .2s'; el.style.transform = ''; for (const x of el.querySelectorAll('.stamp')) x.style.opacity = 0; };
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);

const compareBody = () => {
  const [a, b] = S.pair.map(id => CARS.find(c => c.id === id));
  // name, value, text, which way wins (1 = higher, -1 = lower)
  const rows = [['Score', c => score(c).total, c => score(c).total + ' of 100', 1], ['Price', priceOf, c => gbp(priceOf(c)), -1], ['First year, all in', yearOne, c => gbp(yearOne(c)), -1], ['Miles driven', c => c.miles, c => num(c.miles), -1], ['Year', c => c.year, c => c.year, 1], ['Fuel economy', c => c.mpg, c => c.mpg + ' mpg', 1], ['Power', c => c.bhp, c => c.bhp + ' bhp', 1], ['ULEZ', c => +passes(c), c => passes(c) ? 'Pass' : 'Fail', 1], ['Insurance group', c => c.group, c => c.group, -1], ['Theft, per 1,000', c => c.theft, c => c.theft, -1], ['Biggest job', c => c.jobs[0][1], c => gbp(c.jobs[0][1]), -1]];
  return rows.map(([name, v, show, way]) => `<div class="vs"><h3>${name}</h3>${[a, b].map((c, i) => { const win = (v(c) - v([b, a][i])) * way > 0; return `<p class="${win ? 'ok' : ''}"><span class="vh">${c.name}: </span>${show(c)}${win ? `<small>${icon('tick')}Better</small>` : ''}</p>`; }).join('')}</div>`).join('');
};
const compareTop = () => `<form class="two" data-form="pair">${[0, 1].map(i => { const c = CARS.find(x => x.id === S.pair[i]); return `<div class="pickcar">${picture(c)}<label class="vh" for="pair${i}">Car ${i + 1}</label><select id="pair${i}" name="${i}">${opts(CARS.map(x => [x.id, x.name]), c.id)}</select></div>`; }).join('')}</form>`;

const modeBody = () => Object.entries(MODES).map(([k, name]) => `<button type="button" data-mode-pick="${k}" aria-pressed="${k === MODE}">${name}</button>`).join('');
const fontBody = () => Object.entries(FONTS).map(([k, [name, note]]) => `<button type="button" class="f-${k}" data-font-pick="${k}" aria-pressed="${k === FONT}"><span><b>${name}</b><small>${note}</small></span>${k === FONT ? icon('tick') : ''}</button>`).join('');
const themeBody = () => Object.entries(THEMES).map(([k, [name, colour, on]]) => `<button type="button" data-theme-pick="${k}" aria-pressed="${k === ACCENT}"><i style="background:${colour};color:${on}">${k === ACCENT ? icon('tick') : ''}</i>${name}</button>`).join('');
const garageCars = () => CARS.filter(c => S.saved.includes(c.id));
const tile = (href, i, a, b) => `<a class="tile" href="${href}">${icon(i)}<b>${a}</b><small>${b}</small></a>`;

let shot = '';
const screens = {
  garage: () => { const list = garageCars(); return ['My garage', `<section class="garage" aria-label="Cars in your garage">${list.length ? `<div class="bays">${list.map(c => `<div class="bay"><a href="#/car/${c.id}/overview">${picture(c)}<span class="badge">${dial(c)}</span><b>${c.name}</b><span>${gbp(priceOf(c))}</span></a></div>`).join('')}</div>` : `<div class="bay vacant"><p><b>Your garage is empty</b><br>Save a car and it parks here.</p><a class="btn" href="#/swipe">${icon('swipe')}Find cars to save</a></div>`}</section>
    ${list.length > 1 ? `<p class="soft small">Swipe sideways to see all ${list.length} cars.</p><section class="card"><h2>First year, all in</h2>${bars(list.map(c => [c.name, yearOne(c), gbp(yearOne(c))]))}</section>` : ''}
    <a class="nextdoor" href="#/engines">${icon('engine')}<span><b>Engine lab</b><small>Next door. Build an engine and rev it.</small></span>${icon('next')}</a>
    <div class="tiles">${tile('#/search', 'search', 'Find a car', 'List, swipe or help me pick')}${tile('#/compare', 'compare', 'Compare', 'Two cars side by side')}</div>`]; },
  swipe: () => ['Search', `${searchModes('swipe')}<section class="stack" style="gap:12px" id="swipe">${swipeBody()}</section>`],
  compare: () => ['Compare', `<section class="card">${compareTop()}</section><section class="card vslist" id="vs">${compareBody()}</section>`],
  credits: () => ['Photo credits', `<div class="card"><p>Photos show the model, not a car for sale. They were resized and cropped to fit.</p>${CARS.filter(c => c.photo).map(c => `<div class="item"><h3>${c.name}</h3><p>Photo by ${esc(c.photo.by)}. Licence: ${esc(c.photo.licence)}.</p><p><a href="${esc(c.photo.page)}" target="_blank" rel="noopener">Original photo</a>${c.photo.licenceUrl ? ` · <a href="${esc(c.photo.licenceUrl)}" target="_blank" rel="noopener">Licence text</a>` : ''}</p></div>`).join('')}</div>`],
  search: () => ['Search', `${searchModes('search')}${searchTop()}
    <section class="stack" style="gap:12px" id="results">${searchResults()}</section>`],
  pick: () => ['Search', `${searchModes('pick')}<form class="card stack" data-form="p">
      ${slider('budget', 'Budget, up to', 1000, 10000, 250, S.p.budget, gbp)}
      ${chips('use', 'Mostly for', Object.keys(FIT), S.p.use)}
      ${chips('size', 'Size', ['Any', 'Small', 'Medium', 'Large'], S.p.size)}
      ${chips('fuel', 'Fuel', ['Any', 'Petrol', 'Diesel'], S.p.fuel)}
      <div>${toggle('ulez', 'Must pass ULEZ', S.p.ulez)}${toggle('tune', 'I want to tune it', S.p.tune)}</div></form>
    <section class="stack" style="gap:14px" id="results">${pickResults()}</section>`],
  plate: () => ['Check a plate', `<section class="hero"><form class="stack" id="plateform" style="gap:12px"><label for="plate">Type the number plate</label>
      <div class="uk big"><i>UK</i><input id="plate" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Tap to type"></div>
      <button class="btn">${icon('search')}Check this car</button></form>
      <button type="button" class="btn alt" id="snap">${icon('camera')}Use a photo</button></section>
    <div id="noplate" class="card" role="status" hidden></div><input id="photo" type="file" accept="image/*" capture="environment" hidden><div id="shot" class="card stack" hidden></div>
    <h2>What you will see</h2><ul class="card" style="gap:16px">${[['ULEZ', 'Pass or fail, and the charge'], ['Faults', 'MOT history, and what to notice']].map(([a, b]) => `<li class="row" style="gap:14px"><span class="dot" style="background:var(--field)">${icon(TABS.find(t => t[1] === a)[2])}</span><span><b>${a}</b><br><span class="soft">${b}</span></span></li>`).join('')}</ul>
    ${PlateCheck.samples()}<p class="small soft">Your photo stays on your phone.</p>`],
  settings: () => ['Settings', `<section class="card"><h2 id="mode-h">Light or dark</h2><div class="seg" role="group" aria-labelledby="mode-h">${modeBody()}</div></section>
    <section class="card"><h2 id="colour-h">App colour</h2><div class="themes" role="group" aria-labelledby="colour-h">${themeBody()}</div></section>
    <section class="card"><h2 id="font-h">Text style</h2><div class="fonts" role="group" aria-labelledby="font-h">${fontBody()}</div></section>
    <form class="card stack" data-form="set"><h2>You and your driving</h2>
      <div><label for="area">Your postcode area</label><input id="area" name="area" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="e.g. M1" value="${esc(S.f.area)}"><p class="soft small" id="areanote">${areaNote()}</p></div>
      ${slider('miles', 'Miles you drive a year', 1000, 20000, 500, S.own.miles, num)}
      ${slider('days', 'Days a week in the ULEZ', 0, 7, 1, S.own.days, String)}
      ${toggle('motion', 'Screen movement', S.motion)}</form>
    ${PlateCheck.keyCard()}
    <a class="nudge" href="#/engines">${icon('engine')}<span><b>Engine settings</b><small>Shake and sound are in the engine lab</small></span>${icon('next')}</a>
    <section class="card"><h2>Start again</h2><p>Clears saved cars, filters and your figures on this phone.</p><button type="button" class="btn alt" data-wipe>Clear my data</button></section>
    <section class="card"><h2>About</h2><p>This is a mock-up. Cars, prices and figures are examples.</p>${CARS.some(c => c.photo) ? '<a class="credit" href="#/credits">Photo credits</a>' : ''}</section>`],
  engines: () => ['Engine lab', ''],
  learn: () => ['Learn', '']
};

// ---------- One car ----------
const costTop = c => `<div><p class="soft">First year, all in</p><p class="total">${gbp(yearOne(c))}</p></div>${lines([['Asking price', gbp(priceOf(c))], ['Running costs', gbp(runYear(c))]])}`;
const costBars = c => `<h2>Running costs</h2>${bars(running(c).map(([a, n]) => [a, n, gbp(n)]))}`;
const panels = {
  overview: c => `<div class="card facts">${[
    ['True cost, first year', gbp(yearOne(c)), 'cost'],
    ['ULEZ', passes(c) ? 'Passes' : 'Fails', 'ulez'],
    ['Faults', c.faults.length + ' to check', 'faults'],
    ['Tuning', c.rating === 'Little or none' ? 'Little or none' : c.rating, 'tuning']
  ].map(r => factRow(...r)).join('')}${factRow('Theft risk', theftWord(c))}${factRow('Insurance group', c.group + ' of 50')}</div>${scoreCard(c)}
    <div class="card"><h2>Car details</h2>${spec([['Engine', c.engine], ['Number plate', c.plate], ['Driven', num(c.miles) + ' miles'], ['Where', placeText(c)], ['Gearbox', c.gearbox], ['Fuel economy', c.mpg + ' mpg'], ['Power', c.bhp + ' bhp'], ['Torque', c.torque + ' lb/ft'], ['MOT ends', c.mot], ['Car tax', gbp(c.tax) + ' a year']])}</div>`,
  ulez: c => `<div class="verdict ${passes(c) ? 'ok' : 'bad'}">${icon(passes(c) ? 'tick' : 'cross')}<p><b>${passes(c) ? 'Pass' : 'Fail'}</b>${passes(c) ? 'No daily charge' : '£12.50 for each day in the zone'}</p></div>
    <div class="card"><h2>Why?</h2>${spec([['This car', `${c.fuel}, Euro ${c.euro}`], [c.fuel + ' cars need', `Euro ${c.fuel === 'Diesel' ? 6 : 4} or newer`]])}</div>
    ${passes(c) ? '' : `<div class="card"><h2>Charge for a year</h2>${bars([1, 3, 5].map(d => [`${d} ${d === 1 ? 'day' : 'days'} a week`, d * 650, gbp(d * 650)]))}</div>`}
    <a class="btn alt" href="https://tfl.gov.uk/modes/driving/check-your-vehicle/" target="_blank" rel="noopener">Check a real car with TfL</a>`,
  faults: c => `<div class="card faultmap">${faultMap(c)}</div><div class="card"><h2>Common faults</h2>${c.faults.map((f, i) => `<div class="item"><div class="row"><span class="num">${i + 1}</span><h3>${f.name}</h3></div>${tag({ High: 'bad', Medium: 'warn', Low: 'ok' }[f.level], f.level + ' concern')}<p>${f.text}</p></div>`).join('')}</div>
    <div class="card"><h2>Big job costs</h2>${bars(c.jobs.map(([a, n]) => [a, n, gbp(n)]))}</div>
    <div class="card"><h2>MOT history</h2>${c.motNotes.map(([r, y, t]) => `<div class="item"><div class="row"><h3>${y}</h3>${tag(r === 'Pass' ? 'ok' : 'bad', r)}</div><p>${t}</p></div>`).join('')}</div>`,
  cost: c => `<div class="card" id="costtop">${costTop(c)}</div>
    <div class="card" id="costbars">${costBars(c)}</div>
    <form class="card stack" data-form="own" data-car="${c.id}"><h2>Make it yours</h2>
      ${slider('miles', 'Miles you drive a year', 1000, 20000, 500, S.own.miles, num)}
      ${passes(c) ? '' : slider('days', 'Days a week in the ULEZ', 0, 7, 1, S.own.days, String)}
      <div class="two" style="align-items:end"><div><label for="price">Asking price, £</label><input id="price" name="price" type="number" inputmode="numeric" min="0" max="999999" value="${priceOf(c)}"></div>
      <div><label for="quote">Insurance, £</label><input id="quote" name="quote" type="number" inputmode="numeric" min="0" max="99999" value="${S.quote[c.id] ?? c.insurance}"></div></div></form>
    <div class="card"><div><h2>Jobs you might need</h2><p class="soft">Not in the total. They may never happen.</p></div>${lines([...c.jobs.map(([a, n]) => [a, gbp(n)]), ['If you needed them all', gbp(c.jobs.reduce((n, j) => n + j[1], 0)), 1]])}</div>
    <div class="card"><div class="row between"><h2>Theft risk</h2>${tag({ High: 'bad', Average: 'warn', Low: 'ok' }[theftWord(c)], theftWord(c))}</div><p class="soft">Stolen in a year, out of 1,000 on the road</p>${bars([['This model', c.theft, c.theft], ['UK average', AVG_THEFT, AVG_THEFT, 1]])}</div>
    <div class="card"><h2>Insurance group ${c.group}</h2><p>Groups go from 1 to 50. A lower group often costs less.</p></div>`,
  tuning: c => `<div class="verdict ${tuneKind(c)}">${icon(MARK[tuneKind(c)])}<p><b>${c.rating === 'Little or none' ? 'Little or no potential' : c.rating + ' potential'}</b>${c.ratingText}</p></div>
    ${c.stages.length ? `<div class="card"><h2>Power at each stage</h2>${bars([['Standard', c.bhp, c.bhp + ' bhp', 1], ...c.stages.map(s => ['Stage ' + s.n, s.bhp, s.bhp + ' bhp'])])}</div>` : ''}
    ${c.stages.map(s => `<div class="card"><div class="stagehead"><h2>Stage ${s.n}</h2><span class="price">${gbp(s.cost)}</span></div><p>${s.what}</p><div class="gain"><div><small>Power</small><b>${s.bhp} bhp</b><em>+${s.bhp - c.bhp}</em></div><div><small>Torque</small><b>${s.torque} lb/ft</b><em>+${s.torque - c.torque}</em></div></div><p><b>Fuel economy:</b> ${s.mpg.charAt(0).toLowerCase() + s.mpg.slice(1)}</p><p class="small soft">Figures: ${s.trust.toLowerCase()}</p></div>`).join('')}
    ${c.stages.length < 3 ? `<div class="card"><h3>${c.stages.length ? 'Stage ' + [1, 2, 3].filter(n => !c.stages.some(s => s.n === n)).join(' and ') : 'Stages 1 to 3'}</h3><p>Not worth it for this car.</p></div>` : ''}
    <div class="verdict warn" style="padding:16px 18px">${icon('warn')}<p><b style="font-size:18px">Tell your insurer</b>You must declare any tuning.</p></div>
    <div class="card"><h2>Upgrade parts</h2>${lines(c.parts)}</div>
    <div class="card"><h2>Cool modifications</h2>${c.mods.map(([a, b, d]) => `<div class="item"><h3>${a}</h3><p>${b}</p><p><b>${d}</b></p></div>`).join('')}</div>`
};
const carPage = (c, tab) => [c.name, `<section class="hero show">${picture(c)}${credit(c)}</section>
  <section class="summary">${gauge(c)}<p class="verdictword">${score(c).word}</p><p class="soft"><span id="headprice">${gbp(priceOf(c))}</span>, ${num(c.miles)} miles</p></section>
  <div class="tabs" role="tablist" aria-label="Car information">${TABS.map(([k, t, i]) => `<button type="button" role="tab" id="t-${k}" data-tab="${k}" aria-controls="panel" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}">${icon(i)}${t}</button>`).join('')}</div>
  <section class="panel" id="panel" role="tabpanel" aria-labelledby="t-${tab}">${panels[tab](c)}</section>`];

// ---------- Moving around ----------
// These pages are framed and bring their own title band.
const FRAMED = ['engines', 'learn'];
const FRAME = {
  engines: () => '<iframe src="engine-lab/index.html" title="Engine lab" allow="autoplay"></iframe>',
  learn: at => `<iframe src="learn/index.html${at}" title="Learn about cars"></iframe>`
};
const NAV = [['garage', 'Garage', 'home'], ['search', 'Search', 'search'], ['plate', 'Plate', 'plate'], ['engines', 'Engines', 'engine'], ['learn', 'Learn', 'book']];
const view = $('#view'), title = $('#title'), back = $('#back'), side = $('#side'), sheet = $('#sheet');
back.innerHTML = icon('back'); back.setAttribute('aria-label', 'Back');
let from = 'garage', last = null, topic = '';
const still = () => !S.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
const tap = () => { try { navigator.vibrate?.(12); } catch { /* not on this phone */ } };
// Big figures count up once when they appear.
const countUp = root => { if (still()) return; for (const el of root.querySelectorAll('[data-count], .total')) {
  const text = el.textContent, end = Number(text.replace(/[^0-9]/g, '')), money = text.includes('£'), t0 = performance.now();
  const step = t => { if (el.dataset.stop) return; const k = Math.min(1, (t - t0) / 600), v = Math.round(end * (1 - (1 - k) ** 3)); el.textContent = k === 1 ? text : money ? gbp(v) : v; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
} };
const measure = () => { const d = document.documentElement.style; d.setProperty('--hh', $('#top').offsetHeight + 'px'); d.setProperty('--nh', $('#nav').offsetHeight + 'px'); };
const route = () => {
  const [page, id, tab] = location.hash.replace(/^#\/?/, '').split('/');
  const car = page === 'car' && CARS.find(c => c.id === id);
  if (car) return { page: 'car', car, tab: panels[tab] ? tab : 'overview' };
  if (page === 'check') return { page, reg: id || '' };
  return { page: screens[page] ? page : 'garage' };
};
// Framed pages take seconds to build, so each one stays loaded after its first visit and is only hidden.
const frames = {}, shown = () => FRAMED.includes(last?.page) ? frames[last.page] : null;
// Browsers keep drawing a hidden page. This holds its next frames until it is shown again, to save battery.
const rest = f => { try {
  const w = f.contentWindow, real = w.requestAnimationFrame, held = [];
  if (f.wake) return;
  w.requestAnimationFrame = fn => held.push(fn);
  f.wake = () => { f.wake = null; w.requestAnimationFrame = real; held.forEach(fn => w.requestAnimationFrame(fn)); };
} catch { /* a page we may not touch keeps drawing */ } };
const hideFrame = (page, f) => {
  if (f.classList.contains('off')) return;
  if (page === 'engines') try { // no sound may run on out of sight. Closing the Sound tuner stops its engine and test tone
    const d = f.contentDocument, tuner = d.getElementById('eqPlay')?.closest('details'), off = () => d.querySelector('#start.on')?.click();
    if (tuner?.open) { tuner.open = false; setTimeout(() => { if (f.classList.contains('off')) off(); }, 150); } else off();
  } catch { /* same */ }
  f.contentWindow.postMessage({ type: 'hidden' }, '*'); f.classList.add('off'); f.inert = true; rest(f);
};
const showFrame = page => {
  for (const [p, f] of Object.entries(frames)) if (p !== page) hideFrame(p, f);
  if (page !== 'engines') document.body.classList.remove('wide');
  if (!FRAMED.includes(page)) return;
  const at = page === 'learn' && topic ? '#' + topic : ''; topic = '';
  let f = frames[page];
  if (!f) {
    $('#frames').insertAdjacentHTML('beforeend', FRAME[page](at)); f = frames[page] = $('#frames').lastElementChild;
    f.addEventListener('load', () => { f.wake = null; if (f.classList.contains('off')) rest(f); }); // it may finish loading, or load itself again, while hidden
    return;
  }
  f.classList.remove('off'); f.inert = false; f.wake?.(); f.contentWindow.postMessage({ type: 'shown' }, '*');
  if (page === 'learn') try { // "Your engine" describes the build in the lab, so it is drawn again each time
    const w = f.contentWindow, spot = w.location;
    if (at && spot.hash !== at) spot.hash = at; else if (spot.hash === '#my-engine') w.dispatchEvent(new w.HashChangeEvent('hashchange'));
  } catch { if (at) f.src = f.src.split('#')[0] + at; }
};
const enter = el => { if (still()) return; el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); };
const render = () => {
  const r = route(), same = last && r.page === 'car' && last.car === r.car;
  if (sheet.open) sheet.close();
  if (r.page !== 'car') from = NAV.some(n => n[0] === r.page) ? r.page : { swipe: 'search', pick: 'search', compare: 'garage', credits: 'settings', check: 'plate', settings: from === 'settings' ? 'garage' : from }[r.page];
  document.documentElement.classList.toggle('calm', !S.motion);
  if (same) {
    for (const b of view.querySelectorAll('[data-tab]')) { const on = b.dataset.tab === r.tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
    $('#panel').innerHTML = panels[r.tab](r.car); $('#panel').setAttribute('aria-labelledby', 't-' + r.tab);
    view.dataset.tab = r.tab; enter($('#panel')); countUp($('#panel'));
    const top = $('#panel').offsetTop - $('#top').offsetHeight - $('.tabs').offsetHeight - 16;
    if (scrollY > top) scrollTo(0, top);
  } else {
    const [t, html] = r.page === 'car' ? carPage(r.car, r.tab) : r.page === 'check' ? PlateCheck.page(r.reg) : screens[r.page]();
    title.textContent = t; view.innerHTML = html; view.dataset.tab = r.tab || ''; view.className = FRAMED.includes(r.page) ? 'full' : ''; showFrame(r.page);
    document.body.className = r.page === 'car' ? 'oncar' : FRAMED.includes(r.page) ? 'framed' : '';
    side.innerHTML = r.page === 'car' ? saveBtn(r.car) : FRAMED.includes(r.page) ? '' : `${r.page === 'check' ? '' : '<span class="note">Example data</span>'}${['settings', 'compare', 'credits'].includes(r.page) ? '' : `<a class="round" href="#/settings" aria-label="Settings">${icon('sliders')}</a>`}`;
    document.title = t + ' | Car Finder';
    if (last) { scrollTo(0, 0); title.focus({ preventScroll: true }); }
    enter(view); countUp(view);
    if (r.page === 'check') PlateCheck.fill();
  }
  back.hidden = !['car', 'check', 'compare', 'credits', 'settings'].includes(r.page);
  $('#nav').innerHTML = NAV.map(([k, t, i]) => `<a href="#/${k}"${k === from ? ' aria-current="page"' : ''}><span>${icon(i)}</span>${t}</a>`).join('');
  last = r; measure();
};
back.onclick = () => { location.hash = '#/' + (last.page === 'car' ? prior : from); };
let prior = 'garage';
// The engine lab asks for the whole screen when the phone is sideways.
const wide = on => { document.body.classList.toggle('wide', on); measure(); };
addEventListener('message', ev => {
  const f = shown(), m = ev.data;
  if (!f || ev.origin !== location.origin || ev.source !== f.contentWindow || !m) return;
  if (m.type === 'engine-lab:wide') wide(!!m.on);
  // Learn and the engine lab can open each other.
  else if (m.type === 'open-lab') { location.hash = '#/engines'; }
  else if (m.type === 'open-learn') { topic = /^[a-z0-9-]{1,40}$/.test(m.topic) ? m.topic : ''; location.hash = '#/learn'; }
});
addEventListener('hashchange', () => { if (last && last.page !== 'car') prior = last.page; render(); }); addEventListener('resize', measure);

const checkPlate = text => {
  const p = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const c = CARS.find(x => x.plate.replace(' ', '') === p);
  if (c) { location.hash = `#/car/${c.id}/overview`; return; }
  if (PlateCheck.looksReal(p)) { location.hash = '#/check/' + p; return; }
  const box = $('#noplate'); box.hidden = false;
  box.innerHTML = `<h2>Check the plate</h2><p>That does not look like a UK number plate. Check each letter and number, or try an example car:</p><div class="row wrap">${CARS.slice(0, 4).map(x => `<a class="plain" href="#/car/${x.id}/overview" aria-label="${x.name}">${ukPlate(x.plate)}</a>`).join('')}</div>`;
  box.scrollIntoView({ block: 'nearest' });
};
const refreshSearch = () => { keep(); history_ = []; const r = $('#results'); if (r && last.page === 'search') r.innerHTML = searchResults(); const b = $('#showcars'); if (b) b.textContent = 'Show ' + carsWord(findCars().length); const n = $('#areanote'); if (n) n.textContent = areaNote(); const q = $('#q'); if (q && q.value !== S.f.q) q.value = S.f.q; };
const openTab = t => { history.replaceState(null, '', `#/car/${last.car.id}/${t}`); render(); };

document.addEventListener('click', ev => {
  if (ev.target === sheet) return sheet.close();
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.save) {
    const on = !S.saved.includes(d.save);
    S.saved = on ? [...S.saved, d.save] : S.saved.filter(x => x !== d.save); keep();
    tap(); if (on) S.skipped = S.skipped.filter(x => x !== d.save); keep();
    { b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'Saved' : 'Save'; }
  } else if (d.themePick) {
    ACCENT = paint(d.themePick); store('car-app-colour', ACCENT);
    b.parentElement.innerHTML = themeBody(); tap(); $(`[data-theme-pick="${ACCENT}"]`).focus({ preventScroll: true });
  } else if (d.fontPick) {
    FONT = write(d.fontPick); store('car-app-font', FONT);
    b.parentElement.innerHTML = fontBody(); tap(); measure(); $(`[data-font-pick="${FONT}"]`).focus({ preventScroll: true });
  } else if (d.modePick) {
    MODE = shade(d.modePick); store('car-app-mode', MODE);
    b.parentElement.innerHTML = modeBody(); tap(); $(`[data-mode-pick="${MODE}"]`).focus({ preventScroll: true });
  } else if (d.tab) openTab(d.tab);
  else if (d.swipe) decide(d.swipe === 'yes');
  else if ('undo' in d) undo();
  else if ('again' in d) { S.skipped = []; history_ = []; keep(); $('#swipe').innerHTML = swipeBody(); }
  else if (d.go) { openTab(d.go); $('#t-' + d.go).focus({ preventScroll: true }); }
  else if (d.drop) { S.f[d.drop] = DEFAULTS_OFF[d.drop]; refreshSearch(); }
  else if ('wipe' in d) {
    if (!d.sure) { d.sure = 1; b.textContent = 'Press again to clear'; return; }
    try { for (const k of ['carfinder', 'car-app-colour', 'car-app-mode', 'car-app-font', 'car-app-livery', 'car-app-accent', 'car-app-trim']) localStorage.removeItem(k); PlateCheck.forget(); } catch { /* storage is off */ }
    location.hash = '#/garage'; location.reload();
  } else if (b.id === 'filters') { sheet.innerHTML = filterSheet(); sheet.showModal(); }
  else if ('close' in d) sheet.close();
  else if ('reset' in d) { S.f = { ...S.f, ...DEFAULTS_OFF }; refreshSearch(); if (sheet.open) sheet.innerHTML = filterSheet(); }
  else if (b.id === 'snap') $('#photo').click();
  else if (b.id === 'usephoto') checkPlate($('#readplate').value);
});
document.addEventListener('keydown', ev => {
  if (!ev.target.dataset?.tab || !['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
  const i = TABS.findIndex(t => t[0] === ev.target.dataset.tab), n = (i + (ev.key === 'ArrowRight' ? 1 : 4)) % 5;
  openTab(TABS[n][0]); $('#t-' + TABS[n][0]).focus();
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.closest('dialog')) sheet.close();
  if (ev.target.id === 'plateform') { const v = $('#plate').value.trim(); if (v) checkPlate(v); else $('#plate').focus(); }
});
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'q') { S.f.q = el.value; refreshSearch(); return; }
  const form = el.closest('[data-form]');
  if (!form) return;
  const key = form.dataset.form, val = el.type === 'checkbox' ? el.checked : ['range', 'number'].includes(el.type) || ['distance', 'year'].includes(el.name) ? Number(el.value) : el.value;
  if (el.type === 'range') el.style.setProperty('--p', (val - el.min) / (el.max - el.min) * 100 + '%');
  const out = $('#o-' + el.name, form); if (out) out.textContent = el.name === 'budget' ? (key === 'f' ? budgetText(val) : gbp(val)) : el.name === 'miles' && key === 'f' ? milesText(val) : num(val);
  if (key === 'pair') { const other = 1 - el.name; if (S.pair[other] === el.value) S.pair[other] = S.pair[el.name]; S.pair[el.name] = el.value; keep(); view.querySelector('.card').innerHTML = compareTop(); $('#vs').innerHTML = compareBody(); $('#pair' + el.name).focus({ preventScroll: true }); return; }
  if (key === 'set') {
    if (el.name === 'area') { S.f.area = val; if (!home() && S.f.sort === 'away') S.f.sort = 'price'; $('#areanote').textContent = areaNote(); }
    else if (el.name === 'motion') { S.motion = val; document.documentElement.classList.toggle('calm', !val); }
    else S.own[el.name] = val;
    keep(); return;
  }
  if (key === 'own') {
    const c = CARS.find(x => x.id === form.dataset.car), box = { price: S.price, quote: S.quote }[el.name];
    if (box) { if (el.value === '' || !(val >= 0)) delete box[c.id]; else box[c.id] = Math.min(val, 999999); } else S.own[el.name] = val;
    $('#costtop').innerHTML = costTop(c); $('#costbars').innerHTML = costBars(c); $('#headprice').textContent = gbp(priceOf(c)); $('.summary .gauge').outerHTML = gauge(c); $('.summary .verdictword').textContent = score(c).word;
  } else S[key][el.name] = val;
  keep();
  if (key === 'f') { refreshSearch(); if (el.id === 'sort') $('#sort').focus({ preventScroll: true }); }
  if (key === 'p') $('#results').innerHTML = pickResults();
});
document.addEventListener('change', ev => {
  if (ev.target.id !== 'photo' || !ev.target.files[0]) return;
  if (shot) URL.revokeObjectURL(shot);
  shot = URL.createObjectURL(ev.target.files[0]);
  const box = $('#shot'); box.hidden = false;
  box.innerHTML = `<img class="shot" alt="Your photo" src="${shot}"><div><label for="readplate">Is this plate right? Fix it if not.</label><input id="readplate" type="text" maxlength="8" autocomplete="off" value="EX00 CAA"></div><p class="small soft">The mock-up can't read photos yet, so this is an example plate.</p><button type="button" class="btn" id="usephoto">${icon('tick')}Yes, check this car</button>`;
});
render();
}
