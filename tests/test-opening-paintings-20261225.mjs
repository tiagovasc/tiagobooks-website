import {paintingCredit} from '../src/lib/painting-credit.mjs';
// A painting that opened a post ran into the contents list beside it (Tiago, 25 December 2026).
import { TITLE_CARD_CROPS } from '../src/lib/title-card-crops.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {glowFor} from '../src/lib/painting-light.mjs';
const css=readFileSync(new URL('../public/unified.css',import.meta.url),'utf8'),dir=new URL('../dist/posts/',import.meta.url);
test('every post with a contents list keeps its opening painting out of that margin',()=>{
  let beside=0;
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.html'))){
    const html=readFileSync(new URL(file,dir),'utf8'),head=html.match(/class="entry-head entry-head-(?:wide|tall)([^"]*)"/);if(!head)continue;
    // The same rule as the contents list in unified.js: two or more headings outside the notes.
    const body=html.slice(html.indexOf('class="e-content"'),html.indexOf('</article>')).split(/<section[^>]*footnotes|<h2 id="related-posts-title"/)[0],list=(body.match(/<h2[\s>]/g)||[]).length>=2;
    assert.equal(head[1].includes('beside-contents'),list,file);beside+=list;
  }
  assert.ok(beside>0,'some posts have both');
  assert.match(css,/\.entry-head:has\(\.entry-painting\):not\(\.beside-contents\)\{margin-inline:-160px\}/);
  assert.equal(css.match(/entry-(?:head|painting)[^{}]*\{[^}]*margin-(?:inline|right|left):-/g).length,1,'nothing else reaches into the margin');
});
test('a pale painting glows no brighter than its caption can bear',()=>{
  assert.equal(glowFor(.1),.6);for(const light of [.4,.6,.9])assert.ok(glowFor(light)*Math.min(1,light*1.5)<=.31,String(light));
});
test('a painting is credited simply: title by artist (year)',()=>{
  const line=(title,artist,year)=>{const c=paintingCredit({title,artist,year});return [c.title,c.artist,c.year].join('|')};
  assert.equal(line('Sisyphus','Titian','1548–1549'),'Sisyphus|Titian|1548–1549');
  assert.equal(line('The Cosmic Spheres and the Human Being — Liber Divinorum Operum','Associated with Hildegard of Bingen','13th-century manuscript'),'The Cosmic Spheres and the Human Being|Hildegard of Bingen|13th century');
  assert.equal(line('Tiger Family','Unknown artist (Korea, Joseon dynasty (1392–1910))','late 1800s'),'Tiger Family||late 1800s');
  assert.equal(line('Prometheus','Gustave Moreau'),'Prometheus|Gustave Moreau|');
});
test('a page chosen in the phone menu opens under that menu, which then folds away',()=>{
  const js=readFileSync('public/unified.js','utf8'),css=readFileSync('public/unified.css','utf8');
  assert.match(js,/if\(!carryMenu\(e,a\)\)foldMenu\(\)/,'links that cannot carry the menu still fold it');
  assert.match(js,/addEventListener\('pageshow',e=>\{if\(e\.persisted\|\|!arrived\)closeMore\(\)\}\)/,'the page finishing its load does not cut the fold short');
  assert.match(js,/classList\.remove\('mobile-menu-open'\);menuDialog\.close\(\)/,'the bar never misses a frame when the menu closes');
  assert.match(css,/::view-transition-new\(root\)\{animation:page-in/);
  for(const page of ['index','library','pages/about']){
    const html=readFileSync(`dist/${page}.html`,'utf8');
    assert.match(html,/first-frame\.js\?v=[^"]+" defer blocking="render"/,page);
    assert.ok(html.search(/src="\/unified\.js/)<html.indexOf('/js/first-frame.js'),page+' waits for the header script, which runs first');
  }
});
test('the title card holds the title, the review line and the date, and says nothing twice',()=>{
  let cards=0,lifted=0;
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.html'))){
    const html=readFileSync(new URL(file,dir),'utf8');if(!html.includes('class="entry-painting"'))continue;cards++;
    const heading=html.slice(html.indexOf('class="entry-heading"'),html.indexOf('</header>',html.indexOf('class="entry-heading"')));
    assert.match(heading,/<h1 class="entry-title/,file);assert.match(heading,/<time datetime="[^"]+">[A-Z][a-z]{2} \d{1,2}, \d{4}<\/time>/,file);
    const plain=s=>s.replace(/<[^>]+>/g,'').replace(/&nbsp;|\u00a0/g,' ').replace(/&#39;|&#x27;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
    const body=html.slice(html.indexOf('>',html.indexOf('class="e-content"'))+1).trim(),first=body.replace(/<a\b[^>]*heading[^>]*>[\s\S]*?<\/a>|<a\b[^>]*>(?:<[^>]+>)?\s*#[\s\S]*?<\/a>/g,'').match(/^<(p|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/);
    if(/class="e-content"[^>]*data-first-line-in-card/.test(html)){lifted++;assert.equal(plain(heading.match(/class="entry-subtitle"[^>]*>([\s\S]*?)<\/p>/)[1]),plain(first[2]),file+' hides only the line the card shows');assert.ok(!/<a\b/.test(first[2]),file)}
    else assert.ok(!/^a book review of/i.test(plain(first?.[2]||'')),file+' has its review line in the card');
  }
  assert.ok(cards>80&&lifted>55,`${cards} cards, ${lifted} subtitles`);
});
test('every special crop names a real post',()=>{for(const slug of Object.keys(TITLE_CARD_CROPS))assert.ok(readFileSync(`dist/posts/${slug}.html`,'utf8').includes('entry-painting'),slug)});
test('a painting opens smoothly: its title comes with it, a whole one moves alone, and nothing heavy is drawn on the way',()=>{
  const js=readFileSync('public/js/painting-move.js','utf8'),shell=readFileSync('public/unified.js','utf8');
  assert.match(js,/\[large\.title, TITLE\]/,'the title is not hidden behind the moving painting');
  assert.match(js,/whole \? card\.querySelector\('img'\) : card/,'a tall painting is not stretched over its card');
  assert.match(css,/\.painting-whole::view-transition-old\(post-painting\)\{animation:none;opacity:0\}/,'one picture, never two');
  // The frame, the title's shading and the light travel with the card instead of appearing on it (Tiago, 25 December 2026).
  assert.match(js,/for \(const part of \['post-box', TITLE, CREDIT, 'post-glow'\]\)/,'every part keeps its place on the card');
  assert.doesNotMatch(css,/\.painting-moves \.entry-painting::before\{display:none\}|painting-moved/,'the light does not arrive afterwards');
  assert.match(css,/:is\(\.painting-moves:not\(\.painting-back\),\.painting-leaves\) \.entry-painting::before\{view-transition-name:post-glow\}/,'going back to related posts, that page keeps its own light out of the way');
  const layer=part=>Number(css.match(new RegExp(`view-transition-group\\(${part}\\)[^{}]*\\{z-index:(\\d)`))?.[1]);
  assert.deepEqual(['post-glow','post-box','post-painting','post-title','post-credit'].map(layer),[1,2,3,4,4],'light, frame, painting, words: from back to front');
  assert.match(css,/\.painting-moves:not\(\.painting-back\) \.e-content\{animation:arrive \.28s \.16s/,'the text waits for the list to leave');
  assert.match(js,/pointerdown', fetchAhead/);assert.match(shell,/selector_matches:'\.post-card a/);
  assert.match(readFileSync('dist/posts/confessions-by-augustine-a-life-changing-book.html','utf8'),/id="opening-painting"[\s\S]{0,900}?decoding="async"/);
});
test('the light around a card is a small ready-made picture, never a live blur',()=>{
  const rules=[...css.matchAll(/\.entry-painting::before\{([^}]*)\}/g)].map(m=>m[1]);assert.ok(rules.length>=4);
  for(const rule of rules)assert.doesNotMatch(rule,/blur\(/);
  let cards=0;
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.html'))){
    const html=readFileSync(new URL(file,dir),'utf8');if(!html.includes('class="entry-painting"'))continue;cards++;
    for(const size of ['wide','phone']){const light=html.match(new RegExp(`--light-${size}:url\\((data:image/webp;base64,[^)]+)\\)`))?.[1];assert.ok(light&&light.length<6000,`${file} ${size} ${light?.length}`)}
  }
  assert.ok(cards>80);
});
test('a title with a colon shows its second part as a subtitle, the same on the card and in the list',()=>{
  const blog=readFileSync('dist/blog.html','utf8');let split=0;
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.html'))){
    const html=readFileSync(new URL(file,dir),'utf8'),h1=html.match(/<h1 class="entry-title[^>]*>([\s\S]*?)<\/h1>/)[1],text=h1.replace(/<[^>]+>/g,'');
    if(html.includes('Back to all episodes'))continue;
    if(!text.includes(': ')||html.includes('class="entry-subtitle"')){assert.ok(!h1.includes('title-rest'),file);continue}
    const [,main,rest]=h1.match(/^([\s\S]*?)<span class="sr-only">: <\/span><span class="title-rest">([\s\S]*?)<\/span>$/)||[];assert.ok(main&&rest,file);assert.ok(!/<|: /.test(main),file);split++;
    const card=blog.slice(blog.indexOf(`data-entry="${file.slice(0,-5)}"`));assert.equal(card.match(/class="p-name u-url"[^>]*>([^<]*)</)[1],main,file);
    const title=html.match(/<title>([\s\S]*?) · /)[1];assert.equal(title,text,file+' keeps its full title');
  }
  assert.ok(split>=10,String(split));
});
test('the credit stands on the painting, bottom right, above the title\'s shade',()=>{
  const css=readFileSync('public/unified.css','utf8'),rule=css.match(/\n\.entry-painting figcaption\{([^}]+)\}/)[1];
  for(const part of ['grid-area:1/1','z-index:2','align-self:end','justify-self:end'])assert.ok(rule.includes(part),part);
  assert.match(css,/\.entry-head:has\(\.entry-painting\)\{grid-template-rows:minmax\(0,1fr\) auto\}/,'on a phone it has a line of its own');
});
