const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const key = 'ki-fighter-cedar-journey-v1';

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name, config] of [['desktop', {}], ['mobile', devices['iPhone 13']]]) {
      const page = await browser.newPage(config);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
      await page.addInitScript(key => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
          version:5, step:'meet', stats:{level:3}, story:{stage:'investigate'}
        }));
      }, key);
      const readSave = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
      const position = () => page.evaluate(() => ({x:KiGame.player.x,y:KiGame.player.y}));
      // Direct placement starts the dojo, sea and campaign fixtures.
      const place = (x,y) => page.evaluate(([x,y])=>Object.assign(KiGame.player,{x,y,vx:0,vy:0}), [x,y]);
      const load = async () => {
        await page.goto(url,{waitUntil:'commit'});
        await page.waitForFunction(()=>window.KiGame&&document.querySelector('#kfplay.tb:not(:disabled)'));
        const button = page.locator('#kfplay');
        if (config.hasTouch) await button.tap();
        else await button.click();
        await page.waitForFunction(()=>KiGame.isPlaying());
      };

      await load();
      assert.deepEqual(await position(),{x:154,y:298},'legacy save starts at the old checkpoint');
      assert.equal(await page.evaluate(()=>KiGame.player.level),3);
      await page.keyboard.down('KeyD');
      await page.waitForFunction(()=>KiGame.player.x>174);
      await page.keyboard.up('KeyD');
      const walked = await position();
      await load();
      const resumed = await position();
      assert.ok(resumed.x>=walked.x&&resumed.x-walked.x<8&&resumed.y===walked.y,'refresh saves new position without using the menu');

      await page.keyboard.down('KeyD');
      await page.waitForFunction(x=>KiGame.player.x>x+15,walked.x);
      await page.keyboard.up('KeyD');
      await page.waitForFunction(({key,x}) => JSON.parse(localStorage.getItem(key))?.location?.x>x+15,{key,x:resumed.x});
      const shore = (await readSave()).location;
      await page.keyboard.press('KeyF');
      const sea = await page.evaluate(() => {
        const world = KiWorld;
        for (let y=world.Y0+30;y<world.H-20;y+=100) {
          for (let x=world.X0+30;x<world.W-20;x+=100) {
            if(world.water(x,y))return {x,y};
          }
        }
      });
      assert.ok(sea);
      await place(sea.x,sea.y);
      await load();
      assert.deepEqual(await position(),{x:shore.x,y:shore.y},'leaving over water restores safe land');

      await place(1269,202);
      await page.waitForFunction(()=>KiGame.player.x>9000);
      const hall = await position();
      await load();
      await page.waitForFunction(()=>document.querySelector('#kfregion').textContent.includes('Hall'));
      assert.deepEqual(await position(),hall,'Continue restores the interior and its coordinates');
      assert.equal((await readSave()).location.area,'cedar-dojo');

      // A legitimate Other World checkpoint must win over a conflicting Earth location.
      await page.goto(url,{waitUntil:'commit'});
      await page.waitForFunction(()=>window.KiGame);
      await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
        version:6, step:'meet', story:{stage:'victory'}, trainingStory:'otherworld',
        otherworld:{stage:'road',active:true,audience:true,position:{x:104,y:289}},
        gohanTraining:{arcVersion:2,stage:'moon',suspended:true},
        location:{area:'earth',x:175,y:298}
      })), key);
      await load();
      assert.equal(await page.evaluate(()=>KiOtherWorld.active),true);
      assert.deepEqual(await position(),{x:104,y:289});
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(name+' legacy, refresh, autosave, water fallback, dojo and Other World resume passed');
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
