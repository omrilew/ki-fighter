'use strict';
// Kaio-ken end-to-end checks: activation, step-up to x20, stat scaling, HP
// drain, auto-end at 10% HP with exhaustion, SSJ story lock, the power
// button label, long-press / X off, K still firing ki, no persistence,
// screenshots at x2 and x20, desktop and mobile (390x844), no page errors.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ARTIFACT=process.env.TEST_ARTIFACT_DIR||'test-artifacts';
fs.mkdirSync(ARTIFACT,{recursive:true});
const TEST_URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const bridge=`
window.__kk={
 reset(){enemies=[];enemyShots=[];balls=[];held.clear();const p=player;p.x=1250;p.y=290;p.vx=0;p.vy=0;p.hurt=0;p.inv=0;p.beam=0;p.beamCharge=null;p.cd=0;p.attack=0;p.dash=0;p.fly=false;p.hp=p.max;p.ki=p.mki;p.healDelay=0;p.kaioken=0;p.kaiokenTired=0;p.kaiokenFlash=0;p.surge=false;p.autoCharge=false;p.hyper=0;p.surgeFlare=0},
 tick(n,keys=[]){held.clear();keys.forEach(k=>held.add(k));for(let i=0;i<n;i++)update(1/60);held.clear()},
 hp(v){if(v!==undefined)player.hp=v;return player.hp},
 max(){return player.max},
 move(){const p=player;enemies=[];p.x=1250;p.y=290;p.vx=0;p.vy=0;p.hurt=0;p.dash=0;p.cd=0;held.clear();held.add('right');for(let i=0;i<30;i++)update(1/60);held.clear();return p.x-1250},
 blast(){const p=player;balls=[];p.ki=p.mki;p.cd=0;p.beam=0;p.beamCharge=null;p.fx=1;p.fy=0;fire();return balls.at(-1)?.damage},
 balls(){return balls.length},
 set(m){player.kaioken=m},
 step(){return kaiokenStep(player)},
 ssj(){const p=player;p.ki=p.mki;p.hyper=1;hyperTransform(p);return p.surge},
 surge(){return !!player.surge},
 autoCharge(){return !!player.autoCharge},
 save(){saveJourney()}
};
`;
async function run(name,opts){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const context=await browser.newContext(opts);
 const page=await context.newPage();
 await page.route('**/*',async route=>{
  if(new URL(route.request().url()).pathname!=='/')return route.continue();
  const response=await route.fetch();const html=await response.text();
  const marker='})();\n</script></div>';
  if(!html.includes(marker))throw new Error('Game test bridge injection marker missing');
  await route.fulfill({response,body:html.replace(marker,bridge+'\n})();\n</script></div>')});
 });
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const report={name,checks:[],errors,values:{}};
 const check=async(label,fn)=>{report.checks.push(label);await fn()};
 const button=page.locator('#kfkaioken');
 const label=()=>button.evaluate(b=>b.textContent.replace(/\s+/g,' ').trim());
 const kk=()=>page.evaluate(()=>window.KiGame.kaioken());
 const tap=async()=>{if(opts.hasTouch)await button.tap();else await button.click()};
 try{
  await page.goto(TEST_URL,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/New Game/i}).first().click();
  await page.waitForFunction(()=>window.KiGame?.isPlaying()&&window.KiGame.player&&window.__kk);
  await page.evaluate(()=>window.__kk.reset());

  await check('Fresh Goku has neither skill and keyboard shortcuts cannot activate them',async()=>{
   assert.equal(await button.isVisible(),false);
   assert.equal(await page.locator('[data-a=surge],#kfhyper-track').evaluateAll(items=>items.every(el=>el.hidden)),true);
   await page.keyboard.press('g');
   await page.keyboard.press('l');
   assert.equal(await kk(),0);
   assert.equal(await page.evaluate(()=>window.__kk.autoCharge()),false);
   await page.screenshot({path:path.join(ARTIFACT,'kaioken-'+name+'-before-lesson.png')});
  });

  await check('King Kai’s practice unlocks Kaio-ken and stops the form after the lesson',async()=>{
   await page.evaluate(()=>{
    window.KiStory.load({stage:'victory'});
    window.KiOtherWorld.load({active:true,stage:'kaio'});
    Object.assign(window.KiGame.player,{x:1482,y:322});
   });
   await button.waitFor({state:'visible'});
   await tap();
   await tap();
   assert.equal(await kk(),3);
   await page.screenshot({path:path.join(ARTIFACT,'kaioken-'+name+'-lesson.png')});
   await page.waitForFunction(()=>window.KiOtherWorld.stage==='spirit');
   assert.equal(await kk(),0);
   await page.evaluate(()=>{
    window.KiOtherWorld.load({stage:'spirit'});
    window.KiStory.load(null);
    window.__kk.reset();
   });
  });

  await check('Learned Kaio-ken appears only for Goku',async()=>{
   await button.waitFor({state:'visible'});
   assert.match(await label(),/^Kaio/);
   for(const fighter of ['piccolo','gohan']){
    await page.evaluate(id=>window.KiGame.selectStoryFighter(id),fighter);
    await button.waitFor({state:'hidden'});
    await page.keyboard.press('g');
    assert.equal(await kk(),0);
   }
   await page.evaluate(()=>window.KiGame.selectStoryFighter('goku'));
   await button.waitFor({state:'visible'});
  });

  const base=await page.evaluate(()=>({move:window.__kk.move(),blast:window.__kk.blast()}));
  report.values.base=base;

  await check('Tap activates x2 and the button shows the multiplier',async()=>{
   await page.evaluate(()=>window.__kk.reset());
   await tap();
   assert.equal(await kk(),2);
   assert.match(await label(),/^×2/);
   assert.equal(await button.getAttribute('aria-pressed'),'true');
  });

  await check('x2 screenshot (deviceScaleFactor 1)',async()=>{
   await page.waitForTimeout(700);
   await page.screenshot({path:path.join(ARTIFACT,'kaioken-'+name+'-x2.png')});
  });

  await check('Taps / G step up x3 -> x4 -> x10 -> x20 and stop at x20',async()=>{
   const seen=[];
   for(let i=0;i<4;i++){
    if(opts.hasTouch)await tap();else await page.keyboard.press('g');
    seen.push(await kk());
   }
   assert.deepEqual(seen,[3,4,10,20]);
   if(opts.hasTouch)await tap();else await page.keyboard.press('g');
   assert.equal(await kk(),20,'stays at x20');
   assert.match(await label(),/^×20/);
  });

  await check('x20 screenshot (deviceScaleFactor 1)',async()=>{
   await page.evaluate(()=>{window.__kk.hp(window.__kk.max())});
   await page.waitForTimeout(700);
   await page.screenshot({path:path.join(ARTIFACT,'kaioken-'+name+'-x20.png')});
  });

  await check('Power and speed scale softly with the multiplier',async()=>{
   const rows=await page.evaluate(()=>{
    const out={};
    for(const m of [2,3,4,10,20]){
     window.__kk.reset();window.__kk.set(m);
     const s=window.KiGame.kaiokenState();
     out[m]={power:s.power,speed:s.speed,move:window.__kk.move(),blast:window.__kk.blast()};
    }
    window.__kk.reset();
    return out;
   });
   report.values.scaling=rows;
   for(const m of [2,3,4,10,20]){
    const r=rows[m],expectPower=1+.4*Math.log2(m),expectSpeed=1+.08*Math.log2(m);
    assert.ok(Math.abs(r.power-expectPower)<1e-9,'power '+m);
    assert.ok(Math.abs(r.speed-expectSpeed)<1e-9,'speed '+m);
    assert.ok(Math.abs(r.blast/base.blast-expectPower)<.01,'ki blast damage x'+m+' '+r.blast/base.blast);
    assert.ok(Math.abs(r.move/base.move-expectSpeed)<.06,'movement x'+m+' '+r.move/base.move);
   }
   assert.ok(rows[20].power<3.2,'x20 is strong but bounded');
  });

  await check('HP drains each second, faster at higher multipliers, no regen',async()=>{
   const drain=await page.evaluate(()=>{
    const out={};
    for(const m of [2,10,20]){window.__kk.reset();window.__kk.set(m);const before=window.__kk.hp();window.__kk.tick(60);out[m]=before-window.__kk.hp()}
    window.__kk.reset();return out;
   });
   report.values.drainPerSecond=drain;
   assert.ok(drain[2]>0.5&&drain[2]<drain[10]&&drain[10]<drain[20],JSON.stringify(drain));
   assert.ok(Math.abs(drain[20]-7.5)<.2,'x20 drains 7.5% max HP per second');
  });

  await check('Never kills: auto-ends at 10% HP, then ~2 s exhausted and slowed',async()=>{
   const r=await page.evaluate(()=>{
    window.__kk.reset();window.__kk.set(20);window.__kk.hp(window.__kk.max()*.105);
    window.__kk.tick(12);
    const after={mult:window.KiGame.kaioken(),hp:window.__kk.hp(),max:window.__kk.max(),state:window.KiGame.kaiokenState()};
    const blocked=window.__kk.step();
    const slowMove=window.__kk.move();
    window.__kk.tick(130);
    const later=window.KiGame.kaiokenState();
    window.__kk.hp(window.__kk.max()*.5);const again=window.__kk.step();
    const mult=window.KiGame.kaioken();
    window.__kk.reset();
    return {after,blocked,slowMove,later,again,mult};
   });
   report.values.exhaust=r;
   assert.equal(r.after.mult,0);
   assert.ok(r.after.hp>=r.after.max*.1-1e-6&&r.after.hp<=r.after.max*.1+.5,'hp stops at 10% '+r.after.hp);
   assert.ok(r.after.state.tired>1.4&&r.after.state.tired<=2,'exhausted ~2s '+r.after.state.tired);
   assert.ok(Math.abs(r.after.state.speed-.55)<1e-9,'exhausted slows');
   assert.ok(r.slowMove<base.move*.7,'slower while exhausted '+r.slowMove);
   assert.equal(r.blocked,false,'cannot re-enter while exhausted');
   assert.equal(r.later.tired,0);
   assert.equal(r.again,true,'usable again once rested');
  });

  await check('Long-press turns it off',async()=>{
   await page.evaluate(()=>{window.__kk.reset();window.__kk.step();window.__kk.step()});
   assert.equal(await kk(),3);
   const box=await button.boundingBox();
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.mouse.down();await page.waitForTimeout(700);await page.mouse.up();
   assert.equal(await kk(),0);
   assert.match(await label(),/^Kaio/);
  });

  await check('X turns it off; K still fires a ki blast',async()=>{
   await page.evaluate(()=>{window.__kk.reset();window.__kk.step()});
   await page.keyboard.press('x');
   assert.equal(await kk(),0);
   await page.evaluate(()=>{window.__kk.reset()});
   await page.keyboard.press('k');
   assert.ok(await page.evaluate(()=>window.__kk.balls())>0,'K ki blast');
   assert.equal(await kk(),0,'K does not trigger Kaio-ken');
  });

  await check('Full Ki and the SSJ shortcut cannot trigger a transformation',async()=>{
   const ssj=await page.evaluate(()=>{
    window.__kk.reset();
    window.__kk.tick(240,['charge']);
    return window.__kk.surge()||window.__kk.ssj();
   });
   assert.equal(ssj,false);
   await page.keyboard.press('l');
   assert.equal(await page.evaluate(()=>window.__kk.autoCharge()),false);
   assert.equal(await page.locator('[data-a=surge]').isVisible(),false);
  });

  await check('Kaio-ken is not saved: off after reload',async()=>{
   await page.evaluate(()=>{window.__kk.reset();window.__kk.step();window.__kk.step();window.__kk.save()});
   const saved=await page.evaluate(()=>Object.values(localStorage).join(''));
   assert.ok(!/kaioken/i.test(saved),'no kaioken in saves');
   await page.reload({waitUntil:'domcontentloaded'});
   const cont=page.getByRole('button',{name:/Continue/i}).first();
   if(await cont.count())await cont.click();else await page.getByRole('button',{name:/New Game/i}).first().click();
   await page.waitForFunction(()=>window.KiGame?.isPlaying()&&window.KiGame.player);
   assert.equal(await kk(),0);
   await button.waitFor({state:'visible'});
   assert.match(await label(),/^Kaio/);
  });

  await check('No page errors',async()=>{assert.deepEqual(errors,[],'Browser errors: '+errors.join('; '))});
  report.status='passed';
 }catch(e){
  report.status='failed';report.failure=e.stack||String(e);
  await page.screenshot({path:path.join(ARTIFACT,'kaioken-'+name+'-failure.png')}).catch(()=>{});
 }finally{
  fs.writeFileSync(path.join(ARTIFACT,'kaioken-'+name+'-report.json'),JSON.stringify(report,null,2));
  await context.close();await browser.close();
 }
 console.log('kaioken',name,report.status,report.checks.length+' checks',report.failure||'');
 return report;
}
(async()=>{
 const results=[];
 results.push(await run('desktop',{viewport:{width:1280,height:720},deviceScaleFactor:1}));
 results.push(await run('mobile',{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true}));
 if(results.some(r=>r.status!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
