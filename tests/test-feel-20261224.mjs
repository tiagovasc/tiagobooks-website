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
