// Progressive enhancements, also applied after a protected entry is unlocked.
(() => {
  // Pictures in the text, and the painting that opens a post.
  const ZOOMABLE = ':is(.e-content, .entry-painting) img';
  function enhance() {
    document.querySelectorAll(ZOOMABLE + ':not(a img)').forEach(img => {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-haspopup', 'dialog');
      img.setAttribute('aria-label', img.alt ? `Enlarge image: ${img.alt}` : 'Enlarge image');
    });
    if (document.documentElement.hasAttribute('data-newtab')) {
      document.querySelectorAll('a[href^="http"]').forEach(a => {
        if (a.hostname.replace(/^www\./,'') !== location.hostname.replace(/^www\./,'')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      });
    }
    document.querySelectorAll('.e-content pre:not([data-copy-ready])').forEach(pre => {
      pre.dataset.copyReady = '';
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'copy-btn'; button.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy code');
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText((pre.querySelector('code') || pre).textContent);
          button.textContent = 'Copied';
        } catch { button.textContent = 'Could not copy'; }
        setTimeout(() => { button.textContent = 'Copy'; }, 1800);
      });
      pre.appendChild(button);
    });
  }
  function zoom(img) {
    if (document.querySelector('.zoom-dialog')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'zoom-dialog'; dialog.setAttribute('aria-label', 'Enlarged image');
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'zoom-close'; close.textContent = 'Close';
    close.setAttribute('aria-label', 'Close enlarged image');
    const large = document.createElement('img');
    large.src = img.currentSrc || img.src; large.alt = img.alt;
    dialog.append(close, large);
    const credit = img.closest('figure')?.querySelector('figcaption');
    if (credit && !credit.querySelector('a')) { const line = document.createElement('p'); line.className = 'zoom-credit'; line.append(...[...credit.childNodes].map(n => n.cloneNode(true))); dialog.append(line); }
    dialog.style.setProperty('--zoom-art', `url(${JSON.stringify(large.src)})`);
    document.body.append(dialog);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    // Tidy up at once instead of waiting for the browser's close event, which can come late or not at all.
    let lifted = null;
    const finish = () => {
      if (!dialog.isConnected) return;
      if (dialog.open) dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      dialog.remove(); img.focus({preventScroll: true});
    };
    // With movement on, the painting returns to its place in the page first (feel.js).
    const leave = () => { if (lifted && dialog.open) lifted.close(finish); else finish(); };
    dialog.addEventListener('close', finish);
    dialog.addEventListener('cancel', event => { event.preventDefault(); leave(); });
    dialog.showModal(); close.focus({preventScroll: true});
    lifted = window.siteFeel?.painting(dialog, img, large) || null;
    dialog.addEventListener('click', leave);
  }
  document.addEventListener('click', event => {
    const img = event.target.closest?.(ZOOMABLE);
    if (img && !img.closest('a')) zoom(img);
  });
  document.addEventListener('keydown', event => {
    if (!['Enter', ' '].includes(event.key)) return;
    const img = event.target.closest?.(ZOOMABLE);
    if (img && !img.closest('a')) { event.preventDefault(); zoom(img); }
  });
  document.addEventListener('site:content', enhance);
  enhance();
})();
