// HR4: the Saibaman plays drawn idle/walk/telegraph/attack/hurt/KO cycles from
// assets/encounter-motion/saiyan-saibaman.webp in every direction, through the one
// KiEncounterSprites path; the old single-pose saiyan-bosses/saibaman.webp is never drawn.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-saibaman-cycles';

async function check(page,name){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.addInitScript(()=>{
  localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({
   version:6,step:'meet',story:{stage:'victory'},otherworld:{stage:'complete'},
   gohanTraining:{stage:'complete',arcVersion:2},saiyanArrival:{stage:'report',piccoloFell:true},
   party:[{level:20,str:180}]
  }));
  const original=CanvasRenderingContext2D.prototype.drawImage;
  window.cycleProof={live:new Set(),legacy:0};
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   const src=image.src||'';
   if(/encounter-motion\/saiyan-saibaman\.webp/.test(src)&&this.canvas.isConnected)cycleProof.live.add(args[0]/128+','+args[1]/192);
   if(/saiyan-bosses\/saibaman\.webp/.test(src))cycleProof.legacy++;
   return original.call(this,image,...args);
  };
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#kfplay').click();
 await page.waitForFunction(()=>window.KiGame?.player&&KiEncounterMotion?.saibaman);
 // Three Saibamen around the hero, close enough to engage.
 await page.evaluate(()=>{
  const p=KiGame.player;
  Object.assign(p,{vx:0,vy:0});
  for(let i=0;i<3;i++){
   const a=i/3*Math.PI*2+.4;
   KiGame.spawnEnemy({id:'hr4-saibaman-'+i,kind:'thug',variant:'saiyan-saibaman',
    x:p.x+Math.cos(a)*44,y:p.y+Math.sin(a)*32,level:1});
  }
 });
 await page.waitForTimeout(2600);
 fs.mkdirSync(out,{recursive:true});
 await page.screenshot({path:path.join(out,name+'-saibaman-fight.png')});
 const live=await page.evaluate(()=>cycleProof.live.size);
 assert.ok(live>=3,'Saibamen animate in the live fight: '+live+' cels');
 assert.equal(await page.evaluate(()=>cycleProof.legacy),0,'the old single-pose Saibaman sheet is never drawn');
 assert.equal(await page.evaluate(()=>KiEncounterSprites.koSpan({variant:'saiyan-saibaman',kind:'thug'}).time),1.25);

 // Step every clip through its state for each direction.
 const report=await page.evaluate(async()=>{
  const ink=document.createElement('canvas').getContext('2d');
  const native=ink.drawImage.bind(ink);
  let cel=null;
  ink.drawImage=(image,...args)=>{cel=[args[0]/128,args[1]/192,image.src];return native(image,...args)};
  const {clips}=KiEncounterMotion.saibaman;
  const steps={
   idle:n=>[{},n*.2],
   walk:n=>[{walking:true,gait:n/12*Math.PI*2},0],
   telegraph:n=>[{attack:{time:.3*n/10,windup:.3}},0],
   attack:n=>[{attack:{time:.3+.22*n/10,windup:.3}},0],
   hurt:n=>[{hurt:.1-.1*n/10},0],
   ko:n=>[{koTime:1.25-n*.07,koMax:1.25,koFall:true},0]
  };
  const angles=[Math.PI/2,-Math.PI/2,Math.PI,0];
  const base={x:60,y:120,kind:'thug',variant:'saiyan-saibaman',phase:0};
  for(;;){   // nothing is drawn until the sheet has loaded
   cel=null;
   KiSaiyanArrival.drawEnemy(ink,base);
   if(cel)break;
   await new Promise(r=>requestAnimationFrame(r));
  }
  const result={};
  for(const [clip,step] of Object.entries(steps)){
   result[clip]=[];
   angles.forEach(angle=>{
    const frames=[];
    for(let n=0;n<10;n++){
     const [state,t]=step(n);
     cel=null;
     const o={...base,...state,fx:Math.cos(angle),fy:Math.sin(angle),koAngle:angle};
     if(o.attack)Object.assign(o.attack,{x:o.fx,y:o.fy});
     KiEncounterSprites.draw(ink,o,angle,t,{height:24});
     frames.push(cel&&cel[2].includes('/saiyan-saibaman.webp')?[cel[0]-clips[clip].start,cel[1]]:null);
    }
    result[clip].push(frames);
   });
  }
  return {result,clips};
 });
 for(const [clip,rows] of Object.entries(report.result)){
  const count=report.clips[clip].count;
  rows.forEach((frames,row)=>{
   assert.ok(frames.every(f=>f&&f[0]>=0&&f[0]<count&&f[1]===row),`${clip} row ${row} stays in its clip: ${JSON.stringify(frames)}`);
   const seen=new Set(frames.map(f=>f[0]));
   assert.ok(seen.size>=Math.min(count,3),`${clip} row ${row} advances frames: ${[...seen]}`);
   const order=frames.map(f=>f[0]);
   if(!report.clips[clip].loop||clip==='walk')assert.ok(order.every((f,i)=>!i||f>=order[i-1]),`${clip} plays forward`);
  });
 }
 assert.deepEqual(errors,[]);
}

(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [name,profile] of [['desktop',{viewport:{width:1280,height:800}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(profile);
   try{await check(page,name)}finally{await page.close()}
  }
  console.log('The Saibaman plays drawn idle, walk, telegraph, attack, hurt and KO cycles in every direction on desktop and mobile');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
