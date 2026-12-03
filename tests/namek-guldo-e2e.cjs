const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-guldo';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   await page.locator('#kfchapter-open').click();
   await page.locator('#kfchapter-select').selectOption('guldo');
   await page.getByRole('button',{name:'Start Test'}).click();
   const state=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value);
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   // chart units, scaled like the islands
   const at=(x,y)=>page.evaluate(([x,y])=>Object.assign(KiGame.player,{x:KiNamekGeo.X(x),y:KiNamekGeo.Y(y),vx:0,vy:0}),[x,y]);
   const fly=()=>profile==='mobile'?page.locator('[data-a=fly]').tap():page.keyboard.press('f');
   async function interact(capture){
    await page.locator('#kfinteract').click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='relay');
    if(capture)await shot(capture);
    const next=page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true});
    while(await next.isVisible())await next.click();
    await page.locator('#kfstory-choices').getByRole('button',{name:'Continue',exact:true}).click();
   }
   await state('complete');
   await interact('bulma-warning');
   await state('intercept');
   await fly();
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>KiGame.player.x>KiNamekGeo.X(1350))}finally{await page.keyboard.up('ArrowRight')}
   // Place the player at the landing marker after crossing the open channel.
   await at(1376,482);
   await fly();
   await page.waitForFunction(()=>!KiGame.player.fly);
   await interact('guldo-cutscene');
   await state('guldo');
   const enemy=()=>KiGame.enemies().find(e=>e.id==='namek-ginyu-guldo');
   await page.waitForFunction(enemy);
   await page.waitForFunction(()=>document.querySelector('#kfboss-name').textContent==='Guldo');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='ginyu-guldo'&&e.walking));
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Psychic Hold'&&e.attack.time>.22));
   const hp=await page.evaluate(()=>KiGame.player.hp);
   await page.keyboard.down('ArrowLeft');
   await page.keyboard.press('Shift');
   try{await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Psychic Hold'&&e.attack.time>e.attack.windup))}
   finally{await page.keyboard.up('ArrowLeft')}
   assert.equal(await page.evaluate(()=>KiGame.player.hp),hp,'escape the telegraphed radius');
   assert.equal(await page.evaluate(()=>KiGame.player.psychicHold),0);
   // Stand in range for the next special, checking that it deals damage and briefly pins movement.
   await page.evaluate(()=>{
    const boss=KiGame.enemies().find(e=>e.variant==='ginyu-guldo');
    Object.assign(boss,{specialCd:0,attack:null,cd:2});
    Object.assign(KiGame.player,{x:boss.x-25,y:boss.y,inv:0});
   });
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Psychic Hold'&&e.attack.time>.12));
   await shot('psychic-hold');
   await page.waitForFunction(()=>KiGame.player.psychicHold>0);
   await page.waitForFunction(()=>!KiGame.player.psychicHold);
   assert(await page.evaluate(()=>KiGame.player.hp)<hp);
   const saved=await page.evaluate(()=>KiNamekSurface.save());
   await page.evaluate(saved=>{KiNamekSurface.load(saved);KiNamekSurface.retry()},saved);
   await state('guldo');
   await page.waitForFunction(() => KiGame.enemies().some(e=>e.variant==='ginyu-guldo'&&e.hp===e.max));
   // Let the companion land a hit before issuing player attacks.
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='ginyu-guldo'&&e.hp<e.max));
   await shot('raditz-support');
   await page.evaluate(()=>{
    const boss=KiGame.enemies().find(e=>e.variant==='ginyu-guldo');
    Object.assign(boss,{hp:1,hurt:2});
    Object.assign(KiGame.player,{x:boss.x-13,y:boss.y,fx:1,fy:0,faceAngle:0,cd:0,hurt:0,inv:2});
   });
   await page.keyboard.press('j');
   await state('regroup');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level.click();
   await at(1392,496);
   await interact('regroup');
   await state('reinforcements');
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' Guldo chapter, charge/dodge/hit, retry, companion hit, defeat, and handoff passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
