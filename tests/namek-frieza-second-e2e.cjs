const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-frieza-second';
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
    await page.locator('#kfchapter-select').selectOption('namek-frieza-second');
    await page.getByRole('button',{name:'Start Test'}).tap();
   }else{
    await page.evaluate(()=>{
     const {save}=KiChapterTest.seed('namek-frieza-second');
     localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'namek-frieza'}));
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
    const distance=Math.hypot(dx,dy);
    if(mobile){
     const radius=bounds.width*.34;
     const point={x:bounds.x+bounds.width/2+radius*dx/distance,y:bounds.y+bounds.height/2+radius*dy/distance};
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
     await page.waitForTimeout(duration);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     const keys=[Math.abs(dx)>distance*.35&&(dx<0?'ArrowLeft':'ArrowRight'),
      Math.abs(dy)>distance*.35&&(dy<0?'ArrowUp':'ArrowDown')].filter(Boolean);
     for(const key of keys)await page.keyboard.down(key);
     await page.waitForTimeout(duration);
     for(const key of keys)await page.keyboard.up(key);
    }
   };

   await stage('friezaSecondNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.journal().title),'The Emperor Unbound');
   await page.evaluate(()=>{
    const surface=KiNamekSurface;
    for(const [x,y] of [[882,604],[918,567],[993,620],[931,660]]){
     const at=KiNamekGeo.at(x,y);
     if(surface.water(at.x,at.y)||surface.region(at.x,at.y)!=='Western Shoal')
      throw new Error('The expanded coast must be land and belong to Western Shoal');
    }
    for(const [x,y] of [[824,606],[979,567],[931,690]]){
     const at=KiNamekGeo.at(x,y);
     if(!surface.water(at.x,at.y))throw new Error('Western Shoal must retain its surrounding channels');
    }
   });
   await page.locator('#kfminimap-open')[action]();
   await page.waitForFunction(()=>document.querySelector('#kfmenu').open&&document.querySelector('#kfmenu').dataset.tab==='map');
   await shot('world-map');
   await page.locator('#kfmenu-close')[action]();
   const startY=await page.evaluate(()=>KiGame.player.y);
   const walkSouth=()=>page.evaluate(()=>KiGame.player.y>KiNamekGeo.Y(653)&&!KiGame.player.fly);
   for(let i=0;i<10&&!(await walkSouth());i++)await steer(0,1,120);
   assert.ok(await walkSouth(),'Goku can walk onto new ground south of the old shoreline');
   await shot('expanded-arena');
   for(let i=0;i<12;i++){
    const y=await page.evaluate(()=>KiGame.player.y);
    if(y-startY<12)break;
    await steer(0,-1,Math.min(120,Math.max(40,(y-startY)*7)));
   }

   await page.evaluate(async()=>{
    const sprite=new Image();sprite.src='assets/encounter-motion/frieza-second.webp';await sprite.decode();
    const {cell,clips}=KiFriezaSecondMotion;
    if(sprite.naturalWidth!==Object.values(clips).reduce((n,c)=>n+c.count,0)*cell[0]||sprite.naturalHeight!==cell[1]*4)
     throw new Error('Second-form Frieza atlas differs from the manifest');
   });
   await interact();
   await page.waitForTimeout(1400);
   await shot('arrival');
   await line(/front lines/);
   await line(/Ki just doubled/);
   await line(/cover the shoreline/);
   await stage('friezaSecondFight');
   assert.equal(await page.evaluate(()=>KiNamekRelay.retry()),true);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-frieza-second'));
   const hit=page.locator('[data-a=hit]');
   await page.evaluate(()=>{
    const volley=KiGame.raditzVolley;
    window.friezaAllyVolleys=0;
    window.raditzFrames=new Set();
    const blit=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(image.src?.includes('/raditz-motion.webp'))window.raditzFrames.add(args[0]/128);
     return blit.call(this,image,...args);
    };
    KiGame.raditzVolley=(ally,target,multiplier)=>{
     if(target.variant==='frieza-second')window.friezaAllyVolleys++;
     return volley(ally,target,multiplier);
    };
   });
   let beamSeen=false;
   const start=Date.now();
   while(Date.now()-start<60000){
    const view=await page.evaluate(()=>{
     const e=KiGame.enemies().find(e=>e.id==='namek-frieza-second'&&e.hp>0),p=KiGame.player;
     return e&&{dx:e.x-p.x,dy:e.y-p.y,hp:p.hp,beam:e.attack?.special?.name};
    });
    if(!view)break;
    assert.ok(view.hp>0,'Goku survives second-form Frieza');
    if(view.beam==='Seismic Burst'&&!beamSeen){
     beamSeen=true;
     await shot('seismic-burst');
    }
    const distance=Math.hypot(view.dx,view.dy);
    if(distance>15)await steer(view.dx,view.dy,Math.min(135,Math.max(48,(distance-12)*8)));
    if(distance<40){
     if(mobile)await hit.tap();else await page.keyboard.press('j');
    }
    await page.waitForTimeout(55);
   }
   await stage('friezaSecondReport');
   assert.equal(beamSeen,true,'Frieza telegraphs Seismic Burst in live combat');
   assert.ok(await page.evaluate(()=>window.friezaAllyVolleys>0),'Raditz attacks Frieza with Double Sunday');
   const raditzFrames=await page.evaluate(()=>[...window.raditzFrames]);
   assert.ok(raditzFrames.filter(i=>i<4).length>=2,'Raditz cycles through more than one grounded walk cel');
   assert.ok(raditzFrames.some(i=>i===4||i===5)&&raditzFrames.some(i=>i===6||i===7),'Raditz renders a windup and a Double Sunday release');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level[action]();
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('friezaSecondReport');
   }
   for(let attempt=0;attempt<30&&!(await page.locator('#kfinteract').isVisible());attempt++){
    const [dx,dy]=await page.evaluate(()=>{
     const p=KiGame.player,t=KiNamekRelay.target();return [t.x-p.x,t.y-p.y];
    });
    if(Math.hypot(dx,dy)>3)await steer(dx,dy,80);
   }
   await interact();
   await page.waitForTimeout(1000);
   await shot('piccolo');
   await line(/get clear/);
   await line(/strongest warrior/);
   await line(/back on his feet/);
   await line(/worse this can get/);
   await stage('friezaThirdNext');
   await page.locator('#kftbc').waitFor({state:'visible'});
   assert.match(await page.locator('#kftbc').innerText(),/Piccolo has joined the fight/);
   await page.locator('#kftbc-continue')[action]();
   assert.equal(await page.locator('[data-a=surge]').evaluate(e=>e.hidden),true);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' second-form reveal, Seismic Burst, duel and Piccolo’s rescue passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
