const key='tiago-books-ui-v1';
function appearance(){let ui={};try{ui=JSON.parse(localStorage.getItem(key)||'{}')}catch{}return ui}
function apply(){const mode=appearance().theme;if(['light','dark'].includes(mode))document.documentElement.dataset.theme=mode;else document.documentElement.removeAttribute('data-theme');for(const m of document.querySelectorAll('meta[name="theme-color"]')){if(!m.dataset.auto)m.dataset.auto=m.content;m.content=mode==='dark'?'#000000':mode==='light'?'#EDEDEA':m.dataset.auto}if(!window.CLOUD_LIBRARY){const dark=mode==='dark'||(!['light','dark'].includes(mode)&&matchMedia('(prefers-color-scheme:dark)').matches);const b=document.getElementById('appearanceBtn');if(b){b.setAttribute('aria-label','Switch to '+(dark?'light':'dark')+' mode');b.title=b.getAttribute('aria-label')}}}
apply();
if(!window.CLOUD_LIBRARY)document.getElementById('appearanceBtn')?.addEventListener('click',()=>{const ui=appearance();const dark=ui.theme==='dark'||(!['dark','light'].includes(ui.theme)&&matchMedia('(prefers-color-scheme:dark)').matches);ui.theme=dark?'light':'dark';try{localStorage.setItem(key,JSON.stringify(ui))}catch{}apply()});
window.addEventListener('storage',apply);window.addEventListener('pageshow',e=>{if(e.persisted)apply()});

// Keep the embedded form inert until someone chooses Subscribe.
const subscribeTemplate = document.getElementById('subscribe-dialog-template');
if (subscribeTemplate && typeof HTMLDialogElement !== 'undefined') {
  const subscribeLinks = document.querySelectorAll('a[href="https://tiagovf.substack.com/subscribe"]');
  let subscribeDialog;
  let returnFocus;
  for (const link of subscribeLinks) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const inPhoneMenu = menuDialog?.open && menuDialog.contains(link);
      returnFocus = inPhoneMenu ? moreButton : link;
      if (inPhoneMenu) closeMore();
      if (!subscribeDialog) {
        subscribeDialog = subscribeTemplate.content.firstElementChild.cloneNode(true);
        const form = subscribeDialog.querySelector('.subscribe-dialog-form');
        const frame = document.createElement('iframe');
        frame.title = 'Subscribe to Tiago Faleiro on Substack';
        frame.src = form.dataset.embed;
        form.append(frame);
        document.body.append(subscribeDialog);
        subscribeDialog.addEventListener('click', event => {
          if (event.target !== subscribeDialog) return;
          const rect = subscribeDialog.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right
            || event.clientY < rect.top || event.clientY > rect.bottom) subscribeDialog.close();
        });
        subscribeDialog.addEventListener('close', () => returnFocus?.focus({preventScroll: true}));
      }
      subscribeDialog.showModal();
    });
  }
}

// Active navigation is rendered with each document, before its first paint.
function measureShell(){const style=document.documentElement.style,shell=document.getElementById('siteShell'),section=document.getElementById('sectionTools')||document.getElementById('notch');const set=(key,value)=>{if(style.getPropertyValue(key)!==value)style.setProperty(key,value)};if(shell)set('--shell-h',shell.getBoundingClientRect().bottom+'px');if(!section)set('--section-h','0px');if(section){set('--section-h',section.offsetHeight+'px');set('--notch-h',(parseFloat(getComputedStyle(section).top)||0)+section.offsetHeight+'px')}}
measureShell();if(window.ResizeObserver){const observer=new ResizeObserver(measureShell);for(const el of [document.getElementById('siteShell'),document.getElementById('sectionTools')||document.getElementById('notch')])if(el)observer.observe(el)}window.addEventListener('resize',measureShell);


