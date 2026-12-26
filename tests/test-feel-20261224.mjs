// Approved by Tiago on 24 December 2026: weight and movement of the controls (public/feel.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
const feel=read('public/feel.js'),css=read('public/unified.css');
test('every page loads the movement file, versioned',()=>{
  for(const f of ['index.html','blog.html','library.html','pages/about.html','posts/did-christianity-ruin-morality.html','404.html'])assert.match(read('dist/'+f),/<script src="\/feel\.js\?v=[^"]+" defer/,f);
});
test('everything else works without it',()=>{
  for(const f of ['library/index.html','library/tbr.js','public/library-revamp.js','public/js/enhancements.js'])for(const line of read(f).split('\n'))
    if(line.includes('siteFeel'))assert.doesNotMatch(line.replace(/if\(window\.siteFeel\)window\.siteFeel\.count/,'').replace(/if\((?:lifted)\) ?window\.siteFeel\.lift/,''),/siteFeel\./,f+': '+line.trim().slice(0,90));
});
test('people who ask for less movement get none',()=>{
  assert.match(feel,/prefers-reduced-motion:reduce/);assert.match(feel,/if\(!quick\(\)\)\{this\.set\(t\)/);
  assert.match(css,/@media\(prefers-reduced-motion:no-preference\)\{\s*\/\* Phones: panels/);
});
test('it never stores, sends or edits anything',()=>{
  assert.doesNotMatch(feel,/localStorage|sessionStorage|fetch\(|XMLHttpRequest|innerHTML/);
});
test('the rejected ideas are absent',()=>{assert.doesNotMatch(feel,/heart|bookOpens/i)});
test('the phone menu is the bar grown: same place, same look, and only slides',()=>{
  const js=read('public/unified.js'),rule=css.match(/#mobileSiteMenu::before\{content:""[^}]+\}/)[0],bar=css.match(/\.site-shell,body:has\(\.library-tools,\.section-tools\) \.site-shell\{\s*top:14px[^}]+\}/)[0];
  assert.match(js,/growFromBar\(\);/);for(const v of ['--bar-x','--bar-y','--bar-w','--bar-h','--in-left','--in-right','--in-top','--name-y'])assert.ok(js.includes(`'${v}'`)&&css.includes(`var(${v}`),v);
  assert.equal(rule.match(/box-shadow:([^;}]+)/)[1],bar.match(/box-shadow:([^;}]+)/)[1]);assert.equal(rule.match(/background:([^;}]+)/)[1],bar.match(/background:([^;}]+)/)[1]);
  assert.match(js,/class="shell-brand mobile-menu-name"/);assert.match(css,/#mobileSiteMenu::before\{transition:transform/);assert.doesNotMatch(css,/#mobileSiteMenu::backdrop\{[^}]*blur/);
});
// 26 December 2026: the chosen section's line vanished from the menu, whose row has no box of its own on wide screens.
test('the line under the chosen section has a box to be drawn in, and is measured from what holds it',()=>{
  assert.match(css,/#siteShell \.nav-extra\.has-line>\.slide-line\{display:block\}/);assert.match(feel,/const host=line\.offsetParent\|\|row,base=host\.getBoundingClientRect\(\)/);
});
test('a painting closes back onto the page without a jump',()=>{
  const js=read('public/js/enhancements.js');
  // Title and credit travel on it; the scrollbar's space stays while it flies; where it cannot land, the view fades.
  assert.match(feel,/classList\.add\('zoom-words'\)/);assert.match(feel,/words\.inert=true/);assert.match(css,/html:has\(\.zoom-dialog\[open\]:not\(\.in-flight\)\)\{overflow:hidden;scrollbar-gutter:auto\}/);
  assert.match(js,/if \(lifted\) lifted\.close\(finish, fade\); else fade\(\);/);assert.match(js,/prefers-reduced-motion:reduce\)'\)\.matches \|\| !dialog\.animate\) return finish\(\)/);
});
test('choosing a tab moves only the line, at once, and the list follows',()=>{
  assert.match(feel,/line\.animate\(\[\{transform:start\},\{transform:to\}\],GLIDE\)/,'transform only, so the page cannot make it stutter');
  assert.match(feel,/requestAnimationFrame\(\(\)=>setTimeout\(\(\)=>\{if\(mine!==due\)return;replay=true/);
  assert.match(feel,/const STILL='#statusSeg button,/,'the words do not shrink');assert.match(css,/:is\(\.library-tools #statusSeg button,\.section-tools \.tag-chips a\)\{transition:none\}/);
  assert.match(read('library/index.html'),/if\(now\.length!==fresh\.children\.length\)seg\.innerHTML=h;/,'the row is not redrawn');
});
test('between pages the menu line glides once, on every page',()=>{
  const move=read('public/js/painting-move.js');assert.match(move,/window\.menuGlide = event\.viewTransition\.finished/);assert.match(feel,/window\.menuGlide\.then\(begin,begin\)/);
  assert.doesNotMatch(move.match(/const glide = root\.animate\([\s\S]*?\);/)[0],/width:/);
  for(const f of ['blog.html','library.html','pages/about.html'])assert.match(read('dist/'+f),/<script src="\/js\/painting-move\.js\?v=/,f);
});

test('panels only dim the page, months are not spelled by the browser, and the phone date button has one arrow',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),sheet=read('public/unified.css');
  assert.doesNotMatch(sheet,/#(?:browseSheet|dateSheet|tbrDialog)::backdrop\{[^}]*blur/);
  assert.match(sheet,/\.date-rail:has\(\.date-open\)::after\{display:none\}/);
  for(const p of ['library/index.html','public/date-rail.js'])assert.doesNotMatch(read(p),/toLocaleString\('en',\{month/);
});
