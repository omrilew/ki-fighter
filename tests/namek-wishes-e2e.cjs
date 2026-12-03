const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-wishes';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const mobile=profile==='mobile';
   const page=await browser.newPage({...options,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{
    const {save}=KiChapterTest.seed('namek-wishes');
    localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({...save,tbc:'ginyu-body-change'}));
   });
   const action=mobile?'tap':'click';
   // Wait until the target is visible, enabled, not covered and has a stable box for two frames, then act.
   const press=async(selector,ready)=>{
    const locator=page.locator(selector).first();
    await locator.waitFor({state:'visible',timeout:15000});
    if(ready)await page.waitForFunction(ready,null,{timeout:15000});
    await page.waitForFunction(selector=>{
     const el=document.querySelector(selector);
     if(!el||el.disabled||el.hidden)return false;
     const r=el.getBoundingClientRect(),box=[r.x,r.y,r.width,r.height].join(),stable=el.__lastBox===box;
     el.__lastBox=box;
     const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return r.width>0&&stable&&!!top&&(top===el||el.contains(top));
    },selector,{timeout:15000,polling:'raf'});
    await locator[action]({timeout:15000});
   };
   const continueSave=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await press('#kfplay',()=>!document.querySelector('#kfplay').disabled&&!!window.KiGame&&!!window.KiNamekRelay);
   };
   const waitStage=stage=>page.waitForFunction(stage=>KiNamekRelay.save().stage===stage,stage);
   const shot=name=>page.screenshot({path:path.join(out,profile+'-'+name+'.png'),scale:'css'});
   const interact=()=>press('#kfinteract',()=>!!KiGame.isPlaying());
   const choice=page.locator('#kfstory-choices button');
   const line=async(pattern)=>{
    assert.match(await page.locator('#kfstory-text').innerText(),pattern);
    await press('#kfstory-choices button');
   };
   await continueSave();
   await waitStage('porungaNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.journal().title),'The Wishes of Namek');
   await page.evaluate(async()=>{
    const art=new Image();art.src='assets/namek-wishes/porunga.png';await art.decode();
    if(art.naturalHeight!==768)throw new Error('Unexpected Porunga art dimensions');
   });
   await interact();
   await line(/five from Vegeta/);
   await line(/porunga pupiritt/);
   await page.waitForTimeout(450);
   await shot('porunga');
   await line(/grant three wishes/);
   await line(/Bring Piccolo back to life/);
   await line(/bring Piccolo to Planet Namek/);
   await line(/western shore/);
   await line(/Make me immortal/);
   await line(/Dragon Balls have gone cold/);
   await shot('aftermath');
   await line(/find Piccolo/);
   await waitStage('piccoloArrival');
   await continueSave();
   await waitStage('piccoloArrival');
   const {dx,dy,water}=await page.evaluate(()=>{
    const {x,y}=KiNamekRelay.target(),p=KiGame.player;
    return {dx:x-p.x,dy:y-p.y,water:KiNamekSurface.water(x,y)};
   });
   assert.equal(water,false);
   assert.ok(dx<-35&&Math.abs(dy)<12,'new objective is west of the cache on the same island');
   const atLanding=()=>page.waitForFunction(()=>{
    const p=KiGame.player,target=KiNamekRelay.target();
    return Math.hypot(target.x-p.x,target.y-p.y)<12;
   },null,{timeout:4500});
   if(mobile){
    const cdp=await page.context().newCDPSession(page);
    const box=await page.locator('.stick').boundingBox();
    const point={x:box.x+box.width*.17,y:box.y+box.height*(.50+dy/Math.hypot(dx,dy)*.33)};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await atLanding();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('ArrowLeft');
    await atLanding();
    await page.keyboard.up('ArrowLeft');
   }
   await interact();
   await page.waitForTimeout(820);
   await shot('piccolo');
   await line(/landed on the wrong planet/);
   await line(/Gohan’s safe/);
   await line(/someone alive across the channel/);
   await waitStage('friezaNext');
   assert.equal(await page.locator('#kftbc').evaluate(e=>e.open),false);
   assert.equal(await page.evaluate(()=>KiNamekRelay.objective()),'Fly to Nail’s cove');
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,profile+'-campaign.webm'));
   console.log(profile+' legacy save, three-wish ceremony, resumed walk to Piccolo and new chapter handoff passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
