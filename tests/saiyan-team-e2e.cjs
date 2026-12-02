const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-saiyan-team';

(async () => {
  fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch();
  try {
    for (const [name, profile] of [['desktop',{viewport:{width:1280,height:800}}],['mobile',devices['iPhone 13']]]) {
      if(process.env.TEST_PROFILE&&name!==process.env.TEST_PROFILE)continue;
      const page = await browser.newPage(profile);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
      await page.addInitScript(() => {
        const key = 'ki-fighter-cedar-journey-v1';
        if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
          version:4,step:'meet',trainingStory:'converged',
          stats:{level:8,str:8,points:0,xp:0},
          story:{stage:'victory'},otherworld:{stage:'complete',gate:3},
          gohanTraining:{stage:'complete',arcVersion:2}
        }));
      });
      const load = async () => {
        await page.goto(url,{waitUntil:'commit'});
        await page.waitForFunction(()=>window.KiGame&&document.querySelector('#kfplay.tb:not(:disabled)'));
        const play=page.locator('#kfplay');
        if(profile.hasTouch)await play.tap();
        else await play.click();
        await page.waitForFunction(()=>window.KiGame?.player);
      };
      const rally = async () => {
        await page.evaluate(()=>Object.assign(KiGame.player,{x:2500,y:360,vx:0,vy:0}));
        await page.waitForFunction(()=>KiSaiyanArrival.nearby());
        await page.getByRole('button',{name:'Interact',exact:true}).click();
      };
      const choice = label=>page.locator('#kfstory-choices').getByRole('button',{name:label,exact:true}).click();
      const shot = label=>page.screenshot({path:path.join(out,name+'-'+label+'.png'),scale:'css'});
      const assist = async (id,label) => {
        await page.waitForFunction(()=>KiSaiyanArrival.objects().some(o=>o.attack?.kaioken));
        await shot(label+'-kaioken');
        try {
          await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id&&e.hp<e.max),id,{timeout:12000});
        } catch(error) {
          console.error(await page.evaluate(id=>({
            player:KiGame.player, stage:KiSaiyanArrival.save(), ally:KiSaiyanArrival.objects(),
            boss:KiGame.enemies().find(e=>e.id===id), playing:KiGame.isPlaying()
          }),id),errors);
          throw error;
        }
        assert.equal(await page.evaluate(()=>KiGame.activeFighter),'goku');
        await page.waitForFunction(()=>KiSaiyanArrival.objects().some(o=>o.attack?.hit));
        await shot(label);
      };
      const finish = async id => {
        for(let i=0;i<36;i++){
          const present=await page.evaluate(id=>{
            const boss=KiGame.enemies().find(e=>e.id===id);
            if(!boss)return false;
            Object.assign(KiGame.player,{x:boss.x-18,y:boss.y,fx:1,fy:0,hp:KiGame.player.max});
            return true;
          },id);
          if(!present)return;
          await page.keyboard.press('KeyJ');
          await page.waitForTimeout(450);
        }
        throw new Error('Boss survived: '+id);
      };
      await load();
      await rally();
      await choice('Next');
      await choice('Next');
      await shot('piccolo-shields-gohan');
      await choice('Next');
      await choice('Next');
      await shot('brothers-return');
      await choice('Next');
      await choice('Continue');
      await assist('saiyan-arrival-nappa','raditz-attacks-nappa');
      await load();
      await assist('saiyan-arrival-nappa','raditz-assists-after-reload');
      await finish('saiyan-arrival-nappa');
      await rally();
      await choice('Next');
      await choice('Next');
      await choice('Continue');
      await assist('saiyan-arrival-vegeta','raditz-attacks-vegeta');
      await finish('saiyan-arrival-vegeta');
      await rally();
      await choice('Next');
      await choice('Next');
      await shot('vegeta-retreat');
      await choice('Next');
      assert.equal(await page.evaluate(()=>KiSaiyanArrival.cutscene()),'earth-loss');
      const cast=await page.evaluate(()=>{
        const original=KiCast.draw,actors=[];
        KiCast.draw=(_canvas,id)=>{actors.push(id);return true};
        try {
          const canvas=document.createElement('canvas');
          KiSaiyanArrival.paint(canvas.getContext('2d'),230,180,KiSaiyanArrival.cutscene());
        } finally { KiCast.draw=original; }
        return actors;
      });
      assert.deepEqual(cast,['goku','gohan','raditz']);
      await choice('Continue');
      assert.equal(await page.evaluate(()=>KiSaiyanArrival.completed()),true);
      assert.equal(await page.evaluate(()=>KiSaiyanArrival.piccoloFell()),true);
      assert.match(await page.evaluate(()=>KiExpeditionPrep.objective()),/Krillin/);
      assert.equal(await page.evaluate(()=>KiStory.objects().some(o=>['piccolo','gohan','krillin'].includes(o.actor))),false);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(name+' joint return, ally damage against both bosses, reload and Namek handoff passed');
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