// Signing in or out returns to the page you were on, including an open book.
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||!['/login','/logout'].includes(u.pathname))return;u.searchParams.set('next',location.pathname+location.search+location.hash);a.href=u.pathname+u.search},true);
// Rows that scroll sideways (main menu, blog tags, library status) fade at an edge that hides more items,
// and scroll the selected item into view, so a selection such as TBR is never hidden off-screen on a phone.
function sideRow(row){
  const fade=()=>{const max=row.scrollWidth-row.clientWidth;row.classList.toggle('fade-start',row.scrollLeft>2);row.classList.toggle('fade-end',max-row.scrollLeft>2)};
  const reveal=()=>{const sel=row.querySelector('[aria-current="page"],[aria-current="true"],[aria-pressed="true"]');if(!sel||row.scrollWidth<=row.clientWidth)return;const r=row.getBoundingClientRect(),s=sel.getBoundingClientRect();if(s.left<r.left+8||s.right>r.right-8)row.scrollLeft+=s.left-r.left-(r.width-s.width)/2;fade()};
  row.addEventListener('scroll',fade,{passive:true});if(window.ResizeObserver)new ResizeObserver(fade).observe(row);
  new MutationObserver(()=>requestAnimationFrame(reveal)).observe(row,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current','aria-pressed']});
  reveal();fade();
}
for(const row of document.querySelectorAll('.unified-nav,.tag-chips,#statusSeg'))sideRow(row);

// The approved phone menu uses a native modal: one set of links and live utility controls.
// Moving, rather than cloning, keeps appearance/owner listeners and IDs intact.
const more=document.querySelector('.nav-more'),moreButton=more?.querySelector('button');
const phoneMenu=matchMedia('(max-width:760px)'),menuLinks=more?.querySelector('.nav-extra'),menuActions=document.querySelector('#siteShell .shell-actions'),actionsHome=menuActions?.parentElement;
let menuDialog;
// The bar is drawn again in the same frame the menu goes; the close event only comes a frame later.
function closeMore(){if(menuDialog?.open){document.body.classList.remove('mobile-menu-open');menuDialog.close()}moreButton?.setAttribute('aria-expanded','false')}
// The open menu is the bar itself, grown: it takes the bar's measured place, so nothing shifts at either end.
const calmMenu=matchMedia('(prefers-reduced-motion:reduce)');
let menuTimer=0;
function growFromBar(){
  const shell=document.getElementById('siteShell'),brand=shell.querySelector('.shell-brand'),bar=shell.getBoundingClientRect(),t=moreButton.getBoundingClientRect(),b=brand.getBoundingClientRect();
  const put=(name,value)=>menuDialog.style.setProperty(name,value+'px');
  put('--bar-x',bar.left);put('--bar-y',parseFloat(getComputedStyle(shell).top)||0);put('--bar-w',bar.width);put('--bar-h',bar.height);
  put('--in-left',b.left-bar.left);put('--in-right',bar.right-t.right);put('--in-top',t.top-bar.top);put('--name-y',b.top-t.top);
}
// Where the links and icons end, so the moving edge of the panel hides them exactly as it passes.
function measureMenu(){if(menuDialog?.open)for(const part of menuDialog.querySelectorAll('.mobile-menu-links,.mobile-menu-utilities'))part.style.setProperty('--end',part.offsetTop+part.offsetHeight+'px')}
function foldMenu(){
  if(!menuDialog.open)return;
  if(calmMenu.matches||!phoneMenu.matches){closeMore();return}
  menuDialog.scrollTop=0;menuDialog.classList.remove('is-open');clearTimeout(menuTimer);menuTimer=setTimeout(foldedMenu,460);
}
function foldedMenu(){clearTimeout(menuTimer);if(menuDialog.open&&!menuDialog.classList.contains('is-open'))closeMore()}
// Choosing a page keeps the menu in place; the page that opens draws the same menu in its first frame and folds it up,
// so one page never cuts into another halfway. Browsers that cannot hold the first frame fold the menu at once instead.
const CARRY='tiago-menu-carry',canCarry='onpagereveal' in window&&'blocking' in HTMLScriptElement.prototype;
let arrived=false;
function carryMenu(e,a){
  if(!canCarry||calmMenu.matches||!phoneMenu.matches||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.origin!==location.origin||(a.target&&a.target!=='_self'))return false;
  try{localStorage.setItem(CARRY,JSON.stringify({at:Date.now(),to:a.pathname,scroll:menuDialog.scrollTop}))}catch{return false}
  clearTimeout(menuTimer);menuTimer=setTimeout(()=>{dropCarry();foldMenu()},8000);return true;
}
function dropCarry(){let carry=null;try{carry=JSON.parse(localStorage.getItem(CARRY));localStorage.removeItem(CARRY)}catch{}return carry}
function openMenu(){
  growFromBar();
  menuDialog.querySelector('.mobile-menu-links').append(menuLinks);menuDialog.querySelector('.mobile-menu-utilities').append(menuActions);
  moreButton.setAttribute('aria-expanded','true');if(innerWidth>document.documentElement.clientWidth)document.documentElement.style.scrollbarGutter='stable';
  document.body.classList.add('mobile-menu-open');menuDialog.showModal();measureMenu();menuDialog.getBoundingClientRect();menuDialog.classList.add('is-open');
}
async function arriveWithMenu(carry){
  arrived=true;menuDialog.classList.add('arriving','at-once');openMenu();menuDialog.scrollTop=carry.scroll||0;menuDialog.getBoundingClientRect();
  // Lift it once the page behind is laid out and the pictures on its first screen are decoded, but never make anyone wait long for them.
  const frame=()=>new Promise(requestAnimationFrame),until=performance.now()+1200;
  await frame();while(document.documentElement.classList.contains('layout-pending')&&performance.now()<until)await frame();
  const seen=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight&&!menuDialog.contains(i)});
  await Promise.race([Promise.allSettled(seen.map(i=>i.decode())),new Promise(done=>setTimeout(done,700))]);
  // One that is later still comes in softly instead of popping up under the moving menu.
  for(const i of seen)if(!i.complete){i.style.opacity='0';const show=()=>{i.style.opacity='';i.animate([{opacity:0},{}],{duration:350,easing:'ease-out'})};i.decode().then(show,show)}
  await frame();menuDialog.classList.remove('at-once');menuDialog.getBoundingClientRect();
  if(menuDialog.open&&menuDialog.classList.contains('is-open'))foldMenu();
}
if(moreButton&&menuLinks&&menuActions){
  addEventListener("pagereveal",e=>{const carry=dropCarry();if(!carry||Date.now()-carry.at>8000||carry.to!==location.pathname||calmMenu.matches||!phoneMenu.matches||menuDialog.open)return;const swap=e.viewTransition;if(swap){swap.ready.catch(()=>{});swap.skipTransition()}arriveWithMenu(carry)});
  // The page left behind is kept for Back with its menu closed.
  addEventListener('pagehide',()=>{if(menuDialog.open){arrived=true;closeMore()}});
  menuDialog=document.createElement('dialog');menuDialog.id='mobileSiteMenu';menuDialog.setAttribute('aria-label','Website menu');
  menuDialog.innerHTML='<span class="shell-brand mobile-menu-name" aria-hidden="true"></span><button type="button" class="mobile-menu-close" aria-label="Close website menu" autofocus><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14"/><path d="M3 10h14"/><path d="M3 15h14"/></svg></button><nav class="mobile-menu-links" aria-label="Website sections"></nav><div class="mobile-menu-utilities"></div>';
  menuDialog.querySelector('.mobile-menu-name').textContent=document.querySelector('.shell-brand')?.textContent||'';
  more.append(menuDialog);moreButton.setAttribute('aria-controls',menuDialog.id);document.body.classList.add('mobile-nav-ready');
  moreButton.addEventListener('click',()=>{
    if(!phoneMenu.matches)return;
    if(menuDialog.open){foldMenu();return}
    openMenu();
  });
  menuDialog.querySelector('.mobile-menu-close').addEventListener('click',()=>{if(menuDialog.classList.contains('is-open'))foldMenu();else{clearTimeout(menuTimer);menuDialog.classList.add('is-open')}});
  menuDialog.addEventListener('cancel',e=>{e.preventDefault();foldMenu()});
  menuDialog.addEventListener('transitionend',e=>{if(e.target===menuDialog&&e.pseudoElement==='::before'&&e.propertyName==='transform')foldedMenu()});
  menuDialog.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const controls=[...menuDialog.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.hidden),first=controls[0],last=controls.at(-1);
    if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first)?.focus()}
  });
  menuDialog.addEventListener('close',()=>{clearTimeout(menuTimer);menuDialog.classList.remove('is-open','arriving','at-once');document.documentElement.style.scrollbarGutter='';more.insertBefore(menuLinks,menuDialog);actionsHome.append(menuActions);document.body.classList.remove('mobile-menu-open');moreButton.setAttribute('aria-expanded','false');const quiet=arrived;arrived=false;if(quiet)document.activeElement?.blur?.();else if(phoneMenu.matches)moreButton.focus({preventScroll:true})});
  menuDialog.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a){if(!carryMenu(e,a))foldMenu()}else if(e.target===menuDialog){const r=menuDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)foldMenu()}});
}
phoneMenu.addEventListener('change',closeMore);
window.addEventListener('pageshow',e=>{if(e.persisted||!arrived)closeMore()});
window.addEventListener('resize',measureMenu);

