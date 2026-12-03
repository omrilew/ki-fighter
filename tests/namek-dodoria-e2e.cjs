const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-dodoria';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   if(profile==='desktop'){
    const heights=await page.evaluate(async()=>{
     const {cell:[w,h],clips,baseHeights}=KiDodoriaMotion;
     const image=new Image();
     image.src='assets/encounter-motion/frieza-dodoria.webp?v=grounded-2';
     await image.decode();
     const canvas=document.createElement('canvas');
     canvas.width=w;canvas.height=h;
     const context=canvas.getContext('2d',{willReadFrequently:true});
     return baseHeights.flatMap((height,row)=>['idle','walk','telegraph','attack','talk'].flatMap(name=>{
      const {start,count}=clips[name];
      return Array.from({length:count},(_,frame)=>{
       context.clearRect(0,0,w,h);
       context.drawImage(image,(start+frame)*w,row*h,w,h,0,0,w,h);
       const {data}=context.getImageData(0,0,w,h);
       const first=data.findIndex((alpha,index)=>index%4===3&&alpha>=128);
       const last=data.findLastIndex((alpha,index)=>index%4===3&&alpha>=128);
       return {name,row,frame,height:Math.floor(last/(w*4))-Math.floor(first/(w*4))+1,target:height};
      });
     }));
    });
    for(const {name,row,frame,height,target} of heights){
     assert(Math.abs(height-target)<=8,`Dodoria ${name} row ${row} frame ${frame} is ${height}px (expected ${target}±8)`);
    }
   }
   await page.locator('#kfchapter-open').click();
   await page.locator('#kfchapter-select').selectOption('dodoria');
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
   await state('reinforcements');
   await interact('pursuit-briefing');
   await state('ridge');
   await fly();
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>KiGame.player.x>KiNamekGeo.X(1510))}finally{await page.keyboard.up('ArrowRight')}
   await at(1516,518);
   await fly();
   await page.waitForFunction(()=>!KiGame.player.fly);
   await interact('dodoria-cutscene');
   await state('tail');
   await page.waitForFunction(()=>KiNamekSurface.target()?.x>KiNamekGeo.X(1527));
   await shot('ridge-pursuit');
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>KiGame.player.x>KiNamekGeo.X(1572))}finally{await page.keyboard.up('ArrowRight')}
   await state('confront');
   // the ridge path climbs to the duel ground: walk up to Dodoria
   if(!await page.evaluate(()=>KiNamekSurface.nearby())){
    await page.keyboard.down('ArrowUp');
    try{await page.waitForFunction(()=>KiNamekSurface.nearby())}finally{await page.keyboard.up('ArrowUp')}
   }
   await interact();
   await state('dodoria');
   await page.waitForFunction(()=>document.querySelector('#kfboss-name').textContent==='Dodoria');
   const enemy=()=>KiGame.enemies().find(e=>e.variant==='frieza-dodoria');
   await page.waitForFunction(enemy);
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='frieza-dodoria'&&e.attack?.lunge>0));
   await page.waitForFunction(()=>{
    const e=KiGame.enemies().find(e=>e.variant==='frieza-dodoria');
    return e?.attack?.special?.name==='Mouth Blast'&&e.attack.time>.12&&KiEncounterSprites.muzzle(e,0)?.y<-20;
   });
   await shot('mouth-blast');
   const before=await page.evaluate(()=>KiGame.player.hp);
   await page.keyboard.down('ArrowDown');
   try{await page.waitForFunction(()=>KiGame.enemies().some(e=>e.attack?.special?.name==='Mouth Blast'&&e.attack.time>e.attack.windup))}
   finally{await page.keyboard.up('ArrowDown')}
   assert.equal(await page.evaluate(()=>KiGame.player.hp),before,'sidestep the beam');
   const saved=await page.evaluate(()=>KiNamekSurface.save());
   await page.evaluate(saved=>{KiNamekSurface.load(saved);KiNamekSurface.retry()},saved);
   await state('dodoria');
   await page.waitForFunction(() => KiGame.enemies().some(e=>e.variant==='frieza-dodoria'&&e.hp===e.max));
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.variant==='frieza-dodoria'&&e.hp<e.max));
   await shot('raditz-support');
   let arrows=[];
   const started=Date.now();
   try{
    while(Date.now()-started<65000){
     const info=await page.evaluate(()=>{
      const e=KiGame.enemies().find(e=>e.variant==='frieza-dodoria'),p=KiGame.player;
      return e?{dx:e.x-p.x,dy:e.y-p.y,hp:p.hp,tell:e.attack?.special&&e.attack.time<e.attack.windup,
       perpendicular:[-e.attack?.y,e.attack?.x].map(v=>v||0)}:null;
     });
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
   await state('debrief');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level.click();
   await at(1569,524);
   await interact('zarbon-lead');
   await state('zarbon');
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' Dodoria pursuit, mouth blast dodge, retry, Raditz support, full battle, and Zarbon handoff passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
