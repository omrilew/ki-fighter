const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    for(const fallen of [false,true]){
      const page = await browser.newPage({viewport:{width:960,height:650}});
      const errors = [];
      page.on('pageerror', error=>errors.push(error.message));
      await page.route('https://cdn.jsdelivr.net/**', route=>route.abort());
      await page.addInitScript(fallen=>{
        localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({
          version:6,step:'meet',story:{stage:'victory'},otherworld:{stage:'complete'},
          activeFighter:1,party:[{level:8},{level:4},{level:6}],
          explore:{balls:[0,1]},saiyanArrival:{stage:'saiyan-victory',piccoloFell:fallen}
        }));
      },fallen);
      await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
      await page.locator('#kfplay').click();
      assert.equal(await page.evaluate(()=>KiGame.activeFighter),fallen?'goku':'piccolo');
      assert.equal(await page.evaluate(()=>KiExplore.balls()?.found??null),fallen?null:2);
      assert.deepEqual(await page.evaluate(()=>KiExplore.save().balls),[0,1]);
      await page.keyboard.press('c');
      await page.waitForFunction(()=>document.querySelector('#kfcharmenu').open);
      assert.equal(await page.locator('#kfcharmenu [data-fighter="1"]').count(),fallen?0:1);
      await page.keyboard.press('Escape');
      await page.keyboard.press('q');
      await page.waitForFunction(()=>KiGame.activeFighter==='gohan');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('Earth Dragon Balls pause and party rotation skips Piccolo only after his death');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
