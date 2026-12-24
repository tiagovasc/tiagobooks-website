// Approved by Tiago on 24 December 2026: enlarged sentences, author card, closing painting, painting glow and movement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {load} from 'js-yaml';
const read=file=>readFileSync(file,'utf8');
const plain=s=>s.replace(/&nbsp;|\u00a0/g,' ').replace(/\s+/g,' ').trim();
const posts=readdirSync('src/content/posts').filter(f=>f.endsWith('.md')).map(f=>{const s=read('src/content/posts/'+f),m=s.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);return {id:f.slice(0,-3),data:load(m[1]),body:m[2]}});
const page=id=>read(`dist/posts/${id}.html`);
test('every enlarged sentence is exactly in its text and appears once, hidden from readers aloud, search and feed',()=>{
  const chosen=posts.filter(p=>p.data.pullQuote);assert.ok(chosen.length>=15);
  for(const p of chosen){
    assert.ok(plain(p.body).includes(plain(p.data.pullQuote)),p.id);
    assert.equal((page(p.id).match(/<aside class="pull-quote" aria-hidden="true" data-pagefind-ignore/g)||[]).length,1,p.id);
  }
  assert.doesNotMatch(read('dist/posts_feed'),/pull-quote/);
});
test('essays and reviews end with the author; episodes and book chapters do not',()=>{
  for(const p of posts){
    if(p.data.draft||p.data.unlisted||p.data.protected)continue;
    const none=p.data.tags.some(t=>t==='Podcast'||t==='In Search of the Infinite');
    assert.equal(page(p.id).includes('class="author-card"'),!none,p.id);
  }
});
test('every page ends with the painting, and its owner link still works',()=>{
  for(const file of ['blog.html','library.html','pages/about.html','search.html','404.html']){
    const html=read('dist/'+file);assert.match(html,/<footer class="site-footer"><img class="footer-art"/,file);
    assert.match(html,/class="footer-subscribe" href="https:\/\/tiagovf\.substack\.com\/subscribe" target="_blank" rel="noopener"/,file);
    assert.match(html,/id="adminAccess" href="\/login">Sign in/,file);
  }
  assert.ok(existsSync('public/uploads/tiago-faleiro-portrait-small.webp'));
});
test('the opening painting can grow out of the list, except for readers who prefer stillness',()=>{
  const html=page('the-ground-we-cannot-grasp');
  assert.match(html,/<link rel="expect" href="#opening-painting" blocking="render"/);assert.match(html,/id="opening-painting"/);assert.match(html,/--art-thumb:url\(/);
  for(const p of posts.filter(p=>p.data.tags.includes('Podcast')))assert.doesNotMatch(page(p.id),/rel="expect"/,p.id);
  assert.match(read('public/js/painting-move.js'),/prefers-reduced-motion/);
});
test('the four sections open with the paintings Tiago chose, and no other page does',()=>{
  for(const [id,painting] of [['podcast-overview','hildegard'],['talks','death-of-socrates'],['books','ancient-of-days'],['interviews','angelus']]){
    const src=read(`dist/pages/${id}.html`).match(/<div class="section-art" aria-hidden="true"><img src="([^"]+)"/)?.[1];
    assert.ok(src?.includes(painting),id);assert.ok(existsSync('public'+src),id);
  }
  for(const file of ['blog.html','pages/about.html','search.html'])assert.doesNotMatch(read('dist/'+file),/class="section-art"/,file);
});
test('on wide screens the paintings stay with the centred content, and the page ending has no caption',()=>{
  const css=read('public/unified.css');
  assert.match(css,/\.section-art\{[^}]*right:max\(0px,50% - 720px\)/);
  assert.match(css,/\.footer-art\{position:absolute;inset:0;width:100%/);
  for(const file of ['dist/index.html','library/index.html']){
    const footer=read(file).match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];
    assert.doesNotMatch(footer,/Bierstadt<|<cite>/,file);
    for(const [,src] of footer.matchAll(/(\/uploads\/artwork\/[^\s",]+)/g))assert.ok(existsSync('public'+src),src);
  }
});
test('on phones a section painting starts at the top of the screen, behind the menu',()=>{
  const css=read('public/unified.css');
  assert.match(css,/\.section-art\{top:0;width:100%;height:calc\(var\(--shell-h,76px\) \+ 240px\)/);
  assert.match(css,/body\.near-top:has\(>\.section-art\) \.shell-backdrop\{opacity:0\}/);
  assert.match(css,/main \.entry-head\{margin-top:118px\}/,'the title overlaps the painting');
});
test('the Library opens with its painting, and its toolbar still rests under the menu',()=>{
  const html=read('dist/library.html'),css=read('public/unified.css');
  for(const [,src] of html.match(/<div class="section-art"[\s\S]*?<\/div>/)[0].matchAll(/(\/uploads\/artwork\/[^\s",]+)/g))assert.ok(existsSync('public'+src),src);
  assert.match(html,/id="libHero" aria-hidden="true"/);
  assert.match(css,/body:has\(>\.lib-hero\) \.notch\.library-tools\{position:sticky\}/);
  // Changing the books must not throw a reader back up to the painting.
  assert.match(html,/window\.scrollTo\(0,keep\?y:booksTop\(y\)\)/);assert.match(read('library/tbr.js'),/libraryBooksTop\?\.\(from\)/);
});
test('in light mode on phones the title is white on its painting, on screen only',()=>{
  const css=read('public/unified.css');
  assert.match(css,/@media screen and \(max-width:760px\)\{\s*:root\[data-theme=light\] \.section-art\{/);
  assert.match(css,/@media screen and \(max-width:760px\) and \(prefers-color-scheme:light\)\{\s*:root:not\(\[data-theme=dark\]\) \.section-art\{/);
});
