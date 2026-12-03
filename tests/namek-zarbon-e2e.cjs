const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-zarbon';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   await page.locator('#kfchapter-open').click();
   await page.locator('#kfchapter-select').selectOption('zarbon');
   await page.getByRole('button',{name:'Start Test'}).click();
   const state=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value);
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   // chart units, scaled like the islands
   const at=(x,y)=>page.evaluate(([x,y])=>Object.assign(KiGame.player,{x:KiNamekGeo.X(x),y:KiNamekGeo.Y(y),vx:0,vy:0}),[x,y]);
   async function interact(capture){
    await page.locator('#kfinteract').click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='relay');
    if(capture)await shot(capture);
    const next=page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true});
    while(await next.isVisible())await next.click();
    await page.locator('#kfstory-choices').getByRole('button',{name:'Continue',exact:true}).click();
   }
   await state('zarbon');
   assert.equal(await page.locator('#kftbc').evaluate(el=>el.open),false,'old completion checkpoint resumes into the new chapter');
   await interact('zarbon-cutscene');
   async function fight(variant){
   let arrows=[];
   const started=Date.now();
   try{
    while(Date.now()-started<65000){
     const info=await page.evaluate(variant=>{
      const e=KiGame.enemies().find(e=>e.variant===variant),p=KiGame.player;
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
   await state('zarbonDuel');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Elegant Blaster'));
   await shot('elegant-blaster');
   await fight('frieza-zarbon');
   await state('zarbonTransform');
   await page.waitForTimeout(520);
   await shot('transformation');
   await state('zarbonBeast');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='frieza-zarbon-beast'));
   assert.equal(await page.evaluate(()=>KiGame.enemies().filter(e=>e.variant.startsWith('frieza-zarbon')).length),1);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Savage Shockwave'));
   await shot('transformed-fight');
   await fight('frieza-zarbon-beast');
   await state('zarbonReport');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level.click();
   await at(1569,524);
   await interact('report');
   await state('ginyuNext');
   assert.equal(await page.locator('#kftbc').evaluate(el=>el.open),false,'Zarbon’s defeat opens the Western Shoal chapter');
   await page.waitForFunction(()=>/Find Vegeta/.test(document.querySelector('#kfobjective').textContent));
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' Zarbon scene, both animated phases and handoff passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