// Keep the month picker available on scroll-up, without covering text on scroll-down.
let lastScroll=window.scrollY;
// The Library toolbar sits under its painting, then rests below the menu; only then does the plain strip cover the books behind it.
const libHero=document.getElementById('libHero'),libTools=libHero&&document.getElementById('notch');
const toolsStuck=()=>{if(libTools)document.body.classList.toggle('tools-stuck',libTools.getBoundingClientRect().top<=(parseFloat(getComputedStyle(libTools).top)||0)+1)};
toolsStuck();window.addEventListener('scroll',toolsStuck,{passive:true});window.addEventListener('resize',toolsStuck);
const nearTop=y=>document.body.classList.toggle('near-top',y<160);nearTop(Math.max(0,window.scrollY));
window.addEventListener('scroll',()=>{const y=Math.max(0,window.scrollY);nearTop(y);if(Math.abs(y-lastScroll)<8)return;
  document.body.classList.toggle('reading-down',y>lastScroll&&y>120);lastScroll=y;
},{passive:true});
document.addEventListener('focusin',e=>{if(e.target.closest?.('.date-rail,.section-tools'))document.body.classList.remove('reading-down')});

// Preserve the media frame and usable link/player if a preview download fails.
function thumbnailFailed(img){if(!(img instanceof HTMLImageElement)||!img.matches('.ep-thumb img,.ep-video img'))return;img.style.visibility='hidden';img.parentElement.classList.add('thumbnail-unavailable')}
document.addEventListener('error',e=>thumbnailFailed(e.target),true);
document.querySelectorAll('.ep-thumb img,.ep-video img').forEach(img=>{if(img.complete&&!img.naturalWidth)thumbnailFailed(img)});

