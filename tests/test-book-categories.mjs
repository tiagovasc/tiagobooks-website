// Audited three-tier shelf categories (25 December 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {compactScores,categoriseBooks,publicCategories} from '../library/book-categories.mjs';
import {mergeLibrarySave,projectTbrCatalogue} from '../library/canonical-books.mjs';
import {mergeEditedSnapshot} from '../library/library-edit-merge.mjs';
const taxonomy=JSON.parse(readFileSync('library/book-categories.json','utf8'));
const shelf={audited_category_id:'c002',audit_status:'corrected',category_scores:{c001:60,c002:4}};
const book=(id,extra={})=>({id,title:'Book '+id,author:'A',rating:0,subject:'Ethics',tags:['x'],...extra});

test('the taxonomy has 9 sections, 39 subsections and 199 unique shelves',()=>{
  const c=taxonomy.categories,count=f=>new Set(c.map(f)).size;
  assert.deepEqual([count(x=>x.section),count(x=>x.section+'|'+x.subsection),count(x=>x.category_id),c.length],[9,39,199,199]);
  for(const x of c){assert.match(x.category_id,/^c\d{3}$/);assert.ok(x.section&&x.subsection&&x.shelf);}
});
test('a book keeps the shelves at 10% or more, its top shelf and its audited one',()=>{
  assert.deepEqual(compactScores({c001:55,c003:9.9,c002:4,c004:31.1,c005:0},'c002'),{c001:55,c004:31.1,c002:4});
  assert.deepEqual(compactScores({c001:8,c002:7},'c001'),{c001:8});assert.deepEqual(compactScores({c001:100},'c009'),{c001:100,c009:0});
});
test('categorising adds only the three fields and refuses anything that does not match',()=>{
  const books=[book('1',{_sync_versions:{rating:'v'}}),book('2')],row={book_id:'1',title:'Book 1',...shelf},copy=structuredClone(books);
  const {books:next,changed}=categoriseBooks(books,[row],taxonomy);
  assert.equal(changed,1);assert.deepEqual(books,copy);assert.deepEqual(next[0],{...books[0],...shelf});assert.equal(next[1],books[1]);
  assert.equal(categoriseBooks(next,[row],taxonomy).changed,0,'safe to repeat');
  for(const bad of [{...row,book_id:'9'},{...row,title:'Other'},{...row,audited_category_id:'c999'},{...row,category_scores:{c999:50}},{...row,audit_status:'maybe'}])assert.throws(()=>categoriseBooks(books,[bad],taxonomy));
  assert.throws(()=>categoriseBooks(books,[row,row],taxonomy));
});
test('saving from a page that never loaded the categories does not erase them',()=>{
  const stored=[book('1',shelf)],plain=book('1');
  assert.deepEqual(mergeLibrarySave(stored,[{...plain,rating:4}])[0],{...plain,rating:4,...shelf});
  assert.deepEqual(mergeEditedSnapshot(stored,[plain],[{...plain,rating:5}])[0],{...plain,rating:5,...shelf});
  assert.deepEqual(mergeEditedSnapshot(stored,stored,[{...plain,rating:5}])[0],{...plain,rating:5,...shelf});
});
test('the live addresses stay light: short ID in the lists, scores only on request',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'categories-')),file=path.join(dir,'library.json');
  const hidden=book('3',{...shelf,library_member:false}),tbr=book('4',{...shelf,library_member:false,tbr_ids:['t4'],book_identity_version:'v'});
  writeFileSync(file,JSON.stringify({id:'library',revision:5,books:[book('1',shelf),book('2'),hidden,tbr]}));
  const saved=process.env.LOCAL_LIBRARY_FILE;process.env.LOCAL_LIBRARY_FILE=file;
  const {server}=await import('../server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  try{
    const list=await(await fetch(base+'/books.json')).json();assert.equal(list[0].audited_category_id,'c002');
    for(const f of ['audit_status','category_scores'])assert.ok(!(f in list[0]),f);assert.deepEqual([list[0].subject,list[0].tags],['Ethics',['x']]);
    const r=await fetch(base+'/book-categories.json'),all=await r.json();assert.equal(r.headers.get('x-library-revision'),'5');
    assert.equal(all.categories.length,199);assert.deepEqual(all.books,{1:{category_id:'c002',scores:shelf.category_scores},4:{category_id:'c002',scores:shelf.category_scores}});
    assert.equal((await fetch(base+'/book-categories.json',{headers:{'If-None-Match':r.headers.get('etag')}})).status,304);
    assert.equal(projectTbrCatalogue({books:[{id:'t4',book_id:'4'}]},[tbr]).books[0].audited_category_id,'c002');
    assert.ok(!('3' in publicCategories(taxonomy,[hidden]).books));
  }finally{server.closeAllConnections();await new Promise(r=>server.close(r));if(saved===undefined)delete process.env.LOCAL_LIBRARY_FILE;else process.env.LOCAL_LIBRARY_FILE=saved;rmSync(dir,{recursive:true,force:true});}
});
