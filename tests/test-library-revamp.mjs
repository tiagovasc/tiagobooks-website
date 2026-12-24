import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/library-revamp.js',import.meta.url),'utf8');
const context={window:{}};vm.runInNewContext(source,context);
const {topics,matches}=context.window.LibraryRevamp;
test('filter badges stay numeric across Library and To read optional fields',()=>{
 const count=context.window.LibraryRevamp.activeFilterCount;
 assert.equal(count({}),0);
 assert.equal(count({topic:'all',format:'all',rating:'all',own:'all',source:'all',favorites:true}),1);
 assert.equal(count({source:'online',own:'owned',topic:'philosophy',favorites:true}),4);
 assert.equal(count({subject:'all',enrich:'all',year:'2020'}),1);
});
test('browse topics normalize display-only values and exclude reading and acquisition bookkeeping',()=>{
 const book={tags:['Philosophy','Manga','manga','Unfinished','Not completed','owned_unread','audiobooks','London trip']};
 const before=JSON.stringify(book);
 assert.deepEqual([...new Set(topics(book))],['philosophy','manga']);assert.equal(JSON.stringify(book),before);
});
test('combined topic, format, rating and year filters use the actual book fields',()=>{
 const b={tags:['Philosophy'],format:'Paperback',rating:5,date_read:'2020-02-01'};
 const ui={topic:'philosophy',format:'paperback',rating:'5',year:'2020'};
 assert.equal(matches(b,ui),true);
 for(const patch of [{topic:'history'},{format:'ebook'},{year:'2021'}])assert.equal(matches(b,{...ui,...patch}),false);
 assert.equal(matches({...b,rating:4},ui),false);
});
test('a failed visitor library load keeps a retry path and never suggests adding a book',()=>{
 const html=readFileSync(new URL('../library/index.html',import.meta.url),'utf8');
 const fn=html.slice(html.indexOf('  function showLoadError(){'),html.indexOf('  // Source of truth is the stored library'));
 assert.ok(fn.startsWith('  function showLoadError(){'));
 const elements={empty:{},loadmore:{},retryLoad:{addEventListener(type,fn){this[type]=fn}}};
 const content={removeAttribute(){},setAttribute(){}};let ready=0,retried=0;
 vm.runInNewContext(fn+';showLoadError();',{content,$:id=>elements[id],window:{SiteLayout:{ready(){ready++}}},loadLibrary(){retried++}});
 assert.match(content.innerHTML,/did not load/);assert.doesNotMatch(content.innerHTML,/Add a book|Your library is empty/);
 assert.equal(elements.empty.hidden,true);assert.equal(ready,1);elements.retryLoad.click();assert.equal(retried,1);assert.match(content.innerHTML,/Loading the library/);
});
const {pillsFor,cleared,within}=context.window.LibraryRevamp;
const base={topic:'all',format:'all',rating:'all',own:'all',subject:'all',enrich:'all',show:'all',year:'',favorites:false,pauseFilter:'all'};
test('every section offers only filters that split its books',()=>{
 const books=[{read_status:'read',rating:5,format:'Paperback',tags:['Unfinished']},{read_status:'read',rating:3,format:'Audiobook',favorite:true,tags:[]}];
 const keys=(tab,list,s=base)=>Array.from(pillsFor(tab,s,list),p=>p.key);
 assert.deepEqual(keys('read',books),['favorites','five','audio','unfinished']);
 assert.deepEqual(keys('reading',[{owned:true},{owned:false}]),['owned','notOwned']);
 assert.deepEqual(keys('reading',[{owned:true},{owned:true}]),[]);
 assert.deepEqual(keys('reading',[{owned:true}],{...base,own:'owned'}),['owned'],'an active filter stays visible');
 assert.deepEqual(keys('paused',[{pause_plan:'return'},{pause_plan:'unfinished'}]),['later','shelved']);
 assert.equal(pillsFor('tbr',{...base,source:'online'},[]).find(p=>p.on).key,'online');
});
test('leaving a section clears its filters but keeps the view, sort and cover size',()=>{
 const s={...base,view:'list',sort:'title',size:'large',status:'read',year:'2026',show:'unfinished',favorites:true,topic:'art'};
 assert.deepEqual({...cleared(s)},{...base,view:'list',sort:'title',size:'large',status:'read'});
 assert.equal(cleared(s,true).topic,'art');
});
test('read, unread and unfinished filters use reading status and the visible Unfinished mark',()=>{
 assert.equal(matches({read_status:'unread'},{...base,show:'unread'}),true);assert.equal(matches({read_status:'next'},{...base,show:'unread'}),false);
 assert.equal(matches({read_status:'read',unfinished:true},{...base,show:'unfinished'}),true);assert.equal(matches({read_status:'read',tags:[]},{...base,show:'unfinished'}),false);
});
test('panel choices count only books the row under the tabs still shows',()=>{
 const books=[{read_status:'read',tags:['Art'],favorite:true},{read_status:'unread',tags:[]}];
 assert.equal(within(books,{...base,show:'unread'},'topic').length,1);assert.equal(within(books,{...base,favorites:true},'topic')[0],books[0]);
 assert.equal(within(books,{...base,topic:'art'},'topic').length,2);
});
test('the filter panel stays open to clicks and the menu-closing handler ignores it',()=>{
 const html=readFileSync(new URL('../library/index.html',import.meta.url),'utf8');
 assert.match(html,/closest\("#menuBtn,#filtersBtn,#columnsBtn,#browseSheet"\)/);
 assert.doesNotMatch(source,/librarySummary|More filters/);
});
test('phones keep section filters behind the Filter button and list only chosen ones',()=>{
 const css=readFileSync(new URL('../public/unified.css',import.meta.url),'utf8'),html=readFileSync(new URL('../library/index.html',import.meta.url),'utf8');
 const phone=css.split('@media(max-width:760px)').find(block=>block.includes('.tab-pills button[aria-pressed=false]'))||'';
 assert.match(phone,/\.tab-pills button\[aria-pressed=false\]\{display:none\}/);assert.match(phone,/\.filter-word\{display:inline/);
 assert.match(html,/id="filtersBtn"[^]*?<span class="filter-word">Filter<\/span>/);assert.match(source,/section\('Show',quick\(s,books,tab\)\)/);
});