// Links that leave the site open in a new tab so the site stays open (Tiago, 4 Nov 2026). Covers links rendered later too.
(()=>{const own=h=>h.replace(/^www\./,'')===location.hostname.replace(/^www\./,'');const ext=a=>/^https?:$/.test(a.protocol)&&!own(a.hostname);const mark=a=>{if(ext(a)&&!a.target){a.target='_blank';const r=new Set((a.rel||'').split(/\s+/).filter(Boolean));r.add('noopener');a.rel=[...r].join(' ')}};document.querySelectorAll('a[href]').forEach(mark);document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a)mark(a)},true)})();

// Main menu speed (Tiago, 9 Nov 2026): the pressed page is shown as selected at once, and pages are
// loaded ahead of the click (on hover, or when the phone menu opens) so the switch itself is instant.
(()=>{
  const nav=document.querySelector('#siteShell .unified-nav');if(!nav)return;
  const links=[...nav.querySelectorAll('.nav-extra a[href^="/"]')],toggle=nav.querySelector('.nav-more-toggle');
  const saved={current:links.filter(a=>a.hasAttribute('aria-current')),on:toggle?.classList.contains('is-current')};
  const here=a=>new URL(a.href).pathname===location.pathname;
  let pressed=null,leaving=false;
  function show(a){for(const l of links)if(l===a)l.setAttribute('aria-current','page');else l.removeAttribute('aria-current');toggle?.classList.add('is-current')}
  function restore(){pressed=null;leaving=false;for(const l of links)if(saved.current.includes(l))l.setAttribute('aria-current','page');else l.removeAttribute('aria-current');toggle?.classList.toggle('is-current',!!saved.on)}
  const plain=e=>!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey);
  nav.addEventListener('pointerdown',e=>{const a=e.target.closest('a[href]');if(e.button!==0||!plain(e)||!links.includes(a))return;pressed=a;show(a)});
  nav.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!links.includes(a))return;if(e.defaultPrevented||!plain(e)||e.button!==0){restore();return}leaving=true;show(a)});
  // A press that ends elsewhere, or turns into a scroll, did not choose a page.
  addEventListener('pointerup',()=>setTimeout(()=>{if(pressed&&!leaving)restore()}),true);
  addEventListener('pointercancel',()=>{if(pressed&&!leaving)restore()},true);
  addEventListener('pageshow',e=>{if(e.persisted)restore()});
  // Chromium: prepare the page under the pointer (prerender) and, once the menu is reached, fetch every choice.
  // The Library is only ever fetched, never run ahead: its save and sync code must start only in a page the
  // owner actually opened (a sign-in in another tab would otherwise make a hidden copy an editing session).
  if(!HTMLScriptElement.supports?.('speculationrules'))return;
  const urls=links.filter(a=>!here(a)).map(a=>new URL(a.href).pathname);
  const rules=r=>{const s=document.createElement('script');s.type='speculationrules';s.textContent=JSON.stringify(r);document.head.append(s)};
  const ahead=urls.filter(u=>u!=='/library');
  rules({prerender:[{source:'list',urls:ahead,eagerness:'moderate'}],prefetch:[{source:'list',urls,eagerness:'moderate'},{source:'document',where:{selector_matches:'.post-card a[href^="/posts/"],.related-posts a'},eagerness:'moderate'}]});
  // Reaching for the menu (pointer over it, keyboard focus in it, or opening the phone menu) fetches every
  // choice once: a handful of small documents, kept by the browser for a few minutes.
  let opened=false;const open=()=>{if(opened)return;opened=true;const c=navigator.connection;if(c?.saveData||/^(slow-2g|2g)$/.test(c?.effectiveType||''))return;rules({prefetch:[{source:'list',urls,eagerness:'immediate'}]})};
  nav.addEventListener('pointerenter',open);nav.addEventListener('focusin',open);toggle?.addEventListener('pointerdown',open);toggle?.addEventListener('click',open);
})();
/* Shared progressive enhancements. Content remains usable without these controls. */
window.enhanceDateRail=function(rail){
  if(!rail||rail.hidden||rail.querySelector('.date-open'))return;
  const open=document.createElement('button');open.className='date-open';open.type='button';open.setAttribute('aria-label','Choose a month or year');
  const top=document.createElement('button');top.className='date-up';top.type='button';top.textContent='↑';top.setAttribute('aria-label','Back to top');
  top.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  rail.append(open,top);
  const track=rail.querySelector('.date-track');
  if(track){const edges=()=>{track.classList.toggle('more-above',track.scrollTop>2);track.classList.toggle('more-below',track.scrollHeight-track.clientHeight-track.scrollTop>2)};track.addEventListener('scroll',edges,{passive:true});new ResizeObserver(edges).observe(track);new MutationObserver(edges).observe(track,{subtree:true,attributes:true,attributeFilter:['hidden']});edges()}
  const label=()=>{const sel=rail.querySelector('select');open.textContent=sel?.selectedOptions[0]?.textContent||'Choose date'};label();if(rail._dateLabel)removeEventListener('scroll',rail._dateLabel);rail._dateLabel=label;addEventListener('scroll',label,{passive:true});
  open.onclick=()=>{
    let dialog=document.getElementById('dateSheet');if(!dialog){dialog=document.createElement('dialog');dialog.id='dateSheet';dialog.setAttribute('aria-labelledby','dateSheetTitle');document.body.append(dialog);}
    const counts=JSON.parse(rail.dataset.monthCounts||'{}'),years={};for(const [k,n] of Object.entries(counts))if(/^\d{4}-\d{2}$/.test(k))(years[k.slice(0,4)]??=[]).push([k,n]);
    const totals=Object.values(years).map(months=>months.reduce((n,p)=>n+Number(p[1]),0)),max=Math.max(1,...totals);
    dialog.innerHTML='<div class="browse-heading"><h2 id="dateSheetTitle">Browse by date</h2><button type="button" aria-label="Close date picker">×</button></div>'+Object.entries(years).sort((a,b)=>b[0].localeCompare(a[0])).map(([year,months])=>{const n=months.reduce((sum,p)=>sum+Number(p[1]),0);return `<section class="date-year"><button type="button" data-jump="${months[0][0]}"><b>${year}</b><span class="year-bar" style="width:${n/max*45}%"></span><span>${n}</span></button><div>${months.map(([k,n])=>`<button type="button" data-jump="${k}">${new Date(k+'-01T12:00:00').toLocaleString('en',{month:'short'})} <small>${n}</small></button>`).join('')}</div></section>`}).join('');
    const close=()=>{dialog.close();open.focus({preventScroll:true})};dialog.querySelector('.browse-heading button').onclick=close;
    dialog.onclick=e=>{const b=e.target.closest('[data-jump]');if(b){const selector=rail.querySelector('select');if(selector){selector.value=b.dataset.jump;selector.dispatchEvent(new Event('change',{bubbles:true}));}close();}else if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
    dialog.showModal();
  };
};
document.querySelectorAll('.date-rail').forEach(window.enhanceDateRail);
new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1&&node.matches?.('.date-rail'))window.enhanceDateRail(node)}).observe(document.body,{childList:true});

