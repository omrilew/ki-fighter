'use strict';
// Mobile controls: the joystick must always release, and touch controls must
// not overlap each other or the HUD on common phone viewports.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ARTIFACT=process.env.TEST_ARTIFACT_DIR||'test-artifacts';
fs.mkdirSync(ARTIFACT,{recursive:true});
const TEST_URL=process.env.TEST_URL||'http://127.0.0.1:8765/';
const bridge=`
window.__kiControls={
 state(){return {mode,stickPointer,stickX,stickY,held:[...held],kiPointer,down:[...root.querySelectorAll('.acts .down')].map(b=>b.dataset.a)}},
 crowdHud(){nearbyLandmark=()=>true;consumables.senzu=2;refreshSenzu();notice('TRIAL CLEARED · REPORT TO THE DOJO MASTER');messageTimer=999;
  const raditz={id:'layout-boss',boss:true,kind:'raditz',hp:50,max:100,x:player.x+40,y:player.y,vx:0,vy:0};enemies.push(raditz);return true},
};
`;
const VIEWPORTS=[[375,667],[390,844],[844,390],[360,740]];

async function open(browser,[width,height]){
 const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2});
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
 await page.goto(TEST_URL,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/New Game/i}).first().click();
 await page.waitForFunction(()=>window.__kiControls?.state().mode==='play');
 return {context,page,errors};
}

async function layoutCheck(browser,viewport){
 const {context,page,errors}=await open(browser,viewport);
 const name=viewport.join('x');
 await page.evaluate(()=>{
  window.KiOtherWorld.load({stage:'spirit'});
  window.__kiControls.crowdHud();
 });
 // Let the game loop show the boss bar, notice, Interact and Senzu and place them.
 await page.waitForFunction(()=>['#kfboss','#kfnotice','#kfinteract','#kfsenzu'].every(s=>!document.querySelector(s).hidden));
 await page.waitForTimeout(120);
 const result=await page.evaluate(()=>{
  const shown=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const box=e=>{const r=e.getBoundingClientRect();return {name:e.dataset.a||e.id||e.className,left:r.left,top:r.top,right:r.right,bottom:r.bottom}};
  const pick=s=>[...document.querySelectorAll(s)].filter(shown).map(box);
  const controls=pick('#kfg .stick,#kfg .acts button,#kfg .power-row button,#kfinteract');
  const hud=pick('#kfg .hud .vitals,#kfg .hud .world-objective,#kfg .hud .top button,#kfg .hud-utilities button,#kfg .hud .counters,#kfg .hud .minimap,#kfboss,#kfnotice');
  const overlap=(a,b)=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
  const offscreen=controls.filter(r=>r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight).map(r=>r.name);
  const pairs=[];
  controls.forEach((a,i)=>{
   for(const b of controls.slice(i+1))if(overlap(a,b))pairs.push(a.name+' x '+b.name);
   for(const b of hud)if(overlap(a,b))pairs.push(a.name+' x '+b.name);
  });
  const combat=Object.fromEntries(controls.filter(r=>['charge','dash','hit','ki','fly','kfkaioken'].includes(r.name))
   .map(r=>[r.name,r]));
  const interactBottom=controls.find(r=>r.name==='kfinteract').bottom;
  const rightEdge=document.querySelector('#kfg .controls').getBoundingClientRect().right;
  return {pairs,offscreen,combat,rightEdge,interactBottom,controls:controls.map(r=>r.name),hud:hud.map(r=>r.name)};
 });
 await page.screenshot({path:path.join(ARTIFACT,`controls-layout-${name}.png`)});
 assert.ok(result.controls.length>=9,`${name}: stick, 4 actions, 3 powers and Interact are visible `+JSON.stringify(result.controls));
 assert.ok(result.hud.includes('kfnotice')&&result.hud.includes('kfboss'),`${name}: notice and boss bar visible`);
 assert.deepEqual(result.pairs,[],`${name}: touch controls overlap`);
 assert.deepEqual(result.offscreen,[],`${name}: touch controls off screen`);
 assert.ok(viewport[1]-result.interactBottom<=20,`${name}: Interact sits on the bottom edge`);
 const {charge,dash,hit,ki,fly,kfkaioken}=result.combat;
 assert.equal(hit.right,result.rightEdge,`${name}: diamond is anchored to the right edge`);
 assert.equal(charge.left,ki.left,`${name}: Charge and Ki share a center line`);
 assert.equal(dash.top,hit.top,`${name}: Dash and Strike share a row`);
 assert.equal(charge.left-dash.left,hit.left-charge.left,`${name}: equal horizontal spacing`);
 assert.equal(ki.top-charge.top,92,`${name}: approved diamond height`);
 if(viewport[0]<viewport[1]){
  assert.ok(fly.bottom<=charge.top&&kfkaioken.bottom<charge.top,`${name}: vertical powers sit above the diamond`);
 }else{
  assert.ok(fly.right<dash.left&&kfkaioken.right<dash.left,`${name}: vertical powers sit beside the diamond`);
 }
 assert.deepEqual(errors,[]);
 await context.close();
 console.log(`${name} layout: ${result.controls.length} controls, ${result.hud.length} HUD boxes, no overlaps`);
}

