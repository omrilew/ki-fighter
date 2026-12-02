const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,devices}=require('playwright');

const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const output=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-gohan-render-proof';

(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch();
 try{
  for(const [device,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(options);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
   await page.locator('#kfnew').click();
   await page.waitForFunction(()=>KiGame.isPlaying());
   await page.evaluate(()=>{
    KiGame.selectStoryFighter('gohan');
    const draw=KiCast.draw;
    KiCast.draw=function(context,id,x,y,options){
     const rendered=draw.apply(this,arguments);
     if(id==='gohan'&&x===KiGame.player.x&&y===KiGame.player.y)
      window.gohanDraw={rendered,dir:options.dir,fly:options.fly,walk:options.walk,lean:options.lean,flash:options.flash};
     return rendered;
    };
   });
   assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
   const waitForDraw=(predicate,arg)=>page.waitForFunction(predicate,arg,{timeout:5000});
   await waitForDraw(()=>gohanDraw?.rendered&&!gohanDraw.lean);
   await page.screenshot({path:output+'/'+device+'-gohan-idle.png'});
   for(const [key,direction] of [['w','up'],['s','down'],['a','left'],['d','right']]){
    await page.keyboard.down(key);
    await waitForDraw(direction=>gohanDraw.rendered&&gohanDraw.walk&&gohanDraw.dir===direction,direction);
    await page.keyboard.up(key);
   }
   await page.keyboard.press('f');
   await waitForDraw(()=>gohanDraw.rendered&&gohanDraw.fly);
   await page.screenshot({path:output+'/'+device+'-gohan-flight.png'});
   await page.keyboard.press('f');
   await page.keyboard.press('j');
   await waitForDraw(()=>gohanDraw.rendered&&gohanDraw.lean===.20);
   await page.keyboard.press('k');
   await waitForDraw(()=>gohanDraw.rendered&&gohanDraw.lean===.12);
   await page.keyboard.down('r');
   await waitForDraw(()=>gohanDraw.rendered&&gohanDraw.lean===-.08);
   await page.screenshot({path:output+'/'+device+'-gohan-charge.png'});
   await page.keyboard.up('r');
   await page.keyboard.down('b');
   await waitForDraw(()=>gohanDraw.rendered&&gohanDraw.lean===.12&&KiGame.player.beamCharge!==null);
   await page.keyboard.up('b');
   await page.evaluate(()=>Object.assign(KiGame.player,{hurt:.7,surge:true}));
   await waitForDraw(()=>gohanDraw.rendered&&gohanDraw.flash>.5);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('Original Gohan rendered on desktop and mobile through idle, all four walk directions, flight, melee, Ki shot, charge, beam gather and powered hit reaction');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
