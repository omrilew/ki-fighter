// Story dialogue ducks the music/SFX bus while open and restores it on close.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:process.env.SHOT_DIR?{width:390,height:844}:{width:960,height:640}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/New Game/i}).first().click();
  await page.waitForFunction(()=>window.KiGame?.player&&window.KiStory&&window.KiAudio);
  await page.evaluate(()=>{KiAudio.setEnabled?.(true);KiAudio.talkBlip('Goku')});
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>KiAudio.dialogHeld),false);
  const LINE='Ho ho, hello there, young one. Come and sit a while.';
  const initial=await page.evaluate(l=>{
   window.__b=0;
   const blip=KiAudio.talkBlip;
   KiAudio.talkBlip=(...args)=>{window.__b++;return blip(...args)};
   KiGame.dialog('Master Roshi',l,[{label:'Goodbye',close:true}]);
   const text=document.querySelector('#kfstory-text');
   const button=document.querySelector('#kfstory-choices button');
   const before={text:text.innerText,disabled:button.disabled,done:KiStoryTyping.done};
   // Click in the same browser task so slow scheduling cannot finish the reveal first.
   text.click();
   return {before,after:{done:KiStoryTyping.done,open:document.querySelector('#kfstory').open,disabled:button.disabled}};
  },LINE);
  assert.deepEqual(initial.before,{text:LINE,disabled:true,done:false},'choices begin gated');
  assert.deepEqual(initial.after,{done:true,open:true,disabled:true},'choices stay gated immediately after skipping text');
  await page.waitForFunction(()=>!document.querySelector('#kfstory-choices button').disabled,null,{timeout:8000,polling:50});
  assert.equal(await page.evaluate(()=>document.querySelector('#kfstory-text').innerText),LINE);
  // natural reveal also enables the button
  await page.evaluate(l=>KiGame.dialog('Goku',l,[{label:'Goodbye',close:true}]),LINE);
  await page.waitForFunction(()=>KiStoryTyping.done,null,{timeout:8000,polling:50});
  await page.waitForFunction(()=>!document.querySelector('#kfstory-choices button').disabled,null,{timeout:8000,polling:50});
  assert.ok(await page.evaluate(()=>window.__b)>0,'natural reveal plays a blip');
  if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/ready.png'});
  assert.equal(await page.evaluate(()=>KiAudio.dialogHeld),true);
  const open=await page.evaluate(()=>KiAudio.duckLevels());
  if(open){assert.ok(open.music<.65,'music ducked '+open.music);assert.ok(open.sfx<.95,'sfx ducked '+open.sfx)}
  await page.evaluate(()=>document.querySelector('#kfstory').close());
  await page.waitForFunction(()=>!KiAudio.dialogHeld,null,{timeout:8000,polling:50});
  if(open)await page.waitForFunction(()=>{
   const levels=KiAudio.duckLevels();
   return levels&&levels.music>.9&&levels.sfx>.95;
  },null,{timeout:10000,polling:50});
  const shut=await page.evaluate(()=>KiAudio.duckLevels());
  assert.deepEqual(errors,[]);
  console.log('dialogue-duck ok',JSON.stringify({open,shut}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
