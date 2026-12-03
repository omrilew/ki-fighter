'use strict';
// Minimap: quest arrows in every realm, edge arrows for off-map targets, the
// tracked side quest surviving save + reload, and tap-to-zoom.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

const URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const output=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-minimap';
fs.mkdirSync(output,{recursive:true});
const journeyKey='ki-fighter-cedar-journey-v1';
const zoomKey='ki-fighter-minimap-zoom-v1';

async function open(browser,profile){
 const page=await browser.newPage(profile),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',dialog=>dialog.accept());
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto(URL,{waitUntil:'domcontentloaded'});
 return {page,errors};
}
async function startChapter(page,id){
 await page.locator('#kfchapter-open').click();
 await page.locator('#kfchapter-select').selectOption(id);
 await page.getByRole('button',{name:'Start Test'}).click();
 await page.waitForFunction(()=>KiGame.isPlaying());
 await page.waitForFunction(()=>KiGame.minimapMarkers().length>0);
}
const state=page=>page.evaluate(()=>KiGame.minimapState());
const markers=page=>page.evaluate(()=>KiGame.minimapMarkers());
// An edge arrow sits within a few marker sizes of the canvas border.
const onEdge=(page,marker)=>page.evaluate(({sx,sy})=>{
 const c=document.querySelector('#kfminimap-view'),unit=c.width/c.clientWidth,pad=14*unit;
 return sx<=pad||sy<=pad||sx>=c.width-pad||sy>=c.height-pad;
},marker);

