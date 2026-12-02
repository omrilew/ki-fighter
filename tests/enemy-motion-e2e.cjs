const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');

async function check(page){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 const results=await page.evaluate(async()=>{
  const entries=Object.keys(KiEncounterMotion.roster);
  const ink=document.createElement('canvas').getContext('2d');
  const native=ink.drawImage.bind(ink);
  let cel;
  ink.drawImage=(image,...args)=>{
   cel=[args[0],args[1]];
   return native(image,...args);
  };
  const states={
   idle:[{},.65],walk:[{walking:true,gait:3.2},0],
   telegraph:[{attack:{time:.2,windup:.3}},0],
   attack:[{attack:{time:.42,windup:.3}},0],
   hurt:[{hurt:.03},0],ko:[{koTime:.09},0]
  };
  const [width,height]=KiEncounterMotion.cell;
  const order=Object.keys(KiEncounterMotion.clips);
  const starts=Object.fromEntries(order.map((name,i)=>[name,order.slice(0,i).reduce((n,clip)=>n+KiEncounterMotion.clips[clip],0)]));
  const results={};
  for(const variant of entries){
   const base={x:80,y:90,variant,phase:0};
   while(!KiEncounterSprites.draw(ink,base,0,0)){
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
   results[variant]=[];
   for(const [action,[state,t]] of Object.entries(states)){
    const offsets=[];
    for(const angle of [Math.PI/2,-Math.PI/2,Math.PI,0]){
     KiEncounterSprites.draw(ink,{...base,...state},angle,t);
     offsets.push([cel[0]/width-starts[action],cel[1]/height]);
    }
    results[variant].push([KiEncounterMotion.clips[action],offsets]);
   }
  }
  return results;
 });
 assert.equal(Object.keys(results).length,10);
 for(const clips of Object.values(results)){
  for(const [count,offsets] of clips){
   assert.deepEqual(offsets.map(([,row])=>row),[0,1,2,3]);
   assert.ok(offsets.every(([frame])=>frame>=0&&frame<count));
  }
 }
 assert.deepEqual(errors,[]);
}

(async()=>{
 const browser=await chromium.launch();
 try{
  for(const profile of [{viewport:{width:1100,height:750}},devices['iPhone 13']]){
   const page=await browser.newPage(profile);
   try{await check(page)}finally{await page.close()}
  }
  console.log('Encounter, training and Saiyan boss animation sheets rendered in every direction on desktop and mobile');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
