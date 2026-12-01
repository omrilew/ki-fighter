const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-gohan-wilderness-proof';
const saveKey = 'ki-fighter-cedar-journey-v1';
const dismissLevel = async page => {
  const button=page.locator('#kflevelup-continue');
  if(await button.isVisible())await button.tap();
};

async function walk(page, x, y, tolerance = 13) {
  const keys = new Set();
  const stop = async key => {
    await page.keyboard.up(key);
    keys.delete(key);
  };
  try {
    const end = Date.now() + 45000;
    while (Date.now() < end) {
      await dismissLevel(page);
      const p = await page.evaluate(() => ({ x: KiGame.player.x, y: KiGame.player.y }));
      const dx = x - p.x;
      const dy = (typeof y === 'function' ? y(p.x) : y) - p.y;
      if (Math.hypot(dx, dy) < tolerance) return;
      const desired = [Math.abs(dx) > tolerance / 2 ? dx > 0 ? 'KeyD' : 'KeyA' : null,
        Math.abs(dy) > tolerance / 2 ? dy > 0 ? 'KeyS' : 'KeyW' : null];
      for (const key of [...keys]) if (!desired.includes(key)) await stop(key);
      for (const key of desired) {
        if (!key || keys.has(key)) continue;
        await page.keyboard.down(key);
        keys.add(key);
      }
      await page.waitForTimeout(100);
    }
    throw new Error(`Walking to ${x} timed out`);
  } finally {
    for (const key of keys) await stop(key);
  }
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(devices['iPhone 13']);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
    await page.addInitScript(({ key }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({
          version: 4, step: 'meet', story: { stage: 'victory', raditzAt: [2668, 270] }
        }));
    }, { key: saveKey });
    const shot = name => page.screenshot({ path: path.join(out, name + '.png'), scale: 'css' });
    const choice = (name) => page.locator('#kfstory-choices').getByRole('button', { name, exact: true }).tap();
    const interact = () => page.getByRole('button', { name: 'Interact', exact: true }).tap();
    const load = async () => {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: /Continue/i }).first().tap();
      await page.waitForFunction(() => window.KiGame?.player);
    };
    await load();
    await page.evaluate(() => {
      const at = KiOtherWorld.portal();
      Object.assign(KiGame.player, at);
    });
    await interact();
    await choice('Play Gohan’s survival trial');
    await choice('Begin survival training');
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
    await shot('gohan-survival-start');
    for(const [x,y] of [[2233,322],[2301,379]]){
      await walk(page,x,y,12);
      await interact();
    }
    await page.waitForFunction(()=>KiGame.enemies().some(enemy=>enemy.gohanTrial));
    await load();
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
    assert.equal(await page.evaluate(()=>KiGohanTraining.save().gathered.length),2);
    await walk(page,2320,345,10);
    await shot('gohan-boar-encounter');
    for(let i=0;i<27&&await page.evaluate(()=>KiGohanTraining.save().stage==='boar');i++){
      await dismissLevel(page);
      const dir=await page.evaluate(()=>{
        const p=KiGame.player,e=KiGame.enemies().find(e=>e.gohanTrial);
        if(!e)return null;
        const x=e.x-p.x,y=e.y-p.y,d=Math.hypot(x,y)||1;
        p.fx=x/d;p.fy=y/d;
        return d>20?(Math.abs(x)>Math.abs(y)?x>0?'KeyD':'KeyA':y>0?'KeyS':'KeyW'):null;
      });
      if(dir){await page.keyboard.down(dir);await page.waitForTimeout(150);await page.keyboard.up(dir)}
      await page.keyboard.press('KeyJ');
      await page.waitForTimeout(330);
    }
    await page.waitForFunction(()=>KiGohanTraining.save().stage==='report');
    await walk(page,2275,352,14);
    await interact();
    await shot('gohan-and-piccolo');
    await choice('Finish the first night');
    assert.equal(await page.evaluate(()=>KiGohanTraining.save().stage),'complete');
    assert.deepEqual(errors, []);
    console.log('Gohan trial unlocked at the post-Raditz gate, both berries collected, reload restored Gohan, boar defeated with real strikes, Piccolo awarded completion');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
