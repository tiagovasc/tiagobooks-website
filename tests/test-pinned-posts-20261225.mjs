// Pinned posts stay at the top of the Blog (Tiago, 25 December 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {load} from 'js-yaml';
import {pinnedFirst} from '../src/lib/post-presentation.mjs';
import {setPinned} from '../public/js/pin-posts.js';
import {validatePublicEntry} from '../production-editor-api.mjs';
const post=(id,pinned)=>({id,data:{pinned}}),meta=t=>load(t.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
test('pinned posts come first and everything else keeps its order',()=>{
  assert.deepEqual(pinnedFirst([post('a'),post('b',true),post('c'),post('d',true)]).map(p=>p.id),['b','d','a','c']);
});
test('pinning changes one metadata line and unpinning restores the file exactly',()=>{
  for(const file of readdirSync('src/content/posts').filter(f=>f.endsWith('.md'))){
    const raw=readFileSync('src/content/posts/'+file,'utf8'),before=setPinned(raw,false);if(!meta(raw).pinned)assert.equal(before,raw,file);
    const on=setPinned(before,true);assert.equal(meta(on).pinned,true,file);assert.equal(setPinned(on,true),on,file);assert.equal(setPinned(on,false),before,file);
    if(!/^(draft|unlisted|protected):\s*true/m.test(raw))validatePublicEntry('posts/'+file,on);
    const {pinned,...rest}=meta(on);assert.deepEqual(rest,meta(before),file);
  }
  assert.equal(setPinned('---\r\ntitle: A\r\n---\r\npinned: text',true),'---\r\npinned: true\r\ntitle: A\r\n---\r\npinned: text');
  assert.throws(()=>setPinned('No metadata',true));
});
test('the editor accepts only yes or no for pinned',()=>{
  const entry=v=>`---\ntitle: A\ndate: 2026-01-01\npinned: ${v}\n---\nText`;
  validatePublicEntry('posts/a.md',entry('true'));validatePublicEntry('posts/a.md',entry('false'));
  assert.throws(()=>validatePublicEntry('posts/a.md',entry('"yes"')));
});
test('the Blog lists pinned posts first, marked, and visitors get no pin button',()=>{
  const html=readFileSync('dist/blog.html','utf8'),cards=[...html.matchAll(/<li class="h-entry post-card[^>]*>/g)].map(m=>m[0]);
  const files=readdirSync('src/content/posts').filter(f=>f.endsWith('.md')),pinned=files.filter(f=>meta(readFileSync('src/content/posts/'+f,'utf8')).pinned).length;
  const marks=cards.map(c=>c.includes('data-pinned'));assert.equal(marks.lastIndexOf(true),marks.filter(Boolean).length-1,'none below an ordinary post');assert.ok(marks.filter(Boolean).length<=pinned);
  assert.equal((html.match(/class="pc-pinned"/g)||[]).length,marks.filter(Boolean).length);assert.ok(!html.includes('pin-button'));
  for(const card of cards)assert.ok(files.includes(card.match(/data-entry="([^"]+)"/)[1]+'.md'));
  assert.ok(!readFileSync('public/date-rail.js','utf8').includes('date-count'),'no post count under the month');assert.match(readFileSync('library/index.html','utf8'),/class="date-count"/,'the Library keeps its count');
  assert.match(readFileSync('public/blog-filter.js','utf8'),/#editAccess:not\(\[hidden\]\)/);
});
