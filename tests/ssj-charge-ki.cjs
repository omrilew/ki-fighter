'use strict';
// Super Saiyan charge: holding Charge refills ki (net of upkeep); releasing drains it; SSJ ends at 0 ki.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ARTIFACT=process.env.TEST_ARTIFACT_DIR||'test-artifacts';
fs.mkdirSync(ARTIFACT,{recursive:true});
const TEST_URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const bridge=`
window.__ssj={
 enter(){enemies=[];enemyShots=[];balls=[];held.clear();const p=player;p.hp=p.max;p.beam=0;p.beamCharge=null;p.fly=false;p.autoCharge=false;p.ki=p.mki;p.hyper=1;p.hyperReady=true;p.surge=true;p.surgeFlare=0;p.ki=Math.round(p.mki*.5);return p.surge},
 tick(n,keys=[]){held.clear();keys.forEach(k=>held.add(k));for(let i=0;i<n;i++)update(1/60);held.clear()},
 low(){player.ki=.1},
 hold(keys){held.clear();keys.forEach(k=>held.add(k))},
 state(){return {ki:player.ki,mki:player.mki,surge:!!player.surge,hyper:player.hyper}}
};
`;
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const errors=[];
 for(const [name,opts] of [['desktop',{viewport:{width:1280,height:720}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]]){
  const page=await (await browser.newContext(opts)).newPage();
  await page.route('**/*',async route=>{
   if(new URL(route.request().url()).pathname!=='/')return route.continue();
   const response=await route.fetch();const html=await response.text();
   const marker='})();\n</script></div>';
   if(!html.includes(marker))throw new Error('bridge marker missing');
   await route.fulfill({response,body:html.replace(marker,bridge+'\n})();\n</script></div>')});
  });
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(TEST_URL,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/New Game/i}).first().click();
  await page.waitForFunction(()=>window.KiGame?.isPlaying()&&window.__ssj);
  assert.equal(await page.evaluate(()=>window.__ssj.enter()),true,'entered SSJ');
  const s0=await page.evaluate(()=>window.__ssj.state());
  await page.evaluate(()=>window.__ssj.tick(60,['charge']));
  const s1=await page.evaluate(()=>window.__ssj.state());
  assert.ok(s1.ki>s0.ki+10,`ki should rise while charging in SSJ (${s0.ki} -> ${s1.ki})`);
  assert.equal(s1.surge,true);
  await page.evaluate(()=>window.__ssj.hold(['charge']));
  await page.waitForTimeout(150);
  await page.screenshot({path:path.join(ARTIFACT,`ssj-charge-${name}.png`)});
  await page.evaluate(()=>window.__ssj.hold([]));
  const s2=await page.evaluate(()=>window.__ssj.state());
  await page.evaluate(()=>window.__ssj.tick(60));
  const s3=await page.evaluate(()=>window.__ssj.state());
  assert.ok(s3.ki<s2.ki-5,`ki should drain when not charging (${s2.ki} -> ${s3.ki})`);
  await page.evaluate(()=>{window.__ssj.low();window.__ssj.tick(30)});
  assert.equal((await page.evaluate(()=>window.__ssj.state())).surge,false,'SSJ ends at 0 ki');
  console.log(name,'before',s0.ki.toFixed(1),'after 1s charge',s1.ki.toFixed(1),'released 1s',s3.ki.toFixed(1));
 }
 await browser.close();
 assert.deepEqual(errors,[]);
 console.log('ssj-charge-ki ok');
})().catch(e=>{console.error(e);process.exit(1)});
