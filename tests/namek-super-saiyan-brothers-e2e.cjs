const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-super-saiyan-brothers';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']],['mobile-tall',{...devices['iPhone 13'],viewport:{width:390,height:844}}]]){
   const mobile=profile.startsWith('mobile');
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.addInitScript(()=>{
    window.raditzLanes=[];
    window.checkRaditzLane=(ally,target)=>{
     const p=KiGame.player,dx=target.x-ally.x,dy=target.y-ally.y;
     const px=p.x-ally.x,py=p.y-ally.y;
     const u=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy)));
     raditzLanes.push({stage:KiNamekRelay.save().stage,gap:Math.hypot(px,py),clearance:Math.hypot(px-u*dx,py-u*dy),between:u>0&&u<1});
    };
   });
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   const action=mobile?'tap':'click';
   if(mobile){
    await page.locator('#kfchapter-open').tap();
    await page.locator('#kfchapter-select').selectOption('namek-super-saiyan-brothers');
    await page.getByRole('button',{name:'Start Test'}).tap();
   }else{
    await page.evaluate(()=>{
     const {save}=KiChapterTest.seed('namek-super-saiyan-brothers');
     // A level-22 campaign save can spend 21 points: 8 STR, 8 KI, 5 DEX.
     Object.assign(save.stats,{str:9,kistat:9,dex:7});
     localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'namek-frieza-third'}));
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
   }
   const stage=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value,{timeout:6000});
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   const interact=()=>page.locator('#kfinteract')[action]();
   const line=async(pattern)=>{
    // Wait for the line to arrive: on slow CI phones the previous line can still be showing for a moment.
    await page.waitForFunction(([src,flags])=>new RegExp(src,flags).test(document.querySelector('#kfstory-text')?.innerText||''),[pattern.source,pattern.flags],{timeout:8000}).catch(()=>{});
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

   await stage('friezaFinalNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.journal().title),'Super Saiyan Brothers');
   assert.equal(await page.locator('[data-a=surge]').evaluate(e=>e.hidden),true);
   await page.evaluate(async()=>{
    const sprite=new Image();sprite.src='assets/encounter-motion/frieza-final.webp';await sprite.decode();
    const {cell,clips}=KiFriezaFinalMotion;
    if(sprite.naturalWidth!==Object.values(clips).reduce((n,c)=>n+c.count,0)*cell[0]||sprite.naturalHeight!==cell[1]*4)
     throw new Error('Final-form Frieza atlas differs from the manifest');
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
    const companion=new Image();companion.src='assets/cast-toon/raditz-ssj-motion.webp';await companion.decode();
    for(let row=0;row<4;row++){
     const poses=new Set();
     for(let frame=0;frame<4;frame++){
      ctx.clearRect(0,0,width,height);
      ctx.drawImage(companion,frame*width,row*height,width,height,0,0,width,height);
      const data=ctx.getImageData(0,145,width,height-145).data;
      poses.add(Array.from(data.filter((_,i)=>i%4===3),alpha=>alpha>128?1:0).join(''));
     }
     if(poses.size!==4)throw new Error('Super Saiyan Raditz requires four grounded walk poses in each direction');
    }
    for(const faceAngle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
     for(const poseClip of ['charge','beam']){
      const muzzle=KiEncounterSprites.muzzle({variant:'frieza-final',faceAngle,poseClip,poseProgress:.7},0);
      if(!muzzle||muzzle.y>=0)throw new Error('Death Beam must align with the palm in every direction');
     }
    }
   });
   await interact();
   await page.waitForTimeout(1200);
   await shot('final-form');
   await line(/waiting for something bigger/);
   await line(/I’ll take the front/);
   await page.evaluate(()=>{
    window.baseTeam={raditz:0,vegeta:0};

    const volley=KiGame.raditzVolley,strike=KiGame.allyStrike;
    KiGame.raditzVolley=(ally,target,multiplier)=>{
     if(target.id==='namek-frieza-last-stand'&&!ally.surge){baseTeam.raditz++;checkRaditzLane(ally,target)}
     return volley(ally,target,multiplier);
    };
    KiGame.allyStrike=(target,amount)=>{
     if(target.id==='namek-frieza-last-stand')baseTeam.vegeta++;
     return strike(target,amount);
    };
   });
   await line(/all three of us/);
   await stage('friezaFinalBase');
   assert.equal(await page.evaluate(()=>KiGame.player.surge),false);
   assert.ok(await page.locator('[data-a=surge]').evaluate(e=>e.hidden));
   const hitBounds=mobile?await page.locator('[data-a=hit]').boundingBox():null;
   const tapHit=async()=>{
    if(!mobile){await page.keyboard.press('j');return}
    const point={x:hitBounds.x+hitBounds.width/2,y:hitBounds.y+hitBounds.height/2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   };
   await page.waitForFunction(()=>baseTeam.raditz>0&&baseTeam.vegeta>0,null,{timeout:10000});
   assert.ok((await page.evaluate(()=>raditzLanes)).every(lane=>lane.gap>=27&&(!lane.between||lane.clearance>=15)),'base Raditz fires from a clear flank');
   await shot('three-saiyans');
   const lastStandDeadline=Date.now()+55000;
   while(Date.now()<lastStandDeadline){
    const remaining=await page.evaluate(()=>{
     if(KiNamekRelay.save().stage!=='friezaFinalBase')return null;
     const enemy=KiGame.enemies().find(e=>e.id==='namek-frieza-last-stand'),p=KiGame.player;
     return enemy?[enemy.x-p.x,enemy.y-p.y]:null;
    });
    if(!remaining)break;
    const distance=Math.hypot(...remaining);
    if(distance>34)await steer(...remaining,85);
    if(distance<44&&await page.evaluate(()=>KiGame.isPlaying()))await tapHit();
    await page.waitForTimeout(110);
   }
   await stage('friezaFinalFall');
   await page.waitForTimeout(900);
   await shot('team-falls');
   await line(/Was that everything/);
   await line(/destroyed our home/);
   await page.waitForTimeout(1800);
   await shot('vegeta-falls');
   await line(/don’t make the same mistake/);
   await line(/He’s breathing/);
   assert.equal(await page.evaluate(()=>KiNamekRelay.brothersAwakened()),false);
   await page.waitForTimeout(2920);
   await shot('super-saiyan-brothers');
   await line(/What are you two doing/);
   await line(/I can feel it/);
   await line(/Krillin, stay back/);
   await stage('friezaFinalFight');
   assert.equal(await page.evaluate(()=>KiGame.player.surge),true);
   await page.waitForFunction(()=>!document.querySelector('[data-a=surge]').hidden);
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('friezaFinalFight');
    assert.equal(await page.evaluate(()=>KiGame.player.surge),true);
   }
   assert.equal(await page.evaluate(()=>KiNamekRelay.retry()),true);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-frieza-final'));
   await page.evaluate(()=>{
    const volley=KiGame.raditzVolley;
    window.ssjAllyVolleys=0;
    window.raditzFrames=new Set();
    const blit=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(image.src?.includes('/raditz-ssj-motion.webp'))window.raditzFrames.add(args[0]/128);
     return blit.call(this,image,...args);
    };
    KiGame.raditzVolley=(ally,target,multiplier)=>{
     if(target.variant==='frieza-final'&&ally.surge&&multiplier>2){window.ssjAllyVolleys++;checkRaditzLane(ally,target)}
     return volley(ally,target,multiplier);
    };
   });
   // Hold position without attacking. This checks damage, rather than only
   // counting calls to the volley renderer or the companion's windup.
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-frieza-final'&&e.hp<e.max),
    null,{timeout:10000});
   await shot('raditz-support');
   await page.waitForFunction(()=>{
    const notice=document.querySelector('#kfnotice');
    if(notice.hidden||!notice.textContent.includes('SUPER SAIYAN RADITZ · DOUBLE SUNDAY'))return false;
    KiGame.addConsumable('senzu',1);
    return true;
   },null,{timeout:10000});
   const callouts=await page.evaluate(()=>{
    const box=selector=>document.querySelector(selector).getBoundingClientRect();
    const notice=box('#kfnotice'),toast=box('.item-toast'),boss=box('#kfboss');
    return {item:document.querySelector('.item-toast strong').textContent,
     docked:[notice,toast].every(r=>r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=boss.bottom&&r.bottom<innerHeight/3),
     separate:notice.right<=toast.left||notice.bottom<=toast.top||toast.right<=notice.left||toast.bottom<=notice.top,
     bounds:{notice:notice.toJSON(),toast:toast.toJSON(),boss:boss.toJSON(),height:innerHeight}};
   });
   const {bounds:calloutBounds,...calloutLayout}=callouts;
   assert.deepEqual(calloutLayout,{item:'Senzu Bean',docked:true,separate:true},
    profile+' callouts fit in the top third without overlap '+JSON.stringify(calloutBounds));
   await page.waitForTimeout(240);
   await shot('combat-callouts');
   async function fight(id,beam,proof){
    let beamSeen=false;
    const start=Date.now();
    while(Date.now()-start<65000){
     const view=await page.evaluate(id=>{
      const e=KiGame.enemies().find(e=>e.id===id&&e.hp>0),p=KiGame.player;
      return e&&{dx:e.x-p.x,dy:e.y-p.y,hp:p.hp,beam:e.attack?.time<e.attack?.windup?e.attack.special?.name:null};
     },id);
     if(!view)break;
     assert.ok(view.hp>0,'Goku survives '+id);
     if(view.beam===beam&&!beamSeen){
      const label=await page.evaluate(()=>{
       const el=document.querySelector('#kfboss-attack');
       if(el.hidden)return null;
       const r=el.getBoundingClientRect(),meter=document.querySelector('#kfboss').getBoundingClientRect();
       return {text:el.textContent,clear:r.width>0&&r.top>=meter.bottom&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight};
      });
      if(label){
       assert.deepEqual(label,{text:beam,clear:true},profile+' boss windup label fits below the boss meter');
       beamSeen=true;
       await shot(proof);
      }
     }
     const distance=Math.hypot(view.dx,view.dy);
     if(distance>15)await steer(view.dx,view.dy,Math.min(135,Math.max(48,(distance-12)*8)));
     if(distance<40)await tapHit();
     await page.waitForTimeout(55);
    }
    assert.equal(beamSeen,true,beam+' has a live telegraph');
   }
   await fight('namek-frieza-final','Death Beam','death-beam');
   await stage('friezaFullPower');
   assert.ok(await page.evaluate(()=>window.ssjAllyVolleys>0),'Raditz attacks Frieza with Double Sunday');
   const raditzFrames=await page.evaluate(()=>[...window.raditzFrames]);
   assert.ok(raditzFrames.some(i=>i===4||i===5)&&raditzFrames.some(i=>i===6||i===7),'Raditz renders a windup and a Double Sunday release');
   await line(/already giving ground/);
   await page.waitForTimeout(1940);
   await shot('full-power');
   await line(/One hundred percent/);
   await line(/We can win this/);
   await stage('friezaFullFight');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-frieza-full-power'&&e.fullPower===1));
   assert.ok(await page.evaluate(()=>KiGame.player.surge));
   const proportions=await page.evaluate(()=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const frieza=KiGame.enemies().find(e=>e.id==='namek-frieza-full-power');
    const frame={...frieza,attack:null,poseClip:'beam',poseProgress:.7};
    const widths=[];
    ctx.drawImage=(...args)=>widths.push(args[7]);
    const normal={...frame,fullPower:0};
    const powered={...frame,fullPower:1};
    KiEncounterSprites.draw(ctx,normal,frame.faceAngle,0);
    KiEncounterSprites.draw(ctx,powered,frame.faceAngle,0);
    return {widths,muzzles:[normal,powered].map(actor=>KiEncounterSprites.muzzle(actor,0))};
   });
   assert.ok(proportions.widths[0]>0);
   assert.equal(proportions.widths[0],proportions.widths[1],'100% keeps the original sprite proportions');
   assert.deepEqual(proportions.muzzles[0],proportions.muzzles[1],'100% keeps the beam anchored to the palm');
   await page.evaluate(()=>{
    const defeat=KiNamekSurface.onDefeat,draw=KiEncounterSprites.draw;
    window.aftermath={grounded:0,duplicate:0};
    KiNamekSurface.onDefeat=enemy=>{
     if(enemy.id==='namek-frieza-full-power'){
      const report=KiNamekGeo.at(966,626);
      // Reproduce a final hit that leaves Goku where the wounded Vegeta appears.
      Object.assign(KiGame.player,{x:report.x-17,y:report.y-9});
     }
     return defeat(enemy);
    };
    KiEncounterSprites.draw=(c,actor,...args)=>{
     if(actor.id==='namek-frieza-full-power'&&KiNamekRelay.save().stage==='friezaFinalReport'){
      if(actor.groundedProgress===1)aftermath.grounded++;
      else aftermath.duplicate++;
     }
     return draw(c,actor,...args);
    };
   });
   await fight('namek-frieza-full-power','Full-Power Death Beam','full-power-death-beam');
   await stage('friezaFinalReport');
   await page.waitForFunction(()=>aftermath.grounded>0);
   assert.equal(await page.evaluate(()=>aftermath.duplicate),0,'only the grounded report Frieza renders');
   assert.ok(await page.evaluate(()=>{
    const p=KiGame.player,spot=KiNamekRelay.target();
    return !KiNamekSurface.solid(p.x,p.y)&&(Math.abs(p.x-(spot.x-17))>=27||Math.abs(p.y-(spot.y-9))>=39);
   }),'Goku stands clear of the wounded Vegeta on land');
   await shot('aftermath');
   const lanes=await page.evaluate(()=>raditzLanes.filter(lane=>lane.stage!=='friezaFinalBase'));
   assert.ok(lanes.length&&lanes.every(lane=>lane.gap>=27&&(!lane.between||lane.clearance>=15)),'Super Saiyan Raditz keeps his volleys clear of Goku');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level[action]();
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('friezaFinalReport');
   }
   for(let attempt=0;attempt<30&&!(await page.locator('#kfinteract').isVisible());attempt++){
    const [dx,dy]=await page.evaluate(()=>{
     const p=KiGame.player,t=KiNamekRelay.target();return [t.x-p.x,t.y-p.y];
    });
    if(Math.hypot(dx,dy)>3)await steer(dx,dy,80);
   }
   await interact();
   await page.waitForTimeout(1150);
   await shot('frieza-defeated');
   await line(/I gave it everything/);
   await line(/aiming at Krillin/);
   await line(/Vegeta’s alive/);
   await line(/bring everyone home/);
   await stage('friezaFinalBeyond');
   if(!mobile){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#kfplay').click();
    await stage('friezaFinalBeyond');
   }
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.equal(await page.locator('[data-a=surge]').evaluate(e=>e.hidden),false);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' three-Saiyan last stand, brothers’ awakening, both transformed fights and Frieza’s defeat passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