(async()=>{
 const browser=await chromium.launch();
 try{
  // 1. Every realm draws a main objective marker.
  const expected={cedar:'earth',kai:'otherworld',namek:'namek',patrol:'namek',moori:'namek'};
  for(const [id,scene] of Object.entries(expected)){
   const {page,errors}=await open(browser,{viewport:{width:1366,height:768}});
   await startChapter(page,id);
   assert.equal(await page.locator('#kfminimap').isVisible(),true,id+': minimap visible');
   assert.equal((await state(page)).scene,scene,id+': minimap scene');
   const list=await markers(page);
   const main=list.find(m=>m.kind==='main');
   assert.ok(main,id+': main objective marker');
   assert.ok(Number.isFinite(main.sx)&&Number.isFinite(main.sy),id+': marker drawn');
   if(id==='moori'){
    // Optional Frieza Force patrols show as secondary side markers on Namek.
    assert.ok(list.some(m=>m.kind==='side'&&m.id==='namek-patrols'),'moori: optional patrol marker');
   }
   if(id==='cedar'){
    // Master Roshi is far off the minimap: an edge arrow with a distance tag.
    assert.equal(main.edge,true,'cedar: off-map target uses an edge arrow');
    assert.equal(await onEdge(page,main),true,'cedar: arrow pinned to the minimap edge');
    assert.match(main.text,/\d+(\.\d)?k?m$/,'cedar: distance readout');
    // Inside the dojo hall the same objective leads through the door.
    await page.evaluate(()=>Object.assign(KiGame.player,{x:1269,y:198,vx:0,vy:0,fly:false}));
    await page.waitForFunction(()=>KiGame.minimapState().scene==='dojo');
    await page.waitForFunction(()=>KiGame.minimapMarkers().some(m=>m.kind==='main'&&m.via==='door'));
    assert.equal(await page.locator('#kfminimap').isVisible(),true,'dojo: minimap visible indoors');
    await page.locator('#kfminimap').screenshot({path:path.join(output,'minimap-dojo.png')});
   }
   if(id==='namek'){
    // Move far from the radio: the target leaves the scrolling Namek window.
    await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekGeo.at(1180,520),vx:0,vy:0}));
    await page.waitForFunction(()=>KiGame.minimapMarkers().some(m=>m.kind==='main'&&m.edge));
    const arrow=(await markers(page)).find(m=>m.kind==='main');
    assert.equal(await onEdge(page,arrow),true,'namek: edge arrow');
   }
   await page.locator('#kfminimap').screenshot({path:path.join(output,'minimap-'+id+'.png')});
   assert.deepEqual(errors,[],id+': page errors');
   await page.close();
  }

  // 2. Tap cycles zoom, the choice persists; the map button opens the world map.
  {
   const {page,errors}=await open(browser,{viewport:{width:1366,height:768}});
   await startChapter(page,'cedar');
   assert.equal((await state(page)).zoom,'normal');
   await page.locator('#kfminimap-zoom').click();
   assert.equal((await state(page)).zoom,'far');
   await page.locator('#kfminimap-zoom').click();
   assert.equal((await state(page)).zoom,'near');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),zoomKey),'near');
   await page.waitForTimeout(100);
   assert.ok((await markers(page)).some(m=>m.kind==='main'),'markers after zoom');
   await page.locator('#kfminimap-open').click();
   await page.waitForFunction(()=>document.querySelector('#kfmenu').open&&document.querySelector('#kfmenu').dataset.tab==='map');
   await page.locator('#kfmenu-close').click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   assert.deepEqual(errors,[],'zoom: page errors');
   await page.close();
  }

  // 3. The tracked side quest is saved with the journey and restored.
  {
   const {page,errors}=await open(browser,{viewport:{width:1366,height:768}});
   await page.evaluate(([key])=>{
    const seed=KiChapterTest.seed('cedar').save;   // an older save: no trackedSideQuest field
    localStorage.setItem(key,JSON.stringify(seed));
   },[journeyKey]);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#kfplay').click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   assert.equal((await state(page)).trackedSideQuest,null,'old save loads without a tracked quest');
   await page.locator('#kfpause').click();
   await page.locator('[data-menu="journal"]').click();
   await page.getByRole('button',{name:'Track The Cedar Seal'}).click();
   await page.locator('#kfmenu-close').click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   await page.waitForFunction(()=>KiGame.minimapMarkers().some(m=>m.kind==='side'&&m.tracked&&m.id==='cedar-seal'));
   await page.locator('#kfminimap-zoom').click();   // normal -> far, kept in this browser
   await page.evaluate(()=>KiGame.save());
   assert.equal(JSON.parse(await page.evaluate(key=>localStorage.getItem(key),journeyKey)).trackedSideQuest,'cedar-seal');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#kfplay').click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   assert.equal((await state(page)).trackedSideQuest,'cedar-seal','tracked quest restored after reload');
   await page.waitForFunction(()=>KiGame.minimapMarkers().some(m=>m.kind==='side'&&m.tracked));
   assert.equal((await state(page)).zoom,'far','zoom restored after reload');
   await page.locator('#kfminimap').screenshot({path:path.join(output,'minimap-tracked.png')});
   assert.deepEqual(errors,[],'tracking: page errors');
   await page.close();
  }

  // 4. Phone portrait: the minimap stays clear of the vitals and on screen.
  {
   const {page,errors}=await open(browser,devices['iPhone 13']);
   await startChapter(page,'cedar');
   const box=await page.locator('#kfminimap').boundingBox();
   const vitals=await page.locator('#kfg .hud .vitals').boundingBox();
   const button=await page.locator('#kfminimap-open').boundingBox();
   const viewport=page.viewportSize();
   assert.ok(box.x>=vitals.x+vitals.width||box.y>=vitals.y+vitals.height,'minimap clear of vitals');
   assert.ok(button.x>=0&&button.y>=0&&button.x+button.width<=viewport.width,'map button on screen');
   await page.locator('#kfminimap-zoom').tap();
   assert.notEqual((await state(page)).zoom,undefined);
   await page.screenshot({path:path.join(output,'minimap-mobile.png')});
   assert.deepEqual(errors,[],'mobile: page errors');
   await page.close();
  }
  console.log('minimap e2e: ok');
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exit(1)});
