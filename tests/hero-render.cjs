'use strict';
// Hero rendering contract, measured on the real canvas draw calls:
//  - exactly one hero body draw per frame (idle, walk, charge, SSJ transform,
//    beam, punch), so no stacked layers or ghost of the previous form;
//  - charging draws an aura in both forms (white-blue in base, gold as Super Saiyan);
//  - the Kamehameha (and its charge orb) starts at the muzzle anchor of the
//    body frame the renderer actually drew, in all 8 facings, base and SSJ.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ARTIFACT=process.env.TEST_ARTIFACT_DIR||'test-artifacts';
fs.mkdirSync(ARTIFACT,{recursive:true});
const TEST_URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const TOLERANCE=2.5; // game px

// Injected at the end of the game closure so it can see the engine's state.
const bridge=`
(()=>{
 const mainCtx=c;
 const bodies=new Map();
 const add=(name,img)=>{if(img)bodies.set(img,name)};
 add('packed-body',packedHeroAtlas);for(const im of Object.values(heroSheets))add('toon-body',im);add('packed-transformation',packedTransformationAtlas);add('packed-flash',packedFlashCanvas);
 add('normal-movement',normalMovementAtlas);add('ssj-cohesive',ssjCohesiveAtlas);add('ssj-unified',ssjUnifiedAtlas);
 add('ssj-actions',ssjGameplayActionsAtlas);add('ssj-clean',ssjGameplayCleanAtlas);add('approved-hero',approvedHero);
 add('polished-hero',polishedHero);add('legacy-sprite',spr);add('combat',combatAtlas);add('story-motion',storyMotionAtlas);
 add('storyboard',storyboardAtlas);add('charge-normal',chargeAtlases.normal);add('charge-ssj',chargeAtlases.ssj);
 const auras=new Map([[packedChargeAura,'charge-aura'],[transformationChargeAuras.gold,'gold-aura'],[transformationChargeAuras.blue,'blue-aura'],[cinematicChargeEnergy,'charge-energy']]);
 const muzzles=new Map();
 const manifest=heroManifest();   // the active hero art
 const index=frame=>{if(frame?.rect)muzzles.set(frame.sheet+'|'+frame.rect.slice(0,2).join(','),frame.muzzle||null)};
 for(const form of Object.values(manifest.clips))for(const clip of Object.values(form))for(const dir of Object.values(clip))(dir.frames||[]).forEach(index);
 manifest.special.ssjTransformation.frames.forEach(index);
 let log=null;
 const toCanvas=(ctx,x,y)=>{const m=ctx.getTransform(),k=ctx===mainCtx?1:beamLayer.width/cv.width,s=cv.width/W;return {x:(m.a*x+m.c*y+m.e)/k/s,y:(m.b*x+m.d*y+m.f)/k/s}};
 const drawImage=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
  if(log&&this!==packedFlashContext){
   const body=bodies.get(img),aura=auras.get(img);
   if(body){
    const entry={body,alpha:this.globalAlpha};
    if(a.length===8){
     const [sx,sy,sw,sh,dx,dy,dw,dh]=a;
     const sheet=img===packedHeroAtlas?'body-atlas.png':img===packedTransformationAtlas?'transformation-fit.png':Object.keys(heroSheets).find(k=>heroSheets[k]===img)||null;
     entry.sheet=sheet;
     const muzzle=sheet&&muzzles.get(sheet+'|'+sx+','+sy);
     if(muzzle)entry.muzzle=toCanvas(this,dx+muzzle[0]*dw/sw,dy+muzzle[1]*dh/sh);
    }
    log.bodies.push(entry);
   }
   if(aura)log.auras.push(aura);
  }
  return drawImage.call(this,img,...a);
 };
 const beamDraw=drawCinematicKamehameha;
 drawCinematicKamehameha=function(x,y,angle,...rest){
  if(log)log.beams.push({...toCanvas(c,x,y),angle});
  return beamDraw.call(this,x,y,angle,...rest);
 };
 // the cartoon hero's SSJ aura is vector art: record it like the aura image
 if(typeof drawToonAura==='function'){const auraDraw=drawToonAura;drawToonAura=function(...a){if(log)log.auras.push('charge-aura');return auraDraw.apply(this,a)}}
 const chargeDraw=renderBeamCharge;
 renderBeamCharge=function(p){
  if(log){const o=beamCastOrigin(p);log.orbs.push(toCanvas(c,o.x,o.y))}
  return chargeDraw.call(this,p);
 };
 const tick=n=>{for(let i=0;i<n;i++)update(1/60)};
 window.__kiHero={
  ready(){return [packedHeroAtlas,packedTransformationAtlas,packedChargeAura].every(atlasReady)&&mode==='play'},
  reset(surge=false){
   enemies=[];held.clear();pressed.clear();resetBeam(player);fx=[];
   Object.assign(player,{x:1250,y:290,vx:0,vy:0,fx:0,fy:1,faceAngle:Math.PI/2,hurt:0,inv:0,attack:0,link:0,dash:0,dashCD:0,blastPose:0,cd:0,
    hp:player.max,ki:player.mki,fly:false,surge,hyper:surge?1:0,surgeFlare:0,walking:false,walkSettle:0,chargeOutro:0,beamRecoveryUntil:0});
   tick(40);afterimages.length=0;
  },
  // Render exactly one frame and report what was drawn.
  frame(){
   afterimages.length=0;
   log={bodies:[],auras:[],beams:[],orbs:[]};
   try{render()}finally{var out=log;log=null}
   return {...out,surge:player.surge,flare:player.surgeFlare,beam:player.beam,charging:player.beamCharge,
    pebbles:fx.filter(f=>f.pebble).length};
  },
  idle(){this.reset();tick(20);return [this.frame()]},
  walk(){this.reset();held.add('right');const out=[];for(let i=0;i<24;i++){tick(1);out.push(this.frame())}held.clear();return out},
  charge(surge){this.reset(surge);held.add('charge');const out=[];for(let i=0;i<100;i++){tick(1);if(i%5===4)out.push(this.frame())}held.clear();return out},
  // Super Saiyan is story-locked (superSaiyanUnlocked() is false), so the real
  // button flow cannot start it. Charge in base form, then force the same state
  // hyperTransform() sets, play the shipped transformation art through, and
  // revert to base form.
  transform(){
   this.reset(false);
   const out=[];
   held.add('charge');
   for(let i=0;i<40;i++){tick(1);out.push(this.frame())}
   held.clear();
   Object.assign(player,{hyper:1,hyperReady:true,surge:true,surgeFlare:surgeIgnitionTime});
   let after=0;
   for(let i=0;i<600&&after<40;i++){tick(1);out.push(this.frame());if(player.surge&&!(player.surgeFlare>0))after++}
   Object.assign(player,{surge:false,hyper:0,hyperReady:false,autoCharge:false,surgeFlare:0});
   for(let i=0;i<20;i++){tick(1);out.push(this.frame())}
   return out;
  },
  punch(surge){this.reset(surge);const out=[];for(let hit=0;hit<3;hit++){punch();for(let i=0;i<14;i++){tick(1);out.push(this.frame())}}return out},
  // hit: take a hit while gathering and again while firing.
  beam(surge,sector,hit){
   this.reset(surge);
   const a=sector*Math.PI/4;
   Object.assign(player,{fx:Math.cos(a),fy:Math.sin(a),faceAngle:a});
   beginBeam(player,'test');
   const out=[];
   for(let i=0;i<70;i++){
    if(hit&&(i===15||i===50)){player.inv=0;damagePlayer(1,-Math.cos(a),-Math.sin(a))}
    tick(1);out.push({...this.frame(),hurt:player.hurt>0});
   }
   resetBeam(player);
   return out;
  },
 };
})();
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
 try{
  await page.goto(TEST_URL,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/New Game/i}).first().click();
  await page.waitForFunction(()=>window.__kiHero?.ready(),null,{timeout:20000});
  const hero=(method,...args)=>page.evaluate(([m,a])=>window.__kiHero[m](...a),[method,args]);
  const oneBody=(label,frames)=>{
   assert.ok(frames.length>0,label+': rendered frames');
   frames.forEach((f,i)=>{
    assert.equal(f.bodies.length,1,`${label} frame ${i}: hero body draws ${JSON.stringify(f.bodies.map(b=>b.body))} (flare ${f.flare})`);
   });
  };
  const counts={};
  const record=(label,frames)=>{oneBody(label,frames);counts[label]=frames.length};

  record('idle',await hero('idle'));
  record('walk',await hero('walk'));
  record('punch base',await hero('punch',false));
  record('punch SSJ',await hero('punch',true));

  const baseCharge=await hero('charge',false);
  record('charge base',baseCharge);
  assert.ok(baseCharge.some(f=>f.auras.includes('charge-aura')),'base-form charge draws its aura');
  assert.ok(baseCharge.some(f=>f.pebbles>0),'base-form charge keeps its rising pebbles');
  const ssjCharge=await hero('charge',true);
  record('charge SSJ',ssjCharge);
  assert.ok(ssjCharge.some(f=>f.auras.includes('charge-aura')),'SSJ charge keeps its gold aura');

  const transform=await hero('transform');
  record('SSJ transform and revert',transform);
  assert.ok(transform.some(f=>f.flare>0&&f.surge),'transformation frames were rendered');
  assert.ok(transform.some(f=>!f.surge&&f.auras.includes('charge-aura')&&f.pebbles>0),'base power-up before the transformation draws its aura');
  assert.ok(transform.at(-1).surge===false,'reverted to base form');
  assert.ok(transform.some(f=>f.bodies[0].body==='packed-transformation'||f.bodies[0].body==='packed-flash'||/transform/.test(f.bodies[0].sheet||'')),'transformation sheet in use');

  let beamFrames=0,orbFrames=0,worst=0;
  let hurtFrames=0;
  for(const hit of [false,true])for(const surge of [false,true]){
   for(let sector=0;sector<8;sector++){
    const label=`beam ${surge?'SSJ':'base'} facing ${sector*45}deg${hit?' hit mid-cast':''}`;
    const frames=await hero('beam',surge,sector,hit);
    record(label,frames);
    const firing=frames.filter(f=>f.beam);
    assert.ok(firing.length>10,label+': beam fired');
    if(hit){
     assert.ok(frames.some(f=>f.hurt&&f.beam)&&frames.some(f=>f.hurt&&f.charging!==null),label+': hit landed while gathering and firing');
     hurtFrames+=frames.filter(f=>f.hurt).length;
    }
    for(const f of frames){
     const muzzle=f.bodies[0].muzzle;
     for(const [kind,list] of [['beam',f.beams],['charge orb',f.orbs]]){
      for(const start of list){
       assert.ok(muzzle,`${label}: drawn body frame has a muzzle anchor`);
       const d=Math.hypot(start.x-muzzle.x,start.y-muzzle.y);
       worst=Math.max(worst,d);
       assert.ok(d<=TOLERANCE,`${label}: ${kind} starts ${d.toFixed(2)}px from the drawn hand anchor ${JSON.stringify({start,muzzle})}`);
       if(kind==='beam'){
        beamFrames++;
        const want=sector*Math.PI/4,diff=Math.atan2(Math.sin(start.angle-want),Math.cos(start.angle-want));
        assert.ok(Math.abs(diff)<1e-6,`${label}: beam points along the facing (${start.angle})`);
       }else orbFrames++;
      }
     }
    }
   }
  }
  assert.ok(beamFrames>=32*10&&orbFrames>=32*5&&hurtFrames>=32*4,'beam, charge orb and mid-cast hit frames measured');

  // Visual record of base charge (white-blue aura) vs SSJ charge (gold aura).
  for(const surge of [false,true]){
   await page.evaluate(s=>window.__kiHero.reset(s),surge);
   await page.keyboard.down('KeyR');await page.waitForTimeout(1600);
   await page.screenshot({path:path.join(ARTIFACT,`${name}-charge-${surge?'ssj':'base'}.png`)});
   await page.keyboard.up('KeyR');
  }
  assert.deepEqual(errors,[]);
  console.log(`${name}: one hero body per frame across ${Object.values(counts).reduce((a,b)=>a+b,0)} frames; both forms draw a charge aura; `+
   `beam (${beamFrames} frames) and charge orb (${orbFrames}) within ${worst.toFixed(2)}px of the drawn hand anchor in 8 facings, base and SSJ, including ${hurtFrames} frames hit mid-cast`);
 }finally{await browser.close()}
}

(async()=>{
 await run('desktop',{viewport:{width:1280,height:720}});
 await run('phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
})().catch(e=>{console.error(e);process.exit(1)});
