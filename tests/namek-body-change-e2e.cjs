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
   out:cast.filter(o=>o.screen.left<-.02||o.screen.right>1.02||o.screen.top<-.02).map(o=>o.id),
   // on-screen margin: no body within 12 px of the left or right screen edge
   edge:cast.filter(o=>o.screen.left*view.width<12||(1-o.screen.right)*view.width<12).map(o=>o.id)};
 });
 assert(report.ids.length>=2,label+': cast recorded');
 assert.deepEqual(report.overlaps,[],label+': bodies overlap '+report.ids);
 assert.deepEqual(report.low,[],label+': feet under the dialog box');
 assert.deepEqual(report.out,[],label+': body leaves the frame');
 assert.deepEqual(report.edge,[],label+': body within 12 px of the screen edge');
}

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-body-change';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const mobile=profile==='mobile';
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
   await page.goto(url,{waitUntil:'domcontentloaded'});
   if(mobile){
    await page.locator('#kfchapter-open').tap();
    await page.locator('#kfchapter-select').selectOption('ginyu-body-change');
    await page.getByRole('button',{name:'Start Test'}).tap();
   }else{
    await page.evaluate(()=>{
     const {save}=KiChapterTest.seed('ginyu-body-change');
     localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'ginyu-captain'}));
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
   }
   const stage=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value);
   const atlas=value=>page.waitForFunction(value=>KiGame.heroSprite?.atlas===value,value);
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   const interact=async()=>{
    await page.locator('#kfinteract')[mobile?'tap':'click']();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='relay');
   };
   const next=page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true});
   const done=page.locator('#kfstory-choices').getByRole('button',{name:'Continue',exact:true});

   await stage('bodySwapNext');
   await atlas('ginyu-captain');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   await interact();
   await shot('swapped');
   for(const beat of [0,1]){await checkStaging(page,profile+' ginyu-body-change swap beat '+beat);await next.click()}
   await checkStaging(page,profile+' ginyu-body-change swap beat 2');
   await done.click();
   await stage('swapFight');
   assert.equal(await page.evaluate(()=>KiNamekRelay.retry()),true);
   const cdp=mobile?await page.context().newCDPSession(page):null;
   const bounds=mobile?await page.locator('.stick').boundingBox():null;
   const hit=page.locator('[data-a=hit]');
   const start=Date.now();
   let specialSeen=false;
   while(Date.now()-start<55000){
    const view=await page.evaluate(()=>{
     const p=KiGame.player;
     const e=KiGame.enemies().find(e=>e.variant==='ginyu-stolen-body'&&e.hp>0);
     return {hp:p.hp,stage:KiNamekRelay.save().stage,dx:e&&e.x-p.x,dy:e&&e.y-p.y,special:e?.attack?.special?.name};
    });
    if(view.stage!=='swapFight')break;
    if(view.dx==null){await page.waitForTimeout(90);continue}
    assert(view.hp>0,'player survives regular combat');
    if(!specialSeen&&view.special==='Unsteady Ki Shot'){
     specialSeen=true;
     await shot('duel');
    }
    const range=Math.hypot(view.dx,view.dy);
    if(range>15){
     const {dx,dy}=view;
     const duration=Math.min(130,Math.max(48,(range-12)*9));
     if(mobile){
      const radius=bounds.width*.32;
      const point={x:bounds.x+bounds.width/2+radius*dx/range,y:bounds.y+bounds.height/2+radius*dy/range};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await page.waitForTimeout(duration);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }else{
      const keys=[Math.abs(dx)>range*.35&&(dx<0?'ArrowLeft':'ArrowRight'),
       Math.abs(dy)>range*.35&&(dy<0?'ArrowUp':'ArrowDown')].filter(Boolean);
      for(const key of keys)await page.keyboard.down(key);
      await page.waitForTimeout(duration);
      for(const key of keys)await page.keyboard.up(key);
     }
    }
    if(range<40){
     if(mobile)await hit.tap({timeout:2000}).catch(error=>{if(!/Timeout/.test(error.message))throw error});
     else await page.keyboard.press('j');
    }
    await page.waitForTimeout(55);
   }
   await stage('swapRecovery');
   assert(specialSeen,'Ginyu attempts a Ki shot in Goku’s body');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level.click();
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('swapRecovery');
    await atlas('ginyu-captain');
   }
   // Isolate the cinematic from the random position where the boss fell.
   await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekRelay.target(),vx:0,vy:0}));
   await interact();
   await page.waitForTimeout(690);
   await shot('return-beam');
   for(const beat of [0,1]){await checkStaging(page,profile+' ginyu-restore beat '+beat);await next.click()}
   await checkStaging(page,profile+' ginyu-restore beat 2');
   await shot('vegeta');
   await done.click();
   await stage('porungaNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   await atlas('goku-toon');
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' playable Body Change, Ginyu’s attack, recovery cutscene and restored Goku passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
