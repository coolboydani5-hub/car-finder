// Colour theme and light or dark. Shared with the app: car-app-colour and car-app-mode. Rules: style-flat/buttons-and-dark.md
(function () {
const T = { blue: ['Blue', '#1d4ed8', '#fff'], yellow: ['Yellow', '#f7c600', '#1a1814'], red: ['Red', '#b91c1c', '#fff'], green: ['Green', '#14663c', '#fff'], orange: ['Orange', '#f28a1c', '#1a1814'], graphite: ['Graphite', '#3b4252', '#fff'] };
const F = { clear: ['Atkinson', 'Clear'], lexend: ['Lexend', 'Wide'], figtree: ['Figtree', 'Neat'] };
const M = { auto: 'Match phone', light: 'Light', dark: 'Dark' }, K = 'car-app-colour', KM = 'car-app-mode', KF = 'car-app-font', H = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
const kept = {}; // used when the browser does not allow saving, so a choice still works until the page is closed
const read = (k, list, or) => { let v = kept[k]; try { v = localStorage.getItem(k) || v; } catch {} return Object.hasOwn(list, v || '') ? v : or; }, write = (k, v) => { kept[k] = v; try { localStorage.setItem(k, v); } catch {} };
const get = () => read(K, T, 'blue'), mode = () => read(KM, M, 'auto'), font = () => read(KF, F, 'figtree');
function show() { const c = T[get()], m = mode(); H.dataset.colour = get(); H.dataset.mode = m === 'dark' || (m === 'auto' && night.matches) ? 'dark' : 'light'; H.style.setProperty('--colour', c[1]); H.style.setProperty('--oncolour', c[2]);
  H.dataset.font = font();
  const t = document.querySelector('meta[name=theme-color]'); if (t) t.content = c[1]; }
window.Colour = { FONTS: F, font, setFont(v) { if (F[v]) { write(KF, v); show(); } }, THEMES: T, MODES: M, LIST: Object.keys(T), get, mode, set(v) { if (T[v]) { write(K, v); show(); } }, setMode(v) { if (M[v]) { write(KM, v); show(); } } };
show(); addEventListener('storage', show); night.addEventListener('change', show);
})();
