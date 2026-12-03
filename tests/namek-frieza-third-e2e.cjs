const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-frieza-third';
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
    await page.locator('#kfchapter-select').selectOption('namek-frieza-third');
    await page.getByRole('button',{name:'Start Test'}).tap();
   }else{
    await page.evaluate(()=>{
     const {save}=KiChapterTest.seed('namek-frieza-third');
     localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'namek-frieza-second'}));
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

   await stage('friezaThirdNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.journal().title),'Under Fire');
   await page.evaluate(async()=>{
    const sprite=new Image();sprite.src='assets/encounter-motion/frieza-third.webp';await sprite.decode();
    const {cell,clips}=KiFriezaThirdMotion;
    if(sprite.naturalWidth!==Object.values(clips).reduce((n,c)=>n+c.count,0)*cell[0]||sprite.naturalHeight!==cell[1]*4)
     throw new Error('Third-form Frieza atlas differs from the manifest');
    const canvas=document.createElement('canvas');
    const [width,height]=cell;
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    for(let row=0;row<4;row++){
     const {start,count}=clips.walk;
     const poses=new Set();
     for(let frame=0;frame<count;frame++){
      ctx.clearRect(0,0,width,height);
      ctx.drawImage(sprite,(start+frame)*width,row*height,width,height,0,0,width,height);
      const mask=[];
      const lowerBody=ctx.getImageData(0,145,width,height-145).data;
      for(let i=3;i<lowerBody.length;i+=4)mask.push(lowerBody[i]>128?1:0);
      poses.add(mask.join(''));
     }
     if(poses.size!==count)throw new Error('Walk requires distinct leg poses in each direction');
    }
    for(const faceAngle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
     for(const poseClip of ['charge','beam']){
      const muzzle=KiEncounterSprites.muzzle({variant:'frieza-third',faceAngle,poseClip,poseProgress:.7},0);
      if(!muzzle||muzzle.y>=0)throw new Error('Death Cannon must align with the palm in every direction');
     }
    }
   });
   await interact();
   await page.waitForTimeout(1400);
   await shot('arrival');
   await line(/Try it again/);
   await line(/Keep moving/);
   await line(/from the flank/);
   await stage('friezaThirdFight');
   assert.equal(await page.evaluate(()=>KiNamekRelay.retry()),true);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-frieza-third'));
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
     if(target.variant==='frieza-third')window.friezaAllyVolleys++;
     return volley(ally,target,multiplier);
    };
   });
   let beamSeen=false;
   const start=Date.now();
   while(Date.now()-start<60000){
    const view=await page.evaluate(()=>{
     const e=KiGame.enemies().find(e=>e.id==='namek-frieza-third'&&e.hp>0),p=KiGame.player;
     return e&&{dx:e.x-p.x,dy:e.y-p.y,hp:p.hp,beam:e.attack?.special?.name};
    });
    if(!view)break;
    assert.ok(view.hp>0,'Goku survives third-form Frieza');
    if(view.beam==='Death Cannon'&&!beamSeen){
     beamSeen=true;
     await shot('death-cannon');
    }
    const distance=Math.hypot(view.dx,view.dy);
    if(distance>15)await steer(view.dx,view.dy,Math.min(135,Math.max(48,(distance-12)*8)));
    if(distance<40){
     if(mobile)await hit.tap();else await page.keyboard.press('j');
    }
    await page.waitForTimeout(55);
   }
   await stage('friezaThirdReport');
   assert.equal(beamSeen,true,'Frieza telegraphs Death Cannon in live combat');
   assert.ok(await page.evaluate(()=>window.friezaAllyVolleys>0),'Raditz attacks Frieza with Double Sunday');
   const raditzFrames=await page.evaluate(()=>[...window.raditzFrames]);
   assert.ok(raditzFrames.filter(i=>i<4).length>=2,'Raditz cycles through more than one grounded walk cel');
   assert.ok(raditzFrames.some(i=>i===4||i===5)&&raditzFrames.some(i=>i===6||i===7),'Raditz renders a windup and a Double Sunday release');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level[action]();
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('friezaThirdReport');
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
   await line(/bought us time/);
   await line(/preparing to change/);
   await line(/One more form/);
   await stage('friezaFinalNext');
   await page.locator('#kftbc').waitFor({state:'visible'});
   assert.match(await page.locator('#kftbc').innerText(),/shedding his armor/);
   await page.locator('#kftbc-continue')[action]();
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('friezaFinalNext');
    assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   }
   assert.equal(await page.locator('[data-a=surge]').evaluate(e=>e.hidden),true);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' third-form reveal, Death Cannon, duel and the final-form handoff passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
