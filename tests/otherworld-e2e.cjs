const {catchBubbles} = require('./king-kai-chase.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-otherworld-proof';
const saveKey = 'ki-fighter-cedar-journey-v1';
const dismissLevel = async page => {
  const button=page.locator('#kflevelup-continue');
  if(!await button.isVisible())return false;
  await button.tap();
  return true;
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
      if(await dismissLevel(page))for(const key of [...keys])await stop(key);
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
    const here = await page.evaluate(() => ({x:KiGame.player.x,y:KiGame.player.y,playing:KiGame.isPlaying(),stage:KiOtherWorld.stage}));
    throw new Error(`Walking to ${x} timed out at ${JSON.stringify(here)}`);
  } finally {
    for (const key of keys) await stop(key);
  }
}

async function defeatSentries(page, count) {
  for(let attempt=0;attempt<30;attempt++){
    await dismissLevel(page);
    const target=await page.evaluate(count=>{
      if(KiOtherWorld.save().cleared.length===count)return {cleared:true};
      const p=KiGame.player;
      const foes=KiGame.enemies().filter(e=>e.snakeTrial&&e.hp>0)
        .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
      if(!foes.length)return null;
      const enemy=foes[0],dx=enemy.x-p.x,dy=enemy.y-p.y,d=Math.hypot(dx,dy)||1;
      p.fx=dx/d;p.fy=dy/d;
      return {d,dx,dy,hp:p.hp,x:p.x,y:p.y};
    },count);
    if(target?.cleared)return;
    if(target){
      if(target.hp<45)await page.keyboard.press('KeyH');
      if(target.d>19){
        const key=Math.abs(target.dx)>Math.abs(target.dy)?(target.dx>0?'KeyD':'KeyA'):(target.dy>0?'KeyS':'KeyW');
        await page.keyboard.down(key);
        await page.waitForTimeout(180);
        await page.keyboard.up(key);
      }
      await page.keyboard.press('KeyJ');
    }
    await page.waitForTimeout(310);
  }
  const remaining=await page.evaluate(()=>KiGame.enemies().filter(e=>e.snakeTrial).map(e=>({id:e.id,hp:e.hp})));
  throw new Error('Snake Way sentries were not defeated: '+JSON.stringify(remaining));
}

