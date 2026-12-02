'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const out=process.env.TEST_ARTIFACT_DIR;
const bridge=`
window.signatureFixture={
 shots:()=>balls.map(b=>({...b})),
 hostileShots:()=>enemyShots.map(b=>({...b})),
 clear(){enemies=[];balls=[];enemyShots=[];}
};
`;
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch();
 try{
  for(const [name,opts] of [['desktop',{viewport:{width:1150,height:750}}],['mobile',devices['iPhone 13']]]){
   const page=await browser.newPage(opts);
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.route(url,async route=>{
    const response=await route.fetch(),html=await response.text();
    const marker='})();\n</script></div>';
    assert.ok(html.includes(marker));
    await route.fulfill({response,body:html.replace(marker,bridge+marker)});
   });
   await page.goto(url,{waitUntil:'commit'});
   await page.waitForFunction(()=>window.signatureFixture);
   await page.locator('#kfnew').click();
   const shot=stage=>out?page.screenshot({path:path.join(out,name+'-'+stage+'.png'),scale:'css'}):Promise.resolve();
   const resident=async id=>page.evaluate(id=>{
    const city=KiVillages.list().find(v=>v.city&&v.id.startsWith(id.split('-')[0]));
    return KiExplore.objects(city.x-400,city.y-400,800,800).find(o=>o.id===id);
   },id);
   for(const [city,patrol,stationary] of [['west','west-courier','west-mechanic'],['north','north-watch','north-runner'],['sunport','sunport-dockhand','sunport-loader']]){
    const before=await resident(patrol);
    assert.ok(before,city);
    assert.ok(await resident(stationary),city);
    await page.waitForFunction(({id,before,city})=>{
     const town=KiVillages.list().find(v=>v.city&&v.id.startsWith(city));
     return KiExplore.objects(town.x-400,town.y-400,800,800).some(o=>o.id===id&&Math.hypot(o.x-before.x,o.y-before.y)>1);
    },{id:patrol,before,city},{timeout:5000});
   }
   const talk=async()=>{
    const position=await resident('west-mechanic');
    await page.evaluate(({x,y})=>Object.assign(KiGame.player,{x:x+9,y:y+8,vx:0,vy:0}),position);
    await page.getByRole('button',{name:'Talk',exact:true}).click();
   };
   await talk();
   assert.match(await page.locator('#kfstory-text').textContent(),/missing its power cell/);
   await shot('west-city-talk');
   await page.getByRole('button',{name:'Done',exact:true}).click();
   await page.evaluate(()=>{
    const id='city-west-signal';
    const defeated=[0,1].flatMap(group=>[0,1].map(member=>id+'-group-'+group+'-'+member));
    KiExplore.load({...KiExplore.save(),cities:{[id]:{stage:'done',defeated}}});
   });
   await talk();
   assert.match(await page.locator('#kfstory-text').textContent(),/repaired relay/);
   await page.getByRole('button',{name:'Done',exact:true}).click();
   await page.evaluate(()=>{
    signatureFixture.clear();
    KiGame.selectStoryFighter('gohan');
    Object.assign(KiGame.player,{x:1050,y:276,fx:1,fy:0,faceAngle:0});
    KiGame.spawnEnemy({id:'masenko-target',kind:'thug',x:1155,y:276,hpScale:5});
    KiGame.enemies().find(e=>e.id==='masenko-target').hurt=3;
   });
   const sizes=await page.evaluate(async()=>{
    const art=new Image();
    art.src='assets/cast-toon/gohan-actions.webp';
    await art.decode();
    return [art.naturalWidth,art.naturalHeight];
   });
   assert.deepEqual(sizes,[512,1728]);
   await page.keyboard.down('KeyR');
   await page.waitForFunction(()=>KiGame.charging());
   await shot('gohan-charge');
   await page.keyboard.up('KeyR');
   await page.keyboard.down('KeyB');
   await page.waitForFunction(()=>KiGame.player.beamCharge>.12);
   await shot('masenko-gather');
   await page.waitForFunction(()=>signatureFixture.shots().some(b=>b.technique==='masenko'));
   assert.equal(await page.evaluate(()=>KiGame.player.beam),0);
   await shot('masenko-release');
   await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='masenko-target'&&e.hp<e.max));
   await page.keyboard.up('KeyB');
   assert.equal(await page.evaluate(()=>signatureFixture.shots().filter(b=>b.technique==='masenko').length),0);
   await page.evaluate(()=>{
    signatureFixture.clear();
    KiGame.selectStoryFighter('goku');
    Object.assign(KiGame.player,{x:1080,y:276,fx:1,fy:0,faceAngle:0});
    KiGame.spawnEnemy({id:'raditz-probe',kind:'raditz',x:1168,y:276,boss:true,radius:105});
   });
   await page.waitForFunction(()=>signatureFixture.hostileShots().filter(b=>b.technique==='double-sunday').length===2);
   await shot('raditz-double-sunday');
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(name+' three walking city residents, quest-aware dialogue, Masenko damage and Double Sunday projectiles passed');
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
