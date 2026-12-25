// The drawing style: comic (ink lines and flat colour) or real. Runs first, so the page never shows the wrong one.
// The key is shared with the engine lab, so both pages always match.
const Style = (() => {
  const K = 'engine-lab-look', H = document.documentElement, read = () => stored(K, 'comic') === 'real' ? 'real' : 'comic', now = H.dataset.look = read();
  addEventListener('storage', e => { if (e.key === K && read() !== now) location.reload(); });
  return {
    now, thumbs: now === 'comic' ? 'thumbs/comic/' : 'thumbs/',
    picker: () => `<section class="card styles"><h2>Drawing style</h2><div class="chips">${[['comic', 'Comic'], ['real', 'Real']].map(([v, n]) => `<label><input type="radio" name="look" value="${v}"${v === now ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div><p class="soft">The Engine lab changes too.</p></section>`,
    set(v) { store(K, v); if (read() !== now) location.reload(); }
  };
})();
addEventListener('change', e => { if (e.target.name === 'look') Style.set(e.target.value); });
