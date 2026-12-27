// Fixes from the site audit of 24 December 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {draftSpeakerLabels} from '../scripts/transcript-labels.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const pages=['posts','pages'].flatMap(d=>readdirSync(new URL(`../dist/${d}/`,import.meta.url)).filter(f=>f.endsWith('.html')).map(f=>`dist/${d}/${f}`));

test('every page has its own title, a link picture that exists and a description',()=>{
  for(const file of [...pages,'dist/search.html','dist/library.html','dist/blog.html']){
    const html=read(file);if(file==='dist/blog.html')assert.match(html,/<title>Tiago Faleiro<\/title>/);else assert.match(html,/<title>[^<]+ · Tiago Faleiro<\/title>/,file);
    const image=html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];assert.match(image||'',/^https?:\/\//,file);
    if(image.includes('/uploads/'))assert.ok(existsSync(new URL('../dist'+decodeURIComponent(new URL(image).pathname),import.meta.url)),file+' '+image);
    assert.match(html,/<meta name="description" content="[^"]{20,}"/,file);
  }
});
test('main pages do not share the generic description',()=>{
  const seen=['pages/about','pages/books','pages/talks','pages/interviews','pages/podcast-overview','search','library','blog'].map(p=>read(`dist/${p}.html`).match(/<meta name="description" content="([^"]+)"/)[1]);
  assert.equal(new Set(seen).size,seen.length);
});
test('episodes belong to the Podcast page and other posts to the Blog',()=>{
  const episode=read('dist/posts/podcast-the-orthodox-vision-of-beauty-with-timothy-patitsas.html'),post=read('dist/posts/when-did-humans-invent-morality.html');
  assert.match(episode,/href="\/pages\/podcast-overview" aria-current="page"/);assert.doesNotMatch(episode,/id="sectionTools"|related-posts/);assert.match(episode,/Back to all episodes/);
  assert.match(post,/id="sectionTools"/);assert.match(post,/Back to all posts/);
});
test('reviews and essays offer three related posts, without tags, dates or reading times',()=>{
  const block=read('dist/posts/when-did-humans-invent-morality.html').match(/<nav class="related-posts"[\s\S]*?<\/nav>/)[0];
  assert.equal((block.match(/<a /g)||[]).length,3);assert.doesNotMatch(block,/<time|min read|\?tag=|podcast-|when-did-humans/);
});
test('AI assistants may read the site and training crawlers may not',()=>{
  const robots=read('dist/robots.txt');for(const bot of ['ChatGPT-User','OAI-SearchBot','PerplexityBot','Claude-User'])assert.ok(!robots.includes(bot),bot);
  for(const bot of ['GPTBot','ClaudeBot','CCBot'])assert.ok(robots.includes(`User-agent: ${bot}\nDisallow: /`),bot);
});
test('draft speaker labels never reach a published post',()=>{
  assert.deepEqual(draftSpeakerLabels('**Julian [inferred]:** a\n\n**Hüseyin?:** b\n\n**Unresolved / overlapping speech:** c\n\n**Tiago:** d\n\n**S:** e'),['Julian [inferred]','Hüseyin?','Unresolved / overlapping speech']);
  for(const f of readdirSync(new URL('../src/content/posts/',import.meta.url)))assert.deepEqual(draftSpeakerLabels(read('src/content/posts/'+f)),[],f);
  assert.match(read('scripts/build-local.mjs'),/transcript-labels/);
});
test('the Library view never stores or restores light and dark',()=>{
  const js=read('public/library-revamp.js');assert.match(js,/delete saved\.theme/);assert.match(js,/\{\.\.\.s,theme:undefined\}/);
});
test('the misspelled Patitsas address still arrives',()=>assert.match(read('public/_redirects'),/timothy-patitasas \/posts\/podcast-the-orthodox-vision-of-beauty-with-timothy-patitsas 301/));

test('the Miller correction changes one author and nothing else, once',async()=>{
  const {correctedBooks}=await import('../library/confirmed-book-corrections.mjs');
  const plan=JSON.parse(read('library/author-corrections.json'));
  const before=[{id:'1',title:'Other',author:'Someone'},{id:'547',title:plan.books[0].title,author:'ED.L.MILLER',read_status:'reading',tags:['a']}];
  const {books,changed}=correctedBooks(before,plan.books,plan.version);
  assert.equal(changed,true);assert.equal(books[1].author,'Ed. L. Miller');assert.equal(books[1].read_status,'reading');assert.deepEqual(books[0],before[0]);
  assert.equal(correctedBooks(books,plan.books,plan.version).changed,false);
});
test('the About page shows the portrait, both supervisors and every authored paragraph once',()=>{
  const html=read('dist/pages/about.html'),body=read('src/content/pages/about.md');
  assert.equal((html.match(/class="about-portrait"/g)||[]).length,1);assert.ok(existsSync(new URL('../dist/uploads/tiago-faleiro-portrait.webp',import.meta.url)));
  assert.match(html,/My supervisors are John Vervaeke and Peter Sjöstedt-Hughes, and my research/);assert.equal((html.match(/<h1/g)||[]).length,1);
  const text=html.slice(html.indexOf('class="about-intro"')).replace(/<script[\s\S]*?<\/script>/g,'').replace(/<\/?(em|strong|a)\b[^>]*>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  for(const paragraph of body.split('---').slice(2).join('---').trim().split(/\r?\n\s*\r?\n/)){
    const words=paragraph.replace(/[_*]/g,'').slice(0,40).trim();assert.equal(text.split(words).length,2,words);
  }
});
test('Subscribe sits before About, with a same-tab fallback and one inert signup dialog',()=>{
  for(const file of ['dist/blog.html','dist/pages/about.html','dist/library.html']){
    const html=read(file);
    const nav=html.match(/<nav class="unified-nav"[\s\S]*?<\/nav>/)[0],items=[...nav.matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)];
    assert.deepEqual(items.slice(-2).map(m=>m[2]),['Subscribe','About'],file);
    assert.match(items.at(-2)[1],/href="https:\/\/tiagovf\.substack\.com\/subscribe" target="_self"/);
    const template=html.match(/<template id="subscribe-dialog-template">[\s\S]*?<\/template>/)?.[0];
    assert.match(template??'',/<dialog id="subscribe-dialog" aria-labelledby="subscribe-title">/);
    assert.match(template,/data-embed="https:\/\/tiagovf\.substack\.com\/embed"/);
    assert.doesNotMatch(template,/<iframe\b/);
    assert.doesNotMatch(html.replace(template,''),/https:\/\/tiagovf\.substack\.com\/embed/);
  }
});