// Explicit affordance for clipped Blog chips, retaining the existing choices.
const chips=document.querySelector('.section-tools .tag-chips');
if(chips){const next=document.createElement('button');next.type='button';next.className='chips-next';next.textContent='›';next.setAttribute('aria-label','Show more Blog filters');next.onclick=()=>chips.scrollBy({left:180,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});chips.parentElement.append(next);const update=()=>next.hidden=chips.scrollWidth-chips.clientWidth-chips.scrollLeft<3;chips.addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();}

// Long articles get a contents list made only from their authored headings.
const article=document.querySelector('article[data-entry-kind=post]');
if(article){
  document.body.classList.add('reading-article');
  const headings=[...article.querySelectorAll('.e-content h2')].filter(h=>!h.closest('.footnotes'));
  if(headings.length>=2){
    const aside=document.createElement('nav');aside.className='article-contents';aside.setAttribute('aria-label','Sections of this post');
    const links=headings.map((h,i)=>{
      h.id||='section-'+(i+1);
      const name=h.cloneNode(true);name.querySelectorAll('.anchor').forEach(mark=>mark.remove());
      const a=document.createElement('a');a.href='#'+h.id;a.textContent=name.textContent.trim();aside.append(a);return a;
    });
    article.append(aside);
    // The section being read is the last heading that has passed under the header.
    const still=matchMedia('(prefers-reduced-motion:reduce)');const foot=document.querySelector('.site-footer');let current=null,frame=0;
    const edges=()=>{const max=aside.scrollHeight-aside.clientHeight;aside.classList.toggle('more-above',aside.scrollTop>2);aside.classList.toggle('more-below',max-aside.scrollTop>2)};
    const track=()=>{
      frame=0;if(!aside.clientHeight)return;
      const line=parseFloat(getComputedStyle(headings[0]).scrollMarginTop)+8,ended=innerHeight+scrollY>=document.documentElement.scrollHeight-2;
      let at=headings.findLastIndex(h=>h.getBoundingClientRect().top<=line);if(ended)at=headings.length-1;
      const next=links[at]||null;
      if(next!==current){
        current?.removeAttribute('aria-current');next?.setAttribute('aria-current','location');current=next;
        // Long lists follow the reader, so they never need a scroll bar.
        const top=next?next.offsetTop-(aside.clientHeight-next.offsetHeight)/2:0;
        aside.scrollTo({top,behavior:still.matches?'instant':'smooth'});
      }
      edges();
      // The list steps aside once the site footer reaches it.
      aside.classList.toggle('is-past',!!foot&&foot.getBoundingClientRect().top<aside.getBoundingClientRect().bottom+16);
    };
    const queue=()=>{frame||=requestAnimationFrame(track)};
    aside.addEventListener('scroll',edges,{passive:true});addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);track();
    aside.addEventListener('click',e=>{
      const a=e.target.closest('a'),at=links.indexOf(a);if(at<0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();if(location.hash!==a.hash)history.pushState(null,'',a.hash);
      headings[at].scrollIntoView({behavior:still.matches?'instant':'smooth'});headings[at].tabIndex=-1;headings[at].focus({preventScroll:true});
    });
  }
}

