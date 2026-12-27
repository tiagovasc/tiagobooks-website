const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(body)=>`<svg viewBox="0 0 20 20" aria-hidden="true">${body}</svg>`;
export function renderSiteHeader(site, path='/'){
  const current=(href)=>href==='/'||href==='/blog'?path==='/'||/^\/(blog|posts|tag)(\/|$)/.test(path):href===path;
  const nav=site.nav.filter(n=>!n.href.startsWith('/tag/'));
  const link=n=>`<a href="${esc(n.href)}"${current(n.href)?' aria-current="page"':''}${n.sameTab?' target="_self"':/^https:/.test(n.href)?' target="_blank" rel="noopener"':''}>${esc(n.label)}</a>`;
  const selected=nav.find(n=>current(n.href));
  const navigation=`<div class="nav-more"><button type="button" class="nav-more-toggle${selected?' is-current':''}" aria-label="Open website menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="navExtra">${icon('<path d="M3 5h14M3 10h14M3 15h14"/>')}</button><ul class="nav-extra" id="navExtra">${nav.map(n=>`<li>${link(n)}</li>`).join('')}</ul></div>`;
  // 4 Nov 2026: GitHub points to this website's repository (was the old book-library repo).
  // 4 Nov 2026: plain-name brand (no mark), quiet icon actions, GitHub moved here from the library toolbar.
  const github='<svg viewBox="0 0 16 16" aria-hidden="true" class="fill-icon"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
  return `<div class="shell-backdrop" aria-hidden="true"></div><header class="site-shell" id="siteShell"><div class="shell-top"><a class="shell-brand" href="/">${esc(site.author||'Tiago Faleiro')}</a><nav class="unified-nav" aria-label="Main">${navigation}</nav><div class="shell-actions"><a class="shell-action" href="/search" aria-label="Search the website" title="Search">${icon('<circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/>')}</a><button class="shell-action" id="appearanceBtn" type="button" aria-label="Switch appearance" title="Switch appearance">${icon('<circle cx="10" cy="10" r="4"/><path d="M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6L5 5m10 10 1.4 1.4M3.6 16.4L5 15m10-10 1.4-1.4"/>').replace('<svg ', '<svg class="theme-sun" ')}${icon('<path d="M17 12.5A7.5 7.5 0 0 1 7.5 3a7.5 7.5 0 1 0 9.5 9.5Z"/>').replace('<svg ', '<svg class="theme-moon" ')}</button><a class="shell-action" id="editAccess" hidden href="/editor" aria-label="Edit writing" title="Edit writing">${icon('<path d="M13.5 3.5l3 3L7 16H4v-3z"/>')}</a></div></div></header>`;
}

// Resolve owner controls before sending HTML, never after an asynchronous session fetch.
export function personalizeSiteHeader(html, canEdit){
  if(!canEdit)return html;
  return html.replace(/(<a\b[^>]*\bid="editAccess") hidden(?:="")?(?=[\s>])/, '$1')
    .replace(/(<a\b[^>]*\bid="adminAccess")([^>]*>)/, (_,start,attrs)=>start+attrs
      .replace('href="/login"','href="/logout"').replaceAll('Admin login','Sign out of admin')).replace(/(id="adminAccess"[^>]*>)Sign in/, '$1Sign out');
}

export function renderSiteFooter(){
  // Every page ends with a painting that rises out of the page (24 Dec 2026).
  const art='/uploads/artwork/albert-bierstadt-sunset-in-the-yosemite-valley';
  return `<footer class="site-footer"><img class="footer-art" src="${art}-1440.webp" srcset="${art}-1440.webp 1440w, ${art}.webp 2560w" sizes="(max-width:760px) 760px, 100vw" alt="" loading="lazy" decoding="async"><div class="footer-in"><p class="footer-name">Tiago Faleiro</p><p class="footer-line">New essays, by email.</p><a class="footer-subscribe" href="https://tiagovf.substack.com/subscribe" target="_self">Subscribe</a><div class="footer-links"><a href="/posts_feed">RSS</a><a href="https://www.youtube.com/@AnagogePodcast">YouTube</a><a href="https://open.spotify.com/show/4ifa95kknLrUQblYTUMQ7T">Spotify</a><a href="https://podcasts.apple.com/us/podcast/anagoge-podcast/id1512482918">Apple Podcasts</a><a id="adminAccess" href="/login">Sign in</a></div></div></footer><template id="subscribe-dialog-template"><dialog id="subscribe-dialog" aria-labelledby="subscribe-title"><header class="subscribe-dialog-heading"><h2 id="subscribe-title" tabindex="-1" autofocus>New essays, by email.</h2><form method="dialog"><button aria-label="Close subscription form">×</button></form></header><div class="subscribe-dialog-form"><iframe src="https://tiagovf.substack.com/embed" title="Subscribe to Tiago Faleiro on Substack" width="420" height="320"></iframe></div></dialog></template>`;
}
