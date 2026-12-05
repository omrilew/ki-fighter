'use strict';
// Walkable interiors (Kame House, Capsule Corp, Guru's house and a Namek village
// hut; the dojo hall shares the same registry): walk in through the front door,
// walk around, bump into furniture, save + resume inside, and walk back out, on
// desktop and on a phone. On Namek the doors stay shut during a boss fight.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
const out=process.env.TEST_ARTIFACT_DIR||'test-artifacts';
const key='ki-fighter-cedar-journey-v1';
fs.mkdirSync(out,{recursive:true});

// furniture to bump into: start below it (room-local) and walk up
const ROOMS={
  'kame-house':{region:'Kame House',bump:{x:160,y:252,stopBelow:234},view:{x:200,y:200}},
  'capsule-corp':{region:'Capsule Corp',bump:{x:118,y:266,stopBelow:245},view:{x:220,y:200}},
};
const NAMEK_ROOMS={
  'guru-house':{region:'Grand Elder’s House',bump:{x:130,y:290,stopBelow:266},view:{x:220,y:226}},
  'namek-hut-1':{region:'Moori’s Village · House',bump:{x:130,y:226,stopBelow:204},view:{x:180,y:176}},
};
// Namek after the stolen shipment (village, elder and relay chapters done); relay
// stage 'guldo' is the Guldo fight.
const namekSave=relay=>({version:6,step:'meet',stats:{level:11,str:10,kistat:10,dex:2},
  story:{stage:'victory'},trainingStory:'converged',otherworld:{stage:'complete',gate:3},
  gohanTraining:{stage:'complete',arcVersion:2},saiyanArrival:{stage:'saiyan-victory',piccoloFell:true},
  expeditionPrep:{briefed:true,complete:true,parts:['pod-scanner','reserve-kit']},
  namekFlight:{stage:'landed',position:{x:1300,y:200},
    surface:{stage:'complete',coords:2,village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:relay}}}});

