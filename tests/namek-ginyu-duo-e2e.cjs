const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-ginyu-duo';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   if(profile==='desktop'){
    await page.evaluate(()=>{
     const {save}=KiChapterTest.seed('ginyu-duo');
     localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'recoome'}));
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
   }else{
    await page.locator('#kfchapter-open').tap();
    await page.locator('#kfchapter-select').selectOption('ginyu-duo');
    await page.getByRole('button',{name:'Start Test'}).tap();
   }
   const state=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value);
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   // chart units, scaled like the islands
   const at=(x,y)=>page.evaluate(([x,y])=>Object.assign(KiGame.player,{x:KiNamekGeo.X(x),y:KiNamekGeo.Y(y),vx:0,vy:0}),[x,y]);
   async function interact(capture){
    const button=page.locator('#kfinteract');
    if(profile==='mobile')await button.tap();else await button.click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='relay');
    if(capture)await shot(capture);
    const next=page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true});
    while(await next.isVisible()){
     if(capture==='ambush'&&await page.locator('#kfstory-title').textContent()==='Jeice'){
      await page.waitForTimeout(950);
      await shot('formation');
     }
     await next.click();
    }
    await page.locator('#kfstory-choices').getByRole('button',{name:'Continue',exact:true}).click();
   }
   await state('jeiceBurterNext');
   assert.equal(await page.locator('#kftbc').evaluate(el=>el.open),false);
   assert.equal(await page.evaluate(()=>!KiNamekSurface.solid(KiNamekGeo.X(898),KiNamekGeo.Y(612))&&!KiNamekSurface.water(KiNamekGeo.X(898),KiNamekGeo.Y(612))),true);
   await interact('ambush');
   async function fight(variant){
   let arrows=[];
   const started=Date.now();
   try{
    while(Date.now()-started<65000){
     const info=await page.evaluate(variant=>{
      const e=KiGame.enemies().find(e=>e.variant===variant&&e.hp>0),p=KiGame.player;
      return e?{dx:e.x-p.x,dy:e.y-p.y,hp:p.hp,tell:e.attack?.special&&e.attack.time<e.attack.windup,
       perpendicular:[-e.attack?.y,e.attack?.x].map(v=>v||0)}:null;
     },variant);
     if(!info)break;
     assert(info.hp>0,'player survives regular combat');
     const range=Math.hypot(info.dx,info.dy);
     const [x,y]=info.tell?info.perpendicular:[info.dx,info.dy];
     const threshold=Math.hypot(x,y)*.34;
     const next=info.tell||range>19?[
      Math.abs(x)>threshold?(x<0?'ArrowLeft':'ArrowRight'):null,
      Math.abs(y)>threshold?(y<0?'ArrowUp':'ArrowDown'):null
     ].filter(Boolean):[];
     for(const key of arrows.filter(key=>!next.includes(key)))await page.keyboard.up(key);
     for(const key of next.filter(key=>!arrows.includes(key)))await page.keyboard.down(key);
     arrows=next;
     if(!info.tell&&range<33)await page.keyboard.press('j');
     await page.waitForTimeout(90);
    }
   }finally{for(const key of arrows)await page.keyboard.up(key)}
   }
   await state('duoFight');
   await page.waitForFunction(()=>document.querySelector('#kfboss-name').textContent==='Jeice & Burter');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Crusher Ball'));
   await shot('crusher-ball');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Blue Hurricane'));
   await shot('blue-hurricane');
   await fight('ginyu-burter');
   await state('duoJeice');
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   if(profile==='desktop'){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await state('duoJeice');
   }
   assert.equal(await page.evaluate(()=>KiNamekRelay.retry()),true);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='ginyu-jeice'));
   assert.equal(await page.evaluate(()=>KiGame.enemies().some(e=>e.variant==='ginyu-burter')),false);
   await fight('ginyu-jeice');
   await state('duoReport');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level.click();
   await at(913,625);
   await interact('report');
   await state('ginyuCaptainNext');
   await shot('next-chapter');
   assert.equal(await page.locator('#kftbc').evaluate(el=>el.open),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.target().x),await page.evaluate(()=>KiNamekGeo.X(913)));
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' Jeice and Burter intro, specials, both defeats, retry and Captain Ginyu handoff passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