// Fixed page furniture steps aside for the painting that ends every page.
const siteFooter=document.querySelector('.site-footer');
if(siteFooter)new IntersectionObserver(([entry])=>document.body.classList.toggle('at-footer',entry.isIntersecting),{rootMargin:'0px 0px -90px'}).observe(siteFooter);

// A post under the mouse glows faintly with its own painting (unified.css). The picture is already on the page.
if(matchMedia('(hover:hover) and (min-width:761px)').matches)document.querySelector('.post-cards')?.addEventListener('pointerover',e=>{
  const card=e.target.closest('.post-card:not(.post-lead)'),img=card?.querySelector('.pc-thumb img');
  if(img&&!card.style.getPropertyValue('--card-art'))card.style.setProperty('--card-art',`url(${JSON.stringify(img.currentSrc||img.src)})`);
},{passive:true});
// "Back to blog" returns to the list as the reader left it: same tab, same place. Without that history it is an ordinary link.
document.querySelector('.back-to-blog')?.addEventListener('click',e=>{
  if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const nav=window.navigation,entries=nav?.entries?.()||[],path=url=>new URL(url).pathname;let i=nav?.currentEntry?.index??-1;
  while(i>=0&&path(entries[i].url)===location.pathname)i--;
  if(i>=0&&['/','/blog'].includes(path(entries[i].url))){e.preventDefault();nav.traverseTo(entries[i].key)}
});
