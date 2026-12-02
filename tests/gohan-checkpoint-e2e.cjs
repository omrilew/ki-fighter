const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const key='ki-fighter-cedar-journey-v1';
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const output=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-gohan-edge-proof';
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<16;
(async()=>{
 require('node:fs').mkdirSync(output,{recursive:true});
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage(devices['iPhone 13']);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  const start=async(gohan)=>{
   await page.evaluate(({key,gohan})=>localStorage.setItem(key,JSON.stringify({
    version:4, step:'meet',story:{stage:'victory',raditzAt:[2668,270]},otherworld:{stage:'complete',gate:3},gohanTraining:gohan
   })),{key,gohan});
   await page.reload({waitUntil:'domcontentloaded',timeout:60000});
   await page.getByRole('button',{name:/Continue/}).first().tap();
   await page.waitForFunction(()=>window.KiGame?.isPlaying());
  };
  const state=()=>page.evaluate(()=>({x:KiGame.player.x,y:KiGame.player.y,actor:KiGame.activeFighter,quest:KiGohanTraining.save()}));
  await start({arcVersion:2,stage:'forage',gathered:[0],position:{x:9300,y:6268}});
  const outside=await state();
  console.log('Loaded cross-area save:',outside);
  assert(near(outside,{x:2275,y:352}),'Cross-area checkpoint resumes at Gohan camp');
  assert.deepEqual(outside.quest.gathered,[0]);
  await page.screenshot({path:output+'/safe-camp-resume.png',scale:'css'});
  await start({arcVersion:2,stage:'boar',gathered:[0,1],position:{x:2320,y:345}});
  const initial=await state();
  assert(near(initial,{x:2320,y:345}));
  await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='gohan-trial-boar'));
  await page.evaluate(()=>{
   KiGame.player.hp=1;
   const e=KiGame.enemies().find(e=>e.id==='gohan-trial-boar');
   e.x=KiGame.player.x+10;e.y=KiGame.player.y;e.cd=0;e.engaged=true;
  });
  await page.getByRole('button',{name:'Retry Journey'}).waitFor();
  await page.screenshot({path:output+'/gohan-boar-ko.png',scale:'css'});
  await page.getByRole('button',{name:'Retry Journey'}).tap();
  await page.waitForFunction(()=>KiGame.isPlaying()&&KiGame.player.hp>0);
  const retry=await state();
  assert.equal(retry.actor,'gohan');
  assert.equal(retry.quest.stage,'boar');
  assert.deepEqual(retry.quest.gathered,[0,1]);
  assert(near(retry,{x:2320,y:345}));
  await page.waitForFunction(()=>KiGame.enemies().filter(e=>e.id==='gohan-trial-boar').length===1);
  await page.screenshot({path:output+'/gohan-boar-retry.png',scale:'css'});
  await start({stage:'complete',gathered:[0,1]});
  assert.equal((await state()).quest.stage,'moon');
  assert.equal(await page.evaluate(()=>KiGohanTraining.completed()),false);
  await start({arcVersion:2,stage:'focus',gathered:[0,1],position:{x:2256,y:386},suspended:true});
  assert.equal(await page.evaluate(()=>KiGohanTraining.active()),false);
  assert.equal(await page.evaluate(()=>KiGohanTraining.objective()),'');
  assert.deepEqual(await page.evaluate(()=>KiGohanTraining.save().position),{x:2256,y:386});
  assert.equal(await page.evaluate(()=>KiGohanTraining.resume()),false,'startup cannot steal foreground');
  assert.equal(await page.evaluate(()=>KiGohanTraining.resume(true)),true);
  assert.equal((await state()).actor,'gohan');
  assert(near(await state(),{x:2256,y:386}));
  assert.equal(await page.evaluate(()=>{
   KiGohanTraining.suspend();
   Object.assign(KiGame.player,{x:500,y:100});
   KiGame.save();
   return KiGohanTraining.active();
  }),false);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ki-fighter-cedar-journey-v1')).gohanTraining.position),{x:2256,y:386});
  await page.screenshot({path:output+'/gohan-suspended-checkpoint.png',scale:'css'});
  await start({arcVersion:2,stage:'spar',gathered:[0,1],position:{x:2275,y:352}});
  await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='gohan-piccolo-spar'));
  await page.evaluate(()=>{
   const onDefeat=KiGohanTraining.onDefeat;
   KiGohanTraining.onDefeat=enemy=>{
    onDefeat(enemy);
    if(enemy.id==='gohan-piccolo-spar')
     window.piccoloDuringKO={stage:KiGohanTraining.save().stage,objects:KiGohanTraining.objects().length,
      interact:KiGohanTraining.nearby()};
   };
   KiGame.enemies().find(e=>e.id==='gohan-piccolo-spar').hp=0;
  });
  await page.waitForFunction(()=>window.piccoloDuringKO);
  assert.deepEqual(await page.evaluate(()=>piccoloDuringKO),{stage:'final',objects:0,interact:false});
  await page.waitForFunction(()=>KiGohanTraining.objects().length===1&&KiGohanTraining.nearby());
  await page.screenshot({path:output+'/piccolo-after-spar.png',scale:'css'});
  assert.deepEqual(errors,[]);
  console.log('Cross-area restore, quest-local restore, real boar KO retry, legacy First Night migration and suspended checkpoint resume passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
