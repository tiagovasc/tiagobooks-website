// Tiago's review of 13 December 2026: post footers, contents list, image heights, Library counts and the phone menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const script=read('public/unified.js'),css=read('public/unified.css');

test('posts end without neighbouring-post cards or a repeat of the tag, date and reading time',()=>{
  for(const file of readdirSync(new URL('../dist/posts/',import.meta.url)).filter(f=>f.endsWith('.html'))){
    const html=read('dist/posts/'+file),footer=html.match(/<div class="entry-footer"[\s\S]*?<\/article>/)?.[0];
    if(!footer)continue;
    assert.doesNotMatch(footer,/<time|min read|post-neighbors|blog\?tag=/,file);assert.match(footer,/href="\/pages\/podcast-overview" aria-current/.test(html)?/Back to all episodes/:/Back to all posts/,file);
  }
});
test('every local article image carries the ratio its height limit needs',()=>{
  const html=read('dist/posts/mercy-judgment-and-the-refusal-of-form-what-the-criticism-of-bryan-johnson-reveals-about-psychedelic-culture.html');
  assert.match(html,/<img[^>]+image_141634\.webp[^>]+style="--ratio:0\.5360"|<img[^>]+style="--ratio:0\.5360"[^>]+image_141634\.webp/);
  assert.match(css,/calc\(var\(--tallest\)\*var\(--ratio\)\)/);
});
test('the contents list has no visible label, anchor marks or scroll bar',()=>{
  assert.doesNotMatch(script,/textContent='On this page'/);assert.match(script,/querySelectorAll\('\.anchor'\)/);
  assert.match(css,/\.article-contents::-webkit-scrollbar\{display:none\}/);
});
test('Library sections always hold room for their count',()=>{
  assert.match(read('library/index.html'),/class="n is-held" aria-hidden="true"/);assert.match(css,/\.n\.is-held\{visibility:hidden\}/);
  assert.doesNotMatch(css,/#statusSeg button\[aria-pressed=true\]\{font-weight/);
});
test('the phone menu lists pages first and the icon controls last, without a heading',()=>{
  const markup=script.match(/menuDialog\.innerHTML='([^']+)'/)[1];
  assert.ok(markup.indexOf('mobile-menu-links')<markup.indexOf('mobile-menu-utilities'));assert.doesNotMatch(markup,/<h2|Explore/);
  assert.doesNotMatch(script,/mobile-action-label/);
});
test('no published post shows a stray italic or bold mark',()=>{
  for(const file of readdirSync(new URL('../dist/posts/',import.meta.url)).filter(f=>f.endsWith('.html'))){
    const html=read('dist/posts/'+file),body=html.slice(html.indexOf('<article'),html.indexOf('</article>')).replace(/<(script|style|code|pre)[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,'').replaceAll('[__]','').replace(/https?:\S+/g,'');
    assert.doesNotMatch(body,/\*\*|(?:^|[\s;(“‘.])_+[^\s_]|[^\s_]_+(?:[\s&.,]|$)/m,file);
  }
});
test('series chapters name their volume, and no post picture is over 1 MB',()=>{
  const dir=new URL('../src/content/posts/',import.meta.url);
  for(const file of readdirSync(dir)){
    const text=read('src/content/posts/'+file),place=file.match(/^in-search-of-the-infinite.*volume-(\d)-chapter-(\d)/);
    if(place)assert.ok(text.includes(`Volume ${place[1]}, Chapter ${place[2]}"`),file);
    for(const [,name] of text.matchAll(/!\[[^\]]*\]\(\/uploads\/([^)\s]+)/g))assert.ok(statSync(new URL('../public/uploads/'+decodeURIComponent(name),import.meta.url)).size<=1e6,file+' '+name);
  }
});
test('Library chips keep their place: the total follows the last chip',()=>{
  const revamp=read('public/library-revamp.js');assert.match(revamp,/<\/button>`\)\.join\(''\)\+\(single\?`<span class="pill-count">/);
  assert.match(revamp,/<div class="browse-scroll">[\s\S]*<\/details><\/div><div class="browse-actions">/);assert.doesNotMatch(css,/\.browse-actions\{[^}]*sticky/);
});
test('on phones the heart is a small mark that never takes a tap',()=>{
  const phone=css.slice(css.indexOf('Phones are for readers'));
  assert.match(phone,/\.favorite\{width:20px;height:20px;[^}]*pointer-events:none\}/);assert.match(phone,/\.favorite:not\(\.is-favorite\)\{display:none\}/);
});
test('blog cards start the title level with the picture and keep one date beside the reading time',()=>{
  assert.match(css,/\.post-card \.pc-title\{margin-top:0;text-box:trim-start cap alphabetic\}/);
  const card=read('dist/blog.html').match(/<li class="h-entry post-card"[\s\S]*?<\/li>/)[0];
  assert.equal(card.match(/<time/g).length,1);assert.match(card,/pc-reading"><time/);
});
test('talks, podcast and interviews put the title before the picture wherever they stack in one column',()=>{
  const start=css.indexOf('/* Talks, Podcast and Interviews in one column'),block=css.slice(start,css.indexOf('/* Phones are for readers'));
  assert.ok(start>0);assert.match(block,/^[^\n]*\n@media\(max-width:1100px\)\{/);assert.equal(block.match(/@media/g).length,1);
  const order=name=>Number(block.match(new RegExp(`${name}\\{order:(\\d)`))[1]);
  assert.deepEqual(['h2','\\.ep-guest','\\.media-meta','\\.ep-thumb','\\.ep-desc','\\.ep-actions'].map(order),[1,2,3,4,5,6]);
});
test('the first picture on talks, podcast and interviews loads at once and the rest wait',()=>{
  for(const page of ['talks','podcast-overview','interviews']){
    const pictures=[...read(`dist/pages/${page}.html`).matchAll(/<div class="ep-video">[\s\S]*?<img ([^>]*)>|<a class="ep-thumb"[\s\S]*?<img ([^>]*)>/g)].map(m=>m[1]||m[2]);
    assert.ok(pictures.length>1,page);assert.match(pictures[0],/loading="eager" fetchpriority="high"/,page);
    for(const later of pictures.slice(1)){assert.match(later,/loading="lazy"/,page);assert.doesNotMatch(later,/fetchpriority/,page)}
  }
});
