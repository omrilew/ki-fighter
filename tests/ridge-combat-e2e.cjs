const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-ridge-combat';

(async () => {
  fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch();
  try {
    for (const [name,profile] of [['desktop',{viewport:{width:1280,height:800}}],['mobile',devices['iPhone 13']]]) {
      const page = await browser.newPage(profile);
      const errors = [];
      page.on('pageerror', e=>errors.push(e.message));
      await page.route('https://cdn.jsdelivr.net/**', route=>route.abort());
      // Plant a deterministic foreground tree so the test exercises actual canopy rendering.
      await page.route(url,async route=>{
        const response=await route.fetch();
        const html=(await response.text()).replace('const pond={x:528', 'trees.push({x:2526,y:389,scale:1.24,variant:0});const pond={x:528');
        await route.fulfill({response,body:html});
      });
      await page.addInitScript(()=>{
        localStorage.setItem('ki-fighter-cedar-journey-v1',JSON.stringify({
          version:6,step:'meet',story:{stage:'victory'},otherworld:{stage:'complete'},
          gohanTraining:{stage:'complete',arcVersion:2},saiyanArrival:{stage:'report',piccoloFell:true},
          party:[{level:20,str:180}]
        }));
        const original=CanvasRenderingContext2D.prototype.drawImage;
        window.ridgeProof={faded:false,walker:[]};
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(/scenery-atlas|forest/.test(image.src||'')&&Math.abs(this.globalAlpha-.26)<.001)ridgeProof.faded=true;
          if((image.src||'').includes('/npc-walks/villager-1.png')){
            const sample=[args[0],args[1],args[4]];
            if(ridgeProof.walker.length<500)ridgeProof.walker.push(sample);
          }
          return original.call(this,image,...args);
        };
      });
      const shot=label=>page.screenshot({path:path.join(out,name+'-'+label+'.png'),scale:'css'});
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('#kfplay').click();
      await page.evaluate(()=>Object.assign(KiGame.player,{x:2474,y:360,vx:0,vy:0}));
      await page.waitForFunction(()=>ridgeProof.faded);
      await shot('rally-through-canopy');
      await page.getByRole('button',{name:'Interact',exact:true}).click();
      // The Saiyan arrival is a KiCutscene director scene now: skip it (every story call still runs).
      await page.waitForFunction(()=>KiCutscene.state().line,null,{timeout:15000});
      await page.keyboard.press('Escape');
      const vegeta='saiyan-arrival-vegeta';
      await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),vegeta);
      const findSpecial=()=>page.waitForFunction(id=>{
        const boss=KiGame.enemies().find(e=>e.id===id);
        return boss?.attack?.special?.name==='Galick Gun'&&boss.attack.time<boss.attack.windup-.27;
      },vegeta);
      await findSpecial();
      await shot('galick-gun-warning');
      const dodgeHP=await page.evaluate(id=>{
        const boss=KiGame.enemies().find(e=>e.id===id),p=KiGame.player,a=boss.attack;
        // Move perpendicular to the locked aim while staying inside the boss arena.
        Object.assign(p,{x:boss.x+a.x*32-a.y*24,y:boss.y+a.y*32+a.x*24,vx:0,vy:0,hp:p.max,inv:0});
        return p.hp;
      },vegeta);
      await page.waitForFunction(id=>{
        const a=KiGame.enemies().find(e=>e.id===id)?.attack;
        return a?.special&&a.time>a.windup;
      },vegeta);
      assert.equal(await page.evaluate(()=>KiGame.player.hp),dodgeHP);
      await shot('galick-gun-release');
      await findSpecial();
      const {hp,expected}=await page.evaluate(id=>{
        const boss=KiGame.enemies().find(e=>e.id===id),p=KiGame.player,a=boss.attack;
        Object.assign(p,{x:boss.x+a.x*34,y:boss.y+a.y*34,vx:0,vy:0,hp:p.max,inv:0});
        return {hp:p.hp,expected:Math.round(11*boss.power*.68)};
      },vegeta);
      await page.waitForFunction(hp=>KiGame.player.hp<hp,hp);
      assert.equal(hp-await page.evaluate(()=>KiGame.player.hp),expected);
      const cap=await page.evaluate(id=>{
        const boss=KiGame.enemies().find(e=>e.id===id);
        // Freeze boss actions for a single real high-power punch.
        boss.hurt=2;
        Object.assign(KiGame.player,{x:boss.x-15,y:boss.y,fx:1,fy:0,faceAngle:0,hurt:0,cd:0});
        return {hp:boss.hp,max:boss.max};
      },vegeta);
      await page.keyboard.press('KeyJ');
      await page.waitForFunction(({id,hp})=>KiGame.enemies().find(e=>e.id===id)?.hp<hp,{id:vegeta,hp:cap.hp});
      assert.ok(cap.hp-await page.evaluate(id=>KiGame.enemies().find(e=>e.id===id).hp,vegeta)<=cap.max*.085+.001);
      await page.evaluate(id=>KiGame.removeEnemy(id),vegeta);

      const follower='ridge-chase-fixture';
      await page.evaluate(id=>{
        const p=KiGame.player;
        Object.assign(p,{x:1840,y:273,fly:true,ki:p.mki});
        KiGame.spawnEnemy({id,kind:'bandit',x:1865,y:273,radius:34});
      },follower);
      await page.waitForFunction(id=>KiGame.enemies().find(e=>e.id===id)?.engaged,follower);
      const start=await page.evaluate(id=>{
        KiGame.player.x=2150;
        return KiGame.enemies().find(e=>e.id===id).x;
      },follower);
      await page.waitForFunction(({id,start})=>KiGame.enemies().find(e=>e.id===id)?.x>start+18,{id:follower,start});
      assert.ok(await page.evaluate(id=>KiGame.enemies().find(e=>e.id===id)?.engaged,follower));
      await page.evaluate(()=>{KiGame.player.x=2450});
      await page.waitForFunction(id=>KiGame.enemies().find(e=>e.id===id)?.returning,follower);

      const locateDock=()=>page.evaluate(()=>{
        const city=KiVillages.list().find(v=>v.id==='sunport');
        const walker=KiExplore.objects(city.x-200,city.y-200,400,400).find(o=>o.id==='sunport-dockhand');
        if(!walker)return false;
        Object.assign(KiGame.player,{x:walker.x,y:walker.y+20,fly:true,ki:KiGame.player.mki});
        return true;
      });
      assert.ok(await locateDock());
      await page.waitForFunction(()=>new Set(ridgeProof.walker.map(sample=>sample[0])).size>=5,undefined,{timeout:18000});
      const samples=await page.evaluate(()=>ridgeProof.walker);
      assert.ok(new Set(samples.map(sample=>sample[2])).size>4,'resident changes world position as the legs animate');
      for(let i=0;i<4;i++){
        await locateDock();
        await shot('dockworker-stride-'+i);
        await page.waitForTimeout(105);
      }
      assert.deepEqual(errors,[]);
      console.log(name+' canopy, Galick Gun warning/hit/dodge, boss damage cap, extended pursuit, and resident walk passed');
      await page.close();
    }
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