async function doubleTapCheck(browser,viewport){
 const {context,page,errors}=await open(browser,viewport);
 const cdp=await context.newCDPSession(page);
 const points=await page.evaluate(()=>{
  const diamond=document.querySelector('.acts').getBoundingClientRect();
  const strike=document.querySelector('[data-a=hit]').getBoundingClientRect();
  return [
   {x:strike.left+strike.width/2,y:strike.top+strike.height/2},
   {x:diamond.left+diamond.width/2,y:diamond.top+diamond.height/2},
   {x:diamond.left+diamond.width/2,y:diamond.top-8}
  ];
 });
 const tap=async point=>{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 for(const point of points){
  await page.waitForTimeout(400);
  await tap(point);
  await tap(point);
  await page.waitForTimeout(400);
  const scale=await page.evaluate(()=>visualViewport.scale);
  assert.ok(Math.abs(scale-1)<.01,JSON.stringify({point,scale}));
  const cancelled=await page.evaluate(({x,y})=>{
   const target=document.elementFromPoint(x,y);
   const tap=()=>{
    const touch=new Touch({identifier:1,target,clientX:x,clientY:y});
    return !target.dispatchEvent(new TouchEvent('touchend',{
     bubbles:true,cancelable:true,changedTouches:[touch]
    }));
   };
   return [tap(),tap()];
  },point);
  assert.deepEqual(cancelled,[false,true],JSON.stringify({point,cancelled}));
 }
 // Two rapid taps on an action button are two actions (not 1 or 3-4) and never zoom.
 await page.evaluate(()=>{window.__hitDowns=0;document.addEventListener('pointerdown',e=>{
  const b=e.target.closest&&e.target.closest('[data-a=hit]');
  if(b&&window.__kiControls.state().held.includes('hit'))window.__hitDowns++;
 })});
 await page.waitForTimeout(500);
 await tap(points[0]);
 await tap(points[0]);
 await page.waitForTimeout(400);
 const actions=await page.evaluate(()=>({n:window.__hitDowns,scale:visualViewport.scale}));
 assert.equal(actions.n,2,JSON.stringify(actions));
 assert.ok(Math.abs(actions.scale-1)<.01,JSON.stringify(actions));
 assert.deepEqual(errors,[]);
 await context.close();
 console.log(viewport.join('x')+' double taps on Strike, between actions and above the cluster stayed at scale 1');
}

async function stickCheck(browser,viewport){
 const {context,page,errors}=await open(browser,viewport);
 const name=viewport.join('x');
 const cdp=await context.newCDPSession(page);
 const centre=sel=>page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}},sel);
 const stick=await centre('#kfg .stick'),strike=await centre('#kfg .acts [data-a=hit]');
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x,y}))});
 // Pointer moves are frame aligned; give the page a moment to deliver them.
 const state=async()=>{await page.waitForTimeout(60);return page.evaluate(()=>window.__kiControls.state())};
 const steering=async label=>{
  await touch('touchStart',[[1,stick.x,stick.y]]);
  await touch('touchMove',[[1,stick.x+45,stick.y]]);
  const s=await state();
  assert.ok(s.stickPointer!==null&&s.stickX>.9,`${name} ${label}: stick engaged `+JSON.stringify(s));
 };
 const released=async label=>{
  const s=await state();
  assert.equal(s.stickPointer,null,`${name} ${label}: stick pointer released`);
  assert.deepEqual([s.stickX,s.stickY],[0,0],`${name} ${label}: stick centred`);
  return s;
 };

 await steering('touchend');
 await touch('touchEnd',[]);
 await released('touchend');

 await steering('touchcancel');
 await touch('touchCancel',[]);
 await released('touchcancel / pointercancel');

 await steering('release outside');
 await touch('touchMove',[[1,stick.x+170,stick.y-320]]);
 const outside=await state();
 assert.ok(outside.stickPointer!==null,`${name}: dragging outside keeps steering`);
 await touch('touchEnd',[]);
 await released('release outside the stick');

 await steering('second finger');
 await touch('touchStart',[[1,stick.x+45,stick.y],[2,strike.x,strike.y]]);
 let s=await state();
 assert.ok(s.held.includes('hit')&&s.stickX>.9,`${name}: strike pressed while steering `+JSON.stringify(s));
 await touch('touchMove',[[1,stick.x,stick.y-45],[2,strike.x,strike.y]]);
 s=await state();
 assert.ok(s.stickY<-.9&&Math.abs(s.stickX)<.1,`${name}: stick still steers with a finger on Strike `+JSON.stringify(s));
 await touch('touchEnd',[]);
 s=await released('both fingers lifted');
 assert.deepEqual(s.held,[],`${name}: Strike released`);

 await steering('blur');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await released('window blur');
 await touch('touchEnd',[]);

 await steering('visibilitychange');
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
  document.dispatchEvent(new Event('visibilitychange'));
  delete document.hidden;
 });
 await released('page hidden');
 await touch('touchEnd',[]);

 // Per-finger lifts: Chromium's touch emulation can only lift every finger at
 // once, so replay the events a phone sends when ONE of two fingers lifts.
 const finger=(script,arg)=>page.evaluate(script,arg);
 const downOnStick=id=>finger(id=>{
  const el=document.querySelector('#kfg .stick'),r=el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:id,pointerType:'touch',isPrimary:true,button:0,buttons:1,bubbles:true,cancelable:true,clientX:r.right-4,clientY:r.top+r.height/2}));
 },id);
 const touchEnd=(type,remaining)=>finger(([type,remaining])=>{
  const stick=document.querySelector('#kfg .stick'),strike=document.querySelector('#kfg .acts [data-a=hit]');
  const targets={stick,strike};
  const t=(id,el)=>new Touch({identifier:id,target:el,clientX:0,clientY:0});
  const touches=remaining.map((n,i)=>t(i+10,targets[n]));
  const lifted=t(99,remaining.includes('stick')?strike:stick);
  lifted.target.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:type==='touchend',touches,targetTouches:[],changedTouches:[lifted]}));
 },[type,remaining]);

 await downOnStick(201);
 s=await state();
 assert.equal(s.stickPointer,201);
 await touchEnd('touchend',['stick']);
 s=await state();
 assert.equal(s.stickPointer,201,`${name}: lifting the Strike finger keeps the stick held`);
 await touchEnd('touchend',['strike']);
 await released('stick finger lifted with only touchend (no pointerup)');

 await downOnStick(202);
 await touchEnd('touchcancel',[]);
 await released('touchcancel without pointercancel');

 await downOnStick(203);
 await finger(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:203})));
 await released('pointercancel');

 // A stale pointer can never lock the stick: a new finger takes it over.
 await downOnStick(204);
 await steering('takeover');
 await touch('touchEnd',[]);
 await released('after takeover');

 assert.deepEqual(errors,[]);
 await context.close();
 console.log(`${name} joystick: touchend, touchcancel, pointercancel, blur, visibilitychange, second finger and release outside all release`);
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  if(process.env.TEST_DOUBLE_TAP_ONLY){
   for(const viewport of [[390,844],[844,390]])await doubleTapCheck(browser,viewport);
   return;
  }
  for(const viewport of VIEWPORTS)await layoutCheck(browser,viewport);
  for(const viewport of [[390,844],[844,390]])await doubleTapCheck(browser,viewport);
  for(const viewport of [[390,844],[844,390]])await stickCheck(browser,viewport);
  console.log('Mobile controls checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
