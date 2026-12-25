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
  assert.match(css,/\.entry-head-tall\.beside-contents\{margin-right:0\}/);
  assert.ok(css.indexOf('.entry-head-tall.beside-contents{margin-right:0}')>css.indexOf('.entry-head-tall{margin-right:-110px}'));
});
test('a pale painting glows no brighter than its caption can bear',()=>{
  assert.equal(glowFor(.1),.6);for(const light of [.4,.6,.9])assert.ok(glowFor(light)*Math.min(1,light*1.5)<=.31,String(light));
});
