const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-nail';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const mobile=profile==='mobile';
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   const action=mobile?'tap':'click';
   if(mobile){
    await page.locator('#kfchapter-open').tap();
    await page.locator('#kfchapter-select').selectOption('namek-nail');
    await page.getByRole('button',{name:'Start Test'}).tap();
   }else{
    await page.evaluate(()=>{
     const {save}=KiChapterTest.seed('namek-nail');
     localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'namek-wishes'}));
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
   }
   const stage=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value,{timeout:6000});
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   const interact=()=>page.locator('#kfinteract')[action]();
   const line=async(pattern)=>{
    assert.match(await page.locator('#kfstory-text').innerText(),pattern);
    await page.locator('#kfstory-choices button')[action]();
   };
   const cdp=mobile?await page.context().newCDPSession(page):null;
   const bounds=mobile?await page.locator('.stick').boundingBox():null;
   const steer=async(dx,dy,duration)=>{
    if(mobile){
     const length=Math.hypot(dx,dy),radius=bounds.width*.35;
     const point={x:bounds.x+bounds.width/2+radius*dx/length,y:bounds.y+bounds.height/2+radius*dy/length};
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
     await page.waitForTimeout(duration);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     const horizontal=Math.abs(dx)>Math.abs(dy)*.75,vertical=Math.abs(dy)>Math.abs(dx)*.75;
     const keys=[horizontal&&(dx<0?'ArrowLeft':'ArrowRight'),vertical&&(dy<0?'ArrowUp':'ArrowDown')].filter(Boolean);
     for(const key of keys)await page.keyboard.down(key);
     await page.waitForTimeout(duration);
     for(const key of keys)await page.keyboard.up(key);
    }
   };
   const delta=()=>page.evaluate(()=>{
    const p=KiGame.player,t=KiNamekRelay.target();
    return {dx:t.x-p.x,dy:t.y-p.y,hp:p.hp,water:KiNamekSurface.water(p.x,p.y),solid:KiNamekSurface.solid(t.x,t.y)};
   });
   const approach=async(flying,limit)=>{
    let view=await delta();
    if(flying)await page.evaluate(()=>{
     window.nailChannelCrossed=false;
     const sample=()=>{
      const p=KiGame.player;
      if(!p.fly||window.nailChannelCrossed)return;
      window.nailChannelCrossed=KiNamekSurface.water(p.x,p.y);
      requestAnimationFrame(sample);
     };
     sample();
    });
    assert.equal(view.solid,false,'the quest target is walkable');
    for(let attempt=0;Math.hypot(view.dx,view.dy)>limit&&attempt<60;attempt++){
     await steer(view.dx,view.dy,Math.hypot(view.dx,view.dy)>100?180:65);
     // Flight keeps about 20 px of momentum after the stick is released. Measure
     // only once Goku has stopped, so "within the limit" is where he lands.
     await page.waitForFunction(()=>Math.hypot(KiGame.player.vx,KiGame.player.vy)<4,null,{timeout:4000});
     view=await delta();
    }
    assert.ok(Math.hypot(view.dx,view.dy)<=limit,'reached the quest target: '+JSON.stringify(view));
    if(flying){assert.equal(view.water,false,'landed above shore');assert.equal(await page.evaluate(()=>window.nailChannelCrossed),true,'crossed the channel in flight')}
   };
   const fly=async(on)=>{
    if(mobile)await page.locator('[data-a=fly]').tap();else await page.keyboard.press('f');
    await page.waitForFunction(on=>KiGame.player.fly===on,on,{timeout:4000});
   };
   await stage('friezaNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   await fly(true);
   await approach(true,15);
   await fly(false);
   await interact();
   await line(/still breathing/);
   await line(/followed me/);
   await line(/draw the soldier away/);
   await stage('nailGuard');
   assert.equal(await page.evaluate(()=>KiNamekRelay.retry()),true);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-nail-pursuer'));
   const hit=page.locator('[data-a=hit]');
   const start=Date.now();
   let attackSeen=false;
   while(Date.now()-start<55000){
    const view=await page.evaluate(()=>{
     const e=KiGame.enemies().find(e=>e.id==='namek-nail-pursuer'&&e.hp>0),p=KiGame.player;
     return e&&{dx:e.x-p.x,dy:e.y-p.y,hp:p.hp,attack:!!e.attack};
    });
    if(!view)break;
    assert.ok(view.hp>0,'Goku survives the pursuer');
    if(view.attack&&!attackSeen){
     attackSeen=true;
     await shot('pursuit');
    }
    const distance=Math.hypot(view.dx,view.dy);
    if(distance>15)await steer(view.dx,view.dy,Math.min(140,Math.max(50,(distance-13)*8)));
    if(distance<42){
     if(mobile)await hit.tap();else await page.keyboard.press('j');
    }
    await page.waitForTimeout(60);
   }
   assert.equal(attackSeen,true,'the pursuer attacks in live combat');
   await stage('nailFusion');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level[action]();
   await approach(false,19);
   await interact();
   await line(/bought Dende time/);
   await line(/joining with me/);
   await page.waitForTimeout(925);
   await shot('fusion');
   await line(/Put your hand on my chest/);
   await line(/strength.*memories/);
   await line(/heading back/);
   await line(/I’ll catch up/);
   await stage('nailReport');
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('nailReport');
   }
   await fly(true);
   await approach(true,15);
   await fly(false);
   await interact();
   await line(/Dende’s with Bulma/);
   await line(/whole life under him/);
   await line(/fight with you/);
   await page.waitForTimeout(550);
   await shot('shoal');
   await line(/Above the water/);
   await stage('friezaBattleNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.match(await page.evaluate(()=>KiNamekRelay.objective()),/Confront Frieza/);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' cove flight, pursuer fight, Nail fusion and return to Raditz passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
