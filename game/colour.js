// App colour and light or dark, chosen in the app's Settings. Keys "car-app-colour" and "car-app-mode" are shared.
(function () {
const COLOURS = { blue: ['#1d4ed8', '#fff', '#0f2f94'], yellow: ['#f7c600', '#1a1814', '#dd9a00'], red: ['#b91c1c', '#fff', '#741010'], green: ['#14663c', '#fff', '#0a3f25'], orange: ['#f28a1c', '#1a1814', '#d0650c'], graphite: ['#3b4252', '#fff', '#20242e'] };
const read = (k, or) => { try { return localStorage.getItem(k) || or; } catch { return or; } }, phone = matchMedia('(prefers-color-scheme: dark)'), d = document.documentElement;
function show() {
  const name = COLOURS[read('car-app-colour')] ? read('car-app-colour') : 'blue', [colour, on, deep] = COLOURS[name], mode = read('car-app-mode', 'auto');
  d.dataset.colour = name; d.style.setProperty('--colour', colour); d.style.setProperty('--oncolour', on); d.style.setProperty('--deep', deep);
  // a red car needs a darker red behind it
  d.style.setProperty('--head', name === 'red' ? '#4c0a0a' : colour); d.dataset.font = ['clear', 'lexend'].includes(read('car-app-font')) ? read('car-app-font') : 'figtree';
  const inkDark = on !== '#fff'; d.style.setProperty('--edge', inkDark ? '#00000040' : '#ffffff59'); d.style.setProperty('--grain', inkDark ? '#00000008' : '#ffffff12');
  d.dataset.mode = mode === 'dark' || (mode !== 'light' && phone.matches) ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = colour;
}
show(); phone.addEventListener('change', show); addEventListener('storage', show);
})();
