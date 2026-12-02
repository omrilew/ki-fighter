const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');

(async () => {
  const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-raditz-finisher';
  fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({headless:true});
  try {
    for (const [name, profile] of [['desktop',{viewport:{width:1100,height:750}}],['mobile',devices['iPhone 13']]]) {
      const page = await browser.newPage(profile);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
      await page.addInitScript(() => {
        const key = 'ki-fighter-cedar-journey-v1';
        if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
          version:4,step:'meet',stats:{level:6,points:0,xp:0},story:{stage:'fight'}
        }));
      });
      await page.goto(process.env.TEST_URL || 'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
      await page.locator('#kfplay').click();
      await page.evaluate(() => Object.assign(KiGame.player,{x:2650,y:270}));
      await page.waitForFunction(() => KiGame.enemies().some(e=>e.id==='raditz'));
      await page.evaluate(() => {
        const draw=KiCast.draw;
        window.sceneMarks={};
        KiCast.draw=(c,id,x,y,opts)=>{
          const result=draw(c,id,x,y,opts);
          if(result&&!KiGame.isPlaying()&&opts?.t!==undefined){
            if(id==='gohan'&&opts.fly)sceneMarks.rush=true;
            if(id==='raditz'&&opts.lean===.28)sceneMarks.recoil=true;
            if(id==='piccolo'&&opts.lean===.12)sceneMarks.beam=true;
          }
          return result;
        };
        KiGame.enemies().find(e=>e.id==='raditz').hp=1;
      });
      const shot = label => page.screenshot({path:path.join(out,name+'-'+label+'.png'),scale:'css'});
      await page.waitForFunction(() => window.sceneMarks?.rush);
      await shot('01-gohan-rush');
      await page.waitForFunction(() => window.sceneMarks?.recoil);
      await shot('02-raditz-recoil');
      await page.waitForFunction(() => window.sceneMarks?.beam);
      await shot('03-piccolo-cannon');
      await page.waitForFunction(() => KiOtherWorld.cutscene()==='farewell');
      assert.deepEqual(await page.evaluate(() => sceneMarks),{rush:true,recoil:true,beam:true});
      assert.equal(await page.evaluate(() => KiStory.stage),'victory');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(name+' Raditz finisher and automatic Other World handoff passed');
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
