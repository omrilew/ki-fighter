'use strict';
// Character menu (Gear + Stats): real button, equip/unequip, stats, save/reload,
// legacy three-slot save migration and responsive layout on desktop, phone portrait
// and landscape phone. Set SHOT_DIR to also save menu screenshots there.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const TEST_URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const SHOT_DIR=process.env.SHOT_DIR||'';
if(SHOT_DIR)fs.mkdirSync(SHOT_DIR,{recursive:true});
const bridge=`
window.__kiMenu={
 state(){return {mode,items:[...inventory],equipment:{...equipment},effects:itemEffects(),
  player:{level:player.level,xp:player.xp,max:player.max,mki:player.mki,str:player.str,kistat:player.kistat,dex:player.dex,points:player.points,surge:!!player.surge},
  need:xpRequired(player.level),open:characterDialog.open}},
 give(...ids){for(const id of ids)collectItem(id)},
 points(n){player.points=n;refreshCharMenu()},
 ready(){if(typeof closeStory==='function'&&mode==='talk')closeStory();enemies=[];player.hurt=0;player.inv=99;return mode},
 save(){saveJourney()},
 forceSave(data){localStorage.setItem(journeyKey,JSON.stringify(data));loadJourney();effectsCache=null},
 surge(on){player.surge=on;refreshCharMenu()}
};
`;
async function newPage(browser,opts){
 const context=await browser.newContext(opts);
 const page=await context.newPage();
 await page.route('**/*',async route=>{
  if(new URL(route.request().url()).pathname!=='/')return route.continue();
  const response=await route.fetch();const html=await response.text();
  const marker='})();\n</script></div>';
  if(!html.includes(marker))throw new Error('Game test bridge injection marker missing');
  await route.fulfill({response,body:html.replace(marker,bridge+'\n})();\n</script></div>')});
 });
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 return {context,page,errors};
}
const st=page=>page.evaluate(()=>window.__kiMenu.state());
async function startGame(page){
 await page.goto(TEST_URL,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{try{localStorage.clear()}catch{}});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/New Game/i}).first().click();
 await page.waitForFunction(()=>window.__kiMenu&&window.__kiMenu.ready()==='play',null,{timeout:15000});
}
// Nothing may stick out of the viewport or scroll the page sideways.
async function layoutCheck(page,label){
 const r=await page.evaluate(()=>{
  const d=document.querySelector('#kfcharmenu'),panel=d.querySelector('.cm-panel').getBoundingClientRect();
  const se=document.scrollingElement;
  const visible=[...d.querySelectorAll('.cm-panel *')].filter(n=>n.offsetParent!==null||n.getClientRects().length);
  const main=d.querySelector('.cm-main').getBoundingClientRect();
  // elements wider than the scroll area (excluding the horizontally scrolling item strip contents)
  const wide=visible.filter(n=>!n.closest('.cm-items')||n.matches('.cm-items')).filter(n=>{const b=n.getBoundingClientRect();return b.width>0&&(b.left<main.left-1||b.right>main.right+1)&&n.closest('.cm-main')}).map(n=>n.className||n.tagName);
  return {vw:innerWidth,vh:innerHeight,panel:{l:panel.left,t:panel.top,r:panel.right,b:panel.bottom},pageScrollX:se.scrollWidth-se.clientWidth,wide:wide.slice(0,5)};
 });
 assert.ok(r.panel.l>=0&&r.panel.t>=0&&r.panel.r<=r.vw+.5&&r.panel.b<=r.vh+.5,label+': panel inside viewport '+JSON.stringify(r));
 assert.ok(r.pageScrollX<=0,label+': no horizontal page scroll '+JSON.stringify(r));
 assert.deepEqual(r.wide,[],label+': content fits the panel width');
}
async function shot(page,name){if(SHOT_DIR)await page.screenshot({path:path.join(SHOT_DIR,name+'.png')})}

