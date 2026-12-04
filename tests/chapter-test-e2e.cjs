const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const output=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-chapters';
 fs.mkdirSync(output,{recursive:true});
 const key='ki-fighter-cedar-journey-v1';
 const original=JSON.stringify({step:'meet',stats:{level:7,str:13},region:'Cedar Village'});
 try{
  for(const [name,profile] of [['desktop',{viewport:{width:1100,height:750}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(profile),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('dialog',dialog=>dialog.accept());
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   // The page loads more than the default 250 resource-timing entries; keep them all so the asset checks below can see late loads.
   await page.addInitScript(()=>performance.setResourceTimingBufferSize(5000));
   await page.addInitScript(({key,original})=>{
    localStorage.setItem(key,original);
    window.dendeWalkFrames=new Set();
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(image.src?.includes('dende-walk.png'))dendeWalkFrames.add(args[0]);
     return draw.call(this,image,...args);
    };
   },{key,original});
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   const start=async id=>{
    await page.locator('#kfchapter-open').click();
    await page.locator('#kfchapter-select').selectOption(id);
    await page.screenshot({path:path.join(output,name+'-chapter-picker.png')});
    await page.getByRole('button',{name:'Start Test'}).click();
    await page.waitForFunction(()=>KiGame.isPlaying());
   };
   const stop=async()=>{
    await page.locator('#kfpause').click();
    await page.locator('#kfmenu-title').click();
    await page.locator('#kfplay').waitFor({state:'visible'});
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),original);
   };
   const move=async(x,y)=>page.evaluate(([x,y])=>Object.assign(KiGame.player,{x:KiNamekGeo.X(x),y:KiNamekGeo.Y(y),vx:0,vy:0}),[x,y]);
   const stage=value=>page.waitForFunction(value=>KiNamekVillage.save().stage===value,value);
   const interact=async()=>{
    const level=page.locator('#kflevelup-continue');
    if(await level.isVisible())await level.click();
    await page.locator('#kfinteract').click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='village');
    while(await page.getByRole('button',{name:'Next',exact:true}).isVisible())
     await page.getByRole('button',{name:'Next',exact:true}).click();
    await page.getByRole('button',{name:'Continue',exact:true}).click();
   };
   await start('gravity');
   assert.equal(await page.evaluate(()=>KiNamekFlight.save().stage),'footwork');
   assert.equal(await page.locator('#kfchapter-active').isVisible(),true);
   await page.locator('#kfpause').click();
   await page.locator('#kfmenu-save').click();
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),original);
   await page.locator('#kfmenu-close').click();
   await stop();
   await start('moori');
   await interact();
   await stage('approach');
   assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
   await move(1099,290);
   await interact();
   await stage('fight');
   for(const id of ['namek-village-west','namek-village-east']){
    await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),id);
    for(let attempt=0;attempt<6;attempt++){
     const present=await page.evaluate(id=>{
      const enemy=KiGame.enemies().find(e=>e.id===id);
      if(!enemy)return false;
      enemy.hp=1;
      Object.assign(KiGame.player,{x:enemy.x-15,y:enemy.y,vx:0,vy:0,fx:1,fy:0,faceAngle:0});
      return true;
     },id);
     if(!present)break;
     await page.keyboard.press('j');
     await page.waitForTimeout(330);
    }
    await page.waitForFunction(id=>KiNamekVillage.save().cleared.includes(id),id);
   }
   await stage('rescue');
   await move(1091,277);
   await interact();
   await stage('escort');
   await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('dende-idle.png')));
   for(const [x,y] of [[1089,308],[1125,327],[1158,329]]){
    await move(x,y);
    await page.waitForFunction(([x,y])=>{
     const d=KiNamekVillage.save().dende;
     return Math.hypot(d.x-KiNamekGeo.X(x),d.y-KiNamekGeo.Y(y))<18;
    },[x,y]);
   }
   assert.ok(await page.evaluate(()=>dendeWalkFrames.size>=2));
   assert.ok(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/namek-scenery/hut.webp'))));
   await page.screenshot({path:path.join(output,name+'-dende-rescued.png')});
   await interact();
   await stage('complete');
   assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
   await stop();
   await page.locator('#kfplay').click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   assert.equal(await page.evaluate(()=>KiGame.player.level),7);
   assert.equal(await page.evaluate(()=>KiNamekFlight.active()),false);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(name+' chapter picker, save isolation, Dende rescue and return passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
