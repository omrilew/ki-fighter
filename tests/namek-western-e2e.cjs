const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-western';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [name,profile] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage({...profile,...(process.env.RECORD?{recordVideo:{dir:out}}:{})});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.vegetaFrames=new Set();
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(this.canvas.id==='kfc'&&image.src?.includes('/encounter-motion/saiyan-vegeta.webp')){
      vegetaFrames.add(args[0]);
     }
     return draw.call(this,image,...args);
    };
   });
   await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   await page.locator('#kfchapter-open').click();
   await page.locator('#kfchapter-select').selectOption('western');
   await page.getByRole('button',{name:'Start Test'}).click();
   const stage=value=>page.waitForFunction(value=>KiNamekRelay.save().stage===value,value);
   const shot=file=>page.screenshot({path:path.join(out,name+'-'+file+'.png'),scale:'css'});
   const fly=()=>name==='mobile'?page.locator('[data-a=fly]').tap():page.keyboard.press('f');
   async function travel(key,condition){
    await page.keyboard.down(key);
    try{await page.waitForFunction(condition)}finally{await page.keyboard.up(key)}
   }
   async function talk(file){
    await page.locator('#kfinteract').click();
    await page.waitForFunction(()=>KiNamekFlight.cutscene()==='relay');
    if(file==='vegeta')await page.waitForFunction(()=>vegetaFrames.size>=3);
    if(file)await shot(file);
    const choices=page.locator('#kfstory-choices');
    const next=choices.getByRole('button',{name:'Next',exact:true});
    while(await next.isVisible())await next.click();
    await choices.getByRole('button',{name:'Continue',exact:true}).click();
   }
   async function fight(id,special,capture){
    await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),id);
    await page.waitForFunction(([id,special])=>KiGame.enemies().some(e=>e.id===id&&e.attack?.special?.name===special),[id,special]);
    await shot(capture);
    let arrows=[];
    const limit=Date.now()+65000;
    try{
     while(Date.now()<limit){
      const info=await page.evaluate(id=>{
       const e=KiGame.enemies().find(e=>e.id===id),p=KiGame.player;
       if(!e||e.hp<=0)return null;
       return {x:e.x-p.x,y:e.y-p.y,hp:p.hp,
        dodge:e.attack?.special&&e.attack.time<e.attack.windup?[-e.attack.y,e.attack.x]:null};
      },id);
      if(!info)break;
      assert(info.hp>0,'player survives normal combat');
      const range=Math.hypot(info.x,info.y),[x,y]=info.dodge||[info.x,info.y];
      const bias=Math.hypot(x,y)*.34;
      const next=info.dodge||range>19?[
       Math.abs(x)>bias?(x<0?'ArrowLeft':'ArrowRight'):null,
       Math.abs(y)>bias?(y<0?'ArrowUp':'ArrowDown'):null
      ].filter(Boolean):[];
      for(const key of arrows.filter(key=>!next.includes(key)))await page.keyboard.up(key);
      for(const key of next.filter(key=>!arrows.includes(key)))await page.keyboard.down(key);
      arrows=next;
      if(!info.dodge&&range<33)await page.keyboard.press('j');
      await page.waitForTimeout(90);
     }
    }finally{for(const key of arrows)await page.keyboard.up(key)}
   }
   await stage('ginyuNext');
   assert.equal(await page.locator('#kftbc').evaluate(el=>el.open),false);
   assert(await page.evaluate(()=>KiNamekSurface.mapSites().some(site=>site.name==='Western Shoal')));
   await talk('vegeta');
   await stage('westernBeach');
   await fly();
   await page.waitForFunction(()=>KiGame.player.fly);
   await travel('ArrowLeft',()=>KiGame.player.x<KiNamekGeo.X(702));
   await travel('ArrowUp',()=>KiGame.player.y<KiNamekGeo.Y(576));
   await fly();
   await page.waitForFunction(()=>!KiGame.player.fly&&KiNamekSurface.nearby());
   await talk('search-party');
   await stage('westernTracker');
   await fight('namek-western-tracker','Ki Volley','tracker');
   await stage('westernCaptain');
   await fight('namek-western-captain','Shockwave','captain');
   await stage('westernReport');
   const level=page.locator('#kflevelup-continue');
   if(await level.isVisible())await level.click();
   await page.evaluate(()=>Object.assign(KiGame.player,{...KiNamekSurface.target(),vx:0,vy:0}));
   await talk('truce');
   await stage('recoomeNext');
   assert.equal(await page.locator('#kftbc').evaluate(el=>el.open),false);
   await page.waitForFunction(()=>/Intercept Recoome/.test(document.querySelector('#kfobjective').textContent));
   assert.match(await page.locator('#kfobjective').textContent(),/Intercept Recoome/);
   assert.deepEqual(await page.evaluate(()=>KiNamekRelay.save().balls),[2]);
   assert.deepEqual(errors,[]);
   const video=page.video();
   await page.close();
   if(video)await fs.promises.rename(await video.path(),path.join(out,name+'-western-shoal.webm'));
   console.log(name+' passed the Western Shoal alliance, flight, both fights and Recoome handoff');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