async function desktop(browser){
 const {context,page,errors}=await newPage(browser,{viewport:{width:1280,height:720},deviceScaleFactor:2});
 await startGame(page);
 await page.evaluate(()=>window.__kiMenu.give('battle_gloves','dragon_gi','training_weights','iron_weights','summit_band','wind_charm','speed_boots','iron_wristbands','turtle_school_pants','saiyan_scouter','capsule_band','weighted_cape','cedar_token'));
 await page.waitForTimeout(100);

 // open Gear through the Character menu and verify that the game pauses
 await page.getByRole('button',{name:'Character',exact:true}).click();
 await page.getByRole('tab',{name:'Gear'}).click();
 const menu=page.locator('#kfcharmenu');
 await menu.waitFor({state:'visible'});
 let s=await st(page);
 assert.equal(s.mode,'character','menu pauses gameplay');
 assert.equal(await page.locator('#kfcm-tab-gear').getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('#kfcm-gear').isVisible(),true);
 assert.equal(await menu.locator('.cm-slot').count(),8,'eight body slots');
 assert.equal(s.effects.power,1);

 // equip by clicking item cards; effects combine across slots
 await menu.locator('[data-item=battle_gloves]').click();
 s=await st(page);
 assert.equal(s.equipment.gloves,'battle_gloves');
 assert.ok(Math.abs(s.effects.power-1.15)<1e-9);
 await menu.locator('[data-item=dragon_gi]').click();
 await menu.locator('[data-item=training_weights]').click();
 await menu.locator('[data-item=summit_band]').click();
 await menu.locator('[data-item=wind_charm]').click();
 await menu.locator('[data-item=speed_boots]').click();
 await menu.locator('[data-item=iron_wristbands]').click();
 s=await st(page);
 assert.deepEqual(s.equipment,{head:'summit_band',armor:'dragon_gi',gloves:'battle_gloves',wristbands:'iron_wristbands',accessory:'wind_charm',belt:'training_weights',pants:null,shoes:'speed_boots'});
 assert.ok(Math.abs(s.effects.power-1.15*1.1)<1e-9,'power combines gloves and gi');
 assert.ok(Math.abs(s.effects.speed-1.12*.8*1.12*1.15)<1e-9,'speed combines four slots');
 assert.ok(Math.abs(s.effects.defense-.9*.88)<1e-9);
 assert.equal(s.effects.xp,1.8,"xp multiplier clamps at 1.8");
 assert.ok(Math.abs(s.effects.ki-1.1)<1e-9);
 assert.match(await menu.locator('[data-slot=gloves]').innerText(),/Battle Gloves/);
 assert.equal(await menu.locator('[data-item=battle_gloves]').getAttribute('aria-pressed'),'true');
 // same slot: replacing keeps one item per slot
 await menu.locator('[data-item=iron_weights]').click();
 s=await st(page);
 assert.equal(s.equipment.belt,'iron_weights');
 assert.ok(Math.abs(s.effects.xp-Math.min(1.8,1.25*1.55*1.2))<1e-9,'xp clamp still applies');
 // clicking the equipped item unequips it
 await menu.locator('[data-item=battle_gloves]').click();
 s=await st(page);
 assert.equal(s.equipment.gloves,null);
 assert.ok(Math.abs(s.effects.power-1.1)<1e-9);
 // quest items are listed but never equipped
 await menu.locator('[data-item=cedar_token]').click();
 assert.ok(!Object.values((await st(page)).equipment).includes('cedar_token'));
 // a slot filters the inventory strip to that slot, and again shows everything
 await menu.locator('[data-slot=belt]').click();
 const beltItems=await menu.locator('.cm-items [data-item]').evaluateAll(n=>n.map(x=>x.dataset.item));
 assert.deepEqual(beltItems.sort(),['capsule_band','iron_weights','training_weights']);
 await menu.locator('[data-slot=pants]').click();
 assert.deepEqual(await menu.locator('.cm-items [data-item]').evaluateAll(n=>n.map(x=>x.dataset.item)),['turtle_school_pants']);
 await menu.locator('[data-item=turtle_school_pants]').click();
 assert.equal((await st(page)).equipment.pants,'turtle_school_pants');
 await menu.locator('[data-slot=pants]').click();
 assert.ok(await menu.locator('.cm-items [data-item]').count()>=12,'all owned items shown again');
 // re-equip the gloves for the screenshots
 await menu.locator('[data-item=battle_gloves]').click();
 await page.waitForTimeout(150);
 await layoutCheck(page,'desktop gear');
 await shot(page,'gear-desktop');

 // Stats tab shows the live player numbers and gear bonuses
 await page.evaluate(()=>window.__kiMenu.points(2));
 await page.locator('#kfcm-tab-stats').click();
 assert.equal(await page.locator('#kfcm-stats').isVisible(),true);
 assert.equal(await page.locator('#kfcm-gear').isVisible(),false);
 s=await st(page);
 const val=k=>menu.locator(`[data-stat-value=${k}]`).innerText();
 assert.equal(await val('level'),String(s.player.level));
 assert.equal(await val('hp'),String(s.player.max));
 assert.equal(await val('ki'),String(s.player.mki));
 assert.equal(await val('str'),String(s.player.str));
 assert.equal(await val('kistat'),String(s.player.kistat));
 assert.equal(await val('dex'),String(s.player.dex));
 assert.equal(await val('defense'),'-'+Math.round((1-s.effects.defense)*100)+'%');
 assert.match(await menu.locator('[data-row=level]').innerText(),new RegExp(s.player.xp+' / '+s.need+' XP'));
 assert.match(await menu.locator('[data-row=str]').innerText(),new RegExp('\\+'+Math.round((s.effects.power-1)*100)+'% damage from gear'));
 assert.equal(await menu.locator('.cm-points').getAttribute('data-points'),'2');
 // spend a level-up point with the existing rule (one point -> +1 stat)
 const before=s.player;
 await menu.locator('[data-stat=str]').click();
 s=await st(page);
 assert.equal(s.player.str,before.str+1);assert.equal(s.player.points,1);
 assert.equal(await val('str'),String(before.str+1));
 await page.waitForTimeout(150);
 await layoutCheck(page,'desktop stats');
 await shot(page,'stats-desktop');
 // Super Saiyan is story-locked: forcing the surge flag must not reveal a
 // transformation row.
 await page.evaluate(()=>window.__kiMenu.surge(true));
 assert.equal(await menu.locator('[data-row=form]').count(),0,'no transformation row while Super Saiyan is locked');
 await page.evaluate(()=>window.__kiMenu.surge(false));

 // close button, Escape and keyboard shortcuts
 await page.getByRole('button',{name:'Close'}).click();
 await menu.waitFor({state:'hidden'});
 assert.equal((await st(page)).mode,'play');
 await page.keyboard.press('KeyI');
 await menu.waitFor({state:'visible'});
 assert.equal(await page.locator('#kfcm-tab-gear').getAttribute('aria-selected'),'true');
 await page.keyboard.press('KeyC');
 assert.equal(await page.locator('#kfcm-tab-stats').getAttribute('aria-selected'),'true');
 await page.keyboard.press('Escape');
 await menu.waitFor({state:'hidden'});
 assert.equal((await st(page)).mode,'play');
 await page.keyboard.press('KeyC');
 await menu.waitFor({state:'visible'});
 assert.equal(await page.locator('#kfcm-tab-stats').getAttribute('aria-selected'),'true');
 await page.keyboard.press('KeyC');
 await menu.waitFor({state:'hidden'});

 // saved equipment survives a reload
 await page.evaluate(()=>window.__kiMenu.save());
 const saved=await st(page);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/Continue/i}).first().click();
 await page.waitForFunction(()=>window.__kiMenu&&window.__kiMenu.ready()==='play',null,{timeout:15000});
 const after=await st(page);
 assert.deepEqual(after.equipment,saved.equipment);
 assert.deepEqual(after.items.sort(),saved.items.sort());
 assert.equal(after.player.str,saved.player.str);
 await page.getByRole('button',{name:'Character',exact:true}).click();
 await page.getByRole('tab',{name:'Gear'}).click();
 await menu.waitFor({state:'visible'});
 assert.match(await menu.locator('[data-slot=armor]').innerText(),/Dragon Gi/);
 await page.keyboard.press('Escape');

 // Fighters keep separate bags, equipped modifiers, and consumables across saves.
 await page.evaluate(()=>KiGame.selectStoryFighter('gohan'));
 assert.deepEqual((await st(page)).items,[]);
 assert.equal((await st(page)).effects.power,1);
 await page.evaluate(()=>{
   window.__kiMenu.give('weighted_cape');
   KiGame.addConsumable('senzu',2);
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/Continue/i}).first().click();
 await page.waitForFunction(()=>window.__kiMenu?.ready()==='play');
 assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
 assert.deepEqual((await st(page)).items,['weighted_cape']);
 const bags=await page.evaluate(()=>JSON.parse(localStorage.getItem('ki-fighter-cedar-journey-v1')).partyGear);
 assert.equal(bags[2].consumables.senzu,2);
 assert.equal(bags[0].equipment.armor,saved.equipment.armor);
 await page.evaluate(()=>KiGame.selectStoryFighter('goku'));
 assert.deepEqual((await st(page)).equipment,saved.equipment);

 // a version-3 save with the old three slots loads and maps into the new slots
 const legacy=await page.evaluate(()=>{
  const m=window.__kiMenu;
  m.forceSave({version:3,step:'done',cleared:[],stats:{level:3,xp:10,str:2,kistat:1,dex:1,points:0},
   items:['turtle_shell','summit_band','battle_gloves','training_weights','not_real'],
   equipment:{training:'turtle_shell',charm:'summit_band',gear:'battle_gloves'},consumables:{senzu:2}});
  return m.state();
 });
 assert.deepEqual(legacy.items.sort(),['battle_gloves','summit_band','training_weights','turtle_shell']);
 assert.deepEqual(legacy.equipment,{head:'summit_band',armor:'turtle_shell',gloves:'battle_gloves',wristbands:null,accessory:null,belt:null,pants:null,shoes:null});
 assert.ok(Math.abs(legacy.effects.power-1.05*1.15)<1e-9);
 // old 'training' slot holding a belt item lands in the belt
 const legacy2=await page.evaluate(()=>{const m=window.__kiMenu;m.forceSave({version:2,step:'done',stats:{level:1,xp:0},items:['training_weights','wind_charm','speed_boots'],equipment:{training:'training_weights',charm:'wind_charm',gear:'speed_boots'}});return m.state()});
 assert.equal(legacy2.equipment.belt,'training_weights');
 assert.equal(legacy2.equipment.accessory,'wind_charm');
 assert.equal(legacy2.equipment.shoes,'speed_boots');
 await page.getByRole('button',{name:'Character',exact:true}).click();
 await page.getByRole('tab',{name:'Gear'}).click();
 await menu.waitFor({state:'visible'});
 assert.match(await menu.locator('[data-slot=belt]').innerText(),/Training Weights/);
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[],'browser errors: '+errors.join('; '));
 await context.close();
}

