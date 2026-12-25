// Tuning stages, shared by the Engine lab and the game. Load after dsp.js.
// Stages.apply(cfg, 0-3) takes the plain build and returns a tuned copy. Never pass it a copy that is already tuned.
(function (G) {
// hp = peak power against standard. red = rev limit. flow = the share of the gain that is there without extra boost.
// Middle of published figures: turbo petrol from Revo (Golf GTI) and Blackcircles, diesel from Wayside (Focus ST),
// no boost from Fensport (GT86). Supercharged, and diesel Stage 3, are estimates.
const GAIN = {
  turbo: { hp: [1, 1.28, 1.4, 1.75], red: [1, 1, 1, 1.05], flow: [1, 1.03, 1.08, 1.2] },
  diesel: { hp: [1, 1.29, 1.35, 1.6], red: [1, 1, 1, 1], flow: [1, 1.06, 1.08, 1.2] },
  sc: { hp: [1, 1.15, 1.28, 1.5], red: [1, 1, 1, 1.04], flow: [1, 1.1, 1.12, 1.18] },
  na: { hp: [1, 1.05, 1.1, 1.25], red: [1, 1, 1.02, 1.08], flow: [1, 1.05, 1.08, 1.16] } };
const NAMES = ['Standard', 'Stage 1', 'Stage 2', 'Stage 3'];
const PARTS = {
  turbo: [['Remap: the engine computer asks for more boost'], ['Bigger intercooler', 'Freer air filter and intake', 'Sports exhaust, high-flow cat'], ['Bigger turbo: more power, more lag', 'Bigger injectors and fuel pump', 'Stronger pistons and rods']],
  diesel: [['Remap: more fuel and more boost'], ['Bigger intercooler', 'Freer air filter and intake', 'Freer exhaust, filter (DPF) kept'], ['Bigger turbo: more power, more lag', 'Bigger injectors', 'Stronger pistons and rods']],
  sc: [['Remap: more fuel, better spark timing'], ['Smaller pulley: spins the supercharger faster', 'Better charge cooling', 'Sports exhaust, high-flow cat'], ['Bigger supercharger', 'Bigger injectors and fuel pump', 'Stronger pistons and rods']],
  na: [['Remap: better spark timing and fuel'], ['Freer air filter and intake', 'Tuned exhaust manifold', 'Sports exhaust, high-flow cat'], ['Fast road cams: lumpy idle, more revs', 'Higher compression pistons', 'Reworked cylinder head']] };
const kind = c => !c.air || c.air === 'none' ? 'na' : c.air === 'sc' ? 'sc' : c.diesel ? 'diesel' : 'turbo';
const num = s => Math.max(0, Math.min(3, Math.round(+s) || 0));
const round = r => Math.round(r / 50) * 50;
const red = (c, s) => num(s) ? round(c.red * GAIN[kind(c)].red[num(s)]) : c.red;
function apply(c, s) {
  s = num(s); if (!s) return { ...c };
  const k = kind(c), g = GAIN[k], r = red(c, s), nm = g.hp[s] * c.red / r, flow = k === 'na' ? nm : Math.min(nm, g.flow[s]), b = c.bar || 0;
  // whatever the better breathing does not give has to come from boost: torque goes with 1 + boost x 0.85
  return { ...c, stage: s, red: r, mep: (c.mep || 1) * flow, bar: k === 'na' ? b : (nm / flow * (1 + b * .85) - 1) / .85,
    lag: s === 3 && (k === 'turbo' || k === 'diesel') ? 1.22 : 1, free: [1, 1, 1.25, 1.4][s], lump: s === 3 && k === 'na' && !c.diesel ? 5 : 1 };
}
// words for the screen: what is fitted at this stage, on top of the stage before
function parts(c, s) { const p = PARTS[kind(c)][num(s) - 1]; if (!p) return [];
  if (kind(c) === 'na' && num(s) === 3) { if (c.diesel) return ['Bigger injectors', 'Reworked cylinder head', 'Stronger pistons and rods']; if (c.two || c.kind === 'wankel') return ['Bigger ports: lumpy idle, more revs', 'Lighter moving parts', 'Bigger injectors']; }
  return p; }
const info = (c, s) => ({ name: NAMES[num(s)], parts: parts(c, s), gain: Math.round((GAIN[kind(c)].hp[num(s)] - 1) * 100), kind: kind(c) });
G.Stages = { apply, info, red, kind, NAMES };
})(globalThis);
