const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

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
    while(await page.locator('#kfstory-choices').getByRole('button',{name:'Next',exact:true}).isVisible())
     await choose('Next');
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
