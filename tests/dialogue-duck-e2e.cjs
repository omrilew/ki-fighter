// Story dialogue ducks the music/SFX bus while open and restores it on close.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:process.env.SHOT_DIR?{width:390,height:844}:{width:960,height:640}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.evaluate(()=>localStorage.clear());await page.reload();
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
   text.addEventListener('click',()=>{window.__wasTyping=!KiStoryTyping.done},{once:true,capture:true});
   text.addEventListener('click',()=>{
    window.__afterSkip={done:KiStoryTyping.done,open:document.querySelector('#kfstory').open,disabled:button.disabled,wasTyping:window.__wasTyping};
   },{once:true});
   return {text:text.innerText,disabled:button.disabled,done:KiStoryTyping.done};
  },LINE);
  assert.deepEqual(initial,{text:LINE,disabled:true,done:false},'choices begin gated');
  await page.waitForFunction(()=>window.__b>=2);
  await page.screenshot({path:process.env.SHOT_DIR?process.env.SHOT_DIR+'/mid-reveal.png':undefined});
  // Capture the gate state inside the click event instead of racing the 220 ms timer.
  await page.locator('#kfstory-text').click();
  const afterSkip=await page.evaluate(()=>window.__afterSkip);
  assert.equal(afterSkip.done,true);
  assert.equal(afterSkip.open,true);
  if(afterSkip.wasTyping)assert.equal(afterSkip.disabled,true,'choices stay gated immediately after skipping text');
  await page.waitForFunction(()=>!document.querySelector('#kfstory-choices button').disabled,null,{timeout:2000});
  assert.equal(await page.evaluate(()=>document.querySelector('#kfstory-text').innerText),LINE);
  assert.ok(await page.evaluate(()=>window.__b)>=2,'blips played');
  // natural reveal also enables the button
  await page.evaluate(l=>KiGame.dialog('Goku',l,[{label:'Goodbye',close:true}]),LINE);
  await page.waitForFunction(()=>KiStoryTyping.done,null,{timeout:4000});
  await page.waitForFunction(()=>!document.querySelector('#kfstory-choices button').disabled,null,{timeout:2000});
  await page.screenshot({path:process.env.SHOT_DIR?process.env.SHOT_DIR+'/ready.png':undefined});
  assert.equal(await page.evaluate(()=>KiAudio.dialogHeld),true);
  const open=await page.evaluate(()=>KiAudio.duckLevels());
  if(open){assert.ok(open.music<.65,'music ducked '+open.music);assert.ok(open.sfx<.95,'sfx ducked '+open.sfx)}
  await page.evaluate(()=>document.querySelector('#kfstory').close());
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(()=>KiAudio.dialogHeld),false);
  const shut=await page.evaluate(()=>KiAudio.duckLevels());
  if(shut){assert.ok(shut.music>.9,'music restored '+shut.music);assert.ok(shut.sfx>.95)}
  assert.deepEqual(errors,[]);
  console.log('dialogue-duck ok',JSON.stringify({open,shut}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
