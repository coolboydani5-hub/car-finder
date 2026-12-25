// Units. The app always works in mph, hp, Nm, bar and °C. This file turns those into the units the person picked, for words, graphs and dials.
(function (G) {
const KIND = {
  speed: { name: 'Speed', key: 'uSpeed', of: { mph: ['mph', 1], kmh: ['km/h', 1.609344] } },
  power: { name: 'Power', key: 'uPower', of: { hp: ['hp', 1], ps: ['PS', 1.01387], kw: ['kW', .7457] } },
  torque: { name: 'Torque', key: 'uTorque', of: { nm: ['Nm', 1], lbft: ['lb ft', .737562] } },
  boost: { name: 'Boost', key: 'uBoost', of: { bar: ['bar', 1], psi: ['psi', 14.5038] } },
  temp: { name: 'Temperature', key: 'uTemp', of: { c: ['°C', 1], f: ['°F', 1.8, 32] } },
  fuel: { name: 'Fuel economy', key: 'uFuel', of: { mpguk: ['mpg (UK)'], mpgus: ['mpg (US)'], l100: ['L/100 km'], kml: ['km per litre'] } } };
const SETS = { uk: { uSpeed: 'mph', uPower: 'hp', uTorque: 'nm', uBoost: 'bar', uTemp: 'c', uFuel: 'mpguk' }, eu: { uSpeed: 'kmh', uPower: 'ps', uTorque: 'nm', uBoost: 'bar', uTemp: 'c', uFuel: 'l100' }, us: { uSpeed: 'mph', uPower: 'hp', uTorque: 'lbft', uBoost: 'psi', uTemp: 'f', uFuel: 'mpgus' } };
let S = SETS.uk;
const pick = k => { const K = KIND[k]; return K.of[S[K.key]] || Object.values(K.of)[0]; }, group = (v, d) => v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const unit = k => pick(k)[0], val = (k, v) => { const u = pick(k); return v * u[1] + (u[2] || 0); };
const digits = k => k === 'boost' ? (S.uBoost === 'psi' ? 0 : 1) : 0;
const say = (k, v, d = digits(k)) => group(val(k, v), d) + (k === 'temp' ? '' : ' ') + unit(k);
// fuel is worked out in litres for each 100 km
const fuel = l => S.uFuel === 'l100' ? l : S.uFuel === 'kml' ? 100 / l : S.uFuel === 'mpgus' ? 235.2146 / l : 282.4809 / l;
const sayFuel = l => { const v = fuel(l); return group(v, v < 20 && S.uFuel !== 'mpguk' && S.uFuel !== 'mpgus' || v < 10 ? 1 : 0) + ' ' + unit('fuel'); };
// the words printed on the dials
const MAP = { mph: 'speed', hp: 'power', Nm: 'torque', bar: 'boost', '°C': 'temp' };
const face = t => MAP[t] ? unit(MAP[t]) : t === 'boost bar' ? 'boost ' + unit('boost') : t;
G.Units = { KIND, SETS, use(s) { S = s; }, unit, val, say, fuel, sayFuel, face, get lowBest() { return S.uFuel === 'l100'; }, k: k => pick(k)[1] };
})(globalThis);
