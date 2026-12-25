// The small painting in a list grows into the painting that opens the essay, and shrinks back on return.
// Only names the matching pair; browsers without page transitions simply open the page.
(() => {
  const NAME = 'post-painting', TITLE = 'post-title', KEY = 'tiago-painting-move', root = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)');
  const pathOf = url => { try { return new URL(url, location.href).pathname; } catch { return ''; } };
  // A painting that stands whole on its card travels by itself; one that fills the card travels as the card.
  const opening = () => {
    const card = document.querySelector('.entry-painting>div'); if (!card) return null;
    const whole = innerWidth > 760 && !!card.closest('.entry-head-tall');
    return { node: whole ? card.querySelector('img') : card, whole, title: document.querySelector('.entry-painting~.entry-heading'), from: getComputedStyle(card).getPropertyValue('--art-position') };
  };
  const inList = path => path.startsWith('/posts/') ? [...document.querySelectorAll('.pc-thumb,.related-posts a')]
    .filter(link => pathOf(link.href) === path).map(link => link.matches('.pc-thumb') ? link : link.querySelector('img'))
    .find(node => { const r = node?.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight; }) : null;
  function name(pairs, transition) {
    for (const [node, as] of pairs) if (node) node.style.viewTransitionName = as;
    const clear = () => { for (const [node] of pairs) if (node) node.style.viewTransitionName = ''; };
    transition.finished.then(clear, clear);
  }
  const note = value => { try { value === undefined || sessionStorage.setItem(KEY, value); return sessionStorage.getItem(KEY); } catch { return null; } };
  addEventListener('pageswap', event => {
    if (!event.viewTransition || still.matches || !event.activation?.entry?.url) return;
    // Leaving a list for an essay, or an essay for a list that shows it.
    const small = inList(pathOf(event.activation.entry.url)), large = small ? null : opening();
    note(small ? 'open' : large ? (large.whole ? 'whole' : 'card') : '');
    if (small) name([[small, NAME]], event.viewTransition);
    else if (large) name([[large.node, NAME], [large.title, TITLE]], event.viewTransition);
  });
  addEventListener('pagereveal', event => {
    if (!event.viewTransition || still.matches || !window.navigation?.activation?.from?.url) return;
    const left = note(); note('');
    if (!left) return;
    const small = left === 'open' ? null : inList(pathOf(navigation.activation.from.url)), large = left === 'open' ? opening() : null;
    if (!small && !large) return;
    const whole = small ? left === 'whole' : large.whole, from = small ? getComputedStyle(small.querySelector?.('img') || small).objectPosition : large.from;
    root.classList.add('painting-moves', ...whole ? ['painting-whole'] : [], ...small ? ['painting-back'] : []); if (from) root.style.setProperty('--move-from', from);
    const done = () => { root.classList.remove('painting-moves', 'painting-whole', 'painting-back'); root.classList.add('painting-moved'); root.style.removeProperty('--move-from'); };
    event.viewTransition.finished.then(done, done);
    name(small ? [[small, NAME]] : [[large.node, NAME], [large.title, TITLE]], event.viewTransition);
  });
  // The full painting starts loading as soon as a post is pointed at or touched, so it is there when the post opens.
  const asked = new Set();
  const fetchAhead = event => {
    const link = event.target.closest?.('.post-card a[href^="/posts/"],.related-posts a'), thumb = link && (link.closest('.post-card') || link).querySelector('img');
    const src = thumb?.getAttribute('src') || '', connection = navigator.connection;
    if (!/^\/uploads\/artwork\/.+-480\.webp$/.test(src) || asked.has(src) || connection?.saveData) return;
    asked.add(src); const ahead = new Image(); ahead.decoding = 'async'; ahead.src = src.replace(/-480\.webp$/, '.webp');
  };
  let waiting = 0;
  addEventListener('pointerover', event => { clearTimeout(waiting); if (event.pointerType === 'mouse') waiting = setTimeout(fetchAhead, 70, event); }, { passive: true });
  addEventListener('pointerdown', fetchAhead, { passive: true });
})();