async function spar(page,id){
  for(let i=0;i<60;i++){
    const target=await page.evaluate(id=>{
      const p=KiGame.player,e=KiGame.enemies().find(e=>e.id===id);
      if(!e)return null;
      const x=e.x-p.x,y=e.y-p.y,d=Math.hypot(x,y)||1;
      p.fx=x/d;p.fy=y/d;
      return {x,y,d,hp:p.hp};
    },id);
    if(!target)return;
    if(target.hp<45)await page.keyboard.press('KeyH');
    if(target.d>23){
      const key=Math.abs(target.x)>Math.abs(target.y)?(target.x>0?'KeyD':'KeyA'):(target.y>0?'KeyS':'KeyW');
      await page.keyboard.down(key);await page.waitForTimeout(130);await page.keyboard.up(key);
    }
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(310);
  }
  throw new Error('Raditz match did not finish: '+id);
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(devices['iPhone 13']);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
    await page.addInitScript(() => performance.setResourceTimingBufferSize(5000));
    await page.addInitScript(({ key }) => {
      const requestFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => requestFrame(callback.name === 'loop' ? time => {
        const audit = window.raditzFrameAudit;
        if (audit) audit.draws = 0;
        callback(time);
        if (audit) {
          audit.frames++;
          audit.maxDraws = Math.max(audit.maxDraws, audit.draws);
        }
      } : callback);
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({
          version: 4, step: 'meet', story: { stage: 'victory', raditzAt: [2668, 270] },
          gohanTraining: { arcVersion: 2, stage: 'complete', gathered: [0,1] }
        }));
    }, { key: saveKey });
    const shot = name => page.screenshot({ path: path.join(out, name + '.png'), scale: 'css' });
    const choice = (name) => page.locator('#kfstory-choices').getByRole('button', { name, exact: true }).tap();
    const interact = () => page.getByRole('button', { name: 'Interact', exact: true }).tap();
    const roadY = x => 282 + Math.sin(Math.PI * (x - 95) / (1380 - 95) * 4) * 52;
    const load = async () => {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: /Continue/i }).first().tap();
      await page.waitForFunction(() => window.KiGame?.player);
      await page.evaluate(() => {
        const draw = KiCast.draw;
        KiCast.draw = function (context, id, ...rest) {
          if (id === 'raditz' && window.raditzFrameAudit) window.raditzFrameAudit.draws++;
          return draw.call(this, context, id, ...rest);
        };
      });
    };
    const auditRaditz = () => page.evaluate(() => { window.raditzFrameAudit = { frames: 0, draws: 0, maxDraws: 0 }; });
    const assertRaditzDraws = async (expected, message) => {
      await page.waitForTimeout(450);
      const audit = await page.evaluate(() => {
        const result = window.raditzFrameAudit;
        window.raditzFrameAudit = null;
        return result;
      });
      assert(audit.frames > 0, 'The browser produced animation frames');
      assert.equal(audit.maxDraws, expected, message);
    };
    await load();
    await page.evaluate(() => {
      const at = KiOtherWorld.portal();
      Object.assign(KiGame.player, at);
    });
    await auditRaditz();
    await assertRaditzDraws(0, 'The overworld has no lingering Raditz corpse');
    await interact();
    await auditRaditz();
    await choice('Enter Snake Way');
    await page.waitForFunction(() => KiOtherWorld.cutscene() === 'farewell');
    await assertRaditzDraws(1, 'The farewell renders its single authored Raditz body');
    await shot('after-raditz-farewell');
    // The afterlife arrival is a directed KiCutscene: advance its typewriter lines with Enter.
    const say = async () => {
      await page.waitForFunction(() => KiCutscene.state().line && !KiCutscene.state().typing);
      const line = await page.evaluate(() => KiCutscene.state().line);
      await page.keyboard.press('Enter');
      await page.waitForFunction(l => KiCutscene.state().line !== l, line);
    };
    assert.equal(await page.evaluate(() => KiGame.isPlaying()), false);
    await say();
    await page.waitForFunction(() => KiOtherWorld.cutscene() === 'ridge');
    await shot('piccolo-and-gohan');
    await say();
    await say();
    await page.waitForFunction(() => KiOtherWorld.cutscene() === 'court');
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry => entry.name.includes('/king-yemma.webp')));
    await page.waitForFunction(() => KiCutscene.state().who === 'Kami');
    await page.waitForTimeout(900);
    await shot('king-yemma');
    await say();
    await say();
    await say();
    await page.waitForFunction(() => KiCutscene.state().who === 'Raditz');
    await page.waitForTimeout(300);
    await shot('raditz-reunion');
    await say();
    await say();
    await say();
    await page.waitForFunction(() => KiOtherWorld.active && !KiCutscene.active());
    assert.equal(await page.evaluate(() => KiOtherWorld.region()), 'Snake Way');
    await page.keyboard.press('KeyF');
    assert.equal(await page.evaluate(() => KiGame.player.fly), false);
    const currentPower=()=>page.locator('.lv-badge').getAttribute('aria-label').then(label=>Number(label.split('power ').at(-1)));
    const basePower=await currentPower();
    await page.evaluate(()=>{KiGame.player.surge=true});
    await page.waitForFunction(base=>Number(document.querySelector('.lv-badge').getAttribute('aria-label').split('power ').at(-1))>=base*49,basePower);
    await page.evaluate(()=>{KiGame.player.surge=false});
    await page.waitForFunction(base=>Number(document.querySelector('.lv-badge').getAttribute('aria-label').split('power ').at(-1))===base,basePower);
    await walk(page, 373, roadY);
    await page.waitForFunction(()=>KiGame.enemies().some(enemy=>enemy.snakeTrial));
    assert(await page.evaluate(()=>KiOtherWorld.solid(433,KiGame.player.y)));
    await shot('snake-way-sentry');
    await defeatSentries(page,1);
    await walk(page, 485, roadY);
    await page.waitForFunction(() => KiOtherWorld.save().gate === 1);
    await shot('snake-way');
    await load();
    assert.equal(await page.evaluate(() => KiOtherWorld.save().gate), 1);
    assert(await page.evaluate(() => KiOtherWorld.active && KiGame.player.x >= 432));
    assert.deepEqual(await page.evaluate(()=>KiOtherWorld.save().cleared),['way-guard-1']);
    await walk(page, 780, roadY);
    await page.waitForFunction(()=>KiGame.enemies().filter(enemy=>enemy.snakeTrial).length===2);
    await shot('second-sentry-fight');
    await defeatSentries(page,3);
    await walk(page, 1375, roadY);
    await walk(page, 1470, 282);
    await page.waitForFunction(() => KiOtherWorld.stage === 'meet');
    await walk(page, 1562, 256);
    await shot('king-kai-planet');
    await interact();
    await say();
    await say();
    await page.waitForFunction(() => KiOtherWorld.active && !KiCutscene.active());
    await page.waitForFunction(() => KiOtherWorld.stage === 'gravity');
    await shot('bubbles-chase');
    await catchBubbles(page);
    await page.waitForFunction(()=>KiOtherWorld.stage==='relay');
    await shot('gravity-relay');
    for(let i=0;i<5;i++){
      const target=await page.evaluate(()=>KiOtherWorld.objectiveTarget());
      await walk(page,target.x,target.y,8);
    }
    await page.waitForFunction(() => KiOtherWorld.stage === 'report',null,{timeout:5000});
    assert.equal(await page.evaluate(()=>KiOtherWorld.save().chasePass),1);
    await walk(page,1562,256);
    await interact();
    await shot('king-kai-training');
    await choice('Next');
    await choice('Next');
    await choice('Continue');
    await page.waitForFunction(() => KiOtherWorld.stage === 'kaio');
    await walk(page,1482,322,8);
    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => KiGame.player.kaioken===2);
    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => KiGame.player.kaioken===3);
    await shot('kaio-ken-practice');
    await page.waitForFunction(() => KiOtherWorld.stage === 'spirit');
    assert.equal(await page.evaluate(()=>KiGame.player.kaioken),0);
    await walk(page,1601,310,8);
    await page.keyboard.down('KeyR');
    try {
      await page.waitForTimeout(750);
      await shot('spirit-bomb-practice');
      await page.waitForFunction(() => KiOtherWorld.stage === 'spar-ready');
    } finally {
      await page.keyboard.up('KeyR');
    }
    await walk(page,1562,256);
    await interact();
    await choice('Next');
    await choice('Continue');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='kai-spar-raditz'));
    await shot('raditz-first-spar');
    // Let Raditz win once so the recovery and retry path get exercised.
    await page.evaluate(()=>{KiGame.player.hp=1;KiGame.player.inv=0});
    await page.waitForFunction(()=>KiOtherWorld.stage==='spar-ready',null,{timeout:15000});
    assert(await page.evaluate(()=>KiGame.player.hp===KiGame.player.max));
    await interact();
    await choice('Next');
    await choice('Continue');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='kai-spar-raditz'));
    await auditRaditz();
    await spar(page,'kai-spar-raditz');
    await page.waitForFunction(()=>KiOtherWorld.stage==='rematch-ready');
    await assertRaditzDraws(1, 'Sparring renders one Raditz through the KO transition');
    await walk(page,1562,256);
    await interact();
    await choice('Next');
    await choice('Continue');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='kai-rematch-raditz'));
    await shot('raditz-rematch');
    await auditRaditz();
    await spar(page,'kai-rematch-raditz');
    await page.waitForFunction(()=>KiOtherWorld.stage==='graduation');
    await assertRaditzDraws(1, 'Sparring renders one Raditz through the KO transition');
    await walk(page,1562,256);
    await interact();
    await say();
    await shot('raditz-pledge');
    await say();
    const totalXp=()=>page.evaluate(()=>{
      const {xp,level}=KiGame.player;
      let total=xp;
      for(let ranks=0;ranks<level-1;ranks++)total+=70+49*ranks+2*ranks*ranks;
      return total;
    });
    const beforeReward=await totalXp();
    await say();
    await page.waitForFunction(() => !KiCutscene.active());
    const levelUpButton=page.locator('#kflevelup-continue');
    if(await levelUpButton.isVisible())await levelUpButton.tap();
    assert.equal(await totalXp(),beforeReward+180);
    assert.equal(await page.evaluate(() => KiOtherWorld.stage), 'complete');
    assert.deepEqual(await page.evaluate(()=>['goku','raditz'].map(KiGame.battlePower)),[10500,9500]);
    await walk(page,1473,266);
    await interact();
    await choice('Return to Earth');
    assert.equal(await page.evaluate(() => KiOtherWorld.active), false);
    assert.equal(await page.evaluate(() => KiOtherWorld.save().station), 3);
    await page.waitForFunction(()=>document.querySelector('#kfobjective').textContent==='Meet Piccolo at Standoff Ridge');
    assert.deepEqual(errors, []);
    console.log('Raditz reunion, both sentry fights, checkpoint reload, two-stage Bubbles chase, Kaio-ken ×3, Spirit Bomb, nonlethal spar retry, both Raditz rounds, reward and return passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
