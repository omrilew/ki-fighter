const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const output=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-surface';
 fs.mkdirSync(output,{recursive:true});
 try{
  for(const [name,profile] of [['desktop',{viewport:{width:1100,height:750}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(profile);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.scoutFrames={walk:new Set(),telegraph:new Set(),attack:new Set()};
    window.scoutDesigns=new Set();
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     const match=image.src?.match(/assets\/frieza-force\/([a-z-]+)\/(idle|walk|telegraph|attack)(?:-left)?\.png(?:\?|$)/);
     if(match&&this.canvas.id==='kfc'){
      scoutDesigns.add(match[1]);
      scoutFrames[match[2]]?.add(args[0]);
     }
     return draw.call(this,image,...args);
    };
    const key='ki-fighter-cedar-journey-v1';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
     version:6,step:'meet',trainingStory:'converged',story:{stage:'victory'},
     stats:{level:16,str:25,dex:2},otherworld:{stage:'complete',gate:3},
     gohanTraining:{stage:'complete',arcVersion:2},
     saiyanArrival:{stage:'saiyan-victory',piccoloFell:true},
     expeditionPrep:{briefed:true,complete:true,parts:['pod-scanner','reserve-kit']},
     namekFlight:{stage:'landed'}
    }));
   });
   async function load(){
    await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await page.waitForFunction(()=>KiGame.isPlaying()&&KiNamekFlight.landed());
   }
   async function talk(){
    await page.locator('#kfinteract').click();
    const choices=page.locator('#kfstory-choices');
    const next=choices.getByRole('button',{name:'Next',exact:true});
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='surface');
    while(await next.isVisible()){
     await next.click();
     if(await page.locator('#kfstory-title').textContent()==='Frieza Force Scout'){
      await page.waitForFunction(()=>scoutDesigns.size===3);
      await page.waitForTimeout(320);
      await page.screenshot({path:path.join(output,name+'-scouter-cutscene.png')});
     }
    }
    await choices.getByRole('button',{name:'Continue',exact:true}).click();
    await page.waitForFunction(()=>KiGame.isPlaying()&&!KiNamekFlight.cutscene());
   }
   async function travel(key,test){
    await page.keyboard.down(key);
    try{await page.waitForFunction(test)}finally{await page.keyboard.up(key)}
   }
   const stage=step=>page.waitForFunction(step=>KiNamekSurface.save().stage===step,step);
   const fly=()=>name==='mobile'?page.locator('[data-a=fly]').tap():page.keyboard.press('f');
   await load();
   await stage('signal');
   await page.keyboard.press('m');
   const map=page.locator('#kfmenu-map-view');
   await map.waitFor({state:'visible'});
   await page.locator('[data-map-action=world]').click();
   const overview=await map.evaluate(canvas=>canvas.toDataURL());
   await page.screenshot({path:path.join(output,name+'-planet-map.png')});
   await page.locator('[data-map-action=center]').click();
   assert.notEqual(await map.evaluate(canvas=>canvas.toDataURL()),overview);
   await page.locator('[data-map-action=world]').click();
   assert.equal(await map.evaluate(canvas=>canvas.toDataURL()),overview);
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>KiGame.isPlaying());
   assert.equal(await page.locator('[data-a=surge]').isVisible(),false);
   await talk();
   await stage('hideout');
   await fly();
   await page.waitForFunction(()=>KiGame.player.fly);
   await travel('ArrowRight',()=>KiGame.player.x>KiNamekGeo.X(1121));
   await travel('ArrowUp',()=>KiGame.player.y<KiNamekGeo.Y(461));
   await fly();
   await page.waitForFunction(()=>!KiGame.player.fly);
   if(!await page.evaluate(()=>KiNamekSurface.nearby())){
    await travel('ArrowLeft',()=>KiNamekSurface.nearby());
   }
   await page.screenshot({path:path.join(output,name+'-hideout.png')});
   const before=await page.evaluate(()=>KiGame.player.hp);
   await talk();
   await stage('patrol');
   await page.waitForFunction(()=>KiGame.enemies().filter(e=>e.id.startsWith('namek-shore-scout-')).length===3);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.walking&&
    e.id.startsWith('namek-shore-scout-')&&Math.hypot(e.x-e.homeX,e.y-e.homeY)>4));
   await page.waitForFunction(()=>KiGame.enemies().some(e=>
    e.attack?.lunge&&e.attack.time>e.attack.windup+.05));
   await page.waitForFunction(()=>scoutFrames.walk.size>=3&&
    scoutFrames.telegraph.size>=2&&scoutFrames.attack.size>=2);
   await page.waitForFunction(before=>KiGame.player.hp<before,before);
   await page.screenshot({path:path.join(output,name+'-patrol.png')});
   for(const suffix of ['west','east','south']){
    const id='namek-shore-scout-'+suffix;
    // Position for a melee strike so the test covers combat routing and save state.
    for(let attempt=0;attempt<25;attempt++){
     const alive=await page.evaluate(id=>{
      const target=KiGame.enemies().find(e=>e.id===id);
      if(!target)return false;
      Object.assign(KiGame.player,{x:target.x-15,y:target.y,vx:0,vy:0,fx:1,fy:0,faceAngle:0});
      return true;
     },id);
     if(!alive)break;
     await page.keyboard.press('j');
     await page.waitForTimeout(290);
    }
    await page.waitForFunction(id=>KiNamekSurface.save().cleared.includes(id),id);
    await load();
   }
   await stage('report');
   assert.equal(await page.evaluate(()=>KiGame.enemies().filter(e=>e.id.startsWith('namek-shore-scout-')).length),0);
   await page.evaluate(()=>Object.assign(KiGame.player,KiNamekGeo.at(1127,449)));
   await talk();
   await stage('complete');
   await load();
   await stage('complete');
   await page.screenshot({path:path.join(output,name+'-complete.png')});
   // Optional patrols stay away from the hideout: no hostile soldier closes on the hero there.
   await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekGeo.at(1127,448),vx:0,vy:0}));
   await page.waitForTimeout(3000);
   assert.deepEqual(await page.evaluate(()=>KiGame.enemies().filter(e=>e.hp>0&&Math.hypot(e.x-KiGame.player.x,e.y-KiGame.player.y)<120).map(e=>e.id)),[]);
   const patrols=[[641,521,'crimson-crest','lavender-spike'],[763,574,'orange-cyclops','gold-reptile'],
    [1033,491,'four-arm','pink-amphibian'],[1200,518,'silver-scouter','tusked-heavy']];
   for(const [x,y,...fighters] of patrols){
    await page.evaluate(([x,y])=>Object.assign(KiGame.player,{...KiNamekGeo.at(x,y),vx:0,vy:0}),[x,y]);
    await page.waitForFunction(ids=>ids.every(id=>KiGame.enemies().some(e=>e.variant==='frieza-'+id)&&scoutDesigns.has(id)),fighters);
   }
   const optionalId='namek-reinforcement-orange-cyclops';
   await page.evaluate(id=>{
    const enemy=KiGame.enemies().find(e=>e.id===id);
    enemy.hp=1;
    Object.assign(KiGame.player,{x:enemy.x-15,y:enemy.y,vx:0,vy:0,fx:1,fy:0,faceAngle:0});
   },optionalId);
   await page.keyboard.press('j');
   await page.waitForFunction(id=>KiNamekSurface.save().cleared.includes(id),optionalId);
   await load();
   await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekGeo.at(763,574),vx:0,vy:0}));
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='frieza-gold-reptile'));
   assert.equal(await page.evaluate(id=>KiGame.enemies().some(e=>e.id===id),optionalId),false);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(name+' Namek shore, flight, combat, and resume passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
