const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const key = 'ki-fighter-cedar-journey-v1';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-expedition-proof';

async function walk(page, x, y) {
  const held = new Set();
  let at;
  try {
    for (let step = 0; step < 190; step++) {
      at = await page.evaluate(() => ({x:KiGame.player.x,y:KiGame.player.y}));
      const dx = x-at.x, dy = y-at.y;
      if (Math.hypot(dx,dy)<15) return;
      const desired = [Math.abs(dx)>8 && (dx>0?'KeyD':'KeyA'),Math.abs(dy)>8 && (dy>0?'KeyS':'KeyW')].filter(Boolean);
      for (const code of held) if (!desired.includes(code)) {await page.keyboard.up(code);held.delete(code);}
      for (const code of desired) if (!held.has(code)) {await page.keyboard.down(code);held.add(code);}
      await page.waitForTimeout(85);
    }
    throw new Error(`Walking to ${x}, ${y} stalled at ${JSON.stringify(at)}.`);
  } finally {
    for (const code of held) await page.keyboard.up(code);
  }
}

async function crossRavine(page, x, y) {
  await page.keyboard.press('KeyF');
  await walk(page,x,y);
  await page.keyboard.press('KeyF');
  // Close the last few steps at the slower ground speed after landing.
  await walk(page,x,y);
}

(async () => {
  fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(devices['iPhone 13']);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
    await page.addInitScript(key => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
        version:4,
        step:'meet',
        stats:{level:6,points:0,xp:0},
        story:{stage:'victory',raditzAt:[2668,270]},
        otherworld:{stage:'complete',gate:3},
        saiyanArrival:{stage:'saiyan-victory',piccoloFell:true},
      }));
    }, key);
    const load = async () => {
      await page.goto(url,{waitUntil:'commit'});
      await page.waitForFunction(()=>window.KiGame&&document.querySelector('#kfplay.tb:not(:disabled)'));
      await page.locator('#kfplay').tap();
      await page.waitForFunction(()=>window.KiGame?.player);
    };
    const talk = async name => {
      await page.getByRole('button',{name:'Interact',exact:true}).tap();
      await page.locator('#kfstory-choices').getByRole('button',{name,exact:true}).tap();
    };
    const state = () => page.evaluate(()=>KiExpeditionPrep.save());
    const shot = name => page.screenshot({path:path.join(out,name+'.png'),scale:'css'});
    await load();
    assert.match(await page.evaluate(()=>KiExpeditionPrep.objective()),/Krillin/);
    assert.equal(await page.evaluate(()=>KiStory.objects().some(actor=>actor.actor==='krillin')),false);
    await page.evaluate(()=>Object.assign(KiGame.player,{x:2493,y:265,vx:0,vy:0}));
    await walk(page,2470,245);
    await talk('Start preparations');
    await shot('krillin-expedition-briefing');
    assert.equal((await state()).briefed,true);
    await crossRavine(page,2170,237);
    await talk('Collect');
    assert.deepEqual((await state()).parts,['pod-scanner']);
    const stopped = await page.evaluate(()=>({x:KiGame.player.x,y:KiGame.player.y}));
    await load();
    assert.deepEqual((await state()).parts,['pod-scanner']);
    const restored = await page.evaluate(()=>({x:KiGame.player.x,y:KiGame.player.y}));
    assert(Math.hypot(restored.x-stopped.x,restored.y-stopped.y)<2, JSON.stringify(restored));
    await crossRavine(page,1904,251);
    await talk('Collect');
    await walk(page,1660,269);
    await talk('Finish preparations');
    await page.waitForFunction(()=>document.querySelector('#kfobjective').textContent.includes('Namek'));
    await shot('bulma-expedition-handoff');
    const complete = await state();
    assert.deepEqual(complete,{briefed:true,parts:['pod-scanner','reserve-kit'],complete:true,checkpoint:null});
    await load();
    assert.deepEqual(await state(),complete);
    assert.equal(await page.evaluate(()=>{
      const current=KiExpeditionPrep.journal();
      return current.steps.every(step=>step.state==='done')&&KiExpeditionPrep.objectiveTarget()===null;
    }),true);
    await page.evaluate(()=>Object.assign(KiGame.player,{x:1660,y:258}));
    assert.equal(await page.evaluate(()=>KiExpeditionPrep.interact()),false);
    assert.deepEqual(errors,[]);
    console.log('Namek preparations can be briefed, completed, and resumed; completion cannot replay.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
