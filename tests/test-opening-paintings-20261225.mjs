import {paintingCredit} from '../src/lib/painting-credit.mjs';
// A painting that opened a post ran into the contents list beside it (Tiago, 25 December 2026).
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
  assert.match(css,/\.entry-head-tall:not\(\.beside-contents\) \.entry-painting\{margin-right:-110px\}/);
  assert.equal(css.match(/\.entry-head-tall[^{}]*\{[^}]*margin-right:-/g).length,1,'nothing else reaches into the margin');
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
