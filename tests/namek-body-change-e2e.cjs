const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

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
   await next.click();
   await next.click();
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
   await next.click();
   await next.click();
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
