const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');

(async () => {
  const out=process.env.TEST_ARTIFACT_DIR||'/tmp/ki-namek-flight';
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch();
  try{
    for(const [name,profile] of [['desktop',{viewport:{width:1100,height:750}}],['mobile',devices['iPhone 13']]]){
      const page=await browser.newPage(profile);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.stack));
      await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
      await page.addInitScript(()=>{
        const key='ki-fighter-cedar-journey-v1';
        if(localStorage.getItem(key))return;
        localStorage.setItem(key,JSON.stringify({
          version:6,step:'meet',trainingStory:'converged',story:{stage:'victory'},
          stats:{level:8,str:8},otherworld:{stage:'complete',gate:3},
          gohanTraining:{stage:'complete',arcVersion:2},
          saiyanArrival:{stage:'saiyan-victory',piccoloFell:true},
          expeditionPrep:{briefed:true,complete:true,parts:['pod-scanner','reserve-kit']},
          location:{area:'earth',x:1660,y:273}
        }));
      });
      const load=async()=>{
        await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
        await page.locator('#kfplay').click();
        await page.waitForFunction(()=>KiGame.isPlaying());
      };
      const stage=async value=>page.waitForFunction(value=>KiNamekFlight.save().stage===value,value);
      const moveTo=async (x,y)=>page.evaluate(([x,y])=>Object.assign(KiGame.player,{x,y,vx:0,vy:0}),[x,y]);
      const shot=label=>page.screenshot({path:path.join(out,name+'-'+label+'.png'),scale:'css'});
      const choice=label=>page.locator('#kfstory-choices').getByRole('button',{name:label,exact:true}).click();
      await load();
      await moveTo(1660,272);
      await page.waitForFunction(()=>KiNamekFlight.nearby());
      const interact=async()=>{
        try{
          await page.locator('#kfinteract').click({timeout:8000});
        }catch(error){
          console.error(await page.evaluate(()=>{
            const el=document.querySelector('#kfinteract');
            return {hidden:el.hidden,label:el.textContent,playing:KiGame.isPlaying(),
              scene:KiNamekFlight.cutscene(),nearby:KiNamekFlight.nearby(),
              mode:document.querySelector('#kfg').className};
          }),errors);
          throw error;
        }
      };
      await interact();
      await page.waitForFunction(()=>KiNamekFlight.cutscene()==='departure');
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/capsule-ship.webp')));
      await shot('01-departure');
      await choice('Next');
      await choice('Next');
      await page.waitForTimeout(550);
      await shot('02-launch');
      await choice('Next');
      await choice('Next');
      await choice('Continue');
      await stage('footwork');
      await page.keyboard.down('a');
      await page.waitForFunction(()=>KiNamekFlight.save().pad===1);
      await page.keyboard.up('a');
      await load();
      assert.equal(await page.evaluate(()=>KiNamekFlight.save().pad),1);
      await shot('03-gravity-footwork');
      await moveTo(720,578);
      await page.waitForFunction(()=>KiNamekFlight.save().pad===2);
      await moveTo(753,542);
      await stage('focus');
      await moveTo(700,550);
      await page.keyboard.down('r');
      await page.waitForTimeout(900);
      await shot('04-ki-control');
      await stage('spar-ready');
      await page.keyboard.up('r');
      await moveTo(700,506);
      await interact();
      await choice('Next');
      await choice('Continue');
      await stage('spar');
      await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-raditz-spar'));
      await shot('05-spar-100x');
      await load();
      await stage('spar');
      await page.waitForFunction(()=>KiGame.enemies().some(e=>e.id==='namek-raditz-spar'));
      await page.evaluate(()=>{
        const enemy=KiGame.enemies().find(e=>e.id==='namek-raditz-spar');
        enemy.hp=1;
        Object.assign(KiGame.player,{x:enemy.x-15,y:enemy.y,faceAngle:0,fx:1,fy:0});
      });
      await page.keyboard.press('j');
      await stage('arrival-ready');
      await moveTo(700,506);
      const level=page.locator('#kflevelup-continue');
      if(await level.isVisible())await level.click();
      await interact();
      assert.equal(await page.evaluate(()=>KiNamekFlight.cutscene()),'approach');
      await page.waitForTimeout(550);
      await shot('06-approach');
      await choice('Next');
      assert.equal(await page.evaluate(()=>KiNamekFlight.cutscene()),'landing');
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/namek-shore.webp')));
      await shot('07-descent');
      await page.waitForTimeout(1300);
      await shot('08-touchdown');
      await choice('Continue');
      await stage('landed');
      await load();
      await stage('landed');
      assert.match(await page.evaluate(()=>KiNamekFlight.region()),/Planet Namek/);
      assert.equal(await page.locator('[data-a=surge]').isVisible(),false);
      await shot('09-namek-arrival');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(name+' Namek departure, training, spar, landing and checkpoints passed');
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
