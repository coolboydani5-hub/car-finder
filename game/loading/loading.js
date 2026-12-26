// Comic strip loading screens for both games. One file, no other scripts needed. The pictures are beside it.
//   Comic.show('traffic')   covers the page with a comic strip. Call it BEFORE the slow work, then use Comic.painted(f) to start that work
//   Comic.show('drag', { into: box, words: 'Text' })   covers one box only, with other words
//   Comic.hide()            the strip flies apart and is taken off the page. It never waits for a minimum time
//   Comic.swipe('drag')     a quick band across the screen, for a change to a game that is already loaded
// While a game is being built the main thread is stuck. Only transform and opacity keep moving then, so nothing else is animated here.
(function (G) {
const HERE = new URL('.', document.currentScript.src).href, less = matchMedia('(prefers-reduced-motion:reduce)');
const NAMES = { traffic: 'Traffic run', drag: 'Drag race' };
// each strip: three pictures. word: the sound word and where it goes (from the left, from the top, width, in % of the picture box). car: a cut-out that drives out of its box
const STRIPS = {
  traffic: [
    [{ pic: 'low', at: '20% 60%', word: ['vroom', 46, 50, 46] }, { pic: 'police', at: '55% 70%', word: ['neenaw', 2, 2, 48] }, { pic: 'close-back', at: '60% 60%', car: ['close-car', 16, 26, 80, 1], word: ['whoosh', 2, -9, 50] }],
    [{ pic: 'close', at: '60% 70%', word: ['screech', 45, 62, 50] }, { cast: '../cast/raze-half.webp', word: ['slow', 44, 34, 52] }, { pic: 'crash-back', at: '30% 70%', car: ['crash-car', 46, -10, 46, 2], word: ['bang', 0, 30, 50] }]],
  drag: [
    [{ pic: 'line', at: '50% 55%', word: ['ready', 30, 60, 40] }, { pic: 'burn', at: '40% 70%', word: ['skrrt', 48, 0, 48] }, { pic: 'nos-back', at: '50% 70%', car: ['nos-car', 4, 20, 92, 1], word: ['whoosh', 0, -10, 46] }],
    [{ pic: 'front', at: '50% 70%', word: ['versus', 37, 50, 26] }, { pic: 'tree', at: '50% 62%', word: ['go', 2, 22, 38] }, { pic: 'win-back', at: '40% 60%', car: ['win-car', 8, 14, 82, 1], word: ['vroom', 46, -10, 50] }]] };
// width divided by height, so a picture that arrives late has its place already. The page cannot work it out while it is stuck
const SHAPE = { 'close-car': 2.314, 'crash-car': 0.873, 'nos-car': 2.397, 'w-bang': 1.792, 'w-go': 1.253, 'w-neenaw': 2.61, 'w-ready': 2.065, 'w-screech': 2.61, 'w-skrrt': 2.338, 'w-slow': 2.883, 'w-versus': 1.045, 'w-vroom': 2.065, 'w-whoosh': 2.338, 'win-car': 2.066 };
const CSS = `
#comic{position:fixed;inset:0;z-index:2000;overflow:hidden;contain:strict;font:800 17px/1.2 Figtree,system-ui,sans-serif;--ink:#17131f;user-select:none;-webkit-user-select:none;touch-action:none}
#comic *{box-sizing:border-box;margin:0}
#comic .paper{position:absolute;inset:0;background:radial-gradient(circle,#f0c98a 22%,#0000 24%) 0 0/12px 12px,#ffe9bd}
#comic .page{position:absolute;inset:0}
#comic .box,#comic .slam,#comic .ink,#comic .in{position:absolute;inset:0}
#comic .box{--g:5px;--s:26px}
#comic .b1{bottom:64%}#comic .b2{top:33%;bottom:33%}#comic .b3{top:64%}
/* the sloping edges. The black shape is a little bigger than the picture, and that makes the ink line */
#comic .b1 .ink{clip-path:polygon(8px 8px,calc(100% - 8px) 8px,calc(100% - 8px) calc(100% - 34px),8px 100%)}
#comic .b1 .in{clip-path:polygon(12px 12px,calc(100% - 12px) 12px,calc(100% - 12px) calc(100% - 38px),12px calc(100% - 4.5px))}
#comic .b2 .ink{clip-path:polygon(8px 34px,calc(100% - 8px) 0,calc(100% - 8px) 100%,8px calc(100% - 34px))}
#comic .b2 .in{clip-path:polygon(12px 38px,calc(100% - 12px) 4.5px,calc(100% - 12px) calc(100% - 4.5px),12px calc(100% - 38px))}
#comic .b3 .ink{clip-path:polygon(8px 0,calc(100% - 8px) 34px,calc(100% - 8px) calc(100% - 8px),8px calc(100% - 8px))}
#comic .b3 .in{clip-path:polygon(12px 4.5px,calc(100% - 12px) 38px,calc(100% - 12px) calc(100% - 12px),12px calc(100% - 12px))}
#comic .ink{background:var(--ink)}#comic .in{background:#5a3fb0}
#comic img{position:absolute;display:block}
#comic .pic{inset:0;width:100%;height:100%;object-fit:cover}
#comic .cast{left:4%;bottom:0;height:84%;width:auto}
#comic .rays{position:absolute;left:50%;top:50%;width:190vmax;height:190vmax;margin:-95vmax;background:repeating-conic-gradient(#ffc917 0 6.7deg,#ff7a2e 7deg 13.7deg,#ffc917 14deg)}
#comic .fast{position:absolute;top:0;bottom:0;left:0;width:300%;opacity:.75;background:linear-gradient(#fff,#fff) 6% 24%/22% 3px,linear-gradient(#fff,#fff) 30% 41%/14% 5px,linear-gradient(#fff,#fff) 55% 33%/20% 3px,linear-gradient(#fff,#fff) 72% 58%/16% 6px,linear-gradient(#fff,#fff) 40% 72%/24% 4px,linear-gradient(#fff,#fff) 92% 47%/12% 3px,linear-gradient(#fff,#fff) 12% 84%/18% 5px;background-repeat:no-repeat}
#comic .hit{position:absolute;left:50%;top:50%;width:60vmin;height:60vmin;margin:-30vmin;border-radius:50%;border:12px solid #fffaf0;opacity:0}
#comic .word{height:auto}#comic .car{height:auto}
#comic .name{position:absolute;left:18px;top:calc(18px + env(safe-area-inset-top));display:flex;align-items:center;gap:9px;padding:9px 13px;background:#fffaf0;color:var(--ink);border:3px solid var(--ink);box-shadow:4px 4px 0 var(--ink);border-radius:6px}
#comic .name i{width:8px;height:8px;border-radius:50%;background:#ff4d2e;border:2px solid var(--ink);box-sizing:content-box}#comic .dots{display:flex;gap:4px}
@media(orientation:landscape){
#comic .b1{bottom:0;right:65%}#comic .b2{inset:0 32%}#comic .b3{top:0;left:65%}
#comic .b1 .ink{clip-path:polygon(8px 8px,100% 8px,calc(100% - 34px) calc(100% - 8px),8px calc(100% - 8px))}#comic .b1 .in{clip-path:polygon(12px 12px,calc(100% - 4.5px) 12px,calc(100% - 38px) calc(100% - 12px),12px calc(100% - 12px))}
#comic .b2 .ink{clip-path:polygon(34px 8px,100% 8px,calc(100% - 34px) calc(100% - 8px),0 calc(100% - 8px))}#comic .b2 .in{clip-path:polygon(38px 12px,calc(100% - 4.5px) 12px,calc(100% - 38px) calc(100% - 12px),4.5px calc(100% - 12px))}
#comic .b3 .ink{clip-path:polygon(34px 8px,calc(100% - 8px) 8px,calc(100% - 8px) calc(100% - 8px),0 calc(100% - 8px))}#comic .b3 .in{clip-path:polygon(38px 12px,calc(100% - 12px) 12px,calc(100% - 12px) calc(100% - 12px),4.5px calc(100% - 12px))}
#comic .car{margin-top:34%}#comic .drive{scale:1.1;transform-origin:85% 50%}#comic .word{margin-top:12%}#comic .cast{height:80%}}
@media(prefers-reduced-motion:no-preference){
#comic .slam{animation:cSlam .26s cubic-bezier(.2,1.25,.4,1) backwards}
#comic .b1 .slam{--f:translate(-30%,-20%) rotate(-7deg) scale(1.25)}
#comic .b2 .slam{--f:translate(60%,0) rotate(5deg) scale(1.25);animation-delay:.2s}
#comic .b3 .slam{--f:translate(-20%,60%) rotate(-6deg) scale(1.25);animation-delay:.42s}
#comic .pic{animation:cPush 7s linear infinite alternate}#comic .b2 .pic{animation-name:cPan}
#comic .rays{animation:cTurn 40s linear infinite}
#comic .cast{animation:cCast .4s .34s cubic-bezier(.2,1.3,.4,1) backwards}
#comic .word{animation:cPop .3s cubic-bezier(.2,1.7,.4,1) backwards,cBeat 1.5s 1.3s ease-in-out infinite alternate}
#comic .b1 .word{animation-delay:.18s,1.2s}#comic .b2 .word{animation-delay:.4s,1.5s}#comic .b3 .word{animation-delay:.92s,1.8s}
#comic .drive{animation:cDrive .42s .5s cubic-bezier(.15,.9,.3,1.08) backwards}
#comic .car{animation:cHum .9s ease-in-out infinite alternate}#comic .flip .car{animation:cToss 2.2s ease-in-out infinite alternate}
#comic .fast{animation:cFast 1.1s linear infinite}#comic .hit{animation:cHit .45s .78s ease-out}
#comic .page{animation:cJolt .3s .8s linear}
#comic .name{animation:cName .24s ease-out backwards}
#comic .name i{animation:cDot .6s ease-in-out infinite alternate}#comic .name i:nth-child(2){animation-delay:.2s}#comic .name i:nth-child(3){animation-delay:.4s}
#comic.out .box{transition:transform .3s cubic-bezier(.6,0,.9,.5)}
#comic.out .b1{transform:translate(-25%,-115%) rotate(-8deg)}#comic.out .b2{transform:translate(120%,0) rotate(6deg)}#comic.out .b3{transform:translate(-20%,125%) rotate(-7deg)}
}
#comic.out{pointer-events:none}#comic.out .paper,#comic.out .name{opacity:0;transition:opacity .16s}
@media(prefers-reduced-motion:reduce){#comic.out{opacity:0;transition:opacity .2s}}
@keyframes cSlam{from{transform:var(--f);opacity:0}}
@keyframes cPush{from{transform:scale(1.04)}to{transform:scale(1.2)}}
@keyframes cPan{from{transform:scale(1.14) translateX(-4%)}to{transform:scale(1.14) translateX(4%)}}
@keyframes cTurn{to{transform:rotate(360deg)}}
@keyframes cCast{from{transform:translateX(-70%) rotate(-10deg)}}
@keyframes cPop{from{transform:scale(0) rotate(-30deg)}}
@keyframes cBeat{to{transform:scale(1.07) rotate(2deg)}}
@keyframes cDrive{from{transform:translateX(var(--d)) scale(.7)}}
@keyframes cHum{from{transform:translateY(0)}to{transform:translateY(-3px) rotate(-.5deg)}}
@keyframes cToss{from{transform:rotate(-7deg)}to{transform:rotate(8deg) scale(1.05)}}
@keyframes cJolt{20%{transform:translate(7px,-5px)}45%{transform:translate(-6px,4px)}70%{transform:translate(3px,-2px)}}
@keyframes cFast{from{transform:translateX(-67%)}to{transform:translateX(33.4%)}}
@keyframes cHit{from{transform:scale(.15);opacity:1}to{transform:scale(2);opacity:0}}
@keyframes cName{from{transform:translateX(-110%)}}
@keyframes cDot{to{transform:translateY(-5px)}}
#comicband{position:fixed;inset:0;z-index:2000;overflow:hidden;pointer-events:none;contain:strict}
#comicband div{position:absolute;left:-30%;top:-10%;width:160%;height:120%;background:repeating-linear-gradient(0deg,#ffc917 0 33.3%,#ff4d2e 33.3% 66.6%,#19a5b8 66.6% 100%);border:solid #17131f;border-width:0 9px;transform:translateX(-125%) skewX(-14deg);animation:cBand .46s cubic-bezier(.45,.1,.55,.9) both}
@keyframes cBand{0%{transform:translateX(-125%) skewX(-14deg)}38%,56%{transform:translateX(0) skewX(-14deg)}100%{transform:translateX(125%) skewX(-14deg)}}
`;
const read = k => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } }, KEY = 'car-app-strip-', src = n => HERE + (n.includes('.') ? n : n + '.webp');
// the strip to show next. The two strips of a game take turns
const next = g => STRIPS[g][read(KEY + g) % STRIPS[g].length], files = s => s.flatMap(q => [q.pic, q.cast, q.car && q.car[0], 'w-' + q.word[0]].filter(Boolean));
const held = new Map(), ready = g => { for (const n of files(next(g))) if (!held.has(n)) { const i = new Image(); i.src = src(n); i.decode?.().catch(() => {}); held.set(n, i); } };
let el = null, end = 0, style;
const make = (tag, cls, css, into) => { const e = document.createElement(tag); e.className = cls; if (css) e.style.cssText = css; into.append(e); return e; };
const img = (n, cls, css, into) => { const e = make('img', cls, css, into); e.alt = ''; e.draggable = false; if (SHAPE[n]) e.style.aspectRatio = SHAPE[n]; e.src = src(n); return e; };
const dress = () => { if (!style) { style = document.createElement('style'); style.textContent = CSS; (document.head || document.documentElement).append(style); } };
const drop = () => { clearTimeout(end); el?.remove(); el = null; };
function show(game, { words, into } = {}) {
  if (!STRIPS[game]) return; dress(); drop(); const strip = next(game); try { localStorage.setItem(KEY + game, (read(KEY + game) + 1) % STRIPS[game].length); } catch {}
  el = document.createElement('div'); el.id = 'comic'; el.setAttribute('role', 'status'); make('div', 'paper', '', el); const page = make('div', 'page', '', el);
  strip.forEach((q, i) => { const box = make('div', 'box b' + (i + 1), '', page), s = make('div', 'slam', '', box), n = (make('div', 'ink', '', s), make('div', 'in', '', s));
    if (q.pic) img(q.pic, 'pic', `object-position:${q.at};transform-origin:${q.at}`, n); if (q.cast) { make('div', 'rays', '', n); img(q.cast, 'cast', '', n); }
    if (q.car) { const [c, x, y, w, d] = q.car; if (d !== 2) make('div', 'fast', '', n); make('div', 'hit', '', s); const m = make('div', 'drive' + (d === 2 ? ' flip' : ''), `position:absolute;inset:0;--d:${d === 2 ? 60 : 110}%`, s); img(c, 'car', `left:${x}%;top:${y}%;width:${w}%`, m); }
    const [w, x, y, k] = q.word; img('w-' + w, 'word', `left:${x}%;top:${y}%;width:${k}%`, s); });
  const name = make('p', 'name', '', el); name.append(words || 'Loading ' + NAMES[game]); const d = make('span', 'dots', '', name); for (let i = 0; i < 3; i++) make('i', '', '', d);
  if (into) el.style.position = 'absolute'; (into || document.body).append(el);
}
function hide() { if (!el || el.classList.contains('out')) return; const e = el; e.classList.add('out'); end = setTimeout(() => { if (el === e) drop(); else e.remove(); }, 320); }
function swipe() { if (less.matches || el) return; dress(); document.getElementById('comicband')?.remove(); const b = document.createElement('div'); b.id = 'comicband'; b.setAttribute('aria-hidden', 'true'); b.append(document.createElement('div')); document.body.append(b); setTimeout(() => b.remove(), 480); }
// runs f once the strip is really on the screen, with its pictures. It waits 200 ms at most
const painted = f => { let done = 0; const go = () => { if (!done++) f(); }, l = el ? [...el.querySelectorAll('img')].map(i => i.decode?.().catch(() => {})) : []; Promise.all(l).then(() => requestAnimationFrame(() => requestAnimationFrame(go))); setTimeout(go, 200); };
// <script src="loading/loading.js" data-game="traffic"> as the first thing in the body covers that page until its menu is drawn.
// In the app the shell shows the strip, because it is there before the page is. The page then only looks after Start
const game = document.currentScript.dataset.game;
if (game) {
  const D = document, app = new URLSearchParams(location.search).has('app');
  if (!app) { show(game); const done = () => { hide(); ready(game); }; if (D.documentElement.dataset.ready) done(); else { D.addEventListener('menu-ready', done, { once: true }); addEventListener('load', () => setTimeout(done, 4000)); } }
  else addEventListener('load', () => ready(game));
  // the first Start makes the road ready, and the page stands still for that time. So: strip first, then the same tap again. Later starts are quick and have no strip
  let passed = false, began = false;
  D.addEventListener('click', e => { const b = e.target.closest?.('#go'), menu = D.getElementById('menu'); if (!b || b.disabled || !menu || passed) return;
    if (el) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (began) return; began = true;
    e.preventDefault(); e.stopImmediatePropagation(); show(game); const t0 = performance.now(); painted(() => { passed = true; try { b.click(); } finally { passed = false; }
      const look = () => menu.hidden || performance.now() - t0 > 6000 || D.hidden ? requestAnimationFrame(() => requestAnimationFrame(hide)) : setTimeout(look, 30); look(); }); }, true);
}
G.Comic = { show, hide, swipe, painted, ready, get on() { return !!el; }, STRIPS };
})(globalThis);
