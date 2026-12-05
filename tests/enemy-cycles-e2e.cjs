// HR3: the five original Earth enemies play drawn idle/walk/telegraph/attack/hurt cycles
// from assets/encounter-motion/<kind>.webp in every direction, through one render path.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-enemy-cycles';
const kinds=['bandit','thug','ninja','soldier','brute'];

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
  window.cycleProof={live:{},legacy:0};
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   const src=image.src||'';
   const hit=src.match(/encounter-motion\/(bandit|thug|ninja|soldier|brute)\.webp/);
   if(hit&&this.canvas.isConnected)(cycleProof.live[hit[1]]??=new Set()).add(args[0]/128+','+args[1]/192);
   if(/(21_npc|22_npc_combat)\/(bandit|thug|ninja|soldier|brute)-/.test(src))cycleProof.legacy++;
   return original.call(this,image,...args);
  };
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#kfplay').click();
 await page.waitForFunction(()=>window.KiGame?.player&&KiEncounterMotion?.earth);
 // An Earth fight: one of each enemy around the hero, close enough to engage.
 await page.evaluate(kinds=>{
  const p=KiGame.player;
  Object.assign(p,{vx:0,vy:0});
  kinds.forEach((kind,i)=>{
   const a=i/kinds.length*Math.PI*2;
   KiGame.spawnEnemy({id:'hr3-'+kind,kind,x:p.x+Math.cos(a)*46,y:p.y+Math.sin(a)*34,level:1});
  });
 },kinds);
 await page.waitForTimeout(2600);
 fs.mkdirSync(out,{recursive:true});
 await page.screenshot({path:path.join(out,name+'-earth-fight.png')});
 const live=await page.evaluate(()=>Object.fromEntries(Object.entries(cycleProof.live).map(([k,v])=>[k,v.size])));
 const legacy=await page.evaluate(()=>cycleProof.legacy);
 for(const kind of kinds)assert.ok(live[kind]>=3,kind+' animates in the live fight: '+JSON.stringify(live));
 assert.equal(legacy,0,'no legacy single-pose Earth enemy sheet is drawn');

 // Step every clip through its state for each kind and direction.
 const report=await page.evaluate(async kinds=>{
  const ink=document.createElement('canvas').getContext('2d');
  const native=ink.drawImage.bind(ink);
  let cel=null;
  ink.drawImage=(image,...args)=>{cel=[args[0]/128,args[1]/192,image.src];return native(image,...args)};
  const {clips}=KiEncounterMotion.earth;
  const steps={
   idle:n=>[{},n*.2],
   walk:n=>[{walking:true,gait:n/12*Math.PI*2},0],
   telegraph:n=>[{attack:{time:.3*n/10,windup:.3}},0],
   attack:n=>[{attack:{time:.3+.22*n/10,windup:.3}},0],
   hurt:n=>[{hurt:.1-.1*n/10},0]
  };
  const result={};
  for(const kind of kinds){
   const base={x:60,y:120,kind,phase:0};
   for(;;){   // drawEnemy draws nothing until the sheet has loaded
    cel=null;
    KiLibrarySprites.drawEnemy(ink,base,'down',0);
    if(cel)break;
    await new Promise(r=>requestAnimationFrame(r));
   }
   result[kind]={};
   for(const [clip,step] of Object.entries(steps)){
    result[kind][clip]=[];
    for(const dir of ['down','up','left','right']){
     const frames=[];
     for(let n=0;n<10;n++){
      const [state,t]=step(n);
      cel=null;
      KiLibrarySprites.drawEnemy(ink,{...base,...state},dir,t);
      frames.push(cel&&cel[2].includes('/'+kind+'.webp')?[cel[0]-clips[clip].start,cel[1]]:null);
     }
     result[kind][clip].push(frames);
    }
   }
  }
  return {result,clips};
 },kinds);
 for(const kind of kinds){
  for(const [clip,rows] of Object.entries(report.result[kind])){
   const count=report.clips[clip].count;
   rows.forEach((frames,row)=>{
    assert.ok(frames.every(f=>f&&f[0]>=0&&f[0]<count&&f[1]===row),`${kind} ${clip} row ${row} stays in its clip: ${JSON.stringify(frames)}`);
    const seen=new Set(frames.map(f=>f[0]));
    assert.ok(seen.size>=Math.min(count,3),`${kind} ${clip} row ${row} advances frames: ${[...seen]}`);
    const order=frames.map(f=>f[0]);
    if(!report.clips[clip].loop||clip==='walk')assert.ok(order.every((f,i)=>!i||f>=order[i-1]),`${kind} ${clip} plays forward`);
   });
  }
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
  console.log('Earth enemies play drawn idle, walk, telegraph, attack and hurt cycles in every direction on desktop and mobile');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
