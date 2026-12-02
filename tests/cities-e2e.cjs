const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const key = 'ki-fighter-cedar-journey-v1';
const questId = 'city-west-signal';
const artifacts = process.env.TEST_ARTIFACT_DIR;

async function walk(page, x, y) {
  const held = new Set();
  let at;
  try {
    for (let step=0; step<95; step++) {
      at = await page.evaluate(()=>({x:KiGame.player.x,y:KiGame.player.y}));
      const dx=x-at.x,dy=y-at.y;
      if (Math.hypot(dx,dy)<11) return;
      const keys = [Math.abs(dx)>6&&(dx>0?'KeyD':'KeyA'),Math.abs(dy)>6&&(dy>0?'KeyS':'KeyW')].filter(Boolean);
      for (const code of held) if (!keys.includes(code)) {await page.keyboard.up(code);held.delete(code);}
      for (const code of keys) if (!held.has(code)) {await page.keyboard.down(code);held.add(code);}
      await page.waitForTimeout(85);
    }
    throw new Error(`City walking blocked before ${x},${y}. Player at ${at.x},${at.y}.`);
  } finally {
    for (const code of held) await page.keyboard.up(code);
  }
}

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage(devices['iPhone 13']);
    page.setDefaultTimeout(45000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
    await page.route(/fonts\.googleapis\.com|\/assets\/audio\//,route=>route.abort());
    await page.addInitScript(key=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:4,step:'meet',
        stats:{level:20,xp:0,str:80,kistat:80,dex:1,points:0},story:{stage:'victory'}}));
    },key);
    const load=async()=>{
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.getByRole('button',{name:/Continue/i}).first().tap();
      await page.waitForFunction(()=>window.KiGame?.isPlaying());
    };
    const position=({x,y})=>page.evaluate(({x,y})=>Object.assign(KiGame.player,{x,y,vx:0,vy:0,fly:false,hp:KiGame.player.max,hurt:0,inv:6}),{x,y});
    const targets=()=>page.evaluate(id=>KiExplore.cityTargets().filter(t=>t.questId===id),questId);
    const state=()=>page.evaluate(id=>KiExplore.save().cities[id],questId);
    if(artifacts)fs.mkdirSync(artifacts,{recursive:true});
    const capture=name=>artifacts?page.screenshot({path:path.join(artifacts,name+'.png'),scale:'css'}):Promise.resolve();
    const talk=async()=>{
      await page.getByRole('button',{name:'Interact',exact:true}).tap();
      await page.locator('#kfstory-choices').getByRole('button',{name:'Done',exact:true}).tap();
    };
    await load();
    console.log('City test: continued the saved adventure.');
    const towns=await page.evaluate(()=>KiVillages.list().filter(v=>v.city).map(v=>({...v,
      blocks:KiVillages.mapBuildings().filter(b=>Math.abs(b.x-v.x)<290&&Math.abs(b.y-v.y)<165).length,
      clear:['west','east','south'].map((side,i)=>{
        const [dx,dy]=[[-318,0],[318,0],[0,204]][i];
        return !KiVillages.solid(v.x+dx,v.y+dy)&&!KiWorld.water(v.x+dx,v.y+dy);
      })
    })));
    assert.deepEqual(towns.map(v=>v.id),['west-city','northgate','sunport']);
    for (const town of towns) {
      assert.equal(town.blocks,9,town.name);
      assert(town.clear.every(Boolean),town.name);
    }
    const [city]=towns;
    const [start]=await targets();
    await position({x:start.x+35,y:start.y});
    await walk(page,start.x,start.y);
    await capture('west-city-contact');
    await talk();
    assert.equal((await state()).stage,'investigate');
    console.log('City test: accepted West City investigation.');
    const [clue]=await targets();
    assert.equal(clue.name,'Inspect the service panel');
    await walk(page,clue.x,clue.y);
    await capture('west-city-service-panel');
    await talk();
    assert.equal((await state()).stage,'encounter');
    console.log('City test: inspected the service panel.');
    const camps=await targets();
    assert.equal(camps.length,2);
    for (const camp of camps) {
      await position(camp);
      await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id.startsWith(id+'-')),camp.id);
      for (let hit=0;hit<8;hit++) {
        const target=await page.evaluate(id=>{
          const e=KiGame.enemies().find(e=>e.id.startsWith(id+'-')&&e.hp>0);
          if(!e)return false;
          const p=KiGame.player;
          Object.assign(p,{x:e.x-14,y:e.y,vx:0,vy:0,fx:1,fy:0,inv:6});
          return true;
        },camp.id);
        if(!target)break;
        await page.keyboard.press('KeyJ');
        await page.waitForTimeout(365);
      }
      assert.equal(await page.evaluate(id=>KiGame.enemies().some(e=>e.id.startsWith(id+'-')&&e.hp>0),camp.id),false,camp.name);
      console.log('City test: cleared '+camp.name+'.');
      if(camp===camps[0]){
        assert.equal((await state()).defeated.length,2);
        await load();
        assert.equal((await state()).defeated.length,2);
        assert.deepEqual((await targets()).map(t=>t.id),[camps[1].id]);
      }
    }
    assert.equal((await state()).stage,'turn-in');
    await capture('west-city-after-combat');
    await position({x:city.contact.x,y:city.contact.y});
    await talk();
    assert.equal((await state()).stage,'done');
    assert.equal(await page.evaluate(id=>KiExplore.cityJournal().find(q=>q.id===id)?.steps.every(s=>s.state==='done'),questId),true);
    await load();
    assert.equal((await state()).stage,'done');
    assert.deepEqual(await targets(),[]);
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).items.includes('kung_fu_shoes'),key),true);
    assert.deepEqual(errors,[]);
    console.log('All three cities have nine building footprints and open entrances. West City quest completes both real combat groups and retains progress and reward state on reload.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