(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [name,config] of [['desktop',{viewport:{width:1280,height:720}}],['phone',devices['iPhone 13']]]){
      const page=await browser.newPage(config);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
      await page.addInitScript(key=>{
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:6,step:'meet',stats:{level:3},story:{stage:'investigate'}}));
      },key);
      const load=async()=>{
        await page.goto(url,{waitUntil:'commit'});
        await page.waitForFunction(()=>window.KiGame&&document.querySelector('#kfplay.tb:not(:disabled)'));
        const button=page.locator('#kfplay');
        if(config.hasTouch)await button.tap();else await button.click();
        await page.waitForFunction(()=>KiGame.isPlaying());
      };
      const place=(x,y)=>page.evaluate(([x,y])=>{Object.assign(KiGame.player,{x,y,vx:0,vy:0,fly:false});KiGame.enemies().length=0},[x,y]);
      const state=()=>page.evaluate(()=>({x:KiGame.player.x,y:KiGame.player.y,room:KiGame.interior(),region:document.querySelector('#kfregion').textContent}));
      const hold=async(code,until,arg,timeout=6000)=>{
        await page.keyboard.down(code);
        try{await page.waitForFunction(until,arg,{timeout})}finally{await page.keyboard.up(code)}
      };
      const holdFor=async(code,ms)=>{await page.keyboard.down(code);await page.waitForTimeout(ms);await page.keyboard.up(code)};

      const visit=async(id,spec)=>{
        await page.waitForFunction(id=>KiGame.interiors().find(r=>r.id===id)?.door,id);
        const room=await page.evaluate(id=>KiGame.interiors().find(r=>r.id===id),id);
        const {door,rect,exit}=room;
        assert.equal(await page.evaluate(([x,y])=>KiGame.solidAt(x,y),[door.x,door.y+18]),false,id+': the step outside the door is walkable');

        // walk up into the front door
        await place(door.x,door.y+24);
        await page.waitForTimeout(1700);   // let the previous notice clear
        await page.screenshot({path:path.join(out,`interiors-${name}-${id}-door.png`)});
        await hold('KeyW',id=>KiGame.interior()===id,id);
        await page.waitForTimeout(120);
        await page.screenshot({path:path.join(out,`interiors-${name}-${id}-fade.png`)});
        let s=await state();
        assert.ok(s.x>rect.x&&s.x<rect.x+rect.w&&s.y>rect.y&&s.y<rect.y+rect.h,id+': player stands inside the room '+JSON.stringify(s));
        await page.waitForFunction(r=>document.querySelector('#kfregion').textContent.includes(r),spec.region);
        await page.waitForFunction(id=>KiGame.minimapState().scene===id,id);

        // walk around: up and sideways on open floor
        const before=await state();
        await holdFor('KeyW',350);await holdFor('KeyA',300);
        s=await state();
        assert.ok(s.y<before.y-4&&s.x<before.x-4&&s.room===id,id+': walks freely inside '+JSON.stringify({before,s}));

        // bump into furniture: walking up stops at its front edge
        await place(rect.x+spec.bump.x,rect.y+spec.bump.y);
        await holdFor('KeyW',1200);
        s=await state();
        assert.ok(s.y>=rect.y+spec.bump.stopBelow-1&&s.y<rect.y+spec.bump.y-4,id+': furniture blocks the walk '+JSON.stringify(s));
        assert.equal(s.room,id);

        // view shot from the middle of the room
        await place(rect.x+spec.view.x,rect.y+spec.view.y);
        await page.waitForTimeout(500);
        await page.screenshot({path:path.join(out,`interiors-${name}-${id}-inside.png`)});

        // save and resume inside the room (desktop only; the phone run covers the rest)
        if(name==='desktop'){
          const here=await state();
          await page.waitForFunction(([key,area,x])=>{const l=JSON.parse(localStorage.getItem(key))?.location;return l?.area===area&&Math.abs(l.x-x)<1},[key,id,here.x],{timeout:12000});
          await load();
          await page.waitForFunction(id=>KiGame.interior()===id,id);
          s=await state();
          assert.deepEqual({x:s.x,y:s.y},{x:here.x,y:here.y},id+': Continue restores the room and its coordinates');
        }

        // walk back out through the doorway
        await place(exit.x,exit.y-12);
        await hold('KeyS',()=>KiGame.interior()===null);
        s=await state();
        assert.ok(Math.abs(s.x-door.x)<2&&s.y>door.y+10&&s.y<door.y+30,id+': leaves onto the front step '+JSON.stringify({s,door}));
        await holdFor('KeyS',300);
        assert.equal((await state()).room,null,id+': stays outside after leaving');
      };
      await load();
      for(const [id,spec] of Object.entries(ROOMS))await visit(id,spec);

      // Namek: Guru's house and one of the village huts
      const namek=async relay=>{
        // leave the game first (it saves on the way out), then write the checkpoint
        await page.goto(new URL('interiors.js',url).href);
        await page.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[key,namekSave(relay)]);
        await load();
        await page.waitForFunction(()=>KiNamekFlight.landed());
      };
      await namek('complete');
      for(const [id,spec] of Object.entries(NAMEK_ROOMS))await visit(id,spec);
      if(name==='desktop'){
        // during the Guldo fight walking into a hut door keeps the hero outside
        await namek('guldo');
        const door=await page.evaluate(()=>KiGame.interiors().find(r=>r.id==='namek-hut-1').door);
        await place(door.x,door.y+24);
        await holdFor('KeyW',900);
        assert.equal((await state()).room,null,'Namek door stays shut during a boss fight');
        assert.equal(await page.evaluate(()=>KiGame.interiors().find(r=>r.id==='namek-hut-1').open),false);
      }
      assert.deepEqual(errors,[],'browser errors: '+errors.join('; '));
      await page.close();
      console.log(name+' Kame House, Capsule Corp, Guru’s house and a Namek hut: enter, walk, furniture, resume, exit passed');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
