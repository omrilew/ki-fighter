'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const art=process.env.TEST_ARTIFACT_DIR;
const bridge=`
window.encounterFixture=()=>{
  const boss={kind:'brute',boss:true,max:300};
  const footSoldier={kind:'soldier'};
  return {
    bossHp:encounterHealth(boss,200),enemyHp:encounterHealth(footSoldier,30),
    bossPower:encounterPower(boss,1),enemyPower:encounterPower(footSoldier,1),
    melee:hitDamage(boss,500),beam:hitDamage(boss,500,.25),
    ordinary:hitDamage(footSoldier,25)
  };
};
window.beamFixture=(boss=false)=>{
  const probeId='beam-probe';
  Object.assign(player,{x:1100,y:276,fx:1,fy:0,faceAngle:0,beam:1,beamAge:.9});
  const origin=beamCastOrigin(player);
  const target={id:probeId,kind:'thug',boss,hp:200,max:200,flash:0,
    x:origin.x+42,y:origin.y-poseHeight(-15)};
  const trailing={...target,x:target.x+110};
  enemies=[target,trailing];
  const start=target.x,y=target.y;
  const nominal=kiPowerMultiplier(player);
  for(let i=0;i<15;i++)beamHit(1/60);
  const result={displaced:target.x-start,vertical:target.y-y,damage:(200-target.hp)/nominal,trailingHp:trailing.hp};
  enemies=[];
  resetBeam(player);
  return result;
};
`;

(async()=>{
  if(art)fs.mkdirSync(art,{recursive:true});
  const browser=await chromium.launch();
  try{
    for(const [name,opts] of [['desktop',{viewport:{width:1150,height:750}}],['mobile',devices['iPhone 13']]]){
      const page=await browser.newPage(opts);
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
      await page.route(url,async route=>{
        const response=await route.fetch();
        const html=await response.text();
        const marker='})();\n</script></div>';
        assert.ok(html.includes(marker),'Expected Ki Fighter script');
        await route.fulfill({response,body:html.replace(marker,bridge+marker)});
      });
      await page.goto(url,{waitUntil:'commit'});
      await page.waitForFunction(()=>window.beamFixture);
      await page.locator('#kfnew').click();
      assert.deepEqual(await page.evaluate(()=>encounterFixture()),{
        bossHp:330,enemyHp:44,bossPower:1.22,enemyPower:1.16,melee:300*.085,beam:300*.28*.25,ordinary:25
      });
      const normal=await page.evaluate(()=>beamFixture());
      const boss=await page.evaluate(()=>beamFixture(true));
      assert.ok(Math.abs(normal.damage-16)<.001,JSON.stringify(normal));
      assert.ok(normal.displaced>14&&Math.abs(normal.vertical)<.001,JSON.stringify(normal));
      assert.equal(normal.trailingHp,200);
      assert.ok(boss.displaced>8&&boss.displaced<normal.displaced,JSON.stringify(boss));

      await page.evaluate(()=>{
        const p=KiGame.player;
        Object.assign(p,{x:1090,y:276,fx:1,fy:0,faceAngle:0});
        KiGame.spawnEnemy({id:'live-beam-target',kind:'thug',x:1151,y:276,hpScale:6});
        const e=KiGame.enemies().find(e=>e.id==='live-beam-target');
        e.hurt=2;
      });
      if(art)await page.screenshot({path:path.join(art,name+'-before.png'),scale:'css'});
      await page.keyboard.down('KeyB');
      await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='live-beam-target'&&e.x>1163&&e.hp<e.max));
      if(art)await page.screenshot({path:path.join(art,name+'-impact.png'),scale:'css'});
      await page.keyboard.up('KeyB');
      await page.waitForFunction(()=>!KiGame.player.beam);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(name+' Kamehameha damage, continuous push, boss resistance, and beam blocking passed');
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
