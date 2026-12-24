/* Presentation and address state only. Canonical records and the save queue are never written here. */
window.LibraryRevamp = (() => {
  const $=id=>document.getElementById(id);
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const topic=t=>String(t).trim().toLocaleLowerCase();
  const topics=b=>(b.tags||[]).map(topic).filter(t=>t&&!/^(unfinished|not completed|owned.unread|audiobooks?|read|reading|unread|owned|to.read|next|paused|favou?rites?)$/.test(t)&&!/(trip|bookshop|goodreads|instagram|edinburgh|london|purchase)/.test(t));
  const activeFilterCount=s=>['topic','format','rating','own','source','subject','enrich','show'].filter(k=>s[k]&&s[k]!=='all').length+['favorites','year','city','shop'].filter(k=>!!s[k]).length;
  const unfinished=b=>b.unfinished===true||(b.tags||[]).some(t=>topic(t)==='unfinished');
  // Choices the row under the tabs can make, and the remaining ones that live in the Filters panel.
  const rowOff={favorites:false,rating:'all',year:'',format:'all',own:'all',show:'all',pauseFilter:'all'},panelOff={topic:'all',subject:'all',enrich:'all'};
  const cleared=(u,rowOnly)=>({...u,...rowOff,...(rowOnly?{}:panelOff)});
  const thisYear=String(new Date().getFullYear());
  const PILLS={
    year:{label:thisYear,set:{year:thisYear},has:b=>String(b.date_read||'').startsWith(thisYear)},
    favorites:{label:'Favourites',set:{favorites:true},has:b=>!!b.favorite},
    five:{label:'Five stars',set:{rating:'5'},has:b=>Number(b.rating)===5},
    audio:{label:'Audiobooks',set:{format:'audiobook'},has:b=>topic(b.format)==='audiobook'},
    unfinished:{label:'Unfinished',set:{show:'unfinished'},has:unfinished},
    read:{label:'Read',set:{show:'read'},has:b=>b.read_status==='read'},
    unread:{label:'Unread',set:{show:'unread'},has:b=>b.read_status==='unread'},
    owned:{label:'Owned',set:{own:'owned'},has:b=>!!b.owned},
    notOwned:{label:'Not owned',set:{own:'not'},has:b=>!b.owned},
    later:{label:'For later',set:{pauseFilter:'return'},has:b=>b.pause_plan==='return'},
    shelved:{label:'Shelved',set:{pauseFilter:'unfinished'},has:b=>b.pause_plan==='unfinished'},
    bookshops:{label:'Book shops',set:{source:'bookshops'}},online:{label:'Online',set:{source:'online'}},instagram:{label:'Instagram',set:{source:'instagram'}},
    tbrOwned:{label:'Already owned',set:{own:'owned'},count:'owned'}
  };
  const TABS={read:['year','favorites','five','audio','unfinished'],reading:['owned','notOwned'],next:['owned','notOwned'],paused:['later','shelved'],all:['read','unread','favorites'],unread:['favorites'],tbr:['bookshops','online','instagram','favorites','tbrOwned']};
  const isOn=(pill,s)=>Object.entries(pill.set).every(([k,v])=>s[k]===v);
  // A filter that matches nothing, or every book, tells the reader nothing and is left out.
  function pillsFor(tab,s,books){return (TABS[tab]||[]).map(k=>({key:k,...PILLS[k],on:isOn(PILLS[k],s)})).filter(p=>{if(p.on||!p.has||!books.length)return true;const n=books.filter(p.has).length;return n>0&&n<books.length;});}
  const keys=['status','view','sort','fav','topic','format','rating','size','own','subject','enrich','pause','q','year','show'];
  let api,restoring=true,started=false,sheetPushed=false,returnFocus=null,reviews={},pendingAddress=null;
  const defaults={status:'all',view:'covers',sort:'dateread',favorites:false,topic:'all',format:'all',rating:'all',size:'compact',own:'all',subject:'all',enrich:'all',pauseFilter:'all',year:'',show:'all'};
  const tbr=()=>document.body.classList.contains('tbr-mode');
  const data=()=>tbr()&&window.TBRBrowse?window.TBRBrowse.state():api.ui;
  function matches(b,u){return (u.topic==='all'||topics(b).includes(u.topic))&&(u.format==='all'||topic(b.format)===u.format)&&(u.rating!=='5'||Number(b.rating)===5)&&(!u.year||String(b.date_read||'').startsWith(u.year))&&(!u.show||u.show==='all'||(u.show==='unfinished'?unfinished(b):b.read_status===u.show));}
  function read(){
    const p=new URLSearchParams(location.search),explicit=keys.some(k=>p.has(k))||p.has('collection');
    let saved={};try{saved=JSON.parse(localStorage.getItem('library-browse-v2')||'{}')||{}}catch{}
    // Light or dark belongs to the whole site (tiago-books-ui-v1); a copy saved with the Library view must not override it.
    delete saved.theme;
    if(explicit)Object.assign(api.ui,defaults);else Object.assign(api.ui,saved);
    const u=api.ui;
    const enums={status:['all','read','reading','next','unread','paused'],view:['covers','list','table'],sort:['dateread','dateread_asc','acquired','acquired_asc','title','author','year','year_asc','rating','subject'],size:['compact','large'],own:['all','owned','not'],enrich:['all','yes','review','no'],pause:['all','return','unfinished'],rating:['all','5'],show:['all','read','unread','unfinished']};
    for(const [k,allowed] of Object.entries(enums))if(p.has(k)&&allowed.includes(p.get(k)))u[k==='pause'?'pauseFilter':k]=p.get(k);
    for(const k of ['topic','format','subject'])if(p.has(k))u[k]=p.get(k);
    if(p.has('fav'))u.favorites=p.get('fav')==='1';
    if(p.has('year'))u.year=/^\d{4}$/.test(p.get('year'))?p.get('year'):'';
    $('search').value=p.get('q')||'';window.FAVORITES_ONLY=u.favorites;
    $('sort').value=u.sort;api.syncView();
    document.documentElement.dataset.coverSize=u.size;
  }
  function write(){
    if(restoring||!started||tbr()||(!window.TBR_READY&&['tbr','toread'].includes(new URLSearchParams(location.search).get('collection'))))return;
    const u=new URL(location.href),s=api.ui;
    keys.forEach(k=>u.searchParams.delete(k));
    const values={status:s.status,view:s.view,sort:s.sort,fav:s.favorites?'1':'',topic:s.topic,format:s.format,rating:s.rating,size:s.size,own:s.own,subject:s.subject,enrich:s.enrich,pause:s.pauseFilter,q:$('search').value.trim(),year:s.year,show:s.show};
    // Include the three defaults: a shared address must override another browser's saved choices.
    for(const [k,v] of Object.entries(values))if(v&&(!['all','compact'].includes(v)||['status','view','sort'].includes(k)))u.searchParams.set(k,v);
    if(u.href!==location.href)history[$('browseSheet')?.open?'replaceState':'pushState'](history.state,'',u);
    try{localStorage.setItem('library-browse-v2',JSON.stringify({...s,theme:undefined}))}catch{}
  }
  function change(patch){
    if(tbr()&&window.TBRBrowse){window.TBRBrowse.set(patch);return refresh();}
    Object.assign(api.ui,patch);window.FAVORITES_ONLY=api.ui.favorites;api.syncView();api.buildFilters();api.render();refresh();
  }
  function reset(){
    if(tbr()&&window.TBRBrowse){window.TBRBrowse.clear();return refresh();}
    Object.assign(api.ui,cleared(api.ui));$('search').value='';window.FAVORITES_ONLY=false;api.buildFilters();api.render();
  }
  const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICONS={
    paperback:icon('<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM9 3v18"/>'),
    hardcover:icon('<path d="M5 19V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12M9 7h6"/>'),
    audiobook:icon('<path d="M4 17v-4a8 8 0 0 1 16 0v4M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/>'),
    ebook:icon('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7h6M9 10h6M11 18h2"/>'),
    star:icon('<path d="m12 4 2.5 5.1 5.5.8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.8z"/>'),
    compact:icon('<path d="M4 4h4v6H4zM10 4h4v6h-4zM16 4h4v6h-4zM4 14h4v6H4zM10 14h4v6h-4zM16 14h4v6h-4z"/>'),
    large:icon('<path d="M4 4h7v16H4zM13 4h7v16h-7z"/>')
  };
  const title=v=>v[0].toUpperCase()+v.slice(1),num=n=>n.toLocaleString('en-GB');
  let allTopics=false;
  function tally(books,kind){const counts=new Map();for(const b of books)for(const v of kind==='topic'?new Set(topics(b)):[topic(b.format)].filter(Boolean))counts.set(v,(counts.get(v)||0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
  const option=(key,value,label,on,art='',n)=>`<button type="button" class="opt" data-set="${key}" data-value="${escape(value)}" aria-pressed="${on}">${art}<span>${escape(label)}</span>${n===undefined?'':`<span class="n">${num(n)}</span>`}</button>`;
  const section=(name,body)=>body?`<section class="browse-section"><h3>${name}</h3><div class="opts" role="group" aria-label="${name}">${body}</div></section>`:'';
  const picker=(key,label,none,values,value)=>`<label class="field"><span>${label}</span><select data-pick="${key}"><option value="">${none}</option>${values.map(v=>`<option value="${escape(v)}"${v===value?' selected':''}>${escape(v)}</option>`).join('')}</select></label>`;
  // View, sort and favourites have their own toolbar buttons and the row under the tabs covers the rest, so the panel holds only what neither offers.
  const within=(books,s,skip)=>{const f={...s,[skip]:'all'},on=Object.values(PILLS).filter(p=>p.has&&!(skip in p.set)&&isOn(p,s));return books.filter(b=>matches(b,f)&&on.every(p=>p.has(b)));};
  // Phones keep the section's own filters in the panel, behind one Filter button; wider screens list them under the tabs.
  const phone=()=>matchMedia('(max-width:760px)').matches;
  function quick(s,books,tab){
    if(!phone())return '';
    const list=pillsFor(tab,s,tbr()?[]:books).filter(p=>p.key!=='audio');
    if(!list.some(p=>p.key==='favorites')&&(s.favorites||books.some(PILLS.favorites.has)))list.push({key:'favorites',...PILLS.favorites,on:!!s.favorites});
    const counts=tbr()&&books.length?window.TBRBrowse.filterCounts():null,mine=tbr()?[]:api.tabBooks();
    return list.map(p=>`<button type="button" class="opt" data-pill="${p.key}" aria-pressed="${p.on}"><span>${escape(p.label)}</span><span class="n">${counts?num(counts[p.count||p.key]):p.has&&!tbr()?num(mine.filter(p.has).length):''}</span></button>`).join('');
  }
  function panel(s,books,tab){
    const formats=tally(within(books,s,'format'),'format').filter(([v,n])=>v===s.format||n*100>=books.length),few=phone()?5:8,subjects=tally(within(books,s,'topic'),'topic'),keep=(list,v)=>v&&v!=='all'&&!list.some(x=>x[0]===v)?[...list,[v,0]]:list;
    const shown=allTopics?subjects:subjects.slice(0,few),chosen=subjects.find(x=>x[0]===s.topic);
    const topicList=keep(chosen&&!shown.includes(chosen)?[...shown,chosen]:shown,s.topic);
    const places=tbr()?window.TBRBrowse?.places?.():null;
    return section('Show',quick(s,books,tab))+section('Format',formats.length>1||s.format!=='all'?keep(formats,s.format).map(([v,n])=>option('format',v,title(v),s.format===v,ICONS[v]||ICONS.paperback,n)).join(''):'')
      +section('Topic',topicList.map(([v,n])=>option('topic',v,title(v),s.topic===v,'',n)).join('')+(subjects.length>few?`<button type="button" class="opt opt-more" data-more aria-expanded="${allTopics}">${allTopics?'Fewer topics':`All ${subjects.length} topics`}</button>`:''))
      +section('Rating',TABS[tab]?.includes('five')||!(s.rating==='5'||books.some(b=>Number(b.rating)===5))?'':option('rating','5','Five stars',s.rating==='5',ICONS.star))
      +section('Place',places?picker('city','City','All cities',places.cities,s.city)+picker('shop','Book shop','All book shops',places.shops,s.shop):'')
      +section('Cover size',s.view==='covers'?option('size','compact','Small',s.size!=='large',ICONS.compact)+option('size','large','Large',s.size==='large',ICONS.large):'');
  }
  // Replace a group of buttons without losing the reader's place in it.
  function swap(el,html){
    if(el.innerHTML===html)return;
    const f=el.contains(document.activeElement)?document.activeElement:null,key=f&&['data-pill','data-set','data-value','data-pick','data-browse-clear','data-more'].filter(a=>f.hasAttribute(a)).map(a=>`[${a}="${CSS.escape(f.getAttribute(a))}"]`).join('');
    el.innerHTML=html;if(f)((key&&el.querySelector(key))||el.querySelector('button,select'))?.focus({preventScroll:true});
  }
  function tabRow(s,tab,books,count){
    // Tapping the chosen chip again returns to every book, so the row needs no "All". Only a lone choice shows a total, after the last chip so no chip moves.
    const pills=pillsFor(tab,s,tbr()?[]:books),single=pills.filter(p=>p.on).length===1&&(tbr()?books.length:api.books().length)>0;
    // Anything else that narrows the list shows here too, so a chosen filter never moves the books.
    const covered=k=>pills.some(p=>p.on&&k in p.set),names={rating:'Five stars',favorites:'Favourites',own:s.own==='owned'?'Owned':'Not owned',show:title(s.show||'all'),source:PILLS[s.source]?.label,pauseFilter:s.pauseFilter==='return'?'For later':'Shelved'};
    const extra=['topic','format','rating','year','favorites','own','show','source','pauseFilter','city','shop'].filter(k=>s[k]&&s[k]!=='all'&&!covered(k)&&!(k==='pauseFilter'&&tab!=='paused'));
    swap($('tabPills'),pills.map(p=>`<button type="button" data-pill="${p.key}" aria-pressed="${p.on}">${escape(p.label)}</button>`).join('')+(single?`<span class="pill-count">${num(count)}<span class="pill-word"> ${count===1?'book':'books'}</span></span>`:''));
    swap($('browseChips'),extra.map(k=>{const name=names[k]||title(String(s[k]));return `<button type="button" data-browse-clear="${k}" aria-label="Remove filter: ${escape(name)}">${escape(name)} <span aria-hidden="true">×</span></button>`;}).join(''));
    $('browseChips').hidden=!extra.length;
    return extra.length+['subject','enrich'].filter(k=>!tbr()&&s[k]&&s[k]!=='all').length;
  }
  function choose(key){
    const p=PILLS[key],s=data(),off=tbr()?{source:'all',own:'all',favorites:false,rating:'all',format:'all'}:rowOff;
    change({...off,...(p&&!isOn(p,s)?p.set:{})});
  }
  function refresh(){
    if(!api)return;
    const s=data(),tab=tbr()?'tbr':api.ui.status,books=tbr()?window.TBRBrowse?.books()||[]:api.books().filter(api.inTab);
    document.documentElement.dataset.coverSize=s.size||api.ui.size||'compact';
    const count=tbr()?window.TBRBrowse?.count()||0:api.count(),fc=tabRow(s,tab,books,count);
    $('filterCount').textContent=fc;$('filterCount').hidden=!fc;
    $('filtersBtn').classList.toggle('is-active',!!fc);$('filtersBtn').setAttribute('aria-label','Filters'+(fc?', '+fc+' active':''));
    $('favoriteFilter').setAttribute('aria-pressed',String(!!s.favorites));$('favoriteFilter').classList.toggle('is-active',!!s.favorites);
    if($('browseSheet').open){$('filtersPop').hidden=false;swap($('browseOptions'),panel({...s,size:s.size||api.ui.size},books,tab));}
    $('browseClear').hidden=!activeFilterCount(s)&&(tbr()||s.pauseFilter==='all'||tab!=='paused');
    const label='Show '+num(count)+(count===1?' book':' books');if(window.siteFeel)window.siteFeel.count($('browseApply'),label);else $('browseApply').textContent=label;
    $('browseColumns').hidden=s.view!=='table'||tbr()||matchMedia('(max-width:760px)').matches;
    write();
  }
  function open(){
    const d=$('browseSheet');if(d.open)return;
    returnFocus=document.activeElement;allTopics=false;$('columnsPop').hidden=false;d.showModal();refresh();$('filtersBtn').setAttribute('aria-expanded','true');
    history.pushState({...history.state,browseSheet:true},'',location.href);sheetPushed=true;
  }
  function close(back=true){
    const d=$('browseSheet');if(!d.open)return;d.close();$('filtersPop').hidden=true;$('filtersBtn').setAttribute('aria-expanded','false');returnFocus?.focus({preventScroll:true});
    if(back&&sheetPushed){pendingAddress=location.href;sheetPushed=false;history.back();}else sheetPushed=false;
  }
  function mount(bridge){
    api=bridge;Object.assign(api.ui,{topic:'all',format:'all',rating:'all',size:'compact',year:'',show:'all'});read();
    document.body.insertAdjacentHTML('beforeend','<dialog id="browseSheet" aria-labelledby="browseTitle"><div class="browse-heading"><h2 id="browseTitle">Filters</h2><button type="button" id="browseClose" aria-label="Close filters">×</button></div><div class="browse-scroll"><div id="browseOptions"></div><div id="browseOwner"></div><details id="browseColumns"><summary>Table columns</summary></details></div><div class="browse-actions"><button type="button" id="browseClear">Clear</button><button type="button" id="browseApply">Show books</button></div></dialog>');
    $('browseOwner').append($('filtersPop'));$('browseColumns').append($('columnsPop'));$('columnsPop').hidden=false;
    $('filtersBtn').addEventListener('click',e=>{e.stopImmediatePropagation();open()},true);
    $('browseClose').onclick=()=>close();$('browseApply').onclick=()=>close();$('browseClear').onclick=reset;
    $('browseSheet').addEventListener('cancel',e=>{e.preventDefault();close()});
    $('browseSheet').addEventListener('click',e=>{if(e.target!==$('browseSheet'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()});
    $('browseOptions').addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.pill)return choose(b.dataset.pill);
      if('more' in b.dataset){allTopics=!allTopics;return refresh();}
      const key=b.dataset.set,again=b.getAttribute('aria-pressed')==='true';
      change({[key]:again&&key!=='size'?'all':b.dataset.value});
    });
    $('browseOptions').addEventListener('change',e=>{const key=e.target.dataset.pick;if(key)change({[key]:e.target.value});});
    $('tabPills').onclick=e=>{const b=e.target.closest('[data-pill]');if(b)choose(b.dataset.pill);};
    $('browseChips').onclick=e=>{const b=e.target.closest('[data-browse-clear]');if(!b)return;const k=b.dataset.browseClear;change({[k]:k==='favorites'?false:['year','city','shop'].includes(k)?'':'all'})};
    addEventListener('popstate',e=>{if(pendingAddress){history.replaceState(null,'',pendingAddress);pendingAddress=null;return;}if(e.detailOnly)return;if($('browseSheet').open)close(false);restoring=true;read();api.buildFilters();api.render();restoring=false;refresh()});
    addEventListener('library-browse-render',refresh);
    addEventListener('resize',refresh);
    // New code against an older server remains safe: visitor markup never reads private fields.
    fetch('/review-links.json').then(r=>r.ok?r.json():{}).then(map=>{reviews=map;api.refreshDrawer?.()}).catch(()=>{});
    restoring=false;started=true;refresh();
  }
  return {mount,refresh,matches,cleared,pillsFor,within,topics,activeFilterCount,reset,review:book=>{const r=reviews[book.id];return r&&topic(r.title)===topic(book.title)?r.url:'';},escape,write};
})();
