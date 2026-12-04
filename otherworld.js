/* Chapter Two opens after Raditz. Local coordinates, independent of Earth. */
(function(root){
'use strict';
const start={x:95,y:282}, landing={x:1380,y:282}, planet={x:1655,y:282};
const planetRadius={x:235,y:173},mapWidth=1910;
const kai={x:1567,y:244}, exit={x:1473,y:264}, house={x:1532,y:227};
const gates=[
 {x:432,opponents:[{id:'way-guard-1',kind:'soldier',level:2}]},
 {x:830,opponents:[{id:'way-guard-2',kind:'soldier',level:3},{id:'way-guard-3',kind:'ninja',level:3}]},
 {x:1190,opponents:[]}
];
const bubblesHome={x:1510,y:310};
const meetMarks={goku:{x:1545,y:267},raditz:{x:1510,y:271}};   // King Kai meeting marks (feet)
const kaioRing={x:1482,y:322},spiritRing={x:1601,y:310};
const sparRing={x:1690,y:305};
const relay=[{x:1535,y:360},{x:1697,y:397},{x:1810,y:311},{x:1735,y:176},{x:1620,y:245}];
const RELAY_SECONDS=18;
const chaseRoutes=[{x:1640,y:276,rx:140,ry:94,speed:94},{x:1670,y:290,rx:174,ry:117,speed:115}];
const sparRounds={
 spar:{id:'kai-spar-raditz',name:'Raditz · Sparring',ready:'spar-ready',next:'rematch-ready',level:4,hpScale:.58,powerScale:1.1},
 rematch:{id:'kai-rematch-raditz',name:'Raditz · Rematch',ready:'rematch-ready',next:'graduation',level:6,hpScale:.73,powerScale:1.17,commitWindup:true}
};
const HOLD_KAIO=2.6,HOLD_SPIRIT=4.2;
const SPAR_KO_SECONDS=.29;
let relayTime=0,chaseTime=0,chaseBlend=0,chaseAngle=.8,practice=0,scene=null,sceneStarted=0,sceneSpeaker=null,sceneAction=null;
let directing=false,lw=240,lh=160,sceneDbg={},sceneFx={};
let partner={x:75,y:290,dir:'right',walking:false}, partnerKOTimer=0;
const floor=76;
const stages=['road','meet','gravity','relay','report','kaio','spirit','spar-ready','spar','rematch-ready','rematch','graduation','complete'];
const title='Chapter Two · Rivals on Snake Way';
const game=()=>root.KiGame;
const roadY=x=>282+Math.sin(Math.PI*(x-start.x)/(landing.x-start.x)*4)*52;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const within=(p,q,r)=>distance(p,q)<r;
let state=fresh();
function fresh(){return {stage:'road',gate:0,station:0,cleared:[],chasePass:0,relayPad:0,audience:false,handoff:false,rewarded:false,active:false,suspended:false,entered:false,origin:null,position:null}}
let art;
function sprites(){
 if(!art){
  art={};
  for(const [key,path] of Object.entries({
   house:'assets/ki-fighter-art-library/master-art-pack/27_world/buildings/bldg-capsulehome.png',
   kai:'assets/otherworld/king-kai.webp',
   bubbles:'assets/otherworld/bubbles.webp',
   bubblesRun:'assets/otherworld/bubbles-run.png',
   yemma:'assets/otherworld/king-yemma.webp',
   tree:'assets/ki-fighter-art-library/master-art-pack/27_world/vegetation/tree-round.png'
  })){
   art[key]=new Image();
   art[key].src=path;
  }
 }
 return art;
}
function portal(){
 const story=root.KiStory;
 if(story?.stage!=='victory'||game()?.trainingParallel?.())return null;
 const at=story.save().raditzAt||[2668,270];
 return {x:at[0]-28,y:at[1]+22};
}
function objective(){
 if(!state.active){
  if(!portal())return null;
  if(state.stage!=='complete')return 'Enter Snake Way';
  return root.KiGohanTraining?.available()?'Start Gohan’s survival training':null;
 }
 switch(state.stage){
  case 'road':return blockedGate()&&game().player.x>blockedGate().x-125?'Defeat the Snake Way sentries':state.gate<gates.length?`Cross Snake Way · ${state.gate}/${gates.length}`:'Reach King Kai’s planet';
  case 'meet':return 'Meet King Kai';
  case 'gravity':return state.chasePass?'Cut off Bubbles with Raditz':'Chase Bubbles';
  case 'relay':return relayTime>0?`Gravity relay · ${state.relayPad}/${relay.length} · ${Math.ceil(relayTime)}s`:'Start the gravity relay';
  case 'report':return 'Report to King Kai';
  case 'kaio':return 'Sustain Kaio-ken ×3';
  case 'spar-ready':return 'Talk to King Kai · first spar';
  case 'rematch-ready':return 'Talk to King Kai · rematch';
  case 'spar':return 'Spar with Raditz';
  case 'rematch':return 'Defeat Raditz in the rematch';
  case 'spirit':return 'Gather Spirit Bomb energy';
  case 'graduation':return 'Speak to King Kai';
  default:return 'Training complete';
 }
}
function region(){return state.active?(game().player.x<1434?'Snake Way':'King Kai’s Planet'):null}
function blockedGate(){
 const gate=state.stage==='road'?gates[state.gate]:null;
 return gate?.opponents.some(enemy=>!state.cleared.includes(enemy.id))?gate:null;
}
function solid(x,y){
 const block=blockedGate();
 if(block&&x>block.x-3)return true;
 return !((x>66&&x<1448&&Math.abs(y-roadY(Math.min(landing.x,x)))<floor/2)||
    Math.hypot((x-planet.x)/planetRadius.x,(y-planet.y)/planetRadius.y)<1);
}
function checkpoint(){
 if(state.stage==='road'){
  if(!state.gate)return start;
  const x=gates[state.gate-1].x;
  return {x,y:roadY(x)};
 }
 return {x:1450,y:284};
}
function warp(p,point){Object.assign(p,{x:point.x,y:point.y,vx:0,vy:0,fly:false})}
function placePartner(p){
 partner={x:p.x-18,y:p.x<1434?roadY(p.x-18)+7:p.y+9,dir:'right',walking:false,distance:0};
}
function enter(){
 const g=game(),p=g.player;
 const firstRoad=!state.entered&&state.stage==='road'&&state.gate===0;
 state.origin={x:p.x,y:p.y,fighter:g.activeFighter};
 state.entered=true;state.active=true;state.suspended=false;state.handoff=false;
 g.switchRealm(true);
 warp(p,checkpoint());placePartner(p);
 g.notice(region());g.save();
 if(firstRoad)g.trainingCut?.('otherworld','road');
}
function playScene(beats,done){
 const g=game();
 let step=0;
 function show(){
  const {place,speaker,text}=beats[step];
  if(scene!==place)sceneStarted=performance.now();
  scene=place;sceneSpeaker=speaker;
  g.dialog(speaker,text,[{label:step===beats.length-1?'Continue':'Next',primary:true,run:()=>{
   if(++step<beats.length){show();return}
   scene=null;sceneAction=null;
   g.closeDialog();
   done();
  }}]);
  sceneAction=root.document.querySelector('#kfstory-choices button.primary');
 }
 show();
}
function returnScene(done){
 const L=(who,text,cam)=>line(who,text,cam);
 direct([
  ...cut('return-wish'),
  L('Master Roshi','The wish is granted. Goku and Raditz are alive again. Bulma, warn the others at the ridge.',focus(.30,.45,1.14)),
  ...cut('return-road'),
  L('Raditz','Snake Way again. This time we run it together, all the way back.',focus(.55,.45,1.12)),
  L('Goku','Keep moving. Gohan and the others are counting on us.',focus(.42,.45,1.12)),
  ...cut('return-ridge'),
  L('Krillin','The wish worked. They still have to get here. I’ll get word to the coast.',focus(.6,.58,1.08)),
  L('Piccolo','Gohan, stay close. If the Saiyans arrive first, we hold the ridge until your father gets here.',focus(.45,.58,1.08))
 ],done);
}
const returnSceneActive=()=>cutscene()?.startsWith('return-')===true;
function returnRoad(c,w,h){
 const elapsed=Math.max(0,(performance.now()-sceneStarted)/1000);
 const center=115+1195*Math.exp(-elapsed*.13);
 const y=roadY(center)-h*.52,x=center-w*.5;
 c.save();c.translate(-x,-y);background(c,x,y,w,h,false);c.restore();
 const first=center-w*.11,second=center+w*.12;
 const feet={goku:{x:first-x,y:roadY(first)-y+6},raditz:{x:second-x,y:roadY(second)-y-5},elapsed};
 for(const point of [feet.goku,feet.raditz]){
  for(let i=0;i<4;i++){
   const phase=(elapsed*4+i/4)%1;
   c.fillStyle='rgba(255,233,182,'+(.28*(1-phase))+')';
   c.beginPath();c.ellipse(point.x+8+phase*19,point.y-phase*4,1+phase*2,.9+phase,0,0,Math.PI*2);c.fill();
  }
 }
 root.KiStory?.drawRaditzCompanion(c,{...feet.raditz,faceAngle:Math.PI,stride:1,distance:elapsed*118});
 return feet;
}
function startChapter(){
 if(state.audience){enter();return}
 const L=(who,text,cam)=>line(who,text,cam);
 direct([
  ...cut('farewell',{first:true}),
  L('Krillin','Goku… You stopped him. Now we’ll find the Dragon Balls and bring you back.',focus(.6,.58,1.06)),
  ...cut('ridge'),
  L('Piccolo','The others can look for the Dragon Balls. I’ll take Gohan to the wasteland. He has a year to learn how to survive.',focus(.45,.58,1.08)),
  L('Krillin','Gohan, I’ll let your mother know. Goku, we’ll find a way to bring you back.',focus(.6,.58,1.08)),
  ...cut('court',{arrive:true}),
  L('Kami','King Yemma, please let Goku keep his body. Two Saiyans are coming to Earth, and he needs to train under King Kai.',focus(.5,.40,1.06)),
  L('King Yemma','Permission granted. Follow Snake Way all the way to its end. My guide will see you to the road.',focus(.5,.40,1.1)),
  ...cut('road'),
  L('Ogre Guide','Follow the road above the clouds. King Yemma sent the other Saiyan ahead under the same terms.',focus(.15,.42,1.28)),
  {call:()=>{sceneFx.raditz=performance.now()},camera:focus(.5,.45,1.08,1.1)},
  L('Raditz','Kakarot. I thought they’d send me straight below. Yemma said the next choice was mine to make.',focus(.66,.42,1.28)),
  L('Goku','You took my son. Walking the same road doesn’t make us even. But if you mean to help, prove it when we meet King Kai.',focus(.40,.42,1.28)),
  L('Raditz','I told myself taking orders kept me alive. Then I watched you give up your life for someone else. I want to learn why.',focus(.66,.42,1.28))
 ],()=>{state.audience=true;enter()});
}
function beginAfterlife(){
 if(state.active||state.audience)return false;
 state.handoff=true;
 game().save();
 startChapter();
 return true;
}
function leave(){
 if(!state.active&&!state.suspended)return false;
 const g=game(),wasActive=state.active;
 const origin=state.origin||{x:2635,y:288,fighter:'goku'};
 state.active=false;state.suspended=false;partnerKOTimer=0;
 if(wasActive){
  g.switchRealm(false,origin.fighter);
  warp(g.player,origin);
  g.notice('RETURNED TO EARTH');
 }
 state.origin=null;state.position=null;
 g.save();
 return true;
}
function suspend(){
 if(!state.active)return false;
 const g=game(),p=g.player,origin=state.origin||{x:2640,y:292,fighter:'goku'};
 state.position={x:p.x,y:p.y};state.active=false;state.suspended=true;partnerKOTimer=0;
 g.switchRealm(false,origin.fighter);
 warp(p,origin);
 return true;
}
function resumeTraining(){
 if(state.active||!state.suspended)return false;
 state.active=true;state.suspended=false;
 resume();
 return true;
}
function canLeave(){return !game()?.trainingParallel?.()}
function nearby(){
 const p=game()?.player;if(!p)return false;
 if(!state.active){const gate=portal();return !!gate&&within(p,gate,32)}
 return (state.stage!=='road'&&within(p,kai,30))||
  (canLeave()&&(within(p,start,22)||(state.stage!=='road'&&within(p,exit,18))));
}
function interact(){
 if(!nearby())return false;
 const g=game(),p=g.player;
 if(!state.active){
  g.dialog(title,'Beyond this gate, Snake Way leads to King Kai. Follow the road on foot and pass its three waypoints.',[
   {label:'Enter Snake Way',primary:true,run:()=>{g.closeDialog();startChapter()}},
   ...(root.KiGohanTraining?.available()?[{label:'Play Gohan’s survival trial',run:()=>{
    g.closeDialog();root.KiGohanTraining.begin();
   }}]:[]),
   {label:'Stay on Earth',run:g.closeDialog}
  ]);
 }else if(canLeave()&&(within(p,start,22)||within(p,exit,18))){
  g.dialog('Return Gate','Return to free exploration on Earth? Your story progress will remain saved here.',[
   {label:'Return to Earth',primary:true,run:()=>{g.closeDialog();leave()}},
   {label:'Keep training',run:g.closeDialog}
  ]);
 }else if(state.stage==='meet'){
  // Blocking: Goku stands in front of King Kai, Raditz a clear step to his left, Bubbles at home. No bodies overlap.
  const gokuMark=meetMarks.goku,raditzMark=meetMarks.raditz;
  const aim=Math.atan2(kai.y-gokuMark.y,kai.x-gokuMark.x);
  const keep=[{...gokuMark,h:root.KiCast?.height('goku')||40},{...raditzMark,h:root.KiCast?.height('raditz')||44},{...kai,h:40}];
  direct([
   {call:()=>{
    stagePlace('planet');
    warp(p,gokuMark);
    Object.assign(p,{fx:Math.cos(aim),fy:Math.sin(aim),faceAngle:aim});
    Object.assign(partner,raditzMark,{walking:false});
    partner.dir=root.KiCast?.dirTo(partner.x,partner.y,kai.x,kai.y)||partner.dir;
   },sfx:'quest',camera:{x:kai.x,y:kai.y-6,zoom:1.3,dur:1.3},wait:.5},
   {...line('Goku','King Kai? I’ve come to train with you. Wait, is copying that monkey part of the lesson?',
     {x:(gokuMark.x+kai.x)/2-6,y:(kai.y+gokuMark.y)/2-16,zoom:1.3,dur:.7,keep})},
   {...line('King Kai','That’s Bubbles. Your impersonation made me laugh, so I’ll train both of you. Catch him twice in tenfold gravity. He’s faster than you, so cut across the field instead of following his tail.',
     {x:(kai.x*2+gokuMark.x)/3,y:(kai.y+gokuMark.y)/2-16,zoom:1.32,dur:.8,keep})}
  ],()=>{state.stage='gravity';state.chasePass=0;chaseTime=0;chaseBlend=0;chaseAngle=.8;g.notice('CHASE BUBBLES');g.save()});
 }else if(state.stage==='report'){
  playScene([
   {place:'planet',speaker:'Raditz',text:'I helped cut off Bubbles, then you cleared the relay. Working together is starting to pay off.'},
   {place:'planet',speaker:'Goku',text:'You helped when you didn’t have to. That’s a start, Raditz. Let’s see what else we can learn.'},
   {place:'planet',speaker:'King Kai',text:'First, Kaio-ken. Both of you will learn it. Goku, stand in the red ring and tap the Kaio button or press G. Step up to ×3 and keep it there. Watch what it costs you.'}
  ],()=>{state.stage='kaio';practice=0;g.save()});
 }else if(state.stage==='spar-ready'||state.stage==='rematch-ready'){
  const rematch=state.stage==='rematch-ready';
  playScene([
   {place:'planet',speaker:'King Kai',text:rematch
    ?'This time Raditz will mix rushes and Ki shots. Don’t spend all your energy on the first exchange.'
    :'You can control the power in stillness. Now see if you can keep your balance when Raditz comes at you.'},
   {place:'planet',speaker:'Raditz',text:rematch
    ?'I know how you move now, Kakarot. Show me what you’ve got left.'
    :'No cheap shots this time. I want to find out how strong we’ve become.'}
  ],()=>startSpar(rematch?'rematch':'spar'));
 }else if(state.stage==='graduation'){
  direct([
   ...cut('planet-rescue',{first:true}),
   line('Goku','Bubbles! The shock from our spar knocked him over the edge!',focus(.6,.55,1.22)),
   line('Raditz','I’ve got him. Pull Bubbles up first, Kakarot. I can hold on.',focus(.62,.62,1.3)),
   ...cut('planet-reunion'),
   line('Goku','We’re both getting up. And when the wish comes, we’re both going home.',focus(.5,.55,1.12))
  ],()=>{
   state.stage='complete';
   if(!state.rewarded){state.rewarded=true;g.grantExperience(180);g.notice('TRAINING COMPLETE · +180 XP')}
   else g.notice('REMATCH TRAINING COMPLETE');
   g.save();
   g.trainingCut?.('otherworld','complete');
  });
 }else if(state.stage==='complete'){
  g.dialog('King Kai','You finished your training. You can take another round with Raditz while you wait for the wish.',[
   {label:'Train with Raditz again',primary:true,run:()=>{
    state.stage='spar-ready';g.closeDialog();g.save();
   }},
   {label:'Keep exploring',run:g.closeDialog}
  ]);
 }else{
  const hints={
   relay:'Cross each lit ring in order. The clock starts at the first ring.',
   gravity:'Cut across the path Bubbles is taking. Raditz will cover the other side.',
   kaio:'Stand inside the red ring, tap Kaio or press G twice, then sustain ×3.',
   spirit:'Stand in the blue ring and hold Charge or R to gather energy.',
   spar:'Finish your spar with Raditz before moving on.',
   rematch:'Finish your rematch with Raditz before moving on.'
  };
  g.dialog('King Kai',hints[state.stage],[{label:'Continue',run:g.closeDialog}]);
 }
 return true;
}
function bubbles(){
 if(state.stage!=='gravity')return bubblesHome;
 const [inner,outer]=chaseRoutes;
 const x=inner.x+(outer.x-inner.x)*chaseBlend,y=inner.y+(outer.y-inner.y)*chaseBlend;
 const rx=inner.rx+(outer.rx-inner.rx)*chaseBlend,ry=inner.ry+(outer.ry-inner.ry)*chaseBlend;
 const dx=-rx*Math.sin(chaseAngle),dy=ry*Math.cos(chaseAngle);
 const heading=state.chasePass?-1:1;
 const dir=Math.abs(dx)>Math.abs(dy)?(dx*heading>0?'right':'left'):(dy*heading>0?'down':'up');
 return {x:x+rx*Math.cos(chaseAngle),y:y+ry*Math.sin(chaseAngle),
  strideRadius:Math.hypot(dx,dy),dir};
}
function followPartner(p,dt){
 const target=state.stage==='relay'?relay[Math.max(0,state.relayPad-1)]:
  state.stage==='gravity'?(state.chasePass?{x:1735,y:330}:{x:1591,y:285}):
  state.stage==='kaio'?{x:1513,y:325}:state.stage==='spirit'?{x:1570,y:318}:
  p.x<1434?{x:Math.max(71,p.x-(p.fx<-.2?-20:20)),y:roadY(Math.max(71,p.x-(p.fx<-.2?-20:20)))+8}:
 {x:p.x-(p.fx<-.2?-19:19),y:p.y+8};
 const dx=target.x-partner.x,dy=target.y-partner.y,d=Math.hypot(dx,dy);
 partner.walking=false;
 if(d<5)return;
 const travel=Math.min(d,(p.x<1434?82:52)*Math.min(1,(d-4)/10)*dt);
 const x=partner.x+dx/d*travel,y=partner.y+dy/d*travel;
 if(!solid(x,y)){
  partner.x=x;partner.y=y;
  partner.distance=(partner.distance||0)+travel;
  partner.walking=travel>.08;
  partner.dir=root.KiCast?.dirTo(0,0,dx,dy)||'right';
 }else if(d>90){placePartner(p)}
}
function roadEncounter(g,p){
 const gate=blockedGate();
 if(!gate||p.x<gate.x-140)return;
 gate.opponents.forEach((opponent,i)=>{
  if(state.cleared.includes(opponent.id)||g.enemies().some(e=>e.id===opponent.id))return;
  const x=gate.x-28-i*15,y=roadY(x)+(i?14:-8);
  g.spawnEnemy({...opponent,x,y,variant:opponent.kind==='ninja'?'hooded-raider':'blue-armored-trooper',
    snakeTrial:true,radius:84,hpScale:1.13,powerScale:1.12});
 });
}
function startSpar(stage){
 const g=game(),p=g.player;
 state.stage=stage;
 g.stopKaioken();
 warp(p,{x:sparRing.x-29,y:sparRing.y});
 Object.assign(p,{hp:p.max,ki:p.mki,hurt:0,inv:.75});
 g.notice(stage==='spar'?'HEAVY GRAVITY SPAR':'RADITZ REMATCH');
 g.save();
}
function retrySpar(){
 const round=state.active&&sparRounds[state.stage];
 if(!round)return false;
 const g=game(),p=g.player;
 g.removeEnemy(round.id);g.stopKaioken();
 state.stage=round.ready;
 warp(p,{x:kai.x-20,y:kai.y+12});placePartner(p);
 Object.assign(p,{hp:p.max,ki:p.mki,hurt:0,inv:1});
 g.clearCombatEffects();
 g.notice('KING KAI · CATCH YOUR BREATH AND TRY AGAIN');g.save();
 return true;
}
function onDefeat(enemy){
 const round=sparRounds[state.stage];
 if(enemy.kaiSpar){
  if(round?.id!==enemy.id)return;
  state.stage=round.next;
  // The engine renders a falling Raditz through this interval. The standing
  // companion takes over at the same position after the knockout animation.
  partner.x=enemy.x;partner.y=enemy.y;partner.walking=false;
  partnerKOTimer=SPAR_KO_SECONDS;
  const g=game();
  g.stopKaioken();
  g.notice(round.next==='graduation'?'REMATCH WON · SPEAK TO KING KAI':'FIRST SPAR WON · SPEAK TO KING KAI');
  g.save();
  if(round.next==='rematch-ready')g.trainingCut?.('otherworld','rematch-ready');
  return;
 }
 if(!state.cleared.includes(enemy.id))state.cleared.push(enemy.id);
 const gate=gates[state.gate];
 if(gate&&!blockedGate())game().notice('SNAKE WAY SENTRY CHALLENGE CLEARED');
 game().save();
}
function update(dt){
 const g=game(),p=g.player;
 if(!g.isPlaying())return;
 if(!directing)scene=null;
 if(!state.active)return;
 if(partnerKOTimer>0)partnerKOTimer=Math.max(0,partnerKOTimer-dt);
 if(partnerKOTimer===0)followPartner(p,dt);
 if(state.stage==='road'){
  roadEncounter(g,p);
  const next=gates[state.gate];
  if(next&&!blockedGate()&&p.x>=next.x){state.gate++;g.notice(`SNAKE WAY · ${state.gate}/${gates.length}`);g.save()}
  if(state.gate===gates.length&&p.x>=1450){state.stage='meet';g.notice('KING KAI’S PLANET');g.save()}
 }else if(state.stage==='gravity'){
  chaseTime+=dt;
  if(state.chasePass)chaseBlend=Math.min(1,chaseBlend+dt/.55);
  const target=bubbles();
  chaseAngle+=(state.chasePass?-1:1)*chaseRoutes[state.chasePass].speed*dt/target.strideRadius;
  if(within(p,bubbles(),12)){
   if(!state.chasePass){
    state.chasePass=1;
    g.notice('BUBBLES DOUBLED BACK · CUT HIM OFF');
   }else{
    state.stage='relay';state.relayPad=0;relayTime=0;
    g.notice('BUBBLES CAUGHT · RUN KING KAI’S RELAY');
   }
   g.save();
  }
 }else if(state.stage==='relay'){
  if(state.relayPad>0){
   relayTime-=dt;
   if(relayTime<=0){
    state.relayPad=0;g.notice('TIME UP · RETURN TO THE FIRST RING');g.save();
   }
  }
  if(within(p,relay[state.relayPad],13)){
   if(state.relayPad===0)relayTime=RELAY_SECONDS;
   if(++state.relayPad===relay.length){
    state.station=3;state.stage='report';
    g.notice('RELAY COMPLETE · REPORT TO KING KAI');
    g.save();
    if(g.trainingCut?.('otherworld','report'))return;
   }
  }
 }else if(state.stage==='kaio'){
  practice=within(p,kaioRing,14)&&p.kaioken>=3?practice+dt:0;
  if(practice>=HOLD_KAIO){
   state.stage='spirit';practice=0;g.stopKaioken();
   g.notice('KAIO-KEN PRACTICED · HOLD CHARGE IN THE BLUE RING');g.save();
  }
 }else if(state.stage==='spirit'){
  practice=within(p,spiritRing,14)&&g.charging()?practice+dt:0;
  if(practice>=HOLD_SPIRIT){
   state.stage='spar-ready';practice=0;
   g.notice('ENERGY GATHERED · SPEAK TO KING KAI');g.save();
  }
 }else{
  const round=sparRounds[state.stage];
  if(round&&!g.enemies().some(e=>e.id===round.id)){
   g.spawnEnemy({id:round.id,name:round.name,kind:'raditz',boss:true,bossName:round.name,
    x:sparRing.x+24,y:sparRing.y,level:round.level,hpScale:round.hpScale,powerScale:round.powerScale,
    commitWindup:round.commitWindup,radius:86,kaiSpar:state.stage});
  }
 }
}
function renderPortal(c){
 const at=portal();if(!at)return [];
 return [{...at,storyDraw:ink=>ring(ink,at,'#ffe294',true)}];
}
function ring(c,p,color,live){
 c.save();
 c.globalAlpha=live?1:.35;c.fillStyle='#24243965';
 c.beginPath();c.ellipse(p.x,p.y,12,8,0,0,Math.PI*2);c.fill();
 c.strokeStyle=color;c.lineWidth=2;c.stroke();
 if(live){
  c.fillStyle=color;c.beginPath();c.moveTo(p.x,p.y-14);c.lineTo(p.x+4,p.y-9);c.lineTo(p.x,p.y-4);c.lineTo(p.x-4,p.y-9);c.closePath();c.fill();
 }
 c.restore();
}
function track(c,x1,x2){
 c.beginPath();
 c.moveTo(x1,roadY(x1));
 for(let x=x1+4;x<=x2;x+=4)c.lineTo(x,roadY(x));
}
function background(c,x,y,w,h,showMarkers=true){
 const sky=c.createLinearGradient(0,y,0,y+h);
 sky.addColorStop(0,'#d89372');sky.addColorStop(.55,'#f5bd83');sky.addColorStop(1,'#ffe5be');
 c.fillStyle=sky;c.fillRect(x,y,w,h);
 for(let i=Math.floor(x/110)-1;i<=Math.ceil((x+w)/110)+1;i++){
  for(let j=Math.floor(y/67)-1;j<=Math.ceil((y+h)/67)+1;j++){
   const px=i*110+Math.sin(i*77+j*4)*28,py=j*67+Math.sin(i*5+j)*13;
   c.fillStyle=j%2?'#ffe8bfba':'#fdd8aaac';
   for(let k=0;k<4;k++){c.beginPath();c.ellipse(px+k*17,py-Math.sin(k)*7,22,8+k%2*3,0,0,Math.PI*2);c.fill()}
  }
 }
 if(directing&&scene==='planet'){
  c.save();c.translate(x,y);
  drift(c,w,h,performance.now()/1000,{clouds:true});
  c.restore();
 }
 c.lineJoin='round';c.lineCap='round';
 track(c,66,1450);c.strokeStyle='#6e3c57';c.lineWidth=floor+7;c.stroke();
 c.strokeStyle='#a15a70';c.lineWidth=floor;c.stroke();
 c.strokeStyle='#efbb96';c.lineWidth=floor-10;c.stroke();
 c.strokeStyle='#ffe4b4';c.lineWidth=2;c.setLineDash([8,12]);c.stroke();c.setLineDash([]);
 for(let s=94;s<1434;s+=33){
  const py=roadY(s);c.strokeStyle='#c78873';c.lineWidth=1;
  c.beginPath();c.moveTo(s,py-28);c.lineTo(s,py-12);c.moveTo(s,py+12);c.lineTo(s,py+28);c.stroke();
 }
 c.beginPath();c.ellipse(planet.x,planet.y+12,planetRadius.x+1,planetRadius.y,0,0,Math.PI*2);
 c.fillStyle='#476142';c.fill();
 c.beginPath();c.ellipse(planet.x,planet.y,planetRadius.x,planetRadius.y,0,0,Math.PI*2);
 const grass=c.createLinearGradient(0,planet.y-planetRadius.y,0,planet.y+planetRadius.y);
 grass.addColorStop(0,'#c1e37e');grass.addColorStop(1,'#85b65a');c.fillStyle=grass;c.fill();
 c.strokeStyle='#5b7242';c.lineWidth=3;c.stroke();
 for(let i=0;i<175;i++){
  const ox=Math.sin(i*12.34)*222,oy=Math.cos(i*63.75)*163;
  if(Math.hypot(ox/225,oy/163)<1){
   c.fillStyle=i%4?'#75a75399':'#fff0a3';c.fillRect(planet.x+ox,planet.y+oy,3,i%4?1:2)
  }
 }
 if(!showMarkers)return;
 for(const [i,gate] of gates.entries())ring(c,{x:gate.x,y:roadY(gate.x)},i<state.gate?'#a5f0a2':i===state.gate&&blockedGate()?'#ff8b82':'#fff3b6',i===state.gate);
 const blocked=blockedGate();
 if(blocked){
  const y=roadY(blocked.x);
  c.save();c.strokeStyle='#a74955';c.setLineDash([5,3]);c.lineWidth=2;
  c.beginPath();c.moveTo(blocked.x-3,y-34);c.lineTo(blocked.x-3,y+34);c.stroke();c.restore();
 }
 ring(c,start,'#ffe294',true);
 if(state.stage!=='road'){
  ring(c,exit,'#ffe294',true);
  if(state.stage==='gravity')ring(c,bubbles(),'#ffe89b',true);
  if(state.stage==='relay')relay.forEach((pad,i)=>ring(c,pad,i<state.relayPad?'#b2f2ac':'#ffe89b',i===state.relayPad));
  if(sparRounds[state.stage])ring(c,sparRing,'#f0b57e',false);
  if(state.stage==='kaio'){
   ring(c,kaioRing,'#ff7869',true);
   if(practice>0){
    c.strokeStyle='#ffe0b5';c.lineWidth=2;
    c.beginPath();c.arc(kaioRing.x,kaioRing.y,16,-Math.PI/2,-Math.PI/2+2*Math.PI*practice/HOLD_KAIO);c.stroke();
   }
  }
  if(state.stage==='spirit'){
   ring(c,spiritRing,'#96efff',true);
   if(practice>0){
    const r=4+practice*5,x=spiritRing.x,y=spiritRing.y-44;
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#fff');glow.addColorStop(.45,'#aceeff');glow.addColorStop(1,'#50c2ff00');
    c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }
  }
 }
}
function image(c,art,p,width){
 if(!art?.naturalWidth)return;
 const h=width*art.naturalHeight/art.naturalWidth;
 c.imageSmoothingEnabled=true;c.drawImage(art,p.x-width/2,p.y-h,width,h);
}
function actors(){
 const art=sprites(),b=bubbles();
 const companions=[{x:partner.x,y:partner.y,storyDraw:c=>{
  root.KiCast?.draw(c,'raditz',partner.x,partner.y,{dir:partner.dir,walk:partner.walking,distance:partner.distance});
  halo(c,partner.x,partner.y-46);
  if(state.stage==='kaio'&&practice>0){
   c.strokeStyle='#ff7048';c.lineWidth=1.7;c.beginPath();c.ellipse(partner.x,partner.y-15,13,17,0,0,Math.PI*2);c.stroke();
  }
 }}];
 return state.stage==='road'?companions:[...(sparRounds[state.stage]||partnerKOTimer>0?[]:companions),
  {...b,storyDraw:c=>{
   const run=art.bubblesRun;
   if(state.stage==='gravity'&&run.naturalWidth){
    const row=['down','up','left','right'].indexOf(b.dir),frame=Math.floor(chaseTime*15)%6;
    c.imageSmoothingEnabled=true;
    c.fillStyle='#24243952';c.beginPath();c.ellipse(b.x,b.y,7,2.4,0,0,Math.PI*2);c.fill();
    c.drawImage(run,frame*192,row*192,192,192,b.x-12,b.y-22.5,24,24);
   }else image(c,art.bubbles,b,18);
  }},
  {...house,storyDraw:c=>image(c,art.house,house,99)},
  {x:1437,y:233,storyDraw:c=>image(c,art.tree,{x:1437,y:233},48)},
  {x:1609,y:223,storyDraw:c=>image(c,art.tree,{x:1609,y:223},49)},
  {x:1624,y:315,storyDraw:c=>image(c,art.tree,{x:1624,y:315},38)},
  ...[{x:1737,y:148},{x:1841,y:238},{x:1582,y:400},{x:1777,y:405}].map(tree=>({...tree,
   storyDraw:c=>image(c,art.tree,tree,42)})),
  {...kai,storyDraw:c=>{
   const hop=directing&&sceneSpeaker==='King Kai'?-Math.abs(Math.sin(performance.now()/110))*1.4:0;
   image(c,art.kai,{x:kai.x,y:kai.y+hop},33);
   if(state.stage!=='road'&&!root.KiCutscene?.hideLabels()){
    c.font='bold 7px system-ui';c.textAlign='center';c.strokeStyle='#343430';c.lineWidth=2;c.strokeText('King Kai',kai.x,kai.y-36);c.fillStyle='#fff0c7';c.fillText('King Kai',kai.x,kai.y-36);
   }
  }}
 ];
}
function objectiveTarget(){
 if(state.stage==='road')return gates[state.gate]||landing;
 if(state.stage==='gravity')return bubbles();
 if(state.stage==='relay')return relay[state.relayPad];
 if(state.stage==='kaio')return kaioRing;
 if(state.stage==='spirit')return spiritRing;
 if(sparRounds[state.stage])return sparRing;
 return state.stage==='complete'?exit:kai;
}
function map(c){
 const w=c.canvas.width,h=c.canvas.height, sx=w/mapWidth, sy=h/540;
 c.fillStyle='#eec49c';c.fillRect(0,0,w,h);
 c.save();c.scale(sx,sy);
 track(c,66,1450);c.strokeStyle='#a15a70';c.lineWidth=28;c.stroke();
 c.fillStyle='#8bb65a';c.beginPath();c.ellipse(planet.x,planet.y,planetRadius.x,planetRadius.y,0,0,Math.PI*2);c.fill();
 c.save();c.translate(house.x,house.y);c.scale(1,sx/sy);
 c.fillStyle='#efd6a5';c.strokeStyle='#352b25';c.lineWidth=5;c.lineJoin='round';
 c.beginPath();c.moveTo(-41,0);c.lineTo(-41,-15);
 c.quadraticCurveTo(0,-52,41,-15);c.lineTo(41,0);c.closePath();c.fill();c.stroke();
 c.fillStyle='#98785d';c.fillRect(-8,-13,16,13);c.restore();
 const p=game().player;
 const next=objectiveTarget();
 c.fillStyle='#fff0a1';c.fillRect(next.x-21,(next.y??roadY(next.x))-24,42,48);
 c.fillStyle='#392644';c.beginPath();c.ellipse(p.x,p.y,17,21,0,0,Math.PI*2);c.fill();c.restore();
}
// Minimap layer in world coordinates (static; the caller caches it).
const mapBounds={x:0,y:0,w:mapWidth,h:540};
function minimapLayer(c){
 c.fillStyle='#f3c99a';c.fillRect(-200,-200,mapWidth+400,940);
 c.lineJoin='round';c.lineCap='round';
 track(c,66,1450);c.strokeStyle='#34221e';c.lineWidth=40;c.stroke();
 track(c,66,1450);c.strokeStyle='#b66a83';c.lineWidth=32;c.stroke();
 track(c,66,1450);c.strokeStyle='#d58fa3';c.lineWidth=12;c.stroke();
 c.fillStyle='#8bb65a';c.strokeStyle='#34221e';c.lineWidth=7;
 c.beginPath();c.ellipse(planet.x,planet.y,planetRadius.x,planetRadius.y,0,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle='#a6cf73';c.beginPath();c.ellipse(planet.x-40,planet.y-40,planetRadius.x*.62,planetRadius.y*.5,0,0,Math.PI*2);c.fill();
 c.fillStyle='#efd6a5';c.lineWidth=5;
 c.beginPath();c.moveTo(house.x-34,house.y);c.lineTo(house.x-34,house.y-13);
 c.quadraticCurveTo(house.x,house.y-44,house.x+34,house.y-13);c.lineTo(house.x+34,house.y);c.closePath();c.fill();c.stroke();
}
function mapTarget(){
 if(!state.active)return null;
 const next=objectiveTarget();
 if(!next)return null;
 const name=next===kai?'King Kai':next===exit?'Exit':state.stage==='road'?'Snake Way':null;
 return {x:next.x,y:next.y??roadY(next.x),name};
}
function save(){
 const p=game()?.player;
 const {relayPad,...saved}=state; // A timed attempt restarts after reloading.
 return {...saved,position:state.active&&p?{x:p.x,y:p.y}:state.position};
}
function load(data){
 state=fresh();scene=null;sceneAction=null;relayTime=0;chaseTime=0;chaseAngle=.8;practice=0;partnerKOTimer=0;
 if(!data||!stages.includes(data.stage))return;
 state.stage=data.stage;state.gate=Math.max(0,Math.min(gates.length,Number.isInteger(data.gate)?data.gate:0));
 state.station=stages.indexOf(state.stage)>=stages.indexOf('report')?3:0;
 state.chasePass=data.chasePass===1?1:0;chaseBlend=state.chasePass;
 const trialIds=gates.flatMap(gate=>gate.opponents.map(enemy=>enemy.id));
 state.cleared=Array.from(new Set([
  ...gates.slice(0,state.gate).flatMap(gate=>gate.opponents.map(enemy=>enemy.id)),
  ...(Array.isArray(data.cleared)?data.cleared.filter(id=>trialIds.includes(id)):[])
 ]));
 state.audience=!!data.audience||state.gate>0||data.stage!=='road';
 state.handoff=data.handoff===true&&!state.audience&&root.KiStory?.stage==='victory';
 state.rewarded=data.rewarded===true||data.stage==='complete';
 state.active=data.active===true&&root.KiStory?.stage==='victory';
 state.suspended=data.suspended===true&&!state.active&&state.audience;
 state.entered=data.entered===true||state.active||state.suspended||state.gate>0||state.stage!=='road';
 state.origin=Number.isFinite(data.origin?.x)&&Number.isFinite(data.origin?.y)?data.origin:null;
 state.position=Number.isFinite(data.position?.x)&&Number.isFinite(data.position?.y)?data.position:null;
}
function resume(){
 if(state.handoff&&!state.active){startChapter();return}
 if(!state.active)return;
 game().switchRealm(true);
 warp(game().player,state.position&&!solid(state.position.x,state.position.y)?state.position:checkpoint());
 placePartner(game().player);
}
function cutscene(){
 if(directing)return scene;
 // The story dialog replaces its choice buttons when closed or repurposed.
 // Keep the scene tied to its own visible dialogue, including before realm entry.
 return sceneAction?.isConnected&&sceneAction.closest('dialog')?.open?scene:null;
}
function sceneFade(c,w,h){
 if(directing)return;
 const fade=Math.max(0,1-(performance.now()-sceneStarted)/260);
 if(!fade)return;
 c.fillStyle='rgba(30,21,42,'+(fade*.65)+')';c.fillRect(0,0,w,h);
}
function halo(c,x,y){
 c.save();c.strokeStyle='#ffe9a0';c.lineWidth=1.4;
 c.beginPath();c.ellipse(x,y,6,2.1,0,0,Math.PI*2);c.stroke();c.restore();
}
function graduationArt(c,w,h,place,art){
 const t=Math.max(0,(performance.now()-sceneStarted)/1000);
 const rescue=place==='planet-rescue';
 const ground=h*(w<h?.47:.58),edge=w*.6;
 const sky=c.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#443b65');sky.addColorStop(.62,'#bd868e');sky.addColorStop(1,'#f1c99d');
 c.fillStyle=sky;c.fillRect(-w,-h,3*w,3*h);
 drift(c,w,h,t,{clouds:true});
 c.fillStyle='#674247';
 c.beginPath();c.moveTo(-w,ground);c.lineTo(edge,ground);c.quadraticCurveTo(edge-3,h*.9,edge-70,h);c.lineTo(edge-70,h*2);c.lineTo(-w,h*2);c.fill();
 c.fillStyle='#8eaa52';
 c.beginPath();c.moveTo(-w,ground-13);c.quadraticCurveTo(edge*.54,ground-26,edge,ground);c.quadraticCurveTo(edge*.8,ground+10,-w,ground+9);c.fill();
 image(c,art.tree,{x:edge*.29,y:ground},Math.min(50,w*.24));
 const rush=rescue?Math.min(1,t/.7):1;
 const catchStep=rescue?Math.min(1,Math.max(0,(t-.52)/.66)):1;
 const rx=rescue?edge-30+47*rush:edge-16;
 const ry=rescue?ground+31*rush*rush:ground+1;
 const bx=rescue?edge+6-10*catchStep:edge-60;
 const by=rescue?ground-9+32*catchStep:ground;
 root.KiCast?.draw(c,'goku',edge-43+Math.min(1,t/.5)*10,ground,{dir:'right',talk:sceneSpeaker==='Goku',lean:rescue?.18:0,t});
 root.KiCast?.draw(c,'raditz',rx,ry,{dir:rescue?'left':'right',lean:rescue?.22:0,t});
 image(c,art.bubbles,{x:bx,y:by},17);
 halo(c,rx,ry-46);
 drift(c,w,h,t,{halos:true});
}
function paintReturnWish(c,w,h,art){
 const age=Math.max(0,(performance.now()-sceneStarted)/1000);
 const charge=1-Math.exp(-age*2.4),x=w*.50,y=h*(w<h?.43:.52);
 const sky=c.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#222443');sky.addColorStop(.58,'#625478');sky.addColorStop(1,'#9b766e');
 c.fillStyle=sky;c.fillRect(-w,-h,3*w,3*h);
 c.fillStyle='#e9d6b8a3';
 for(let i=0;i<22;i++)c.fillRect(w*(i*37%103)/103,h*(i*13%37)/100,i%4===0?1.2:.6,.65);
 const grass=c.createLinearGradient(0,y-7,0,h);
 grass.addColorStop(0,'#4d6259');grass.addColorStop(1,'#283b48');
 c.fillStyle=grass;c.beginPath();c.moveTo(-w,y+4);
 c.quadraticCurveTo(w*.46,y-19,w*2,y+8);c.lineTo(w*2,h*2);c.lineTo(-w,h*2);c.fill();
 image(c,art.tree,{x:w*.13,y:y+1},Math.min(w*.26,51));
 const radius=Math.min(w,h)*(.13+.13*charge);
 const aura=c.createRadialGradient(x,y-7,0,x,y-7,radius);
 aura.addColorStop(0,'#ffdd979c');aura.addColorStop(1,'#ffc66700');
 c.fillStyle=aura;c.beginPath();c.arc(x,y-7,radius,0,Math.PI*2);c.fill();
 for(let i=0;i<7;i++){
  const angle=i*Math.PI*2/7;
  const bx=x+Math.cos(angle)*16,by=y+Math.sin(angle)*4;
  c.fillStyle='#dc873a';c.beginPath();c.arc(bx,by,2.2,0,Math.PI*2);c.fill();
  c.fillStyle='#fff6c6';c.beginPath();c.arc(bx-.45,by-.45,1,0,Math.PI*2);c.fill();
 }
 c.save();c.fillStyle='#ffefb3';
 for(let i=0;i<14;i++){
  const lift=(age*.54+i/14)%1;
  c.globalAlpha=charge*Math.sin(Math.PI*lift)*.88;
  const px=x+Math.sin(i*4.4+lift*2.1)*radius*(.21+.36*lift);
  c.beginPath();c.ellipse(px,y-radius*lift*1.32,.55+i%3*.2,.75+i%3*.35,0,0,Math.PI*2);c.fill();
 }
 c.restore();
 root.KiCast?.draw(c,'roshi',w*.30,y+4,{dir:'right',talk:true});
 root.KiCast?.draw(c,'bulma',w*.70,y+7,{dir:'left'});
 drift(c,w,h,age,{halos:true});
}
// ---- directed staging (KiCutscene): helpers, atmosphere, the original ogre guide, and the scene painters
const focus=(fx,fy,zoom,dur=.8)=>({follow:()=>({x:fx*lw,y:fy*lh}),zoom,dur});
function stagePlace(place){
 if(scene!==place){sceneStarted=performance.now();sceneFx={}}
 scene=place;
}
// One scene change: fade to black, swap the painter, fade back in (white flash on the afterlife arrival).
function cut(place,o={}){
 const beats=[
  {fade:{to:'black',dur:o.first?.6:.45},wait:o.first?.65:.5},
  {call:()=>{stagePlace(place);sceneSpeaker=null},camera:{x:lw/2,y:lh/2,zoom:1.04,dur:.01}}
 ];
 if(o.arrive)beats.push({fade:{to:'white',dur:.01},sfx:'quest'},{fade:{to:null,dur:1.3},wait:.9});
 else beats.push({fade:{to:null,dur:.55},wait:.3});
 return beats;
}
function line(who,text,cam){
 const portrait=who==='King Yemma'?'assets/otherworld/king-yemma.webp':who==='King Kai'?'assets/otherworld/king-kai.webp':who==='Ogre Guide'?ogrePortrait():null;
 return {call:()=>{sceneSpeaker=who;if(who==='Kami')sceneFx.voice=performance.now()},camera:cam,say:{who,text,...(portrait?{portrait}:{})}};
}
function direct(beats,done){
 directing=true;
 root.KiCutscene.play([
  ...beats,
  {fade:{to:'black',dur:.5},wait:.55},
  {call:()=>{directing=false;scene=null;sceneSpeaker=null;sceneFx={};done()},fade:{to:null,dur:.7}}
 ]);
}
// Drifting cloud banks and rising halo motes. Calm, low alpha, never covers a fighter.
function drift(c,w,h,t,o={}){
 c.save();
 if(o.clouds)for(let layer=0;layer<3;layer++){
  const speed=3+layer*4.5,alpha=.16+layer*.07;
  c.fillStyle='rgba(255,236,214,'+alpha+')';
  for(let i=0;i<5;i++){
   const span=w*1.6,x=((i*span/5+layer*29-t*speed)%span+span)%span-w*.3,y=h*(.12+((i*37+layer*23)%46)/100);
   for(let k=0;k<3;k++){c.beginPath();c.ellipse(x+k*11,y-(k%2)*3,15-k*2+layer*3,4.4+layer,0,0,Math.PI*2);c.fill()}
  }
 }
 if(o.halos){
  c.strokeStyle='#ffe9a0';c.lineWidth=.9;
  for(let i=0;i<9;i++){
   const ph=(t*.1+i/9)%1,x=w*(.08+((i*53)%86)/100)+Math.sin(t*.8+i)*3,y=h*.8-ph*h*.62;
   c.globalAlpha=Math.sin(Math.PI*ph)*.7;
   c.beginPath();c.ellipse(x,y,2.6+i%3*.7,1+i%3*.25,0,0,Math.PI*2);c.stroke();
  }
 }
 c.restore();
}
// Original ogre attendant (generic guide, not modelled on any franchise design): teal skin, cream horns, tusks, lantern pole.
function drawOgre(c,x,y,o={}){
 const t=o.t??performance.now()/1000,talk=!!o.talk,face=o.dir==='left'?-1:1,s=o.scale||1;
 const bob=Math.sin(t*2.6)*.8,nod=talk?Math.sin(t*13)*.9:0,open=talk?(Math.sin(t*15)>0?1:.35):0;
 const OUT='#34221e',BASE='#58b392',SHADE='#3b8a74',CREAM='#f6e3b0',GOLD='#f2b632',PURPLE='#6b4a9c';
 const blob=(cx,cy,rx,ry,fill,rot=0)=>{c.fillStyle=fill;c.beginPath();c.ellipse(cx,cy,rx,ry,rot,0,Math.PI*2);c.fill();c.stroke()};
 c.save();c.translate(x,y);c.scale(face*s,s);c.lineJoin='round';c.lineCap='round';c.lineWidth=1.1;c.strokeStyle=OUT;
 c.fillStyle='rgba(30,20,40,.28)';c.beginPath();c.ellipse(0,1,12,3.4,0,0,Math.PI*2);c.fill();
 for(const lx of [-5,5]){blob(lx,-5,3.4,5,SHADE);blob(lx+(lx>0?1:-1),-1,4.4,2.4,'#6a4a3a')}
 c.beginPath();c.moveTo(14,-4);c.lineTo(14,-41);c.stroke();
 const sway=Math.sin(t*1.9)*.8;
 c.fillStyle='#ffb347';c.beginPath();c.roundRect(10.5+sway,-47,7,8.5,2);c.fill();c.stroke();
 c.fillStyle='rgba(255,236,170,.75)';c.beginPath();c.ellipse(14+sway,-43,1.8,2.6,0,0,Math.PI*2);c.fill();
 blob(0,-18+bob*.5,11,11,BASE);
 blob(0,-16+bob*.5,7.6,8,CREAM);
 c.fillStyle=PURPLE;c.beginPath();c.moveTo(-9,-9);c.lineTo(9,-9);c.lineTo(7.5,-3);c.lineTo(-7.5,-3);c.closePath();c.fill();c.stroke();
 c.fillStyle=GOLD;c.fillRect(-10,-11.5,20,3);c.strokeRect(-10,-11.5,20,3);
 blob(-11,-19,3,6,BASE,.2);
 const hand=talk?-24-Math.abs(Math.sin(t*6))*3:-19;
 blob(12,hand,3,5.6,BASE,-.15);
 blob(0,-33+bob+nod,11,9.5,BASE);
 blob(-11.4,-33+bob+nod,2.6,3.2,SHADE);blob(11.4,-33+bob+nod,2.6,3.2,SHADE);
 for(const hx of [-5.5,5.5]){
  c.fillStyle=CREAM;c.beginPath();c.moveTo(hx-2.4,-40+bob+nod);c.lineTo(hx+(hx>0?1.4:-1.4),-48+bob+nod);c.lineTo(hx+2.4,-40+bob+nod);c.closePath();c.fill();c.stroke();
 }
 const eb=-34+bob+nod;
 for(const ex of [-4,4]){
  c.fillStyle='#fff';c.beginPath();c.ellipse(ex,eb,2.4,2.7,0,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle=OUT;c.beginPath();c.arc(ex+.9,eb+.3,1.1,0,Math.PI*2);c.fill();
 }
 c.lineWidth=1.5;c.beginPath();c.moveTo(-7,eb-4.2);c.lineTo(-2,eb-3);c.moveTo(7,eb-4.2);c.lineTo(2,eb-3);c.stroke();c.lineWidth=1.1;
 blob(0,-30+bob+nod,2.6,2,SHADE);
 c.fillStyle='#7a2f3d';c.beginPath();c.ellipse(0,-26.2+bob+nod,3.8,.8+open*1.8,0,0,Math.PI*2);c.fill();c.stroke();
 for(const tx of [-4,4]){c.fillStyle=CREAM;c.beginPath();c.moveTo(tx-1.3,-26.6+bob+nod);c.lineTo(tx,-30.4+bob+nod);c.lineTo(tx+1.3,-26.6+bob+nod);c.closePath();c.fill();c.stroke()}
 c.restore();
}
let ogreFace=null;
function ogrePortrait(){
 if(ogreFace!==null)return ogreFace||null;
 try{
  const cv=root.document.createElement('canvas');cv.width=cv.height=96;
  const k=cv.getContext('2d');k.fillStyle='#fff1cf';k.fillRect(0,0,96,96);
  drawOgre(k,48,104,{t:0,scale:2.3});
  ogreFace=cv.toDataURL('image/png');
 }catch(e){ogreFace=''}
 return ogreFace||null;
}
function yemmaBox(w,h){
 const ht=Math.min(h*.38,w*.58/1.072),wd=ht*1.072,bottom=h*.58;
 return {x0:w*.5-wd/2,x1:w*.5+wd/2,y0:bottom-ht,y1:bottom};
}
function courtArt(c,w,h,art,t){
 const floorY=h*.58;
 const backdrop=c.createLinearGradient(0,0,0,h);
 backdrop.addColorStop(0,'#372a56');backdrop.addColorStop(1,'#996e87');
 c.fillStyle=backdrop;c.fillRect(-w,-h,3*w,3*h);
 drift(c,w,h,t,{clouds:true});
 c.fillStyle='#dcaeb2';c.fillRect(-w,floorY,3*w,h*2);
 c.fillStyle='#6e4966';c.fillRect(w*.35,floorY,w*.30,h*2);
 c.fillStyle='#d48c66';
 for(const x of [w*.12,w*.88]){c.fillRect(x-5,-h,10,floorY+h);c.fillRect(x-10,floorY-2,20,5)}
 const box=yemmaBox(w,h);
 // a pale shaft of light from above while Kami's voice speaks
 const voice=sceneFx.voice?Math.min(1,(performance.now()-sceneFx.voice)/500):0;
 if(sceneSpeaker==='Kami'&&voice){
  const g=c.createLinearGradient(0,-h,0,floorY);g.addColorStop(0,'rgba(255,244,190,0)');g.addColorStop(1,'rgba(255,244,190,'+(.34*voice)+')');
  c.fillStyle=g;c.beginPath();c.moveTo(w*.40,-h);c.lineTo(w*.60,-h);c.lineTo(w*.66,floorY);c.lineTo(w*.34,floorY);c.fill();
 }
 const talk=sceneSpeaker==='King Yemma'?Math.abs(Math.sin(t*7))*1.1:0;
 const breathe=Math.sin(t*1.6)*.5;
 if(art.yemma?.naturalWidth){c.imageSmoothingEnabled=true;c.drawImage(art.yemma,box.x0,box.y0-talk+breathe*.3,box.x1-box.x0,box.y1-box.y0+talk*.5)}
 sceneDbg.yemma=box;
 drift(c,w,h,t,{halos:true});
}
function heroSpot(place,w,h){
 if(place==='court')return {x:w*.27,y:h*.63,facing:-Math.PI/3};
 if(place==='road')return {x:w*.37,y:h*.54,facing:0};
 return null;
}
function cutsceneArt(c,w,h,place){
 const art=sprites(),farewell=place==='farewell';
 lw=w;lh=h;
 const t=Math.max(0,(performance.now()-sceneStarted)/1000);
 sceneDbg={place,yemma:null,ogre:null,discs:0};
 if(place==='planet-rescue'||place==='planet-reunion')return graduationArt(c,w,h,place,art);
 if(place==='return-road')return returnRoad(c,w,h);
 if(place==='return-wish'){
  paintReturnWish(c,w,h,art);
  return;
 }
 if(place==='court')return courtArt(c,w,h,art,t);
 if(place==='road'){
  const offset=roadY(w*.55)-h*.52;
  c.save();c.translate(0,-offset);background(c,-w*.7,offset-h*.7,w*2.4,h*2.4,false);c.restore();
  drift(c,w,h,t,{clouds:true});
  const ox=w*.14,oy=h*.54;
  drawOgre(c,ox,oy,{dir:'right',talk:sceneSpeaker==='Ogre Guide',t});
  sceneDbg.ogre={x:ox,y:oy};
  if(sceneFx.raditz){
   const rin=Math.min(1,(performance.now()-sceneFx.raditz)/1100);
   const x=w*(1.12-.46*(1-Math.pow(1-rin,3))),y=h*.52;
   root.KiCast?.draw(c,'raditz',x,y,{dir:'left',talk:sceneSpeaker==='Raditz',walk:rin<1,t});
   halo(c,x,y-46);
  }
  drift(c,w,h,t,{halos:true});
  return;
 }
 const backdrop=c.createLinearGradient(0,0,0,h);
 backdrop.addColorStop(0,'#514552');backdrop.addColorStop(1,'#bd8b65');
 c.fillStyle=backdrop;c.fillRect(-w,-h,3*w,3*h);
 c.fillStyle='#b59468';
 c.fillRect(-w,h*.62,3*w,h*2);
 const floorY=h*.47;
 c.fillStyle='#797950';c.beginPath();c.ellipse(w*.5,h*.66,w*.63,h*.25,0,0,Math.PI*2);c.fill();
 image(c,art.tree,{x:w*.16,y:floorY},Math.min(52,w*.32));
 image(c,art.tree,{x:w*.88,y:floorY+4},Math.min(50,w*.30));
 if(farewell){
  root.KiCast?.draw(c,'piccolo',w*.29,floorY,{dir:'right'});
  root.KiCast?.draw(c,'krillin',w*.71,floorY,{dir:'left',talk:true});
  root.KiCast?.draw(c,'goku',w*.43,floorY+24,{dir:'left',fall:.94});
  root.KiCast?.draw(c,'raditz',w*.57,floorY+24,{dir:'right',fall:.94});
 }else{
  root.KiCast?.draw(c,'piccolo',w*.36,floorY+9,{dir:'right',talk:sceneSpeaker==='Piccolo'});
  root.KiCast?.draw(c,'gohan',w*.52,floorY+18,{dir:'left',fall:place==='return-ridge'?0:.42});
  root.KiCast?.draw(c,'krillin',w*.70,floorY+10,{dir:'left',talk:sceneSpeaker==='Krillin'});
 }
 drift(c,w,h,t,{halos:true});
}
function overlay(c,x,y,w,h){
 if(!directing||scene!=='planet')return;
 c.save();c.translate(x,y);drift(c,w,h,performance.now()/1000,{halos:true});c.restore();
}
root.KiOtherWorld={overlay,heroSpot,sceneDebug:()=>({...sceneDbg,directing,scene,w:lw,h:lh,discs:0,partner:{x:partner.x,y:partner.y},kai:{...kai}}),get active(){return state.active},mapBounds,minimapLayer,mapTarget,cutscene,cutsceneArt,returnScene,returnSceneActive,sceneFade,objectiveTarget,onDefeat,beginAfterlife,retrySpar,suspend,resumeTraining,leaveTraining:leave,blocksDismissal:()=>state.handoff,get stage(){return state.stage},title,objective,region,solid,nearby,interact,update,renderPortal,portal,background,actors,map,save,load,resume,
 trainingComplete:()=>state.rewarded,
 kaiokenLessonActive:()=>state.active&&state.stage==='kaio',
 kaiokenLearned:()=>stages.indexOf(state.stage)>=stages.indexOf('spirit'),
 speed:()=>state.active&&game().player.x>=1434?.67:1};
})(window);
