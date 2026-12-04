// Story dialogue ducks the music/SFX bus while open and restores it on close.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:640}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.evaluate(()=>localStorage.clear());await page.reload();
  await page.getByRole('button',{name:/New Game/i}).first().click();
  await page.waitForFunction(()=>window.KiGame?.player&&window.KiStory&&window.KiAudio);
  await page.evaluate(()=>{KiAudio.setEnabled?.(true);KiAudio.talkBlip('Goku')});
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>KiAudio.dialogHeld),false);
  await page.evaluate(()=>KiGame.dialog('Master Roshi','Ho ho, hello there, young one.',[{label:'Goodbye',close:true}]));
  await page.waitForSelector('#kfstory[open]',{timeout:8000});
  await page.waitForTimeout(1200);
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
