const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

// Cutscene staging check: reads the cast of the last painted frame from
// KiNamekVisuals.staging(). No two bodies may overlap, every body stays in
// frame, and every pair of feet stays above the dialog box.
async function checkStaging(page,label){
 await page.waitForTimeout(1300); // let walk-ins and the camera push-in settle
 const report=await page.evaluate(()=>{
  const cast=KiNamekVisuals.staging(),view=document.querySelector('#kfg canvas').getBoundingClientRect();
  const dialog=Math.min(...[...document.querySelectorAll('#kfstory .ks-box,#kfstory .ks-box *,#kfstory .ks-name')]
   .map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>r.top));
  const overlaps=[];
  for(let i=0;i<cast.length;i++)for(let j=i+1;j<cast.length;j++){
   const a=cast[i],b=cast[j];
   const ox=Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2),oy=Math.min(a.y,b.y)-Math.max(a.y-a.h,b.y-b.h);
   if(ox>1&&oy>1)overlaps.push(a.id+'/'+b.id);
  }
  return {ids:cast.map(o=>o.id),overlaps,
   low:cast.filter(o=>view.top+o.screen.feet*view.height>dialog).map(o=>o.id),
   out:cast.filter(o=>o.screen.left<-.02||o.screen.right>1.02||o.screen.top<-.02).map(o=>o.id)};
 });
 assert(report.ids.length>=2,label+': cast recorded');
 assert.deepEqual(report.overlaps,[],label+': bodies overlap '+report.ids);
 assert.deepEqual(report.low,[],label+': feet under the dialog box');
 assert.deepEqual(report.out,[],label+': body leaves the frame');
}

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-relay';
 const key='ki-fighter-cedar-journey-v1';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(options),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   await page.locator('#kfchapter-open').click();
   await page.locator('#kfchapter-select').selectOption('relay');
   await page.getByRole('button',{name:'Start Test'}).click();
   const stage=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value);
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   // chart units, scaled like the islands
   const at=(x,y)=>page.evaluate(([x,y])=>Object.assign(KiGame.player,{x:KiNamekGeo.X(x),y:KiNamekGeo.Y(y),vx:0,vy:0}),[x,y]);
   const fly=()=>profile==='mobile'?page.locator('[data-a=fly]').tap():page.keyboard.press('f');
   async function interact(beforeContinue){
    const level=page.locator('#kflevelup-continue');
    if(await level.isVisible())await level.click();
    await page.locator('#kfinteract').click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='relay');
    const next=page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true});
    let beat=0;
    while(await next.isVisible()){
     await checkStaging(page,profile+' namek-relay '+(await page.evaluate(()=>KiNamekRelay.save().stage))+' beat '+beat++);
     await next.click();
    }
    await checkStaging(page,profile+' namek-relay last beat');
    if(beforeContinue)await beforeContinue();
    await page.locator('#kfstory-choices').getByRole('button',{name:'Continue',exact:true}).click();
   }
   await stage('briefing');
   await interact(()=>shot('refuge-briefing'));
   await stage('approach');
   await fly();
   await page.waitForFunction(()=>KiGame.player.fly);
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>KiGame.player.x>KiNamekGeo.X(1508))}finally{await page.keyboard.up('ArrowRight')}
   await fly();
   await page.waitForFunction(()=>!KiGame.player.fly);
   await at(1511,347);
   await interact(()=>shot('relay-approach'));
   await stage('sentry');
   const sentry='namek-relay-sentry',captain='namek-relay-captain';
   const enemy=id=>page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),id);
   await enemy(sentry);
   // Check actual attacks against a stationary target so health changes can
   // only come from Raditz before we issue player input.
   await page.evaluate(id=>{
    const e=KiGame.enemies().find(e=>e.id===id);
    Object.assign(e,{hurt:6,engaged:true});
   },sentry);
   await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id&&e.hp<e.max),sentry);
   await shot('raditz-support');
   async function finish(id){
    await enemy(id);
    await page.evaluate(id=>{
     const e=KiGame.enemies().find(e=>e.id===id);
     e.hp=1;
     Object.assign(KiGame.player,{x:e.x-13,y:e.y,fx:1,fy:0,faceAngle:0,hurt:0,cd:0,inv:2});
    },id);
    await page.keyboard.press('j');
   }
   await finish(sentry);
   await stage('captain');
   await enemy(captain);
   assert.equal(await page.locator('[data-a=fly]').isVisible(),false);
   const saved=await page.evaluate(()=>KiNamekSurface.save());
   await page.evaluate(saved=>KiNamekSurface.load(saved),saved);
   assert.equal(await page.evaluate(()=>KiNamekRelay.save().stage),'captain');
   await finish(captain);
   await stage('recover');
   assert.equal(await page.evaluate(()=>KiNamekFlight.solid(KiNamekGeo.X(1584),KiNamekGeo.Y(330))),false);
   await at(1584,330);
   await interact(()=>shot('two-star-ball'));
   await stage('complete');
   assert.deepEqual(await page.evaluate(()=>[KiNamekElder.save().balls,KiNamekRelay.save().balls]),[[1],[2]]);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),null);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(profile+' relay flight, Raditz support, captain, recovery and save isolation passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
