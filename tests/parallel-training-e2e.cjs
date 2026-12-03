const {catchBubbles} = require('./king-kai-chase.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-parallel-training-proof';
const saveKey = 'ki-fighter-cedar-journey-v1';
const dismissLevel = async page => {
  const button=page.locator('#kflevelup-continue');
  if(!await button.isVisible())return false;
  await button.tap();
  return true;
};

async function walk(page, x, y, tolerance = 13, whileStage = null) {
  const keys = new Set();
  const stop = async key => {
    await page.keyboard.up(key);
    keys.delete(key);
  };
  try {
    const end = Date.now() + 45000;
    while (Date.now() < end) {
      if(await dismissLevel(page))for(const key of [...keys])await stop(key);
      const p = await page.evaluate(whileStage => {
        if(whileStage && KiOtherWorld.stage !== whileStage) return null;
        return {x:KiGame.player.x,y:KiGame.player.y};
      }, whileStage);
      if(!p)return;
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
    const state=await page.evaluate(()=>({x:KiGame.player.x,y:KiGame.player.y,fighter:KiGame.activeFighter,otherWorld:KiOtherWorld.stage,playing:KiGame.isPlaying()}));
    throw new Error(`Walking to ${x} timed out: ${JSON.stringify(state)}`);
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

async function fight(page,id){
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
          items: ['battle_gloves'], equipment: { gloves: 'battle_gloves' }, consumables: { senzu: 4 },
          otherworld: { stage: 'road', handoff: true }
        }));
    }, { key: saveKey });
    const shot = name => page.screenshot({ path: path.join(out, name + '.png'), scale: 'css' });
    const choice = (name) => page.locator('#kfstory-choices').getByRole('button', { name, exact: true }).tap();
    // Directed scenes: press Enter on finished lines until the wanted scene (KiOtherWorld.cutscene()) is on screen.
    const advanceTo = async (name, ms = 60000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        const st = await page.evaluate(() => ({name: KiOtherWorld.cutscene(), ...KiCutscene.state()}));
        if (st.name === name) return;
        if (st.line && !st.typing) await page.keyboard.press('Enter');
        else await page.waitForTimeout(120);
      }
      throw new Error('scene ' + name + ' never appeared');
    };
    const interact = () => page.getByRole('button', { name: 'Interact', exact: true }).tap();
    const roadY = x => 282 + Math.sin(Math.PI * (x - 95) / (1380 - 95) * 4) * 52;
    const load = async () => {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: /Continue/i }).first().tap();
      await page.waitForFunction(() => window.KiGame?.player);
    };
    await load();
    await page.waitForFunction(()=>KiOtherWorld.cutscene()==='farewell');
    await shot('01-raditz-aftermath');
    // The afterlife chapter is a KiCutscene director scene now: skip it (every story call still runs).
    await page.waitForFunction(()=>KiCutscene.state().line,null,{timeout:10000});
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Begin survival training'}).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Begin survival training'}).waitFor();
    await load();
    await choice('Begin survival training');
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
    const bag=()=>page.evaluate(key=>{
      const save=JSON.parse(localStorage.getItem(key));
      return {items:save.items,gloves:save.equipment.gloves,senzu:save.consumables.senzu};
    },saveKey);
    assert.deepEqual(await bag(),{items:[],gloves:null,senzu:0});
    await shot('02-gohan-first-night');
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
    await page.waitForFunction(()=>KiOtherWorld.active&&KiGame.activeFighter==='goku');
    assert.equal(await page.evaluate(()=>KiGohanTraining.active()),false);
    assert.deepEqual(await bag(),{items:['battle_gloves'],gloves:'battle_gloves',senzu:4});
    await shot('03-snake-way');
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
    await page.waitForFunction(()=>KiCutscene.state().line,null,{timeout:10000});
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => KiOtherWorld.stage === 'gravity');
    await shot('bubbles-chase');
    await catchBubbles(page);
    await page.waitForFunction(()=>KiOtherWorld.stage==='relay');
    await shot('gravity-relay');
    for(let i=0;i<5;i++){
      const target=await page.evaluate(()=>KiOtherWorld.objectiveTarget());
      await walk(page,target.x,target.y,8,'relay');
    }
    await page.waitForFunction(() => KiOtherWorld.stage === 'report',null,{timeout:5000});
    assert.equal(await page.evaluate(()=>KiOtherWorld.save().chasePass),1);
    await page.waitForFunction(()=>KiGohanTraining.active()&&KiGame.activeFighter==='gohan');
    assert.equal(await page.evaluate(()=>KiOtherWorld.active),false);
    await load();
    await page.waitForFunction(()=>KiGohanTraining.active()&&KiGame.activeFighter==='gohan');
    await dismissLevel(page);
    await interact();
    await choice('Look up');
    await page.waitForFunction(()=>KiGohanTraining.moonScene());
    await page.locator('#kfstory-choices button:enabled').waitFor();
    await shot('04-gohan-full-moon');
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
    await page.waitForFunction(()=>KiOtherWorld.active&&KiGame.activeFighter==='goku');
    assert.equal(await page.evaluate(()=>KiGohanTraining.active()),false);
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
    await fight(page,'kai-spar-raditz');
    await page.waitForFunction(()=>KiGohanTraining.active()&&KiGame.activeFighter==='gohan');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='gohan-piccolo-spar'));
    await walk(page,2272,363,10);
    await shot('05-gohan-piccolo-spar');
    await fight(page,'gohan-piccolo-spar');
    await page.waitForFunction(()=>KiGohanTraining.save().stage==='final');
    await walk(page,2275,352,12);
    await interact();
    await choice('Finish wilderness training');
    await dismissLevel(page);
    assert.equal(await page.evaluate(()=>KiGohanTraining.completed()),true);
    await page.waitForFunction(()=>KiOtherWorld.active&&KiGame.activeFighter==='goku');
    await page.waitForFunction(()=>KiOtherWorld.stage==='rematch-ready');
    await walk(page,1562,256);
    await interact();
    await choice('Next');
    await choice('Continue');
    await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='kai-rematch-raditz'));
    await shot('06-raditz-rematch');
    await fight(page,'kai-rematch-raditz');
    await page.waitForFunction(()=>KiOtherWorld.stage==='graduation');
    await walk(page,1562,256);
    await interact();
    await advanceTo('planet-rescue');
    await page.waitForTimeout(900);
    await shot('raditz-rescues-bubbles');
    await advanceTo('planet-reunion');
    await shot('brothers-reunited');
    await advanceTo('return-wish');
    await shot('07-return-wish');
    await advanceTo('return-road');
    await shot('08-snake-way-return');
    await load();
    await page.waitForFunction(()=>KiOtherWorld.cutscene()==='return-wish');
    await advanceTo('return-ridge');
    await shot('09-ridge-waiting');
    await page.waitForFunction(()=>KiCutscene.state().line,null,{timeout:10000});
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!KiOtherWorld.active&&KiOtherWorld.stage==='complete');
    await dismissLevel(page);
    await page.waitForFunction(()=>document.querySelector('#kfobjective').textContent==='Meet Piccolo at Standoff Ridge');
    assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
    assert.equal(await page.evaluate(()=>KiStory.objects().some(o=>o.actor==='gohan')),false);
    await shot('10-saiyan-arrival-handoff');
    await load();
    assert(await page.evaluate(()=>!KiOtherWorld.active&&KiGohanTraining.completed()&&KiSaiyanArrival.nearby()));
    assert.deepEqual(errors, []);
    console.log('Full intercut playthrough passed: aftermath, both sentry fights, Gohan’s two fights and Great Ape scene, Bubbles, Kaio-ken, Spirit Bomb, Raditz spar and rematch, checkpoint reloads, then Saiyan arrival.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
