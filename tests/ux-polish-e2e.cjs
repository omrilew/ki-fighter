'use strict';
// UX polish: Namek "fly" hint, end-of-content card, companion spawn offsets and
// the desktop keyboard-help bar. Run with a static server:
// TEST_URL=http://127.0.0.1:8765/ node tests/ux-polish-e2e.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');

const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-ux-polish';
fs.mkdirSync(out,{recursive:true});

async function begin(browser,options,chapter){
 const context=await browser.newContext(options);
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#kfchapter-open').click();
 await page.locator('#kfchapter-select').selectOption(chapter);
 await page.getByRole('button',{name:'Start Test'}).click();
 await page.waitForFunction(()=>KiGame.player&&document.querySelector('#kfobjective')&&!document.querySelector('#kfobjective').hidden);
 return {context,page,errors};
}

(async()=>{
 const browser=await chromium.launch();
 try{
  // 3. companions never overlap the hero at chapter starts
  for(const [chapter,probe] of [
   ['cedar',()=>KiStory.objects().find(o=>o.actor==='gohan')],
   ['saiyans',()=>KiSaiyanArrival.objects()[0]]
  ]){
   const {context,page,errors}=await begin(browser,{viewport:{width:1100,height:740}},chapter);
   await page.waitForTimeout(1500);
   const info=await page.evaluate(`(()=>{const o=(${probe.toString()})();const p=KiGame.player;return o?{d:Math.hypot(o.x-p.x,o.y-p.y),solid:KiStory.solid(o.x,o.y)}:null})()`);
   if(info)assert.ok(info.d>=24,`${chapter}: companion is ${info.d.toFixed(1)}px from the hero`);
   else assert.notEqual(chapter,'saiyans','saiyans companion exists');
   await page.screenshot({path:path.join(out,`ux-${chapter}-start.png`)});
   assert.deepEqual(errors,[]);
   await context.close();
  }

  for(const [profile,options] of [['desktop',{viewport:{width:1100,height:740}}],['mobile',devices['iPhone 13']]]){
   const {context,page,errors}=await begin(browser,options,'dodoria');
   const objective=()=>page.locator('#kfobjective').textContent();
   const shot=name=>page.screenshot({path:path.join(out,`ux-${profile}-${name}.png`)});
   // 1. flight hint: once per objective, never while flying
   await page.evaluate(()=>KiNamekRelay.load({stage:'ridge'}));
   const label=profile==='mobile'?'Tap Fly':'Press F to fly';
   await page.waitForFunction(label=>document.querySelector('#kfobjective').textContent.includes(label),label);
   assert.match(await objective(),/Land at Needle Ridge/);
   await shot('fly-hint');
   if(profile==='mobile')await page.locator('[data-a=fly]').tap();else await page.keyboard.press('f');
   await page.waitForFunction(()=>KiGame.player.fly);
   await page.waitForTimeout(200);
   assert.ok(!(await objective()).includes('fly')&&!(await objective()).includes('Tap Fly'),'hint hidden while flying');
   if(profile==='mobile')await page.locator('[data-a=fly]').tap();else await page.keyboard.press('f');
   await page.waitForFunction(()=>!KiGame.player.fly);
   await page.waitForTimeout(300);
   assert.ok(!/Press F|Tap Fly/.test(await objective()),'hint shows once per objective');

   // 2. end of content card, once only
   await page.evaluate(()=>KiNamekRelay.load({stage:'friezaFinalBeyond',showdown:1}));
   await page.waitForFunction(()=>document.querySelector('#kftbc').open);
   assert.match(await page.locator('#kftbc').textContent(),/To be continued/);
   assert.match(await page.locator('#kftbc').textContent(),/Krillin is safe for now/);
   await shot('tbc-card');
   await page.locator('#kftbc-continue').click();
   await page.waitForFunction(()=>!document.querySelector('#kftbc').open);
   await page.waitForFunction(()=>document.querySelector('#kfobjective').textContent==='Explore Namek — more coming soon');
   await page.evaluate(()=>KiNamekRelay.load({stage:'friezaFinalBeyond',showdown:1}));
   await page.waitForTimeout(400);
   assert.ok(!(await page.evaluate(()=>document.querySelector('#kftbc').open)),'card is shown only once');
   await shot('after-tbc');
   assert.deepEqual(errors,[]);
   await context.close();
  }

  // 5. desktop help bar: visible at first, fades after move+strike, F1 and ? bring it back
  {
   const {context,page,errors}=await begin(browser,{viewport:{width:1280,height:720}},'cedar');
   const hidden=()=>page.evaluate(()=>document.querySelector('#kfkeyhelp').classList.contains('kb-hidden'));
   await page.waitForTimeout(400);
   assert.equal(await hidden(),false,'help bar visible at the start');
   await page.screenshot({path:path.join(out,'ux-desktop-help-bar.png')});
   await page.keyboard.down('d');await page.waitForTimeout(250);await page.keyboard.up('d');
   await page.keyboard.press('j');
   await page.waitForFunction(()=>document.querySelector('#kfkeyhelp').classList.contains('kb-hidden'));
   await page.waitForTimeout(1000);
   await page.screenshot({path:path.join(out,'ux-desktop-no-help-bar.png')});
   assert.equal(await page.evaluate(()=>localStorage.getItem('ki-fighter-help-dismissed-v1')),'1');
   await page.keyboard.press('F1');
   assert.equal(await hidden(),false,'F1 shows the help bar');
   await page.keyboard.press('Shift+Slash');
   assert.equal(await hidden(),true,'? hides the help bar');
   await page.keyboard.press('Shift+Slash');
   assert.equal(await hidden(),false,'? shows it again');
   // dismissal is remembered across sessions
   await page.keyboard.press('F1');
   const again=await context.newPage();
   await again.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   await again.goto(url,{waitUntil:'domcontentloaded'});
   await again.locator('#kfchapter-open').click();
   await again.locator('#kfchapter-select').selectOption('cedar');
   await again.getByRole('button',{name:'Start Test'}).click();
   await again.waitForTimeout(800);
   assert.equal(await again.evaluate(()=>document.querySelector('#kfkeyhelp').classList.contains('kb-hidden')),true,'dismissal remembered');
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('UX polish: fly hint, end-of-content card, spawn offsets and help bar passed');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
