// Tiago's approvals of 24 December 2026, third round: episode video first, search pictures, whole painting, Library panel, quiet glow.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
const read=file=>readFileSync(file,'utf8');
const posts=readdirSync('dist/posts').filter(f=>f.endsWith('.html')).map(f=>[f,read('dist/posts/'+f)]);

test('every episode opens with its one video, and essays keep theirs where the text puts them',()=>{
  const episodes=posts.filter(([,h])=>h.includes('section:Podcast'));assert.ok(episodes.length>=32);
  for(const [f,h] of episodes){
    const body=h.slice(h.indexOf('class="e-content"'));
    assert.match(body.slice(0,900),/^class="e-content"[^>]*>\s*<figure class="media-preview media-embed episode-video"/,f);
    assert.equal((body.match(/youtube-nocookie\.com\/embed\//g)||[]).length,1,f);
    const still=body.match(/--art-thumb:url\(([^)]+)\)/)?.[1];assert.ok(still&&existsSync('public'+still),f);
  }
  for(const [f,h] of posts)if(!h.includes('section:Podcast'))assert.doesNotMatch(h,/episode-video/,f);
});
test('search knows the picture of each post, and the file exists',()=>{
  let n=0;
  for(const [f,h] of posts){const m=h.match(/data-pagefind-meta="thumb\[data-thumb\], crop\[data-crop\]" data-thumb="([^"]+)" data-crop="[\d.]+% [\d.]+%"/);if(m){n++;assert.ok(existsSync('public'+decodeURIComponent(m[1])),f+' '+m[1])}}
  assert.ok(n>=130,String(n));
});
test('the opening painting can be opened whole, and a Library panel uses the cover',()=>{
  assert.match(read('public/js/enhancements.js'),/:is\(\.e-content, \.entry-painting\) img/);
  assert.match(read('library/index.html'),/classList\.toggle\("has-cover",!!b\.cover\)/);
});
test('the glow and the picture zoom answer to the whole post, without widening the page',()=>{
  const css=read('public/unified.css');assert.match(css,/\.post-card:not\(\.post-lead\)::before\{content:"";position:absolute;z-index:-1;inset:-12px 0 -12px -70px;/);
  assert.match(css,/\.post-card:not\(\.post-lead\):hover \.pc-thumb img\{transform:scale/);
});
test('the glow on posts stays faint',()=>{
  const strength=Number(read('public/unified.css').match(/\.post-card:not\(\.post-lead\):hover::before\{opacity:([\d.]+)\}/)[1]);assert.ok(strength<=.3);
});