async function phone(browser,label,viewport){
 const {context,page,errors}=await newPage(browser,{viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await startGame(page);
 await page.evaluate(()=>{const m=window.__kiMenu;m.give('battle_gloves','dragon_gi','training_weights','summit_band','wind_charm','speed_boots','iron_wristbands','saiyan_scouter','capsule_band');});
 await page.getByRole('button',{name:'Character',exact:true}).tap();
 await page.getByRole('tab',{name:'Gear'}).tap();
 const menu=page.locator('#kfcharmenu');
 await menu.waitFor({state:'visible'});
 for(const id of ['battle_gloves','dragon_gi','training_weights','summit_band','wind_charm','speed_boots','iron_wristbands']){
  const card=menu.locator(`[data-item=${id}]`);
  await card.scrollIntoViewIfNeeded();
  await card.tap();
 }
 const s=await st(page);
 assert.equal(s.equipment.armor,'dragon_gi');assert.equal(s.equipment.shoes,'speed_boots');
 await page.evaluate(()=>document.querySelector('#kfcharmenu .cm-main').scrollTop=0);
 await page.waitForTimeout(150);
 await layoutCheck(page,label+' gear');
 await shot(page,'gear-'+label);
 await page.locator('#kfcm-tab-stats').tap();
 await page.evaluate(()=>window.__kiMenu.points(1));
 await page.waitForTimeout(150);
 await layoutCheck(page,label+' stats');
 assert.equal(await menu.locator('[data-stat-value=dex]').innerText(),String(s.player.dex));
 await shot(page,'stats-'+label);
 await page.locator('#kfcharacter-close').tap();
 await menu.waitFor({state:'hidden'});
 assert.equal((await st(page)).mode,'play');
 assert.deepEqual(errors,[],'browser errors: '+errors.join('; '));
 await context.close();
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  await desktop(browser);console.log('character menu desktop: passed');
  await phone(browser,'phone',{width:390,height:844});console.log('character menu phone portrait: passed');
  await phone(browser,'landscape',{width:844,height:390});console.log('character menu landscape phone: passed');
  console.log('character menu tests passed');
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})();
