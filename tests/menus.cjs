'use strict';
// Toon menus and HUD: title, Journey menu (every tab), settings (toggles and
// volume sliders that drive KiAudio and persist), dialogue portraits, the
// level-up card, game over and victory. Every screen must fit the viewport
// (no overflow, no clipped button labels) at desktop, phone and landscape
// phone sizes, with no page errors.
// Run with a static server: TEST_URL=http://127.0.0.1:8765/ node tests/menus.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ARTIFACT=process.env.TEST_ARTIFACT_DIR||'test-artifacts';
fs.mkdirSync(ARTIFACT,{recursive:true});
const TEST_URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const bridge=`
window.__kiMenus={end:win=>end(win),mode:()=>mode,settings:()=>({...settings})};
`;
const VIEWPORTS=[
 ['desktop',{viewport:{width:1280,height:720}}],
 ['compact',{viewport:{width:320,height:690},hasTouch:true,isMobile:true,deviceScaleFactor:1}],
 ['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}],
 ['landscape',{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}],
];

async function open(browser,opts){
 const context=await browser.newContext(opts);
 const page=await context.newPage();
 await page.route('**/*',async route=>{
  if(new URL(route.request().url()).pathname!=='/')return route.fallback();
  const response=await route.fetch();const html=await response.text();
  const marker='})();\n</script></div>';
  if(!html.includes(marker))throw new Error('Game test bridge injection marker missing');
  await route.fulfill({response,body:html.replace(marker,bridge+'\n})();\n</script></div>')});
 });
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 return {context,page,errors};
}

// The screen's panel fits inside the viewport, the page never scrolls
// sideways, and no visible button or tab clips its label.
async function fits(page,label,selector){
 const r=await page.evaluate(sel=>{
  const shown=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const box=document.querySelector(sel);
  if(!box||!shown(box))return {missing:true};
  const b=box.getBoundingClientRect(),se=document.scrollingElement;
  const clipped=[...box.querySelectorAll('button,.tb,[role=tab]')].filter(shown).filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>(e.id||e.textContent.trim()).slice(0,30));
  return {l:b.left,t:b.top,r:b.right,b:b.bottom,vw:innerWidth,vh:innerHeight,sx:se.scrollWidth-se.clientWidth,clipped};
 },selector);
 assert.ok(!r.missing,`${label}: ${selector} is visible`);
 assert.ok(r.l>=-1&&r.t>=-1&&r.r<=r.vw+1&&r.b<=r.vh+1,`${label}: ${selector} fits the ${r.vw}x${r.vh} viewport `+JSON.stringify(r));
 assert.equal(r.sx,0,`${label}: no horizontal page scroll`);
 assert.deepEqual(r.clipped,[],`${label}: button labels are not clipped`);
}
const shot=(page,name)=>page.screenshot({path:path.join(ARTIFACT,`menus-${name}.png`)});

