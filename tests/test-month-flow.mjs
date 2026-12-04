import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../library/index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const cut=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert.ok(a>=0&&b>a,from);return html.slice(a,b);};
const list=Array.from({length:30},(_,i)=>({date_read:i<1?'2026-12-04':i<9?'2026-11-10':'2026-10-01'}));
function fixture(ui){
  const context={ui,view:{list,rendered:0},content:{},bookColumns:()=>4,groupOf:b=>b.date_read.slice(0,7)};
  vm.createContext(context);
  vm.runInContext(cut('  function bookRowBatch(','  function createBookPager(')+cut('  function pageSize(){','  var pager=')+cut('  function shortDates(){','\n')+cut('  function monthFlow(){','\n'),context);
  return context;
}
test('only Read covers sorted by reading date use the continuous grid',()=>{
  for(const sort of ['dateread','dateread_asc'])assert.equal(fixture({view:'covers',status:'read',sort}).monthFlow(),true);
  for(const ui of [{view:'list',status:'read',sort:'dateread'},{view:'table',status:'read',sort:'dateread'},{view:'covers',status:'all',sort:'dateread'},{view:'covers',status:'read',sort:'title'}])assert.equal(fixture(ui).monthFlow(),false);
});
test('a batch fills four whole rows across month changes; grouped views still break rows',()=>{
  assert.equal(fixture({view:'covers',status:'read',sort:'dateread'}).pageSize(),16);
  assert.equal(fixture({view:'covers',status:'all',sort:'dateread'}).pageSize(),13);
});
test('opening or closing a book leaves the list alone; a changed list address does not',()=>{
  const context={};vm.createContext(context);vm.runInContext(cut('  function detailStep(','\n'),context);
  const step=context.detailStep,read='?status=read';
  assert.equal(step(true,'',read,read),true);
  assert.equal(step(false,'#book/12',read,read),true);
  assert.equal(step(false,'#tbr/a',read,read),true);
  assert.equal(step(false,'',read,read),false);
  assert.equal(step(true,'','?status=all',read),false);
  assert.equal(step(false,'#book/12',read,null),false);
});
test('only the thumbnail, the Open button or assistive activation of the card opens a book',()=>{
  const context={};vm.createContext(context);vm.runInContext(cut('  function opensBook(','\n'),context);
  const card={closest:()=>null},title={closest:()=>null},cover={closest:()=>cover};
  assert.equal(context.opensBook({target:cover,detail:1},card),true);
  assert.equal(context.opensBook({target:title,detail:1},card),false);
  assert.equal(context.opensBook({target:title,detail:0},card),false);
  assert.equal(context.opensBook({target:card,detail:1},card),false);
  assert.equal(context.opensBook({target:card,detail:0},card),true);
});
