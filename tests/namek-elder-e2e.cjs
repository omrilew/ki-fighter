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
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-elder';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [name,profile] of [['desktop',{viewport:{width:1100,height:750}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(profile),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   // Default Resource Timing buffer holds 250 entries; the Namek build loads ~250 before the audience, so guru.png would be dropped.
   await page.addInitScript(()=>performance.setResourceTimingBufferSize(5000));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   await page.locator('#kfchapter-open').click();
   await page.locator('#kfchapter-select').selectOption('elder');
   await page.getByRole('button',{name:'Start Test'}).click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   // Chapter start at the hideout: no optional patrol soldier walks up to the hero.
   await page.waitForTimeout(3000);
   assert.deepEqual(await page.evaluate(()=>KiGame.enemies().filter(e=>e.hp>0&&Math.hypot(e.x-KiGame.player.x,e.y-KiGame.player.y)<120).map(e=>e.id)),[]);
   const stage=value=>page.waitForFunction(value=>KiNamekElder.save().stage===value,value);
   const shot=label=>page.screenshot({path:path.join(out,name+'-'+label+'.png')});
   const choose=label=>page.locator('#kfstory-choices').getByRole('button',{name:label,exact:true}).click();
   const interact=async(beforeContinue)=>{
    const level=page.locator('#kflevelup-continue');
    if(await level.isVisible())await level.click();
    await page.locator('#kfinteract').click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='elder');
    let beat=0;
    while(await page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true}).isVisible()){
     await checkStaging(page,name+' namek-elder '+(await page.evaluate(()=>KiNamekElder.save().stage))+' beat '+beat++);
     await choose('Next');
    }
    await checkStaging(page,name+' namek-elder last beat');
    if(beforeContinue)await beforeContinue();
    await choose('Continue');
   };
   const fly=()=>name==='mobile'?page.locator('[data-a=fly]').tap():page.keyboard.press('f');
   async function steer(key,condition){
    await page.keyboard.down(key);
    try{await page.waitForFunction(condition)}finally{await page.keyboard.up(key)}
   }
   await interact();await stage('approach');
   assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
   assert.equal(await page.evaluate(()=>KiGame.battlePower('gohan')),100);
   await fly();await page.waitForFunction(()=>KiGame.player.fly);
   await steer('ArrowRight',()=>KiGame.player.x>KiNamekGeo.X(1323));
   await steer('ArrowUp',()=>KiGame.player.y<KiNamekGeo.Y(349));
   await fly();await page.waitForFunction(()=>!KiGame.player.fly);
   // Settle at Nail after verifying the new island can be reached and landed on.
   await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekGeo.at(1330,342),vx:0,vy:0}));
   await interact();await stage('defense');
   assert.equal(await page.locator('[data-a=fly]').isVisible(),false);
   for(const id of ['namek-elder-scout-west','namek-elder-scout-east']){
    await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),id);
    for(let i=0;i<8;i++){
     const present=await page.evaluate(id=>{
      const e=KiGame.enemies().find(enemy=>enemy.id===id);
      if(!e)return false;
      e.hp=1;
      Object.assign(KiGame.player,{x:e.x-14,y:e.y,vx:0,vy:0,fx:1,fy:0,faceAngle:0});
      return true;
     },id);
     if(!present)break;
     await page.keyboard.press('j');
     await page.waitForTimeout(320);
    }
    await page.waitForFunction(id=>KiNamekElder.save().defeated.includes(id),id);
   }
   await stage('audience');
   await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekGeo.at(1371,317),vx:0,vy:0}));
   await interact(async()=>{
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname.endsWith('/namek-elder/guru.png')));
    await page.waitForTimeout(350);
    await shot('guru-and-dragon-ball');
   });
   await stage('complete');
   assert.deepEqual(await page.evaluate(()=>KiNamekElder.save().balls),[1]);
   assert.equal(await page.evaluate(()=>KiGame.battlePower('gohan')),14000);
   assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
   assert.equal(await page.evaluate(()=>localStorage.getItem('ki-fighter-cedar-journey-v1')),null);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(name+' Grand Elder flight, defense, audience and ball reward passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
