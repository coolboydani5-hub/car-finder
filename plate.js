// Real number plate check. Loaded before app.js, which gives it the page pieces (icons, tags, tables).
// The lookup key is typed in on the phone and stays in that phone's storage. Never write a key in this file.
'use strict';
const PlateCheck = (() => {
  const KEY = 'carfinder-plate-key', PAST = 'carfinder-plate-checks', KEEP_HOURS = 24, KEEP_CARS = 10;
  const TFL = 'https://tfl.gov.uk/modes/driving/check-your-vehicle/', GOV_MOT = 'https://www.gov.uk/check-mot-history';
  let ui = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Storage on this phone ----------
  const read = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const write = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); return true; } catch { return false; } };
  const getKey = () => read(KEY);
  // A fresh answer is kept for a day, so opening the same car again does not use up a lookup.
  const past = () => { try { const p = JSON.parse(read(PAST)); return Array.isArray(p) ? p.filter(x => x?.car && Date.now() - x.at < KEEP_HOURS * 36e5) : []; } catch { return []; } };
  const remember = car => write(PAST, JSON.stringify([{ at: Date.now(), car }, ...past().filter(x => x.car.reg !== car.reg)].slice(0, KEEP_CARS)));
  const forget = () => { write(KEY, ''); write(PAST, ''); };

  // ---------- Plates and values ----------
  const clean = text => String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const looksReal = p => /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{2,7}$/.test(p);
  const spaced = p => /^[A-Z]{2}[0-9]{2}[A-Z]{3}$/.test(p) ? p.slice(0, 4) + ' ' + p.slice(4) : p;
  const number = v => typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null;
  const list = v => Array.isArray(v) ? v : [];
  const capital = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  // Makes and colours arrive in capitals. Short names such as BMW stay as they are.
  const title = s => String(s ?? '').split(/(\s+|-)/).map(w => w.length > 3 && w === w.toUpperCase() && /^[A-Z]+$/.test(w) ? capital(w.toLowerCase()) : w).join('');
  const date = d => {
    const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(d || ''); if (!m) return '';
    return new Date(Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1))).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric', ...(m[3] && { day: 'numeric' }) });
  };
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
  const miles = n => n.toLocaleString('en-GB') + ' miles';

  // ---------- One shape for every service ----------
  const DEFECTS = { dangerous: 'Dangerous', major: 'Major', prs: 'Fixed at the test', minor: 'Minor', advisory: 'Advisory', other: 'Noted' };
  // Services word the type in their own way, such as "Major fail". A type we do not know is shown as "Noted", never as minor.
  const defectType = d => { const s = String(d?.type).toLowerCase(); return d?.dangerous === true || s.includes('dangerous') ? 'dangerous' : s.includes('major') || s === 'fail' ? 'major' : s.includes('prs') ? 'prs' : s.includes('minor') ? 'minor' : s.includes('advis') ? 'advisory' : 'other'; };
  const defect = d => ({ type: defectType(d), text: String(d?.text ?? '') });
  // Two tests on one day: the pass is the retest, so it counts as the newer one.
  const newest = (a, b) => a.date === b.date ? b.pass - a.pass : a.date < b.date ? 1 : -1;
  const tests = (all, readMiles) => list(all).map(t => ({ date: t.date || '', pass: /^pass/i.test(t.result), miles: readMiles(t), defects: list(t.defects).map(defect).filter(d => d.text && !/^covid-19/i.test(d.text)) })).sort(newest);
  // Only a clear answer becomes a pass or a fail. Anything else is "not confirmed".
  const ULEZ = {
    compliant: ['ok', 'Pass'], exempt: ['ok', 'Exempt'], likely: ['ok', 'Likely pass'], likely_compliant: ['ok', 'Likely pass'],
    unlikely: ['bad', 'Likely fail'], likely_non_compliant: ['bad', 'Likely fail'], 'non-compliant': ['bad', 'Fail'], noncompliant: ['bad', 'Fail'], non_compliant: ['bad', 'Fail']
  };
  const ulez = (status, why) => { const [kind, word] = ULEZ[String(status).toLowerCase()] || ['warn', 'Not confirmed']; return { kind, word, why: typeof why === 'string' ? why : '' }; };

  const SERVICES = {
    gfcc: {
      name: 'GetFreeCarCheck', credit: 'Data: GetFreeCarCheck', site: 'https://getfreecarcheck.co.uk/',
      url: reg => `https://api.getfreecarcheck.co.uk/v1/vehicles/${reg}/check`, usage: 'https://api.getfreecarcheck.co.uk/v1/usage', header: 'X-Api-Key',
      car: (d, reg) => {
        const v = d.vehicle || {}, m = v.mot || {}, tax = v.tax || {};
        return {
          reg, make: v.make, model: v.model, colour: v.colour, fuel: v.fuel, cc: number(v.engineCc), first: v.firstRegistered, year: number(v.yearOfManufacture), euro: number(v.euroStandard), co2: number(v.co2GramsPerKm),
          motStatus: m.status, motEnds: m.expiry, taxStatus: tax.status, taxEnds: tax.due, taxYear: number(d.tax?.yearly),
          tests: tests(d.mot?.tests, t => number(t.miles)), perYear: number(d.mileage?.perYear), mileageNote: ['amber', 'red'].includes(d.mileage?.verdict) ? String(d.mileage.summary || 'The mileage record needs a closer look.') : '',
          ulez: ulez(d.ulez?.status, d.ulez?.why), recall: /^yes/i.test(d.recalls?.dvsaFlag || ''),
          recalls: list(d.recalls?.onBuildDate).map(x => String(x?.concern || '')).filter(Boolean),
          common: list(d.reliability?.commonFaults).filter(x => x?.label).map(x => ({ label: String(x.label), rate: number(x.rate) })).slice(0, 5)
        };
      }
    },
    vardic: {
      name: 'Vardic', credit: 'Data: Vardic', site: 'https://vardic.dev/',
      url: reg => `https://api.vardic.dev/v1/vehicles/${reg}`, header: 'x-api-key',
      car: (v, reg) => {
        const m = v.mot || {}, z = v.cleanAirZone || {}, tax = v.tax || {};
        const odo = o => typeof o === 'object' && o ? number(o.miles) ?? (/^(mi|miles?)$/i.test(o.unit) ? number(o.value) : /^k/i.test(o.unit) && number(o.value) !== null ? Math.round(number(o.value) * .621371) : null) : number(o);
        return {
          reg, make: v.make, model: v.model, colour: v.colour, fuel: v.fuelType, cc: number(v.engineCapacityCc), first: v.firstRegistered, year: number(v.yearOfManufacture), euro: number(z.euroStandard), co2: number(v.co2EmissionsGPerKm),
          motStatus: m.status, motEnds: m.expiryDate || m.firstDueDate, taxStatus: tax.status, taxEnds: tax.dueDate, taxYear: null,
          tests: tests(m.tests, t => odo(t.odometer)), perYear: number(v.mileage?.averageMilesPerYear), mileageNote: v.mileage?.anomalyFound ? list(v.mileage.anomalies).map(a => a.detail).filter(Boolean).join(' ') || 'The mileage record needs a closer look.' : '',
          ulez: ulez(z.result, z.note || z.basis), recall: /^yes/i.test(v.hasOutstandingRecall || '')
        };
      }
    }
  };
  const service = key => /^vd_/.test(key) ? 'vardic' : 'gfcc';

  // ---------- Sample cars. Made up, and always labelled as samples. ----------
  const T = (d, pass, m, ...defects) => ({ date: d, pass, miles: m, defects: defects.map(([type, text]) => ({ type, text })) });
  const SAMPLES = {
    EX66PAS: { make: 'Ford', model: 'Fiesta', colour: 'Blue', fuel: 'Petrol', cc: 1242, first: '2016-09-14', year: 2016, euro: 6, co2: 115, motStatus: 'valid', motEnds: '2027-09-10', taxStatus: 'taxed', taxEnds: '2027-05-01', taxYear: null, perYear: 6300, mileageNote: '', recall: false,
      ulez: { kind: 'ok', word: 'Pass', why: 'Petrol cars need Euro 4 or newer. This car is Euro 6.' },
      tests: [T('2026-09-11', true, 63120, ['advisory', 'Front brake pads wearing thin']), T('2025-09-08', true, 57010), T('2024-09-05', true, 50480, ['advisory', 'Nearside rear tyre worn close to the legal limit']), T('2023-09-09', false, 44200, ['major', 'Offside headlamp not working']), T('2023-09-09', true, 44201)] },
    EX08FAL: { make: 'Vauxhall', model: 'Astra', colour: 'Silver', fuel: 'Diesel', cc: 1686, first: '2008-04-22', year: 2008, euro: 4, co2: 135, motStatus: 'expired', motEnds: '2026-11-02', taxStatus: 'sorn', taxEnds: '', taxYear: null, perYear: 9100, mileageNote: '', recall: true,
      ulez: { kind: 'bad', word: 'Fail', why: 'Diesel cars need Euro 6. This car is Euro 4.' },
      tests: [T('2025-11-03', false, 121400, ['dangerous', 'Front brake disc cracked'], ['major', 'Rear suspension arm bush badly worn'], ['advisory', 'Oil leak, but not excessive']), T('2025-11-10', true, 121402, ['advisory', 'Oil leak, but not excessive']), T('2024-11-01', true, 131900), T('2023-10-28', true, 118300)] }
  };
  const isSample = p => !!SAMPLES[p];

  // ---------- Asking the service ----------
  const PROBLEMS = {
    plate: ['Check the plate', 'That does not look like a UK number plate. Check each letter and number.'],
    noKey: ['Not switched on yet', 'Real plates need a free lookup key. Add it below. You only do this once.'],
    badKey: ['The key did not work', 'The lookup service refused the key. Copy it again and save it below.'],
    noCar: ['No car found', 'No UK vehicle has that plate. Check for a mixed up O and 0, or I and 1.'],
    used: ['No free checks left', 'You have used all the free checks for this month. They start again next month.'],
    busy: ['Too many checks at once', 'Wait 10 seconds, then try again.'],
    down: ['The lookup service is not answering', 'This is not your fault. Try again in a few minutes.'],
    offline: ['Could not connect', 'Check that your phone is online, then try again.']
  };
  const problem = (status, code) => status === 401 || status === 403 ? 'badKey' : status === 402 || code === 'quota_exceeded' ? 'used' : status === 404 ? 'noCar' : status === 400 ? 'plate' : status === 429 ? 'busy' : 'down';
  const ask = async (url, header, key) => {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      let res; try { res = await fetch(url, { headers: { [header]: key }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal }); } catch { return { problem: stop.signal.aborted ? 'down' : 'offline' }; }
      let body = null; try { body = await res.json(); } catch { /* not a normal answer */ }
      if (!res.ok) return { problem: problem(res.status, body?.error?.code || body?.error) };
      return body?.data ? { data: body.data, sandbox: body.meta?.sandbox === true } : { problem: 'down' };
    } finally { clearTimeout(timer); }
  };
  const running = {};
  const look = async (text, fresh) => {
    const reg = clean(text);
    if (SAMPLES[reg]) return { car: { reg, sample: true, ...SAMPLES[reg], tests: [...SAMPLES[reg].tests].sort(newest) } };
    if (!looksReal(reg)) return { problem: 'plate' };
    const old = !fresh && past().find(x => x.car.reg === reg); if (old) return { car: old.car, at: old.at };
    const key = getKey(); if (!key) return { problem: 'noKey' };
    const id = service(key), s = SERVICES[id];
    const got = await (running[reg] ||= ask(s.url(encodeURIComponent(reg)), s.header, key).finally(() => delete running[reg]));
    if (got.problem) return got;
    const car = { ...s.car(got.data, reg), service: id, sample: got.sandbox };
    if (!car.make) return { problem: 'down' };
    remember(car); return { car, at: Date.now() };
  };

  // ---------- What a buyer should notice ----------
  // Under 100 miles is treated as a typing slip at the test centre.
  const mileageDrops = car => {
    const seen = car.tests.filter(t => t.miles !== null).slice().reverse(), out = [];
    seen.forEach((t, i) => { const before = seen[i - 1]; if (before && t.miles < before.miles - 100) out.push(`The mileage went down: ${miles(before.miles)} in ${date(before.date.slice(0, 7))}, then ${miles(t.miles)} in ${date(t.date.slice(0, 7))}.`); });
    return out;
  };
  const motOver = car => /^expired$|^not valid$/i.test(car.motStatus || '') || (/^\d{4}-\d{2}-\d{2}/.test(car.motEnds || '') && car.motEnds.slice(0, 10) < today());
  const warnings = car => {
    const out = [], last = car.tests[0];
    if (motOver(car)) out.push('The MOT has run out.' + (car.motEnds ? ` It ended on ${date(car.motEnds)}.` : ''));
    if (last && !last.pass) out.push('It failed its last MOT test.');
    const drops = mileageDrops(car); out.push(...drops); if (!drops.length && car.mileageNote) out.push(car.mileageNote);
    if (car.recall) out.push('It has a safety recall that may not be fixed. Ask the seller for proof.');
    else if (car.recalls?.length) out.push(`${car.recalls.length} safety ${car.recalls.length === 1 ? 'recall covers' : 'recalls cover'} cars like this one. Ask for proof the free fix was done.`);
    if (/untaxed/i.test(car.taxStatus || '')) out.push('It is not taxed.');
    if (/sorn/i.test(car.taxStatus || '')) out.push('It is declared off the road (SORN).');
    if (last?.pass) { const n = last.defects.filter(d => d.type === 'advisory' || d.type === 'minor').length; if (n) out.push(`Its last MOT listed ${n} ${n === 1 ? 'thing' : 'things'} to watch.`); }
    return out;
  };

  // ---------- The page ----------
  const taxText = car => { const s = String(car.taxStatus || '').toLowerCase(); return !s ? 'Not known' : s === 'sorn' ? 'Off the road (SORN)' : esc(capital(s)) + (car.taxEnds ? (s === 'taxed' ? ', until ' : ', ended ') + date(car.taxEnds) : ''); };
  const motText = car => motOver(car) ? 'Run out' : car.motEnds ? 'Until ' + date(car.motEnds) : 'Not known';
  const details = car => ui.spec([
    ['Make', esc(title(car.make))], ['Model', esc(title(car.model)) || 'Not known'], ['Colour', esc(title(car.colour))], ['Fuel', esc(title(car.fuel))],
    ['Engine', car.cc ? `${(car.cc / 1000).toFixed(1)} litre (${car.cc} cc)` : ''], ['First registered', date(car.first) || car.year || ''], ['Euro standard', car.euro ? 'Euro ' + car.euro : ''], ['CO2', car.co2 !== null ? car.co2 + ' g/km' : ''],
    ['MOT', motText(car)], ['Tax', taxText(car)], ['Tax cost', car.taxYear !== null ? `£${car.taxYear.toLocaleString('en-GB')} a year` : ''], ['Average use', car.perYear ? miles(Math.round(car.perYear)) + ' a year' : '']
  ].filter(r => r[1] !== ''));
  const defectTag = { dangerous: 'bad', major: 'bad', prs: 'warn', other: 'warn', minor: 'warn', advisory: 'warn' };
  const test = (t, open) => `<details class="mot"${open ? ' open' : ''}><summary><span><b>${date(t.date) || 'Date not known'}</b><small>${t.miles === null ? 'Mileage not recorded' : miles(t.miles)}</small></span>${ui.tag(t.pass ? 'ok' : 'bad', t.pass ? 'Pass' : 'Fail')}${ui.icon('next')}</summary>
      ${t.defects.length ? `<ul>${t.defects.map(d => `<li>${ui.tag(defectTag[d.type], DEFECTS[d.type])}<span>${esc(d.text)}</span></li>`).join('')}</ul>` : '<p class="soft">Nothing was listed.</p>'}</details>`;
  const history = car => {
    if (!car.tests.length) return `<section class="card"><h2>MOT history</h2><p>No MOT tests were found.${car.first ? ' A car has its first MOT when it is 3 years old. In Northern Ireland it is 4 years.' : ''}</p></section>`;
    const passed = car.tests.filter(t => t.pass).length, failed = car.tests.length - passed;
    return `<section class="card"><h2>MOT history</h2><div class="gain"><div><small>Passed</small><b>${passed}</b></div><div><small>Failed</small><b>${failed}</b></div></div><p class="soft small">Newest first. Tap a test to open it.</p><div>${car.tests.map((t, i) => test(t, i === 0)).join('')}</div></section>`;
  };
  const result = ({ car, at }) => {
    const warn = warnings(car), s = SERVICES[car.service];
    return `<section class="hero platehead">${ui.ukPlate(esc(spaced(car.reg)))}<h2>${esc([title(car.make), title(car.model)].filter(Boolean).join(' '))}</h2></section>
      ${car.sample ? `<div class="card samplecar"><p><b>This is a sample.</b> The car is made up. It shows what a real check looks like.</p></div>` : ''}
      <section class="card"><h2>${warn.length ? `${warn.length} ${warn.length === 1 ? 'thing' : 'things'} to notice` : 'Nothing stands out'}</h2>${warn.length ? `<ul class="notice">${warn.map(w => `<li>${ui.icon('warn')}<span>${esc(w)}</span></li>`).join('')}</ul>` : '<p>The MOT, tax and mileage records show no warnings. Still look at the car in person.</p>'}</section>
      <div class="verdict ${car.ulez.kind}">${ui.icon({ ok: 'tick', bad: 'cross', warn: 'warn' }[car.ulez.kind])}<p><b>ULEZ: ${car.ulez.word}</b>${{ ok: 'No daily charge expected', bad: '£12.50 for each day in the zone', warn: 'Check with TfL before you buy' }[car.ulez.kind]}</p></div>
      ${car.ulez.why ? `<p class="soft">${esc(car.ulez.why)}</p>` : ''}
      <a class="btn alt" href="${TFL}" target="_blank" rel="noopener">Confirm ULEZ with TfL</a>
      <section class="card"><h2>Basic details</h2>${details(car)}</section>
      ${history(car)}
      ${car.recalls?.length ? `<section class="card"><h2>Safety recalls</h2><p class="soft small">For cars like this one. The record does not say if this car was fixed. A main dealer fixes them free.</p><ul class="notice">${car.recalls.map(x => `<li>${ui.icon('shield')}<span>${esc(x)}</span></li>`).join('')}</ul></section>` : ''}
      ${car.common?.length ? `<section class="card"><h2>Common on this model</h2><p class="soft small">How often this model fails its MOT for each fault.</p>${ui.lines(car.common.map(x => [esc(x.label), x.rate === null ? '' : x.rate + '%']))}</section>` : ''}
      <section class="card"><h2>Not checked here</h2><p>This does not show unpaid finance, theft or crash write-offs. Do a paid history check before you hand over money.</p><a class="credit" href="${GOV_MOT}" target="_blank" rel="noopener">See the MOT record on GOV.UK</a></section>
      ${s && !car.sample ? `<p class="small soft"><a href="${s.site}" target="_blank" rel="noopener">${s.credit}</a>. ${at ? `Checked ${new Date(at).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. ` : ''}Contains public sector information licensed under the Open Government Licence v3.0.</p>` : ''}
      <a class="btn" href="#/plate">${ui.icon('search')}Check another plate</a>`;
  };
  const keyForm = () => `<form class="stack" id="platekeyform" style="gap:12px"><div><label for="platekey">Lookup key</label><input id="platekey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste your key here"></div>
      <p class="small soft">The key is saved on this phone only. It is sent only to the lookup service.</p><button class="btn">${ui.icon('lock')}Save key</button><p id="platekeynote" role="status" hidden></p></form>`;
  const keyCard = () => `<section class="card" id="platekeycard"><h2>Number plate check</h2>${getKey() ? `<p>${ui.tag('ok', 'Key saved')}</p><p>Service: ${SERVICES[service(getKey())].name}</p><p id="plateusage" role="status" hidden></p><button type="button" class="btn alt" data-plate-usage>How many checks are left?</button><button type="button" class="btn alt" data-plate-key-off>Remove key</button>` : `<p>Real plates need a free lookup key.</p>${keyForm()}`}</section>`;
  const samples = () => `<section class="card"><h2>See how it works</h2><p>These two cars are made up.</p><div class="row wrap">${Object.keys(SAMPLES).map(p => `<a class="plain" href="#/check/${p}" aria-label="Sample car ${spaced(p)}">${ui.ukPlate(spaced(p))}</a>`).join('')}</div></section>`;
  const sorry = (why, reg) => `<section class="hero platehead">${reg ? ui.ukPlate(esc(spaced(reg))) : ''}</section><section class="card" role="alert"><h2>${PROBLEMS[why][0]}</h2><p>${PROBLEMS[why][1]}</p>${['busy', 'down', 'offline'].includes(why) ? `<button type="button" class="btn" data-plate-again>Try again</button>` : ''}${['noKey', 'badKey'].includes(why) ? keyForm() : ''}<a class="btn alt" href="#/plate">${ui.icon('back')}Type another plate</a></section>${why === 'noKey' ? samples() : ''}`;

  let turn = 0;
  // app.js puts page(reg) on the screen, then calls fill(). A slow answer for an older plate is ignored.
  const page = reg => ['Plate check', `<div id="platepage" class="stack" style="gap:16px" data-reg="${esc(clean(reg).slice(0, 8))}"><section class="hero platehead">${ui.ukPlate(esc(spaced(clean(reg).slice(0, 8))))}</section><section class="card" role="status"><h2>Checking this car</h2><p>This takes a few seconds.</p></section></div>`];
  const fill = async fresh => {
    const box = document.getElementById('platepage'); if (!box) return;
    const mine = ++turn, reg = box.dataset.reg, got = await look(reg, fresh);
    if (mine !== turn || !box.isConnected) return;
    box.innerHTML = got.car ? result(got) : sorry(got.problem, reg);
  };
  const usage = async () => {
    const note = document.getElementById('plateusage'), s = SERVICES[service(getKey())]; if (!note) return;
    note.hidden = false;
    if (!s.usage) { note.textContent = 'This service shows the number left on its own website.'; return; }
    note.textContent = 'Asking the service.';
    const got = await ask(s.usage, s.header, getKey());
    note.textContent = got.problem ? PROBLEMS[got.problem].join('. ') : number(got.data.remaining) !== null ? `${got.data.remaining} of ${got.data.limit} free checks left this month.` : 'The service did not say.';
  };
  document.addEventListener('submit', ev => {
    if (ev.target.id !== 'platekeyform') return;
    ev.preventDefault();
    const key = document.getElementById('platekey').value.trim(), note = document.getElementById('platekeynote'); note.hidden = false;
    if (!/^[\x21-\x7e]{12,200}$/.test(key)) { note.textContent = 'That does not look like a full key. Copy it again.'; return; }
    if (!write(KEY, key)) { note.textContent = 'This phone would not save the key. Turn off private browsing and try again.'; return; }
    if (document.getElementById('platepage')) fill(); else document.getElementById('platekeycard').outerHTML = keyCard();
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest?.('button'); if (!b) return;
    if ('plateAgain' in b.dataset) { document.getElementById('platepage').innerHTML = '<section class="card" role="status"><h2>Checking this car</h2></section>'; fill(true); }
    else if ('plateUsage' in b.dataset) usage();
    else if ('plateKeyOff' in b.dataset) { write(KEY, ''); document.getElementById('platekeycard').outerHTML = keyCard(); }
  });
  return { setup: pieces => { ui = pieces; }, page, fill, keyCard, samples, isSample, forget, clean, looksReal };
})();
