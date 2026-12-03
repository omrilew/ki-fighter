// Regression: the world sprite must follow the ACTIVE fighter in every world
// renderer. Gohan on Namek used to be drawn with Goku's hero atlas.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

(async()=>{
 const browser=await chromium.launch();
 const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-active-fighter';
 fs.mkdirSync(out,{recursive:true});
 try{
  for(const [name,profile] of [['desktop',{viewport:{width:1100,height:750}}],['mobile',devices['iPhone 13']]]){
   for(const chapter of ['moori','elder','gohan','cedar']){
    const page=await browser.newPage(profile),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
    await page.addInitScript(()=>{
     // Record every image drawn on the game canvas during one sampled frame.
     window.__frameImages=null;
     const draw=CanvasRenderingContext2D.prototype.drawImage;
     CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(window.__frameImages&&image?.src&&this.canvas===document.querySelector('#kfg canvas'))
       window.__frameImages.add(image.src.split('?')[0].split('/').slice(-2).join('/'));
      return draw.call(this,image,...args);
     };
    });
    await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
    await page.locator('#kfchapter-open').click();
    await page.locator('#kfchapter-select').selectOption(chapter);
    await page.getByRole('button',{name:'Start Test'}).click();
    await page.waitForFunction(()=>KiGame.isPlaying());
    const level=page.locator('#kflevelup-continue');
    if(await level.isVisible())await level.click();
    let expected='gohan';
    if(chapter==='moori'||chapter==='elder'){
     // Talking to the story contact hands control to Gohan on Namek.
     await page.locator('#kfinteract').click();
     await page.waitForFunction(()=>KiNamekFlight.cutscene());
     const choices=page.locator('#kfstory-choices');
     while(await choices.getByRole('button',{name:'Next',exact:true}).isVisible())
      await choices.getByRole('button',{name:'Next',exact:true}).click();
     await choices.getByRole('button',{name:'Continue',exact:true}).click();
     assert.equal(await page.evaluate(()=>KiNamekFlight.landed()),true);
    }else if(chapter==='gohan'){
     await page.waitForFunction(()=>KiGame.activeFighter==='gohan');
    }else{
     expected='piccolo';
     assert.equal(await page.evaluate(()=>KiGame.selectStoryFighter('piccolo')),true);
    }
    await page.waitForFunction(id=>KiGame.activeFighter===id,expected);
    const sample=()=>page.evaluate(async()=>{
     const raf=()=>new Promise(r=>requestAnimationFrame(r));
     await raf();window.__frameImages=new Set();await raf();
     const images=[...window.__frameImages];window.__frameImages=null;
     return {sprite:KiGame.heroSprite,images};
    });
    for(const pose of ['idle','walk','punch']){
     if(pose==='walk')await page.keyboard.down('ArrowRight');
     if(pose==='punch'){await page.keyboard.up('ArrowRight');await page.keyboard.press('j')}
     await page.waitForTimeout(pose==='punch'?40:250);
     const {sprite,images}=await sample();
     assert.equal(sprite?.fighter,expected,`${name} ${chapter} ${pose}: hero sprite is ${sprite?.fighter}`);
     assert.equal(sprite.atlas,'cast-toon/'+expected);
     // Goku's hero atlases must not be drawn while another fighter is active.
     assert.ok(!images.some(src=>src.startsWith('goku-toon/')||src.startsWith('hero-animation/')),`${name} ${chapter} ${pose}: Goku atlas drawn: ${images}`);
     if(expected==='gohan')assert.ok(images.some(src=>/cast-toon\/gohan-(idle|walk|actions)/.test(src)),`${name} ${chapter} ${pose}: no Gohan art drawn: ${images}`);
     else assert.ok(images.some(src=>src==='cast-toon/cast.webp'||src==='npc-walks/piccolo.png'),`${name} ${chapter}: no cast art drawn: ${images}`);
    }
    await page.screenshot({path:path.join(out,`${name}-${chapter}-${expected}.png`)});
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(`${name} ${chapter}: ${expected} drawn with own art`);
   }
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
