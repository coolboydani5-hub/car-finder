// App colour, light or dark, and text style. Keys "car-app-colour", "car-app-mode" and "car-app-font" are shared with the engine lab and game.
const THEMES = {
  blue: ['Blue', '#1d4ed8', '#fff', '#0f2f94'], yellow: ['Yellow', '#f7c600', '#1a1814', '#dd9a00'], red: ['Red', '#b91c1c', '#fff', '#741010'],
  green: ['Green', '#14663c', '#fff', '#0a3f25'], orange: ['Orange', '#f28a1c', '#1a1814', '#d0650c'], graphite: ['Graphite', '#3b4252', '#fff', '#20242e']
};
const MODES = { auto: 'Match phone', light: 'Light', dark: 'Dark' };
const FONTS = { figtree: ['Figtree', 'Neat and simple'], clear: ['Atkinson', 'Clear letter shapes'], lexend: ['Lexend', 'Wide and rounded'] };
const stored = (key, or) => { try { return localStorage.getItem(key) || or; } catch { return or; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage is off */ } };
const paint = name => {
  if (!THEMES[name]) name = 'blue';
  const [, colour, on, deep] = THEMES[name], d = document.documentElement;
  d.style.setProperty('--yel', colour); d.style.setProperty('--on-yel', on); d.style.setProperty('--deep', deep); d.dataset.colour = name;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = colour;
  return name;
};
const phoneDark = matchMedia('(prefers-color-scheme: dark)');
const shade = name => {
  if (!MODES[name]) name = 'auto';
  document.documentElement.dataset.mode = name === 'dark' || (name === 'auto' && phoneDark.matches) ? 'dark' : 'light';
  return name;
};
const write = name => { if (!FONTS[name]) name = 'figtree'; document.documentElement.dataset.font = name; return name; };
let ACCENT = paint(stored('car-app-colour', 'blue'));
let MODE = shade(stored('car-app-mode', 'auto'));
let FONT = write(stored('car-app-font', 'figtree'));
phoneDark.addEventListener('change', () => shade(MODE));
// A choice made inside the engine lab, or in another tab, shows here straight away.
addEventListener('storage', ev => {
  if (ev.key === 'car-app-colour') ACCENT = paint(ev.newValue);
  else if (ev.key === 'car-app-mode') MODE = shade(ev.newValue);
  else if (ev.key === 'car-app-font') FONT = write(ev.newValue);
});
