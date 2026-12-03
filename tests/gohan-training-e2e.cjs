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

async function fight(page,id) {
  for(let i=0;i<36;i++){
    await dismissLevel(page);
    const target=await page.evaluate(id=>{
      const e=KiGame.enemies().find(e=>e.id===id);
      if(!e)return null;
      const p=KiGame.player,x=e.x-p.x,y=e.y-p.y,d=Math.hypot(x,y)||1;
      p.fx=x/d;p.fy=y/d;
      return {x,y,d,hp:p.hp};
    },id);
    if(!target)return;
    if(target.hp<46)await page.keyboard.press('KeyH');
    if(target.d>21){
      const key=Math.abs(target.x)>Math.abs(target.y)?(target.x>0?'KeyD':'KeyA'):(target.y>0?'KeyS':'KeyW');
      await page.keyboard.down(key);await page.waitForTimeout(160);await page.keyboard.up(key);
    }
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(310);
  }
  throw new Error('Fight did not finish: '+id);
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
          version: 4, step: 'meet', story: { stage: 'victory', raditzAt: [2668, 270] },
          otherworld: { stage: 'complete', gate: 3 }
        }));
    }, { key: saveKey });
    const shot = name => page.screenshot({ path: path.join(out, name + '.png'), scale: 'css' });
    const choice = (name) => page.locator('#kfstory-choices').getByRole('button', { name, exact: true }).tap();
    const interact = () => page.getByRole('button', { name: 'Interact', exact: true }).tap();
    // Saiyan arrival scenes run through KiCutscene: Enter completes a typed line, then advances it
    const next = async () => {
      await page.waitForFunction(() => KiCutscene.state().line && KiCutscene.state().phase === 'play', null, { timeout: 20000 });
      const line = await page.evaluate(() => KiCutscene.state().line);
      for (let i = 0; i < 6 && await page.evaluate(l => KiCutscene.state().line === l, line); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(80); }
    };
    const sceneEnd = () => page.waitForFunction(() => !KiCutscene.active(), null, { timeout: 20000 });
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
    await fight(page,'gohan-trial-boar');
    await page.waitForFunction(()=>KiGohanTraining.save().stage==='report');
    await walk(page,2275,352,14);
    await interact();
    await shot('gohan-and-piccolo');
    await choice('Finish the first night');
    assert.equal(await page.evaluate(()=>KiGohanTraining.save().stage),'moon');
    await dismissLevel(page);
    await interact();
    await choice('Look up');
    await page.waitForFunction(()=>KiGohanTraining.moonScene());
    await page.locator('#kfstory-choices button:enabled').waitFor();
    await shot('gohan-full-moon');
    await choice('Piccolo destroys the moon');
    await choice('Continue training');
    await page.waitForFunction(()=>KiGame.isPlaying()&&!KiGohanTraining.moonScene()&&KiGohanTraining.save().stage==='focus');
    await walk(page,2256,386,10);
    await page.keyboard.down('KeyR');
    try {
      await page.waitForTimeout(650);
      await shot('gohan-ki-focus');
      await page.waitForFunction(()=>KiGohanTraining.save().stage==='spar');
    } finally {
      await page.keyboard.up('KeyR');
    }
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='gohan-piccolo-spar'));
    await walk(page,2272,363,10);
    await shot('gohan-piccolo-spar');
    await fight(page,'gohan-piccolo-spar');
    await page.waitForFunction(()=>KiGohanTraining.save().stage==='final');
    await walk(page,2275,352,12);
    await interact();
    await choice('Finish wilderness training');
    await dismissLevel(page);
    assert.equal(await page.evaluate(()=>KiGohanTraining.completed()),true);
    await page.waitForFunction(()=>document.querySelector('#kfobjective').textContent==='Meet Piccolo at Standoff Ridge');
    await walk(page,2500,360,15);
    await interact();
    await next();
    await page.waitForTimeout(450);
    await shot('saiyans-arrive');
    await next();
    await shot('piccolo-saves-gohan');
    await next();
    await next();
    await shot('brothers-return');
    await next();
    await next();
    await sceneEnd();
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='saiyan-arrival-nappa'));
    await shot('nappa-battle');
    await fight(page,'saiyan-arrival-nappa');
    await page.waitForFunction(()=>KiSaiyanArrival.save().stage==='report');
    await load();
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
    await walk(page,2500,360,15);
    await interact();
    await page.waitForTimeout(550);
    await shot('nappas-fate');
    await next();
    await next();
    await next();
    await sceneEnd();
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
    await load();
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='saiyan-arrival-vegeta'));
    await shot('vegeta-duel');
    await fight(page,'saiyan-arrival-vegeta');
    await page.waitForFunction(()=>KiSaiyanArrival.save().stage==='aftermath');
    await load();
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
    assert.equal(await page.evaluate(()=>KiGame.enemies().some(e=>e.id==='saiyan-arrival-vegeta')),false);
    await walk(page,2500,360,15);
    await interact();
    await shot('raditz-after-the-battle');
    await next();
    await next();
    await next();
    await next();
    await sceneEnd();
    await dismissLevel(page);
    await load();
    assert.equal(await page.evaluate(()=>KiSaiyanArrival.save().stage),'saiyan-victory');
    assert.equal(await page.evaluate(()=>KiSaiyanArrival.nearby()),false);
    await page.waitForFunction(()=>document.querySelector('#kfobjective').textContent==='Speak to Krillin at Standoff Ridge');
    assert.deepEqual(errors, []);
    console.log('Gohan survival and training, Nappa, the brothers’ return, Vegeta, and the saved Earth defense finale passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
