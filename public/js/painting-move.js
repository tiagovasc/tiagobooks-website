// The small painting in a list grows into the painting that opens the essay, and shrinks back on return.
// Only names the matching pair; browsers without page transitions simply open the page.
(() => {
  const NAME = 'post-painting', still = matchMedia('(prefers-reduced-motion:reduce)');
  const pathOf = url => { try { return new URL(url, location.href).pathname; } catch { return ''; } };
  const opening = () => document.querySelector('.entry-painting>div');
  const inList = path => path.startsWith('/posts/') ? [...document.querySelectorAll('.pc-thumb,.related-posts a')]
    .filter(link => pathOf(link.href) === path).map(link => link.matches('.pc-thumb') ? link : link.querySelector('img'))
    .find(node => { const r = node?.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight; }) : null;
  function name(node, transition) {
    if (!node) return;
    node.style.viewTransitionName = NAME;
    const clear = () => { node.style.viewTransitionName = ''; };
    transition.finished.then(clear, clear);
  }
  addEventListener('pageswap', event => {
    if (!event.viewTransition || still.matches || !event.activation?.entry?.url) return;
    // Leaving a list for an essay, or an essay for a list that shows it.
    name(inList(pathOf(event.activation.entry.url)) || opening(), event.viewTransition);
  });
  addEventListener('pagereveal', event => {
    if (!event.viewTransition || still.matches || !window.navigation?.activation?.from?.url) return;
    name(inList(pathOf(navigation.activation.from.url)) || opening(), event.viewTransition);
  });
})();
