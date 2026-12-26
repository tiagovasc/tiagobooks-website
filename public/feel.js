/* Weight and movement for the controls (Tiago, 24 Dec 2026). Everything here is an extra: without this file,
   or with reduced motion, every control works as before. Nothing here reads or writes a book record. */
window.siteFeel=(()=>{
  const still=matchMedia('(prefers-reduced-motion:reduce)'),phone=matchMedia('(max-width:760px)');
  const api={count,pick,lift,putBack,shelf,painting,returned:null};
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),quick=()=>!still.matches;
  /* One spring engine: a value has a place and a speed, so it can be turned round half-way and never jumps. */
  const live=new Set();let last=0,running=false;
  class Spring{
    constructor(x,k,d,draw,eps=.0008){Object.assign(this,{x,v:0,t:x,k,d,draw,eps})}
    set(x){live.delete(this);this.x=this.t=x;this.v=0;this.draw(x)}
    hold(){live.delete(this);this.v=0}
    to(t,k,d){this.t=t;if(k)this.k=k;if(d)this.d=d;if(!quick()){this.set(t);this.end?.();return}live.add(this);if(!running){running=true;last=performance.now();requestAnimationFrame(tick)}}
  }
  function tick(now){
    const dt=clamp((now-last)/1000,.001,.034);last=now;const n=Math.ceil(dt/.004);
    for(const s of [...live]){
      for(let i=0;i<n;i++){s.v+=((s.t-s.x)*s.k-s.v*s.d)*dt/n;s.x+=s.v*dt/n}
      if(Math.abs(s.t-s.x)<s.eps&&Math.abs(s.v)<s.eps*12){s.x=s.t;s.v=0;live.delete(s);s.draw(s.x);s.end?.()}else s.draw(s.x);
    }
    if(live.size)requestAnimationFrame(tick);else running=false;
  }

  // ---------- 1. Buttons sink under the finger and settle back ----------
  const PRESS='button,.shell-action,.author-subscribe,.footer-subscribe,.ep-read,summary.nbtn';
  const STILL='#statusSeg button,.nav-more-toggle,.mobile-menu-close,.favorite,.stars,.date-track,.delbtn,.search-clear,.date-year,:disabled,[aria-disabled=true]';
  const depths=new WeakMap();let held=null;
  function depth(el){let s=depths.get(el);if(!s){s=new Spring(1,900,55,x=>{el.style.scale=x===1?'':x.toFixed(4)});depths.set(el,s)}return s}
  function release(){
    if(!held)return;const {el,at}=held;held=null;
    // A quick tap is still felt: the button reaches its depth before it comes back.
    setTimeout(()=>depth(el).to(1,480,20),Math.max(0,70-(performance.now()-at)));
  }
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button||!quick())return;
    const el=e.target.closest?.(PRESS);if(!el||el.closest(STILL))return;
    const w=el.offsetWidth;held={el,at:performance.now()};depth(el).to(w>220?.975:w>84?.955:.89,1400,70);
  },{passive:true});
  for(const type of ['pointerup','pointercancel','dragstart'])addEventListener(type,release,{passive:true,capture:true});
  document.addEventListener('pointerout',e=>{if(held&&!held.el.contains(e.relatedTarget))release()},{passive:true});

  // ---------- 2. The line under the chosen section glides ----------
  /* One glide per choice, handed to the browser's compositor, so work on the page cannot make it stutter (Tiago, 26 December 2026).
     Between pages of the main menu the glide belongs to the page change (painting-move.js): here the line only takes its place. */
  const GLIDE={duration:320,easing:'cubic-bezier(.3,.6,.2,1)'},betweenPages='onpagereveal' in window;
  function slidingLine(row,tag='span'){
    const line=document.createElement(tag);line.className='slide-line';line.setAttribute('aria-hidden','true');if(tag==='li')line.role='presentation';
    let from=null,at='',glide=null;
    function place(jump){
      const on=row.querySelector('[aria-current]:not(.slide-line),[aria-pressed="true"]');
      const shown=on&&on.offsetParent&&!(row.classList.contains('nav-extra')&&phone.matches);
      row.classList.toggle('has-line',!!shown);if(!shown){from=null;return}
      if(line.parentNode!==row)row.append(line);
      // The menu's own row has no box on wide screens, so the line is measured from whatever really holds it.
      const host=line.offsetParent||row,base=host.getBoundingClientRect(),r=on.getBoundingClientRect(),css=getComputedStyle(on,'::after'),l=parseFloat(css.left)||0,right=parseFloat(css.right)||0;
      const x=r.left-base.left-host.clientLeft+host.scrollLeft+l,w=Math.max(1,r.width-l-right);
      const top=r.bottom-base.top-host.clientTop+host.scrollTop-(parseFloat(css.bottom)||0)-(parseFloat(css.height)||1);
      line.style.top=top+'px';line.style.height=css.height;line.style.backgroundColor=css.backgroundColor;
      const key=on.dataset.status||on.dataset.collection||on.getAttribute('href');
      // The menu's line has a true width: a stretched one is drawn too long while the page changes.
      const to=tag==='li'?`translateX(${x}px)`:`translateX(${x}px) scaleX(${w})`;if(tag==='li')line.style.width=w+'px';
      if(to===at&&key===from)return;
      const start=getComputedStyle(line).transform,moves=!jump&&from!==null&&from!==key&&quick();
      // Only the counts beside the names changed: a glide under way keeps going, to the corrected place.
      if(!moves&&glide?.playState==='running'&&key===from){glide.effect.setKeyframes([glide.effect.getKeyframes()[0],{transform:to}].map(k=>({transform:k.transform})))}
      else{glide?.cancel();glide=moves?line.animate([{transform:start},{transform:to}],GLIDE):null}
      line.style.transform=at=to;from=key;
    }
    if(tag!=='li'||!betweenPages)new MutationObserver(()=>place()).observe(row,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current','aria-pressed']});
    const sized=new ResizeObserver(()=>place(true));sized.observe(row);if(row.parentElement)sized.observe(row.closest('#siteShell')||row.parentElement);phone.addEventListener('change',()=>place(true));place(true);document.fonts?.ready.then(()=>place(true));
  }
  for(const row of document.querySelectorAll('.section-tools .tag-chips,.library-tools #statusSeg'))slidingLine(row);
  const mainNav=document.querySelector('#siteShell .nav-extra');// While a page change is gliding the line into place, a second one drawn here would already stand at the end.
  if(mainNav){const begin=()=>slidingLine(mainNav,'li');if(window.menuGlide)window.menuGlide.then(begin,begin);else begin()}
  // A tab is marked and its line sets off first; the list, which takes longer, is rebuilt once that has been drawn.
  let replay=false,due=0;
  addEventListener('click',e=>{
    if(replay||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!quick())return;
    const tab=e.target.closest?.('.section-tools .tag-chips a[data-blog-tag],.library-tools #statusSeg button');if(!tab)return;
    const attr=tab.matches('a')?'aria-current':'aria-pressed',row=tab.parentElement;if(tab.getAttribute(attr)==='true')return;
    e.preventDefault();e.stopImmediatePropagation();
    for(const other of row.querySelectorAll(attr==='aria-current'?'[aria-current]':'[aria-pressed=true]'))if(attr==='aria-current')other.removeAttribute(attr);else other.setAttribute(attr,'false');
    tab.setAttribute(attr,'true');const mine=++due;
    requestAnimationFrame(()=>setTimeout(()=>{if(mine!==due)return;replay=true;try{tab.click()}finally{replay=false}}));
  },true);

  // ---------- 3. Panels that rise from the bottom of a phone can be pulled down ----------
  let pull=null;
  document.addEventListener('pointerdown',e=>{
    const head=e.target.closest?.('#browseSheet .browse-heading,#dateSheet .browse-heading');
    if(!head||!phone.matches||!e.isPrimary||e.target.closest('button'))return;
    const sheet=head.closest('dialog'),now=new DOMMatrix(getComputedStyle(sheet).transform).m42;
    pull={sheet,y:e.clientY-now,pts:[[e.timeStamp,e.clientY]],at:now};sheet.style.transition='none';sheet.style.transform=`translateY(${now}px)`;head.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove',e=>{
    if(!pull)return;let y=e.clientY-pull.y;if(y<0)y=-26*(1-Math.exp(y/90));
    pull.at=y;pull.sheet.style.transform=`translateY(${y}px)`;pull.pts.push([e.timeStamp,e.clientY]);if(pull.pts.length>5)pull.pts.shift();
  },{passive:true});
  function dropSheet(e){
    if(!pull)return;const {sheet,pts,at}=pull,a=pts[0],b=pts.at(-1);pull=null;
    const v=b[0]>a[0]&&e.timeStamp-b[0]<90?(b[1]-a[1])/(b[0]-a[0])*1000:0;
    const leave=e.type==='pointerup'&&(v>500||(at>sheet.offsetHeight*.35&&v>-200)),shut=()=>sheet.querySelector('.browse-heading button').click();
    if(leave&&!CSS.supports('overlay','auto')){
      // Safari and Firefox drop a closed panel at once, so it slides away first.
      sheet.animate([{transform:`translateY(${at}px)`},{transform:'translateY(calc(100% + 30px))'}],{duration:220,easing:'ease-out'}).finished.then(()=>{sheet.style.transition=sheet.style.transform='';if(sheet.open)shut()},()=>{});return;
    }
    sheet.getBoundingClientRect();sheet.style.transition='';sheet.style.transform='';if(leave)shut();
  }
  addEventListener('pointerup',dropSheet);addEventListener('pointercancel',dropSheet);
  // The number of books rolls to its new value. The button's real text is always the plain sentence.
  function count(el,text){
    const before=el.textContent;if(before===text)return;el.textContent=text;
    const a=/[\d,]+/.exec(before),b=/[\d,]+/.exec(text);if(!a||!b||!quick()||!el.offsetParent)return;
    const num=s=>Number(s.replace(/,/g,'')),up=num(b[0])>num(a[0])?1:-1,old=a[0].padStart(b[0].length,' ').slice(-b[0].length);
    const group=document.createElement('span');group.className='rolling';
    [...b[0]].forEach((c,i)=>{
      if(old[i]===c||c===','){group.append(c);return}
      const d=document.createElement('span');d.className='roll';d.dataset.old=old[i].trim();d.style.setProperty('--up',up);d.textContent=c;d.style.animationDelay=(b[0].length-1-i)*25+'ms';group.append(d);
    });
    el.replaceChildren(text.slice(0,b.index),group,text.slice(b.index+b[0].length));
  }

  // ---------- 4. A book lifts off its shelf and lands in its panel ----------
  const COVER='.tile .cv,.lrow .l-cv,.tcover,.tbr-cover',canFly=!!HTMLElement.prototype.showPopover;
  let tapped=null,picked=null,flight=null;
  document.addEventListener('click',e=>{const el=e.detail>0&&e.target.closest?.(COVER);tapped=el?{el,at:performance.now()}:null},true);
  const inView=r=>r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
  const show=()=>{if(picked)picked.el.style.visibility=''};
  function pick(id,panel){
    show();picked=null;flight?.land();
    const el=tapped&&performance.now()-tapped.at<600&&tapped.el;tapped=null;
    const img=el&&el.querySelector('img'),ok=!!(quick()&&canFly&&img&&img.complete&&img.naturalWidth);
    panel.classList.toggle('fades',ok&&phone.matches);if(!ok)return null;
    flat(el);picked={id,el,src:img.currentSrc||img.src,ratio:img.naturalWidth/img.naturalHeight};return picked;
  }
  // Where the whole cover stands in the panel, known before its picture is drawn there.
  function standing(box,ratio){
    const r=box.getBoundingClientRect();if(!box.matches('.d-cv')){const i=box.querySelector('img')?.getBoundingClientRect();return i?.height?i:r}
    const w=r.width*Math.min(1,1.5*ratio),h=w/ratio;return {left:r.left+(r.width-w)/2,top:r.bottom-h,width:w,height:h};
  }
  function fly(panel,from,A,B,src,done){
    const el=document.createElement('div');el.className='flying-cover';el.popover='manual';el.setAttribute('aria-hidden','true');
    const img=new Image();img.alt='';img.src=src;el.append(img);document.body.append(el);el.showPopover();
    let W=0,H=0;const p=new Spring(from,230,27,x=>{
      const a=A(),b=B();if(!a||!b){flight?.land();return}
      const mix=k=>a[k]+(b[k]-a[k])*x,lift=Math.sin(Math.PI*clamp(x)),turn=clamp(p.v*(b.left>a.left?1:-1)*.8,-5,5);
      // Only moved and scaled, never laid out again, so slower phones keep up.
      if(!W){W=Math.max(a.width,b.width,1);H=Math.max(a.height,b.height,1);el.style.width=W+'px';el.style.height=H+'px'}
      const w=mix('width'),h=mix('height');el.style.transform=`translate(${mix('left')+(w-W)/2}px,${mix('top')+(h-H)/2-lift*14}px) rotate(${turn}deg) scale(${Math.max(.01,w/W)},${Math.max(.01,h/H)})`;
    });
    const land=()=>{if(!flight||flight.el!==el)return;flight=null;live.delete(p);el.remove();panel.classList.remove('cover-flying');done?.()};
    flight={el,p,land};p.end=land;panel.classList.add('cover-flying');p.draw(from);return p;
  }
  function lift(panel,box,from){
    if(!from||!box)return;const el=from.el;el.style.visibility='hidden';
    // The words arrive after the cover has passed over them.
    panel.querySelector('#dBody')?.animate([{opacity:0},{opacity:1}],{duration:220,delay:230,fill:'backwards',easing:'ease-out'});
    const start=el.getBoundingClientRect(),A=()=>start;
    fly(panel,0,A,()=>box.isConnected?standing(box,from.ratio):standing(panel.querySelector('.d-cv,.tbr-panel-cover')||box,from.ratio),from.src).to(1,230,25);
  }
  function putBack(panel,box,id){
    const from=picked;picked=null;api.returned=null;if(!from)return;const el=from.el,back=()=>{el.style.visibility=''};
    if(!quick()||from.id!==id||!el.isConnected||!inView(el.getBoundingClientRect())||!box){flight?.land();back();return}
    api.returned=id;const now=flight?flight.el.getBoundingClientRect():standing(box,from.ratio),start={left:now.left,top:now.top,width:now.width,height:now.height};flight?.land();
    fly(panel,1,()=>el.isConnected?el.getBoundingClientRect():null,()=>start,from.src,back).to(0,300,31);
  }
  // Covers lean towards the mouse and catch the light. Favourites keep still, as before.
  const leans=new Map();
  function lean(el){
    let s=leans.get(el);if(s)return s;s={};
    const draw=()=>{const u=s.up.x,still0=!u&&!s.x.x&&!s.y.x;el.style.transform=still0?'':`perspective(700px) translateY(${-u*4}px) rotateX(${s.x.x}deg) rotateY(${s.y.x}deg) scale(${1+u*.022})`;el.style.setProperty('--sheen',clamp(u))};
    s.x=new Spring(0,220,20,draw,.02);s.y=new Spring(0,220,20,draw,.02);s.up=new Spring(0,260,24,draw);
    s.up.end=()=>{if(!s.up.t){leans.delete(el);el.classList.remove('leans');s.x.set(0);s.y.set(0)}};el.classList.add('leans');leans.set(el,s);return s;
  }
  function flat(el){const s=leans.get(el);if(s){s.up.set(0);s.x.set(0);s.y.set(0);leans.delete(el);el.classList.remove('leans')}}
  let leaning=null;const upright=()=>{const s=leaning&&leans.get(leaning);leaning=null;if(s){s.x.to(0);s.y.to(0);s.up.to(0)}};
  if(matchMedia('(hover:hover) and (pointer:fine)').matches)document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!quick())return;
    const el=e.target.closest?.('.tile:not(.is-favorite) .cv,.tbr-grid .tbr-book:not(.is-favorite) .tbr-cover');
    if(el!==leaning)upright();if(!el||el.closest('[data-warm-preview]'))return;leaning=el;
    const s=lean(el),r=(el.closest('.tile,.tbr-book')||el).getBoundingClientRect(),h=el.offsetHeight,x=clamp((e.clientX-r.left)/r.width)-.5,y=clamp((e.clientY-r.top)/h)-.5;
    el.style.setProperty('--mx',(x+.5)*100+'%');el.style.setProperty('--my',(y+.5)*100+'%');s.x.to(-y*10);s.y.to(x*12);if(s.up.t!==1)s.up.to(1);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',upright);

  // ---------- 9. Swipe from book to book ----------
  const cradle=document.getElementById('dCradle'),panel=cradle?.closest('dialog');
  if(cradle&&panel){
    const scroll=document.getElementById('dScroll'),body=document.getElementById('dBody'),prev=document.getElementById('dPrev'),next=document.getElementById('dNext');
    let arriving=0,drag=null,swiped=false;let wide=212;const gap=()=>cradle.clientWidth/2+wide*.42-16;
    const slide=new Spring(0,240,28,x=>{
      const g=gap(),far=clamp(Math.abs(x)/g);
      const at=(el,d)=>{if(!el)return;const pos=x+d*g,k=clamp(Math.abs(pos)/g);el.style.transform=!pos?'':`translateX(${pos}px) scale(${1-k*.16}) rotate(${clamp(pos/g,-1,1)*3}deg)`;el.style.opacity=k?1-k*.3:''};
      at(cradle.querySelector('.d-cv'),0);at(cradle.querySelector('.side-prev'),-1);at(cradle.querySelector('.side-next'),1);
      const wash=(name,o)=>{const el=cradle.querySelector(name);if(el)el.style.opacity=o};wash('.wash-prev',x>0?far:0);wash('.wash-next',x<0?far:0);
      body.style.opacity=x?clamp(1-far*2.1):'';body.style.transform=x?`translateX(${x*.25}px)`:'';
    },.15);
    function neighbours(){
      for(const el of cradle.querySelectorAll('.side,.wash'))el.remove();
      const near=quick()&&window.libraryNeighbours?.();if(!near)return;
      const cv=cradle.querySelector('.d-cv');if(cv){wide=cv.offsetWidth;cradle.style.setProperty('--side',wide+'px');cradle.style.setProperty('--foot',cradle.clientHeight-cv.offsetTop-cv.offsetHeight+'px')}
      for(const side of ['prev','next']){
        const src=near[side];if(src===null||src===undefined)continue;
        const el=document.createElement(src?'img':'span');el.className='side side-'+side;el.setAttribute('aria-hidden','true');
        if(src){el.alt='';el.draggable=false;el.src=src;const w=document.createElement('i');w.className='wash wash-'+side;w.style.backgroundImage=`url(${JSON.stringify(new URL(src,document.baseURI).href)})`;cradle.append(w)}
        cradle.append(el);
      }
    }
    // The panel redraws itself for each book; its neighbours and the movement are laid over the result.
    const watch=new MutationObserver(()=>{
      if(!panel.open)return;const src=cradle.querySelector('.d-cv img')?.src;if(picked&&src!==picked.src)show();else if(picked&&!picked.back&&panel.classList.contains('open')&&src===picked.src)picked.el.style.visibility='hidden';
      watch.disconnect();neighbours();watch.observe(cradle,{childList:true});
      if(arriving){const x=arriving;arriving=0;slide.x=x;slide.draw(x);slide.to(0)}else slide.draw(slide.x);
    });
    watch.observe(cradle,{childList:true});
    // The arrows move the same way; the arrow keys stay instant.
    const arrow=(b,d)=>b.addEventListener('click',e=>{if(!e.isTrusted||!e.detail||!quick())return;flight?.land();slide.hold();arriving=d*gap()},true);arrow(prev,-1);arrow(next,1);
    scroll.addEventListener('pointerdown',e=>{
      swiped=false;if(!e.isPrimary||e.button||!quick()||e.target.closest('input,textarea,select,.stars')||(e.pointerType==='mouse'&&!cradle.contains(e.target))||(e.pointerType==='touch'&&e.clientX<20))return;
      drag={x:e.clientX,y:e.clientY,from:0,on:false,pts:[[e.timeStamp,e.clientX]]};
    });
    scroll.addEventListener('pointermove',e=>{
      if(!drag||!e.isPrimary)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.on){if(Math.hypot(dx,dy)<7)return;if(Math.abs(dy)>Math.abs(dx)){drag=null;return}flight?.land();drag.on=true;drag.x=e.clientX;drag.from=slide.x;slide.hold();try{scroll.setPointerCapture(e.pointerId)}catch{}getSelection()?.removeAllRanges?.();return}
      let x=drag.from+dx;if(x>0&&prev.disabled)x=46*(1-Math.exp(-x/120));if(x<0&&next.disabled)x=-46*(1-Math.exp(x/120));
      slide.x=slide.t=x;slide.draw(x);drag.pts.push([e.timeStamp,e.clientX]);if(drag.pts.length>5)drag.pts.shift();
    });
    const drop=e=>{
      if(!drag)return;const d=drag;drag=null;if(!d.on)return;swiped=true;setTimeout(()=>{swiped=false},60);
      const a=d.pts[0],b=d.pts.at(-1),v=e.type==='pointerup'&&b[0]>a[0]&&e.timeStamp-b[0]<90?clamp((b[1]-a[1])/(b[0]-a[0])*1000,-2600,2600):0;
      const g=gap(),goal=slide.x+v*.16,way=e.type!=='pointerup'?0:goal<-g*.36?1:goal>g*.36?-1:0,btn=way>0?next:prev;
      if(way&&!btn.disabled){arriving=slide.x+way*g;btn.click();slide.v=v}else{slide.v=v;slide.to(0)}
    };
    scroll.addEventListener('pointerup',drop);scroll.addEventListener('pointercancel',drop);
    scroll.addEventListener('click',e=>{if(swiped){e.preventDefault();e.stopPropagation()}},true);
    panel.addEventListener('close',()=>{drag=null;arriving=0;slide.set(0)});
  }

  // ---------- 10. Books on screen rearrange when a filter or the order is chosen ----------
  const CHOICE='#tabPills,#browseChips,#browseOptions,#browseClear,#favoriteFilter,#tbrFilterPanel';let chose=-1e4,ghosts=[];
  document.addEventListener('click',e=>{if(e.target.closest?.(CHOICE))chose=performance.now()},true);
  document.addEventListener('change',e=>{if(e.target.matches?.('#sort,#tbrSort,#tbrSortMobile')||e.target.closest?.(CHOICE))chose=performance.now()},true);
  function shelf(root){
    if(!root||!quick()||performance.now()-chose>400)return null;
    const cards=()=>[...root.querySelectorAll('.tile,.tbr-grid .tbr-book')],key=el=>el.dataset.id||el.dataset.tbrId;
    const seen=el=>{const r=el.getBoundingClientRect();return inView(r)?r:null};
    const old=new Map();for(const el of cards()){const r=seen(el);const cover=el.querySelector('.cv,.tbr-cover');if(r)old.set(key(el),{r,cover,at:cover?.getBoundingClientRect()});else if(old.size>60)break}
    if(!old.size)return null;
    return ()=>{
      ghosts.forEach(g=>g.remove());ghosts=[];const list=cards(),spring=getComputedStyle(document.documentElement).getPropertyValue('--spring').trim()||'ease-out';let n=0;
      const staying=new Set();
      for(const el of list){
        const r=seen(el),was=old.get(key(el));if(was)staying.add(key(el));if(!r){if(n)break;continue}n++;
        if(was){const dx=was.r.left-r.left,dy=was.r.top-r.top;if(Math.abs(dx)+Math.abs(dy)>1)el.animate([{translate:`${dx}px ${dy}px`},{translate:'0px 0px'}],{duration:460,easing:spring})}
        else el.animate([{opacity:0,scale:.92},{opacity:1,scale:1}],{duration:260,easing:'ease-out',delay:40,fill:'backwards'});
      }
      for(const [id,{cover,at}] of old){
        if(staying.has(id)||!cover)continue;const g=cover.cloneNode(true);g.setAttribute('aria-hidden','true');g.classList.add('leaving-cover');g.style.cssText=`left:${at.left}px;top:${at.top}px;width:${at.width}px`;
        for(const b of g.querySelectorAll('button'))b.tabIndex=-1;document.body.append(g);ghosts.push(g);g.animate([{opacity:1,scale:1},{opacity:0,scale:.92}],{duration:170,easing:'ease-out',fill:'forwards'}).finished.then(()=>g.remove(),()=>{});
      }
    };
  }

  // ---------- 5. Light spreads from the switch ----------
  let passing=false;
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('#appearanceBtn');if(!b||passing||!document.startViewTransition||!quick())return;
    e.preventDefault();e.stopImmediatePropagation();
    const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)),html=document.documentElement;
    const run=()=>{passing=true;try{b.click()}finally{passing=false}};
    html.classList.add('light-spreads');
    const t=document.startViewTransition(run);html._spread=t;
    t.ready.then(()=>html.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${far}px at ${x}px ${y}px)`]},{duration:560,easing:'cubic-bezier(.3,.1,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
    const end=()=>{if(html._spread===t)html.classList.remove('light-spreads')};t.finished.then(end,end);
  },true);

  // ---------- 7. The dates lean towards the pointer ----------
  function leaningDates(rail){
    if(rail._leans)return;rail._leans=true;let track=null,mark=null,near=new Map();
    const m=new Spring(0,320,30,x=>{if(mark)mark.style.transform=`translateY(${x}px)`},.1);
    const place=()=>{
      track=rail.querySelector('.date-track');if(!track||!track.clientHeight)return;
      if(!mark||mark.parentNode!==track){mark?.remove();mark=document.createElement('i');mark.className='date-mark';mark.setAttribute('aria-hidden','true');watch.disconnect();track.append(mark);look();mark.dataset.fresh='1'}
      const on=track.querySelector('.month-tick.active:not([hidden])');track.classList.toggle('has-mark',!!on);mark.hidden=!on;if(!on)return;
      mark.style.height=Math.max(1,on.offsetHeight-14)+'px';const y=on.offsetTop+7;if(mark.dataset.fresh){delete mark.dataset.fresh;m.set(y)}else if(m.t!==y)m.to(y);
    };
    const watch=new MutationObserver(place),look=()=>watch.observe(rail,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
    const dial=b=>{let s=near.get(b);if(!s){s=new Spring(0,340,30,x=>{b.style.transform=x?`translateX(${x*7}px) scale(${1+x*.42})`:''});near.set(b,s)}return s};
    rail.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||!quick()||!track||!track.contains(e.target))return;
      // Read every place first, from the layout rather than the enlarged letters, then move them.
      const y=e.clientY-track.getBoundingClientRect().top+track.scrollTop,rows=[...track.querySelectorAll('button:not([hidden])')].map(b=>[b,(y-b.offsetTop-b.offsetHeight/2)/28]);
      for(const [b,d] of rows){const t=Math.exp(-d*d/2);if(t>.02||near.has(b))dial(b).to(t>.02?t:0)}
    },{passive:true});
    rail.addEventListener('pointerleave',()=>{for(const [b,s] of near){if(!b.isConnected){live.delete(s);near.delete(b)}else s.to(0,240,26)}});
    look();new ResizeObserver(place).observe(rail);place();
  }
  document.querySelectorAll('.date-rail').forEach(leaningDates);
  new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches('.date-rail'))leaningDates(n)}).observe(document.body,{childList:true});

  // ---------- 12. The contents list keeps the reader's place ----------
  const contents=document.querySelector('.article-contents');
  if(contents){
    const links=[...contents.querySelectorAll('a')],heads=links.map(a=>document.getElementById(decodeURIComponent(a.hash.slice(1)))),mark=document.createElement('i');mark.className='contents-mark';mark.setAttribute('aria-hidden','true');
    const end=()=>document.querySelector('.e-content')?.getBoundingClientRect().bottom??document.documentElement.scrollHeight-scrollY;
    const draw=()=>{mark.style.transform=`translateY(${T.x}px) scaleY(${Math.max(8,B.x-T.x)})`},T=new Spring(0,420,40,draw,.1),B=new Spring(0,420,40,draw,.1);let frame=0,first=true;
    const update=()=>{
      frame=0;if(!contents.clientHeight||heads.some(h=>!h))return;
      if(mark.parentNode!==contents){contents.append(mark);contents.classList.add('has-mark')}
      const line=parseFloat(getComputedStyle(heads[0]).scrollMarginTop)+8,tops=heads.map(h=>h.getBoundingClientRect().top);tops.push(Math.max(end(),tops.at(-1)+1));
      const map=y=>{let i=tops.findLastIndex((t,n)=>n<links.length&&t<=y);if(i<0)return null;const a=links[i];return a.offsetTop+a.offsetHeight*clamp((y-tops[i])/(tops[i+1]-tops[i]))};
      const low=map(line+(innerHeight-line)*.55),high=map(line)??(low===null?null:links[0].offsetTop);mark.hidden=low===null;if(low===null){first=true;return}
      if(first||!quick()){first=false;T.set(high);B.set(low)}else{T.to(high);B.to(low)}
    };
    const queue=()=>{frame||=requestAnimationFrame(update)};addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);update();
  }

  // ---------- 11. A painting lifts off the page, and can be thrown back ----------
  function painting(dialog,small,large){
    if(!quick())return null;
    const frame=small.closest('.entry-painting>div')||small,head=frame.closest('.entry-head'),whole=!!head?.matches('.entry-head-tall')&&!phone.matches;
    const round=parseFloat(getComputedStyle(frame).borderTopLeftRadius)||0,soft=getComputedStyle(small).maskImage?.includes('gradient')?90:0,near=()=>{
      // The browser draws the page on whole pixels, so the landing place is rounded the same way.
      const f=frame.getBoundingClientRect(),i=small.getBoundingClientRect(),dx=Math.round(f.left)-f.left,dy=Math.round(f.top)-f.top,on=r=>new DOMRect(r.x+dx,r.y+dy,r.width,r.height),I=on(i),F=on(f),bar=document.querySelector('.shell-backdrop')?.getBoundingClientRect().bottom||0,nw=large.naturalWidth,nh=large.naturalHeight,fit=getComputedStyle(small).objectFit==='cover'?Math.max(I.width/nw,I.height/nh):Math.min(I.width/nw,I.height/nh);
      const pos=getComputedStyle(small).objectPosition.split(' ').map(parseFloat),w=nw*fit,h=nh*fit;
      // `see` is the part of the painting the page shows: inside its frame and below the menu.
      return {x:I.left+(I.width-w)*(isNaN(pos[0])?50:pos[0])/100,y:I.top+(I.height-h)*(isNaN(pos[1])?50:pos[1])/100,w,h,F,bar,end:I.bottom,see:{top:Math.max(I.top,F.top,bar),right:Math.min(I.right,F.right),bottom:Math.min(I.bottom,F.bottom),left:Math.max(I.left,F.left)}};
    };
    if(!large.complete||!large.naturalWidth)return null;
    const px=new Spring(0,300,28,()=>draw(),.1),py=new Spring(0,300,28,()=>draw(),.1),q=new Spring(0,230,28,()=>draw());let leaving=null,drag=null,moved=false;
    dialog.classList.add('lifted','in-flight');
    // Where the scrollbar takes space, the view keeps one width whether it is there or not; otherwise everything in it steps aside.
    const steady=()=>{if(!phone.matches)dialog.style.width=dialog.style.maxWidth=innerWidth+'px'};steady();
    // The title and the credit belong to the painting: a copy of them travels on it, so nothing appears or vanishes when it takes off or lands.
    let words=null;
    if(head){
      words=head.cloneNode(false);words.removeAttribute('id');words.classList.add('zoom-words');words.inert=true;words.setAttribute('aria-hidden','true');
      const figure=small.closest('.entry-painting').cloneNode(false),credit=head.querySelector('figcaption'),title=head.querySelector('.entry-heading');figure.removeAttribute('id');if(credit)figure.append(credit.cloneNode(true));words.append(figure);if(!whole&&title)words.append(title.cloneNode(true));
      dialog.append(words);head.classList.add(whole?'credit-away':'words-away');
    }
    const back=()=>{small.style.visibility='';frame.classList.remove('is-lifted');head?.classList.remove('credit-away','words-away')};
    const rest=()=>{large.style.transform='none';const r=large.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}};let L=rest(),N=near();
    function draw(){
      if(leaving)N=near();
      const x=q.x,u=clamp(x),far=clamp(Math.hypot(px.x,py.x)/320),s0=N.w/L.w,s=(s0+(1-s0)*x)*(1-far*.14*u),cut=1-u;
      const tx=(N.x-L.x)*(1-x)+px.x,ty=(N.y-L.y)*(1-x)+py.x,S=N.see;large.style.transform=`translate(${tx}px,${ty}px) scale(${s})`;
      // The crop opens past the edges, so the shadow comes and goes with it.
      const k=v=>Math.max(0,v/s0)*cut-100*u;large.style.clipPath=cut?`inset(${k(S.top-N.y)}px ${k(N.x+N.w-S.right)}px ${k(N.y+N.h-S.bottom)}px ${k(S.left-N.x)}px round ${whole?0:round/s0*cut}px)`:'';
      if(soft){const b=(N.end-N.y)/s0,m=cut?`linear-gradient(#000 ${b-soft/s0}px,rgb(0 0 0/${u}) ${b}px)`:'';large.style.webkitMaskImage=m;large.style.maskImage=m}
      if(words){
        const z=s/s0;words.style.cssText+=`;left:${N.F.left}px;top:${N.F.top}px;width:${N.F.width}px;height:${N.F.height}px;opacity:${clamp(1-u*1.7)};visibility:${u<.6?'visible':'hidden'};transform:translate(${L.x+tx+(N.F.left-N.x)*z-N.F.left}px,${L.y+ty+(N.F.top-N.y)*z-N.F.top}px) scale(${z});clip-path:inset(${Math.max(0,N.bar-N.F.top)*cut}px 0 0)`;
      }
      dialog.style.setProperty('--room',u*(1-far*.7));
    }
    large.style.transformOrigin='0 0';small.style.visibility='hidden';frame!==small&&frame.classList.add('is-lifted');draw();q.end=()=>dialog.classList.remove('in-flight');q.to(1);
    addEventListener('resize',settle);function settle(){steady();if(!leaving&&!drag){px.set(0);py.set(0);q.hold();q.x=q.t=1;L=rest();N=near();draw()}}
    large.draggable=false;
    large.addEventListener('pointerdown',e=>{moved=false;if(!e.isPrimary||e.button||leaving)return;drag={x:e.clientX-px.x,y:e.clientY-py.x,ax:e.clientX,ay:e.clientY,pts:[[e.timeStamp,e.clientX,e.clientY]]}});
    large.addEventListener('pointermove',e=>{
      if(!drag||leaving)return;if(!moved){if(Math.hypot(e.clientX-drag.ax,e.clientY-drag.ay)<6)return;moved=true;large.setPointerCapture(e.pointerId)}
      px.hold();py.hold();px.x=px.t=e.clientX-drag.x;py.x=py.t=e.clientY-drag.y;draw();drag.pts.push([e.timeStamp,e.clientX,e.clientY]);if(drag.pts.length>5)drag.pts.shift();
    });
    const drop=e=>{
      if(!drag)return;const p=drag.pts[0],z=drag.pts.at(-1),t=(z[0]-p[0])/1000,fresh=t>0&&e.timeStamp-z[0]<90,vx=fresh?(z[1]-p[1])/t:0,vy=fresh?(z[2]-p[2])/t:0;drag=null;if(!moved)return;
      if(e.type==='pointerup'&&(Math.hypot(px.x,py.x)>80||Math.hypot(vx,vy)>500)){dialog.dispatchEvent(new Event('cancel',{cancelable:true}));px.v=vx*.5;py.v=vy*.5}else{px.to(0);py.to(0)}
    };
    large.addEventListener('pointerup',drop);large.addEventListener('pointercancel',drop);
    // A drag ends with a click; it must not also close the painting.
    dialog.addEventListener('click',e=>{if(moved&&e.detail){moved=false;e.stopImmediatePropagation()}},true);
    dialog.addEventListener('close',back);
    return {close(done,fade){
      if(leaving)return;leaving=done;removeEventListener('resize',settle);dialog.classList.add('in-flight');N=near();
      // The picture in the page is drawn first, under the one that has just landed; then that one goes.
      const over=()=>{small.style.visibility='';requestAnimationFrame(()=>requestAnimationFrame(()=>{back();done()}))};
      if(!inView(frame.getBoundingClientRect())||!quick()){q.hold();px.hold();py.hold();back();fade();return}
      dialog.style.pointerEvents='none';px.to(0,260,30);py.to(0,260,30);q.to(0,260,31);q.end=over;
    }};
  }
  return api;
})();
