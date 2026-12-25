// Pinning, for the signed-in owner only: a small button on each card of the Blog. It adds or removes
// `pinned: true` in the post's metadata and publishes it, exactly as the editor would.
export function setPinned(text, on) {
  const parts = text.match(/^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$)[\s\S]*)$/);
  if (!parts) throw Error('This post has no metadata block.');
  const line = parts[1].endsWith('\r\n') ? '\r\n' : '\n';
  const kept = parts[2].split(/\r?\n/).filter(row => !/^pinned\s*:/.test(row)).join(line);
  return parts[1] + (on ? 'pinned: true' + line : '') + kept + parts[3];
}
export const PIN = '<svg class="pin-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-.8 6.2 3.3 3.3V15h-11v-2.5l3.3-3.3zM12 15v6"/></svg>';
async function call(url, options) {
  const reply = await fetch(url, options), data = await reply.json().catch(() => ({}));
  if (!reply.ok) throw Error(reply.status === 401 ? 'Sign in again to pin posts.' : data.error || 'The post could not be saved.');
  return data;
}
export function addPins(cards) {
  const say = document.createElement('p'); say.className = 'sr-only'; say.setAttribute('role', 'status'); document.body.append(say);
  for (const card of cards) {
    let pinned = 'pinned' in card.dataset, busy = false;
    const title = card.querySelector('.pc-title').textContent.trim(), button = document.createElement('button'); button.type = 'button'; button.className = 'pin-button';
    const show = (text, note) => { button.innerHTML = PIN + '<span></span>'; button.lastChild.textContent = text; button.title = note || text; button.setAttribute('aria-label', text + ': ' + title); };
    show(pinned ? 'Unpin' : 'Pin'); card.querySelector('.pc-meta').append(button);
    button.addEventListener('click', async () => {
      if (busy) return; busy = true; button.classList.add('is-busy'); show(pinned ? 'Unpinning…' : 'Pinning…');
      try {
        const file = 'posts/' + card.dataset.entry + '.md', post = await call('/api/editor?file=' + encodeURIComponent(file));
        await call('/api/editor', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ file, revision: post.revision, text: setPinned(post.text, !pinned) }) });
        pinned = !pinned; const note = (pinned ? 'Pinned' : 'Unpinned') + '. The blog updates in a few minutes.';
        show(pinned ? 'Pinned, updating soon' : 'Unpinned, updating soon', note); say.textContent = note;
        setTimeout(() => show(pinned ? 'Unpin' : 'Pin'), 6000);
      } catch (error) { show('Not saved. Try again', error.message); say.textContent = error.message; }
      busy = false; button.classList.remove('is-busy');
    });
  }
}
