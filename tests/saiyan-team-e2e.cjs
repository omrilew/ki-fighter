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
        const level=page.locator('#kflevelup-continue');
        if(await level.isVisible())await level.click();
        await page.evaluate(()=>Object.assign(KiGame.player,{x:2500,y:360,vx:0,vy:0}));
        await page.waitForFunction(()=>KiSaiyanArrival.nearby());
        await page.getByRole('button',{name:'Interact',exact:true}).click();
      };
      // scenes run through KiCutscene: Enter completes a typed line, then advances it
      const next = async()=>{
        await page.waitForFunction(()=>KiCutscene.state().line&&KiCutscene.state().phase==='play',null,{timeout:20000});
        const line=await page.evaluate(()=>KiCutscene.state().line);
        for(let i=0;i<6&&await page.evaluate(l=>KiCutscene.state().line===l,line);i++){await page.keyboard.press('Enter');await page.waitForTimeout(80)}
      };
      const sceneEnd = ()=>page.waitForFunction(()=>!KiCutscene.active(),null,{timeout:20000});
      // every actor the staged scene draws through KiCast
      const castNow = ()=>page.evaluate(()=>{
        const draw=KiCast.draw, actors=[];
        KiCast.draw=(_ctx,id)=>{actors.push(id);return true};
        try {
          const ctx=document.createElement('canvas').getContext('2d');
          for(const o of KiSaiyanArrival.objects())o.storyDraw?.(ctx);
        } finally { KiCast.draw=draw; }
        return actors;
      });
      const shot = label=>page.screenshot({path:path.join(out,name+'-'+label+'.png'),scale:'css'});
      const verifyRaditz = async (beat, label=beat) => {
        await page.waitForFunction(beat=>KiSaiyanArrival.cutscene()===beat,beat);
        assert.ok((await castNow()).includes('raditz'),beat+' includes Raditz');
        await page.waitForTimeout(500);
        await shot(label);
      };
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
          const level=page.locator('#kflevelup-continue');
          if(await level.isVisible())await level.click();
          const present=await page.evaluate(id=>{
            const boss=KiGame.enemies().find(e=>e.id===id);
            if(!boss)return false;
            const side=id==='saibaman-west'?-1:1;
            Object.assign(KiGame.player,{x:boss.x-18*side,y:boss.y,fx:side,fy:0,
              faceAngle:side>0?0:Math.PI,hp:KiGame.player.max});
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
      await next();
      await page.waitForFunction(()=>KiSaiyanArrival.cutscene()==='saibamen-rise');
      await page.waitForTimeout(1000);
      await shot('saibamen-emerge');
      await next();
      await next();
      await sceneEnd();
      assert.equal(await page.evaluate(()=>KiGame.activeFighter),'gohan');
      for(const id of ['saibaman-east','saibaman-north','saibaman-west']){
        await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),id);
        await page.evaluate(id=>{KiGame.enemies().find(e=>e.id===id).hp=1},id);
        await finish(id);
        if(id==='saibaman-east'){
          await load();
          assert.ok(await page.evaluate(()=>KiSaiyanArrival.save().seedsCleared.includes('saibaman-east')));
        }
      }
      await page.waitForFunction(()=>KiSaiyanArrival.save().stage==='nappa-ready');
      await rally();
      await page.waitForFunction(()=>KiSaiyanArrival.cutscene()==='piccolo-shield');
      await shot('piccolo-shields-gohan');
      await next();
      await next();
      await shot('brothers-return');
      await next();
      await next();
      await sceneEnd();
      await assist('saiyan-arrival-nappa','raditz-attacks-nappa');
      await load();
      await assist('saiyan-arrival-nappa','raditz-assists-after-reload');
      await finish('saiyan-arrival-nappa');
      assert.equal(await page.evaluate(()=>KiSaiyanArrival.objects().find(o=>o.conversation)?.actor),'raditz');
      await rally();
      await verifyRaditz('nappa-fate');
      await next();
      await verifyRaditz('vegeta-standoff');
      await next();
      await next();
      await sceneEnd();
      await assist('saiyan-arrival-vegeta','raditz-attacks-vegeta');
      await finish('saiyan-arrival-vegeta');
      await rally();
      await page.waitForFunction(()=>KiSaiyanArrival.cutscene()==='vegeta-power-ball');
      await next();
      await page.waitForTimeout(1000);
      await shot('vegeta-great-ape-transformation');
      await next();
      await next();
      await sceneEnd();
      const ape='saiyan-arrival-great-ape';
      await assist(ape,'great-ape-fight');
      await load();
      await page.waitForFunction(id=>KiGame.enemies().some(e=>e.id===id),ape);
      await finish(ape);
      await rally();
      await verifyRaditz('ape-diversion');
      await next();
      await page.waitForFunction(()=>KiSaiyanArrival.cutscene()==='ape-tail-cut');
      await page.waitForTimeout(650);
      await shot('yajirobe-tail-cut');
      await next();
      await verifyRaditz('spirit-handoff');
      await next();
      await verifyRaditz('spirit-rebound','raditz-spirit-bomb-flank');
      await next();
      await page.waitForTimeout(900);
      await shot('gohan-spirit-bomb');
      await next();
      await next();
      await sceneEnd();
      await rally();
      await next();
      await next();
      await verifyRaditz('vegeta-mercy');
      await next();
      await verifyRaditz('vegeta-retreat');
      await next();
      await page.waitForFunction(()=>KiSaiyanArrival.cutscene()==='earth-loss');
      assert.equal(await page.evaluate(()=>KiSaiyanArrival.cutscene()),'earth-loss');
      const cast=await castNow();
      assert.deepEqual(cast.sort(),['gohan','goku','raditz']);
      await next();
      await sceneEnd();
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