async function run(browser,[name,opts]){
 const {context,page,errors}=await open(browser,opts);
 const tap=sel=>opts.hasTouch?page.locator(sel).tap():page.locator(sel).click();
 await page.goto(TEST_URL,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.clear());
 await page.reload({waitUntil:'domcontentloaded'});

 // Title: cartoon Goku, chunky buttons, Continue disabled with "No Save"
 await page.waitForFunction(()=>window.__kiMenus?.mode()==='title');
 const title=await page.evaluate(()=>({screen:document.querySelector('#kfmodal').dataset.screen,cont:document.querySelector('#kfplay').textContent,disabled:document.querySelector('#kfplay').disabled,
  hero:getComputedStyle(document.querySelector('.kt-hero .kf-cell')).backgroundImage}));
 assert.equal(title.screen,'title');
 assert.ok(title.disabled&&/No Save/.test(title.cont),`${name}: Continue without a save is disabled `+title.cont);
 assert.match(title.hero,/goku-idle\.png/,`${name}: title uses the cartoon Goku idle cell`);
 await fits(page,name+' title','#kfmodal .kt-card');
 await fits(page,name+' title logo','#kfmodal .kt-logoblock');
 await shot(page,`title-${name}`);

 // New game: HUD with level badge and framed bars
 await tap('#kfnew');
 // start() flips mode to 'play' synchronously; the HUD drops its title-screen
 // visibility:hidden (#kfg.is-title) on the next rendered frame. Wait for that
 // frame so a slow runner does not measure the pre-render state.
 await page.waitForFunction(()=>window.__kiMenus.mode()==='play'&&window.KiGame?.player&&!document.querySelector('#kfg').classList.contains('is-title'));
 const hud=await page.evaluate(()=>({lv:document.querySelector('#kflv-num').textContent,name:document.querySelector('#kflv').textContent,hp:document.querySelector('#kfhp').textContent}));
 assert.deepEqual([hud.lv,hud.name],['1','Goku']);
 assert.match(hud.hp,/^HP \d+ \/ \d+$/);
 await fits(page,name+' HUD vitals','.hud .vitals');
 await fits(page,name+' HUD buttons','.hud-world');
 await page.evaluate(()=>KiGame.save());

 // Journey menu: every tab
 await tap('#kfpause');
 await page.waitForFunction(()=>document.querySelector('#kfmenu').open&&window.__kiMenus.mode()==='paused');
 for(const tab of ['journal','map','training','techniques','settings']){
  await tap(`#kfmenu [data-menu=${tab}]`);
  const state=await page.evaluate(t=>[...document.querySelectorAll('#kfmenu [data-menu]')].map(b=>[b.dataset.menu,b.getAttribute('aria-pressed'),document.getElementById(b.getAttribute('aria-controls')).hidden]),tab);
  for(const [t,pressed,hidden] of state)assert.deepEqual([pressed,hidden],t===tab?['true',false]:['false',true],`${name}: ${tab} tab selected`);
  await fits(page,`${name} menu ${tab}`,'#kfmenu .km-panel');
  await shot(page,`menu-${tab}-${name}`);
 }
 // quest log: main story steps and side quests
 await tap('#kfmenu [data-menu=journal]');
 const quests=await page.evaluate(()=>({steps:document.querySelectorAll('#kfmenu-steps li').length,current:document.querySelector('#kfmenu-steps li[aria-current=step]')?.textContent,side:[...document.querySelectorAll('#kfmenu-side h4')].map(h=>h.textContent)}));
 assert.ok(quests.steps>=7&&/Kame House/.test(quests.current),`${name}: main story steps `+JSON.stringify(quests));
 assert.ok(quests.side.some(t=>/Plating from the sky/.test(t))&&quests.side.some(t=>/Raiders in the ravine/.test(t)),`${name}: Bulma's side quests listed`);

 if(name==='desktop'){
  // settings: toggle switches drive the existing settings, sliders drive KiAudio
  await tap('#kfmenu [data-menu=settings]');
  const before=await page.evaluate(()=>window.__kiMenus.settings().screenShake);
  await page.locator('label:has(#kfsetting-shake)').click();
  assert.equal(await page.evaluate(()=>document.querySelector('#kfsetting-shake').checked),!before);
  assert.equal(await page.evaluate(()=>window.__kiMenus.settings().screenShake),!before);
  await page.locator('label:has(#kfsetting-shake)').click();
  for(const [kind,value] of [['music',40],['sfx',65]]){
   await page.locator('#kfsetting-'+kind).fill(String(value));
   assert.equal(await page.evaluate(k=>KiAudio.volume(k),kind),value/100,`${kind} volume set`);
   assert.equal(await page.locator(`output[for=kfsetting-${kind}]`).textContent(),value+'%');
  }
  // Save Game, then volumes survive a reload
  await tap('#kfmenu-save');
  await page.waitForFunction(()=>/Saved/.test(document.querySelector('#kfmenu-save').textContent));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__kiMenus?.mode()==='title');
  assert.deepEqual(await page.evaluate(()=>[KiAudio.volume('music'),KiAudio.volume('sfx'),document.querySelector('#kfsetting-music').value]),[.4,.65,'40']);
  assert.match(await page.locator('#kfplay').textContent(),/Continue\s*Lv 1 · /,'Continue shows the save level and region');
  await tap('#kfplay');
  await page.waitForFunction(()=>window.__kiMenus.mode()==='play');
 }else{
  await tap('#kfmenu-close');
  await page.waitForFunction(()=>window.__kiMenus.mode()==='play');
 }

 // Dialogue: portrait, name plate, themed topic buttons
 await page.evaluate(()=>KiGame.dialog('Master Roshi','What do you want to talk about?',[{label:'◆ What do I do?',run(){}},{label:'About the signal',run(){}},{label:'Goodbye',close:true}],'roshi'));
 await page.waitForFunction(()=>document.querySelector('#kfstory').open);
 const talk=await page.evaluate(()=>{const p=document.querySelector('#kfstory .ks-portrait');return {badge:p.classList.contains('badge'),speaker:p.dataset.speaker,sheet:getComputedStyle(p.querySelector('.kf-cell')).backgroundImage,role:document.querySelector('#kfstory-role').textContent,
  buttons:[...document.querySelectorAll('#kfstory-choices button')].map(b=>[b.textContent,b.className])}});
 assert.equal(talk.badge,false,`${name}: Roshi has a portrait`);
 assert.equal(talk.speaker,'roshi');
 assert.match(talk.sheet,/cast-toon\/cast\.webp/);
 assert.equal(talk.role,'The Turtle Hermit');
 assert.deepEqual(talk.buttons.map(b=>b[0]),['What do I do?','About the signal','Goodbye']);
 assert.match(talk.buttons[2][1],/\bred\b/);
 await fits(page,name+' dialogue','#kfstory .ks-box');
 await fits(page,name+' dialogue portrait','#kfstory .ks-portrait');
 await shot(page,`dialog-${name}`);
 // name-only speakers resolve too; places fall back to a badge
 await page.evaluate(()=>KiGame.dialog('Goku','Gohan, stay behind me.',[{label:'Next',primary:true,run(){}}]));
 assert.equal(await page.evaluate(()=>document.querySelector('#kfstory .ks-portrait').dataset.speaker),'goku');
 assert.equal(await page.locator('#kfstory-choices button').textContent(),'Next');
 await page.evaluate(()=>KiGame.dialog('Stone Shrine','A broken seal is carved into the plinth.',[{label:'Close',close:true}]));
 assert.equal(await page.evaluate(()=>document.querySelector('#kfstory .ks-portrait').classList.contains('badge')),true);
 // a level-up during a conversation waits until it ends
 await page.evaluate(()=>KiGame.grantExperience(100));
 await page.waitForTimeout(250);
 assert.equal(await page.evaluate(()=>document.querySelector('#kflevelup').open),false,'level-up card waits for the dialogue');
 await tap('#kfstory-choices button');

 // Level-up card: pauses the game, shows the gains, Character opens Stats
 await page.waitForFunction(()=>document.querySelector('#kflevelup').open);
 const lv=await page.evaluate(()=>({mode:window.__kiMenus.mode(),playing:KiGame.isPlaying(),level:document.querySelector('#kflevelup-level').textContent,hp:document.querySelector('#kflevelup-hp').textContent,pts:document.querySelector('#kflevelup-points').textContent,player:KiGame.player.level}));
 assert.deepEqual([lv.mode,lv.playing,lv.level,lv.pts],['levelup',false,String(lv.player),'+1']);
 assert.ok(+lv.hp>100,'HP gain shown');
 await fits(page,name+' level up','#kflevelup .kl-card');
 await shot(page,`levelup-${name}`);
 await tap('#kflevelup-character');
 await page.waitForFunction(()=>document.querySelector('#kfcharmenu').open&&document.querySelector('#kfcm-tab-stats').getAttribute('aria-selected')==='true');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>window.__kiMenus.mode()==='play');

 // Game over and victory cards via end()
 await page.evaluate(()=>window.__kiMenus.end(false));
 await page.waitForTimeout(150);
 const over=await page.evaluate(()=>({screen:document.querySelector('#kfmodal').dataset.screen,title:document.querySelector('#kftitle').textContent,retry:document.querySelector('#kfplay').textContent,back:!document.querySelector('#kfback-title').hidden,newShown:document.querySelector('#kfnew').getClientRects().length>0,
  art:getComputedStyle(document.querySelector('.kt-stage .kf-cell')).backgroundImage}));
 assert.deepEqual([over.screen,over.title,over.retry,over.back,over.newShown],['over','GAME OVER','Retry Journey',true,false]);
 assert.match(over.art,/goku-ko\.png/);
 await fits(page,name+' game over','#kfmodal .kt-card');
 await shot(page,`gameover-${name}`);
 await page.evaluate(()=>window.__kiMenus.end(true));
 await page.waitForTimeout(150);
 const win=await page.evaluate(()=>({screen:document.querySelector('#kfmodal').dataset.screen,title:document.querySelector('#kftitle').textContent,kills:document.querySelector('#kfend-kills').textContent}));
 assert.deepEqual([win.screen,win.title],['win','VICTORY!']);
 assert.match(win.kills,/^\d+ enemies defeated!$/);
 await fits(page,name+' victory','#kfmodal .kt-card');
 await shot(page,`victory-${name}`);
 // Back to Title keeps New Game and Options reachable
 await tap('#kfback-title');
 await page.waitForFunction(()=>window.__kiMenus.mode()==='title'&&document.querySelector('#kfmodal').dataset.screen==='title');
 assert.ok(await page.locator('#kfnew').isVisible()&&await page.locator('#kftitle-options').isVisible());
 await tap('#kftitle-options');
 await page.waitForFunction(()=>document.querySelector('#kfmenu').open&&window.__kiMenus.mode()==='title-options');
 await fits(page,name+' title options','#kfmenu .km-panel');
 await tap('#kfmenu-close');
 await page.waitForFunction(()=>window.__kiMenus.mode()==='title');
 // Continue from the title starts a run again
 await page.evaluate(()=>{document.querySelector('#kfplay').click()});
 await page.waitForFunction(()=>window.__kiMenus.mode()==='play');

 assert.deepEqual(errors,[],`${name}: no page errors`);
 await context.close();
 console.log(`${name}: title, HUD, Journey tabs, settings, dialogue, level-up, game over and victory fit and work`);
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{for(const v of VIEWPORTS)await run(browser,v)}
 finally{await browser.close()}
 console.log('Menu checks passed');
})().catch(error=>{console.error(error);process.exitCode=1});
