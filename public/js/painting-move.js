// The small painting in a list grows into the painting that opens the essay, and shrinks back on return.
// Only names the matching pair; browsers without page transitions simply open the page.
(() => {
  const NAME = 'post-painting', TITLE = 'post-title', CREDIT = 'post-credit', KEY = 'tiago-painting-move', root = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)');
  const pathOf = url => { try { return new URL(url, location.href).pathname; } catch { return ''; } };
  // The whole card grows out of the small painting as one object: its frame, its title with the shading, and the light around it
  // keep their places on the card at every moment. A painting that stands whole on its card also opens out of its crop.
  const EASE = 'cubic-bezier(.32,.5,.1,1)', TIME = 520;
  const opening = () => {
    const card = document.querySelector('.entry-painting>div'); if (!card) return null;
    const whole = innerWidth > 760 && !!card.closest('.entry-head-tall');
    return { node: whole ? card.querySelector('img') : card, card, whole, title: document.querySelector('.entry-painting~.entry-heading'), credit: document.querySelector('.entry-painting figcaption'), from: getComputedStyle(card).getPropertyValue('--art-position') };
  };
  const inList = path => path.startsWith('/posts/') ? [...document.querySelectorAll('.pc-thumb,.related-posts a')]
    .filter(link => pathOf(link.href) === path).map(link => link.matches('.pc-thumb') ? link : link.querySelector('img'))
    .find(node => { const r = node?.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight; }) : null;
  // Small paintings may be enlarged to hide a frame; the travelling one starts, or ends, equally close.
  const zoomOf = small => { const t = getComputedStyle(small.querySelector?.('img') || small).transform; return t === 'none' ? 1 : new DOMMatrix(t).a; };
  const place = node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
  function name(pairs, transition, classes = []) {
    for (const [node, as] of pairs) if (node) node.style.viewTransitionName = as;
    root.classList.add(...classes);
    const clear = () => { root.classList.remove(...classes); for (const [node] of pairs) if (node) node.style.viewTransitionName = ''; };
    transition.finished.then(clear, clear);
  }
  const parts = large => [[large.node, NAME], [large.title, TITLE], [large.credit, CREDIT], ...large.whole ? [[large.card, 'post-box']] : []];
  // Moves the parts with the card, between the small painting and the card, by where each one sits on the card.
  function travel(card, small, back) {
    for (const part of ['post-box', TITLE, CREDIT, 'post-glow']) {
      const pseudoElement = `::view-transition-group(${part})`, now = getComputedStyle(root, pseudoElement), at = new DOMMatrix(now.transform), w = parseFloat(now.width), h = parseFloat(now.height);
      if (!w || !h || now.position !== 'absolute') continue;
      const sx = small[2] / card[2], sy = small[3] / card[3];
      const onCard = { transform: `translate(${at.e}px,${at.f}px)`, width: w + 'px', height: h + 'px' };
      const onSmall = { transform: `translate(${small[0] + (at.e - card[0]) * sx}px,${small[1] + (at.f - card[1]) * sy}px)`, width: w * sx + 'px', height: h * sy + 'px' };
      root.animate(back ? [onCard, onSmall] : [onSmall, onCard], { pseudoElement, duration: TIME, easing: EASE, fill: 'both' });
    }
  }
  const note = value => { try { value === undefined || sessionStorage.setItem(KEY, value); return sessionStorage.getItem(KEY); } catch { return null; } };
  addEventListener('pageswap', event => {
    if (!event.viewTransition || still.matches || !event.activation?.entry?.url) return;
    // Leaving a list for an essay, or an essay for a list that shows it.
    const small = inList(pathOf(event.activation.entry.url)), large = small ? null : opening();
    note(small ? JSON.stringify({ open: true, place: place(small), zoom: zoomOf(small) }) : large ? JSON.stringify({ whole: large.whole, place: place(large.card) }) : '');
    if (small) name([[small, NAME]], event.viewTransition);
    else if (large) name([...parts(large), [document.querySelector('.e-content'), 'post-text']], event.viewTransition, ['painting-leaves']);
  });
  addEventListener('pagereveal', event => {
    if (!event.viewTransition || still.matches || !window.navigation?.activation?.from?.url) return;
    let left = null; try { left = JSON.parse(note()); } catch {} note('');
    if (!left) return;
    const small = left.open ? null : inList(pathOf(navigation.activation.from.url)), large = left.open ? opening() : null;
    if (!small && !large) return;
    const whole = small ? left.whole : large.whole, from = small ? getComputedStyle(small.querySelector?.('img') || small).objectPosition : large.from;
    if (from) root.style.setProperty('--move-from', from);
    root.style.setProperty('--move-zoom', small ? zoomOf(small) : left.zoom);
    const done = () => { root.style.removeProperty('--move-from'); root.style.removeProperty('--move-zoom'); };
    event.viewTransition.finished.then(done, done);
    event.viewTransition.ready.then(() => small ? travel(left.place, place(small), true) : travel(place(large.card), left.place, false), () => {});
    name(small ? [[small, NAME]] : parts(large), event.viewTransition, ['painting-moves', ...whole ? ['painting-whole'] : [], ...small ? ['painting-back'] : []]);
  });
  // The line under the main menu glides from the page left to the page opened. The browser's own version also animates its width,
  // which ties it to the new page's start-up work; as a pure transform it stays smooth whatever the page is doing.
  addEventListener('pagereveal', event => {
    if (still.matches) return;
    if (event.viewTransition) window.menuGlide = event.viewTransition.finished;
    event.viewTransition?.ready.then(() => {
      const pseudoElement = '::view-transition-group(nav-line)', own = document.getAnimations().find(a => a.effect?.pseudoElement === pseudoElement);
      const start = own?.effect.getKeyframes()[0]; if (!start?.transform || !parseFloat(start.width)) return;
      own.cancel(); const now = getComputedStyle(root, pseudoElement), end = new DOMMatrix(now.transform), first = new DOMMatrix(start.transform), width = parseFloat(now.width);
      if (!width) return;
      const glide = root.animate({ transform: [`translate(${first.e}px,${end.f}px) scaleX(${parseFloat(start.width) / width})`, `translate(${end.e}px,${end.f}px) scaleX(1)`], transformOrigin: ['0 0', '0 0'] }, { pseudoElement, duration: 320, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both' });
      // It sets off once two frames in a row have come on time: drawing a page for the first time can hold the screen, and would swallow the glide.
      glide.pause(); const began = performance.now(); let last = 0, steady = 0;
      const wait = () => requestAnimationFrame(() => {
        const time = performance.now(), gap = time - last; last = time; steady = gap > 9 && gap < 45 ? steady + 1 : 0;
        if (steady > 1 || time - began > 140) glide.play(); else wait();
      });
      wait();
    }, () => {});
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
