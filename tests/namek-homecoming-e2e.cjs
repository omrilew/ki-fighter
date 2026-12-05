const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-homecoming';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const action=profile==='mobile'?'tap':'click';
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   const see=key=>page.screenshot({path:path.join(out,profile+'-'+key+'.png'),scale:'css'});
   const stage=key=>page.waitForFunction(key=>KiNamekRelay.save().stage===key,key);
   const open=()=>page.locator('#kfinteract')[action]();
   const next=async pattern=>{
    assert.match(await page.locator('#kfstory-text').innerText(),pattern);
    await page.locator('#kfstory-choices button')[action]();
   };
   await page.evaluate(()=>{
    const {save}=KiChapterTest.seed('namek-homecoming');
    localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'namek-full-power'}));
   });
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#kfplay')[action]();
   await stage('friezaFinalBeyond');
   assert.equal(await page.evaluate(()=>KiNamekRelay.ending()),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.peace()),true);
   await open();
   await next(/Namek is going to live/);
   await next(/Dende has the last pair/);
   await next(/everyone home/);
   await stage('namekRestore');
   const reach=async()=>{
    const fly=page.locator('[data-a=fly]');
    await fly[action]();
    await page.waitForFunction(()=>KiGame.player.fly);
    const position=await page.evaluate(()=>{
     const goal=KiNamekSurface.target(),p=KiGame.player;
     for(let radius=0;radius<23;radius+=3){
      for(let i=0;i<8;i++){
       const angle=i*Math.PI/4,x=goal.x+radius*Math.cos(angle),y=goal.y+radius*Math.sin(angle);
       if(KiNamekSurface.solid(x,y))continue;
       KiNamekSurface.flyMove(p,x-p.x,y-p.y);
       return Math.hypot(p.x-goal.x,p.y-goal.y);
      }
     }
     return null;
    });
    assert.ok(position!==null&&position<24,'objective has a clear landing point in reach');
    await fly[action]();
    await page.waitForFunction(()=>!KiGame.player.fly&&KiNamekSurface.nearby());
   };
   await reach();
   await see('damaged-village');
   assert.equal(await page.evaluate(()=>KiNamekRelay.restored()),false);
   const recordCues=()=>page.evaluate(()=>{
    window.homecomingCues=[];
    const sfx=KiAudio.sfx;
    KiAudio.sfx=name=>{homecomingCues.push(name);return sfx(name)};
   });
   await recordCues();
   await open();
   await next(/All seven/);
   await page.waitForTimeout(1400);
   await see('porunga');
   await next(/Speak your wishes/);
   await next(/everyone Frieza and his soldiers killed/);
   await see('revival');
   await next(/lives are restored/);
   await page.waitForTimeout(800);
   await see('restoration');
   await next(/Restore the homes/);
   await next(/land is whole/);
   await next(/scattered survivors/);
   await page.waitForTimeout(1100);
   await see('gurus-return');
   await next(/our people back/);
   await next(/Lights in the houses/);
   assert.deepEqual(await page.evaluate(()=>homecomingCues.filter(cue=>['portal','levelUp','quest','pickup'].includes(cue))),['portal','levelUp','quest','pickup']);
   await stage('namekDeparture');
   assert.equal(await page.evaluate(()=>KiNamekRelay.restored()),true);
   await see('restored-village');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#kfplay')[action]();
   await stage('namekDeparture');
   assert.equal(await page.evaluate(()=>KiNamekRelay.restored()),true);
   await reach();
   await recordCues();
   await open();
   await page.waitForFunction(()=>KiCast.clip('bulma')==='talk-motion'&&KiCast.clip('raditz')==='idle');
   await see('bulma-talking');
   await next(/Yardrat for invasion/);
   await page.waitForFunction(()=>KiCast.clip('raditz')==='talk-motion'&&KiCast.clip('bulma')==='idle');
   await see('raditz-talking');
   await next(/warn them/);
   await next(/where the other would be/);
   await page.waitForTimeout(620);
   await see('the-three-depart');
   await next(/teach all three/);
   await page.waitForTimeout(1150);
   await see('liftoff');
   assert.ok(await page.evaluate(()=>homecomingCues.includes('takeoff')),'liftoff plays a takeoff cue');
   await next(/Next stop, Yardrat/);
   await stage('yardratBound');
   const tbc=page.locator('#kftbc');
   await tbc.waitFor({state:'visible'});
   assert.match(await tbc.innerText(),/Namek lives.*departed for Yardrat/s);
   await page.locator('#kftbc-continue')[action]();
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#kfplay')[action]();
   await stage('yardratBound');
   assert.equal(await tbc.evaluate(e=>e.open),false);
   assert.equal(await page.evaluate(()=>KiNamekSurface.sideTargets().length),0);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-homecoming.webm'));
   console.log(profile+' Namek restored, departure verified, and ending resumed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
