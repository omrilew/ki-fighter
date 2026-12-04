/* The first Earth defense chapter becomes available after both training arcs. */
(function(root){
'use strict';
const rally={x:2500,y:360},field={x:2529,y:311},nappa={id:'saiyan-arrival-nappa',x:2561,y:308};
const vegeta={id:'saiyan-arrival-vegeta',x:2569,y:319};
const greatApe={id:'saiyan-arrival-great-ape',x:2569,y:319};
const saibamen=[
 {id:'saibaman-east',x:2559,y:322},
 {id:'saibaman-north',x:2552,y:289},
 {id:'saibaman-west',x:2541,y:343}
];
const title='The Saiyans Arrive';
const objectives={
 idle:'Meet Piccolo at Standoff Ridge',
 seeds:'Defeat the Saibamen',
 'nappa-ready':'Regroup with Piccolo',
 fight:'Fight Nappa with Raditz',
 report:'Regroup at Standoff Ridge',
 duel:'Fight Vegeta with Raditz',
 'ape-ready':'Regroup at Standoff Ridge',
 ape:'Survive Vegeta’s Great Ape form',
 'ape-finish':'Meet Yajirobe at the ridge',
 aftermath:'Speak to Raditz at the ridge'
};
const game=()=>root.KiGame;
// the directed scenes are staged here, so the ground is kept clear of trees
const C={x:2518,y:346};
const inStage=p=>Math.abs(p.x-C.x)<100&&p.y>C.y-70&&p.y<C.y+75;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
function clearScenery(x,y){
 const at={x,y};
 return near(at,rally,22)||near(at,field,24)||near(at,vegeta,35)||inStage(at);
}
const fresh=()=>({stage:'idle',position:null,piccoloFell:false,seedsCleared:[]});
const support={reach:25,windup:.23,recovery:.39,cooldown:2.2};
let ally=null;
let state=fresh(),art,scene=null;
function sprites(){
 if(!art){
  art={};
  for(const actor of ['nappa','vegeta']){
   art[actor]=new Image();
   art[actor].src='assets/saiyan-bosses/'+actor+'-toon.webp';
  }
  art.ape=new Image();
  art.ape.src='assets/saiyan-bosses/great-ape.webp';
  art.yajirobe=new Image();
  art.yajirobe.src='assets/saiyan-bosses/yajirobe.webp';
  art.saibaman=new Image();
  art.saibaman.src='assets/saiyan-bosses/saibaman.webp';
  art.ridgeRock=new Image();
  art.ridgeRock.src='assets/ki-fighter-art-library/master-art-pack/27_world/scenery/rock.png';
 }
 return art;
}
function ready(){return state.stage==='idle'&&root.KiGohanTraining?.completed()&&root.KiOtherWorld?.stage==='complete'}
function active(){return ['seeds','nappa-ready','fight','report','duel','ape-ready','ape','ape-finish','aftermath'].includes(state.stage)}
function completed(){return state.stage==='saiyan-victory'}
function objective(){
 if(completed())return 'Earth defense complete';
 return state.stage==='idle'&&!ready()?'':objectives[state.stage]||'';
}
function objectiveTarget(){
 if(completed()||scene)return null;
 if(state.stage==='seeds')return saibamen.find(s=>!state.seedsCleared.includes(s.id))||rally;
 const opponent=state.stage==='fight'?nappa:state.stage==='duel'?vegeta:state.stage==='ape'?greatApe:null;
 return opponent?game()?.enemies().find(e=>e.id===opponent.id)||opponent:rally;
}
function warp(p,at){Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,fly:false})}
function atRally(){return ready()||['nappa-ready','report','ape-ready','ape-finish','aftermath'].includes(state.stage)}
function nearby(){
 const p=game()?.player;
 return p&&!scene&&!root.KiOtherWorld?.active&&atRally()&&near(p,rally,30);
}
// ------------------------------------------------------------------ directed scenes
// Every story beat is staged in the world at the ridge and directed by KiCutscene:
// letterbox, hidden HUD, camera framing, then an ease back to gameplay. The cast is
// drawn from the existing sprites; effects (blasts, the Spirit Bomb) are canvas code.
const at=(dx,dy)=>({x:C.x+dx,y:C.y+dy});
const now=()=>performance.now()/1000;
function moment(m,who=''){
 if(!scene)return;
 if(scene.m!==m){scene.m=m;scene.t0=now()}
 scene.who=who;
}
const cam=(p,dy=-22,zoom=1.25,dur=.8)=>({x:p.x,y:p.y+dy,zoom,dur});
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
// one spoken line: frame the shot, set the staged moment, show the line
// the director lifts the framing above the dialogue box while a line shows; `keep` lists the bodies on stage
// (not the Great Ape, which is framed to loom past the edges) so no spoken line covers the cast
const keepCast=()=>scene?stageObjects().filter(o=>o.id&&o.id!=='ape').map(o=>({x:o.x,y:o.y-(o.lift||0),h:o.h})):[];
const line=(m,who,text,camera)=>({camera:{...camera,keep:keepCast},call:()=>moment(m,who),say:{who,text}});
function direct(id,beats,done){
 const finish=()=>{scene=null;done()};
 if(!root.KiCutscene){finish();return}
 scene={id,m:null,t0:now(),who:''};
 root.KiCutscene.play([
  {music:{duck:.35}},
  ...beats,
  {fade:{to:'black',dur:.6},wait:.7},
  {call:finish,fade:{to:null,dur:.6}}
 ]);
}
// stage positions for each scene (world px; the cast is ~41 px tall)
const POS={
 arrival:{piccolo:at(-40,8),gohan:at(-22,16),nappa:at(34,-2),vegeta:at(64,-12),seeds:[at(6,4),at(20,-12),at(16,20)]},
 shield:{nappa:at(46,-4),piccolo0:at(-52,2),piccolo:at(-10,8),gohan:at(-28,12),goku:at(-72,12),raditz:at(-52,22)},
 fate:{goku:at(-44,10),raditz:at(-26,18),nappa:at(14,-2),vegeta:at(58,-10)},
 ape:{goku:at(-58,-4),raditz:at(-26,2),vegeta:at(36,-10)},   // ~10 px clear between Goku and Raditz
 finale:{ape:at(40,-10),raditz0:at(-30,4),raditz:at(-12,4),raditzFlank:at(80,8),yajirobe0:at(140,-6),yajirobe:at(98,-4),
  goku:at(-66,10),krillin:at(-48,2),gohan:at(-10,14),dodge:at(60,-30)},
 after:{goku:at(-46,10),raditz:at(-20,16),gohan:at(-70,18),piccolo:at(-70,18),vegeta:at(36,-6)}
};
function interact(){
 if(!nearby())return false;
 const g=game();
 if(ready()){
  const P=POS.arrival,heroes=mid(P.piccolo,P.gohan),saiyans=mid(P.nappa,P.vegeta);
  direct('arrival',[
   {call:()=>moment('saiyans-land'),camera:cam(saiyans,-34,1.15,1.1),sfx:'takeoff',wait:1.15},
   {shake:{dur:.3},sfx:'land',wait:.45},
   line('saiyans-land','Piccolo','Two pods came down beyond the ridge. Stay with me, Gohan. Remember to move when you see an attack coming.',cam(heroes,-24,1.3)),
   line('saibamen-rise','Vegeta','Let’s see what this planet is worth. Nappa, plant the seeds.',cam(mid(saiyans,P.seeds[0]),-22,1.22)),
   {shake:{dur:.25},sfx:'hit',wait:.9},
   line('saibamen-rise','Piccolo','Those things are alive. Stay light on your feet, Gohan. Don’t let them surround you.',cam(C,-20,1.1))
  ],()=>startBattle(g,'seeds','THE SAIBAMEN EMERGE','gohan'));
 }else if(state.stage==='nappa-ready'){
  const P=POS.shield;
  direct('shield',[
   line('piccolo-shield','Nappa','You beat the seeds. Let’s see how you handle a real Saiyan.',cam(mid(P.nappa,P.gohan),-24,1.2)),
   {call:()=>moment('piccolo-shield-blast'),camera:cam(mid(P.nappa,P.piccolo),-22,1.3,.5),sfx:'kiBlast',wait:.7},
   {shake:{dur:.35},sfx:'kiImpact',flash:{dur:.18},wait:.8},
   line('piccolo-fall','Gohan','Piccolo! You took the whole blast for me.',cam(mid(P.piccolo,P.gohan),-20,1.35)),
   {call:()=>moment('brothers-return'),camera:cam(mid(P.goku,P.raditz),-40,1.15,1),sfx:'takeoff',wait:1.2},
   {shake:{dur:.2},sfx:'land',wait:.3},
   line('brothers-return','Goku','Gohan! The wish brought us both back. Raditz, take Nappa’s flank while I keep his attention.',cam(mid(P.goku,P.gohan),-22,1.3)),
   line('brothers-return','Raditz','Just like we practiced on King Kai’s planet. Let’s go, brother.',cam(mid(P.raditz,P.nappa),-22,1.1))
  ],()=>{
   state.piccoloFell=true;
   startBattle(g,'fight','BROTHERS ON EARTH · FIGHT NAPPA');
  });
 }else if(state.stage==='report'){
  const P=POS.fate;
  direct('fate',[
   line('nappa-fate','Vegeta','You failed me, Nappa. I have no use for you now.',cam(mid(P.nappa,P.vegeta),-24,1.15)),
   {call:()=>moment('nappa-blast'),camera:cam(mid(P.nappa,P.vegeta),-22,1.38,.4),sfx:'charge',wait:.75},
   {sfx:'kiBlast',wait:.35},
   {shake:{dur:.4},sfx:'kiImpact',flash:{dur:.15,color:'#ffe8ff'},wait:1.5},
   line('vegeta-standoff','Raditz','He fought for you his whole life. I know what it feels like to be disposable to you.',cam(mid(P.raditz,P.vegeta),-22,1.2)),
   line('vegeta-standoff','Goku','Gohan, get clear. Raditz, stay with me. We’re taking Vegeta together.',cam(mid(P.goku,P.raditz),-22,1.3))
  ],()=>startBattle(g,'duel','BROTHERS ON EARTH · FIGHT VEGETA'));
 }else if(state.stage==='ape-ready'){
  const P=POS.ape,ape=P.vegeta;
  direct('ape',[
   line('vegeta-power-ball','Vegeta','This planet has no moon? Fine. I’ll make my own.',cam(mid(P.goku,ape),-34,1.15)),
   {call:()=>moment('vegeta-ape-rise'),camera:{x:ape.x-10,y:ape.y-58,zoom:1,dur:.9},sfx:'transform',wait:.8},
   {shake:{dur:.35},sfx:'land',wait:.5},
   {shake:{dur:.4},sfx:'land',wait:.5},
   {shake:{dur:.5},sfx:'surge',wait:.6},
   line('vegeta-ape-rise','Raditz','Don’t look at it! That light is going to turn him into a Great Ape!',{x:mid(P.raditz,ape).x,y:ape.y-56,zoom:1,dur:.8}),
   line('vegeta-ape-rise','Goku','We can slow him down. Keep him looking at us, Raditz.',{x:mid(P.goku,ape).x,y:ape.y-54,zoom:1,dur:.6}),
   {call:()=>moment('ape-steps'),camera:{x:ape.x-20,y:ape.y-54,zoom:1,dur:1.4},wait:.35},
   {shake:{dur:.3},sfx:'land',wait:.55},
   {shake:{dur:.35},sfx:'land',wait:.55}
  ],()=>startBattle(g,'ape','VEGETA TRANSFORMS · SURVIVE THE GREAT APE'));
 }else if(state.stage==='ape-finish'){
  const P=POS.finale;
  direct('finale',[
   line('ape-diversion','Raditz','I’ll keep his eyes on me. Yajirobe, get behind him and cut the tail!',{x:mid(P.raditz,P.ape).x,y:P.ape.y-56,zoom:1,dur:.9}),
   {call:()=>moment('ape-tail-cut','Yajirobe'),camera:{x:P.ape.x+22,y:P.ape.y-60,zoom:1,dur:.6,wait:true,resetLift:true,barScale:.35},wait:.55},
   {shake:{dur:.3},sfx:'hit',wait:.6},
   {shake:{dur:.4},sfx:'fall',wait:.4},
   line('ape-tail-cut','Yajirobe','Hey, over here! I’m only doing this once!',cam(mid(P.ape,P.yajirobe),-22,1.25)),
   {call:()=>moment('spirit-handoff'),camera:cam(P.krillin,-64,1.05,1),sfx:'charge',wait:.3},
   line('spirit-handoff','Goku','Krillin, take the energy I gathered. I’m counting on you and Gohan.',cam(mid(P.goku,P.krillin),-56,1.08)),
   line('spirit-rebound','Raditz','Vegeta! Over here. Krillin, throw it while he’s looking at me!',cam(mid(P.krillin,P.raditzFlank),-46,1.0)),
   {call:()=>moment('spirit-throw','Krillin'),camera:cam(mid(P.krillin,P.gohan),-48,1.0,1.2),sfx:'beam',wait:1.6},
   line('spirit-throw','Krillin','Gohan, he’s coming your way! Send it back at him!',cam(mid(P.gohan,P.dodge),-34,1.05)),
   line('spirit-return','Gohan','I can do it. Dad, watch!',cam(mid(P.gohan,P.dodge),-40,1.1)),
   {call:()=>moment('spirit-impact'),camera:cam(P.dodge,-40,1.05,1),sfx:'punch',wait:1.55},
   {flash:{dur:.7},shake:{dur:.6},sfx:'kiImpact',wait:1.4}
  ],()=>{
   state.stage='aftermath';
   g.notice('VEGETA IS DOWN · SPEAK TO RADITZ');
   g.save();
  });
 }else{
  const P=POS.after;
  const last=state.piccoloFell?['Gohan','Kami vanished when Piccolo died. Earth’s Dragon Balls are gone too. There has to be another way.']:['Piccolo','A lot of people need help. When we’re ready, we need to talk about the Dragon Balls.'];
  direct('after',[
   line('aftermath','Raditz','Vegeta is beaten. I’ll stay here and help the others. Earth is my home now, too.',cam(mid(P.goku,P.raditz),-22,1.3)),
   line('aftermath','Goku','Let Vegeta go. You got another chance, Raditz. Maybe he’ll do something with his.',cam(mid(P.goku,P.vegeta),-22,1.15)),
   line('vegeta-mercy','Raditz','I know what he used to be to me. I’ll let him go. Come on, brother.',cam(mid(P.raditz,P.vegeta),-22,1.2)),
   line('vegeta-retreat','Vegeta','You’ll regret letting me leave.',cam(mid(P.gohan,P.vegeta),-30,.9)),
   {call:()=>moment('vegeta-liftoff'),camera:cam(P.vegeta,-70,1.05,1),sfx:'takeoff',wait:1.4},   // lifts off after his line
   line(state.piccoloFell?'earth-loss':'piccolo-talk',last[0],last[1],cam(mid(P.gohan,P.raditz),-22,1.3))
  ],()=>{
   state.stage='saiyan-victory';
   g.grantExperience(240);g.notice('BROTHERS ON EARTH COMPLETE');g.save();
  });
 }
 return true;
}
function startBattle(g,stage,message,fighter='goku'){
 state.stage=stage;warp(g.player,field);g.clearCombatEffects();g.selectStoryFighter(fighter);
 ally=null;g.notice(message);g.save();
}
function updateAlly(g,boss,dt){
 const p=g.player;
 if(!ally)ally={x:p.x-17,y:p.y+9,faceAngle:0,attack:null,stride:0,distance:0,attackCount:0,cooldown:.45};
 ally.cooldown=Math.max(0,ally.cooldown-dt);
 if(ally.attack){
  const attack=ally.attack;
  attack.time+=dt;
  if(!attack.hit&&attack.time>=attack.windup){
   attack.hit=true;
   const multiplier=attack.kaioken?1.2:1;
   if(boss?.hp>0&&attack.ranged&&near(ally,boss,115))g.raditzVolley(ally,boss,multiplier);
   else if(boss?.hp>0&&near(ally,boss,support.reach+3))g.allyStrike(boss,boss.max*.045*multiplier);
  }
  if(attack.time>=attack.windup+support.recovery){ally.attack=null;ally.cooldown=support.cooldown}
  return;
 }
 const engaged=boss?.hp>0&&near(p,boss,105);
 const side=boss&&p.x<=boss.x?1:-1;
 const goal=engaged?{x:boss.x+side*16,y:boss.y+12}:{x:p.x-18,y:p.y+9};
 const dx=goal.x-ally.x,dy=goal.y-ally.y,d=Math.hypot(dx,dy);
 ally.stride=0;
 if(engaged&&near(ally,boss,95)&&ally.cooldown===0){
  ally.faceAngle=Math.atan2(boss.y-ally.y,boss.x-ally.x);
  const ranged=!near(ally,boss,support.reach);
  ally.attackCount++;
  const kaioken=root.KiOtherWorld?.kaiokenLearned()&&ally.attackCount%3===1;
  ally.attack={time:0,windup:ranged?.34:support.windup,hit:false,ranged,kaioken};
  if(kaioken)g.notice('RADITZ · KAIO-KEN!');
  return;
 }
 if(d>3){
  const x=ally.x,y=ally.y,step=Math.min(d,76*dt);
  g.moveAlly(ally,dx/d*step,dy/d*step);
  const travel=Math.hypot(ally.x-x,ally.y-y);
  ally.distance+=travel;
  ally.stride=travel>0?.8:0;
  ally.faceAngle=Math.atan2(dy,dx);
 }
}
function update(dt){
 const g=game();
 if(!g.isPlaying())return;
 if(scene)return;
 if(state.stage==='seeds'){
  if(!near(g.player,field,175))return;
  for(const plant of saibamen){
   if(state.seedsCleared.includes(plant.id))continue;
   g.spawnEnemy({...plant,kind:'thug',variant:'saiyan-saibaman',level:3,hpScale:.62,radius:55,saiyanArrival:true});
  }
  return;
 }
 const boss=state.stage==='fight'?nappa:state.stage==='duel'?vegeta:state.stage==='ape'?greatApe:null;
 if(!boss){ally=null;return}
 const live=g.enemies().find(e=>e.id===boss.id);
 if(live&&(live.engaged||near(g.player,live,190))){updateAlly(g,live,dt);return}
 if(!near(g.player,boss,190)){ally=null;return}
 if(boss===greatApe){
  g.spawnEnemy({...boss,level:8,kind:'brute',variant:'saiyan-great-ape',boss:true,bossName:'Great Ape Vegeta',
    hpScale:.88,powerScale:1.37,attackReach:45,attackArc:1.35,attackWindup:.68,commitWindup:true,radius:105,saiyanArrival:true});
  return;
 }
 const prince=boss===vegeta;
 g.spawnEnemy({...boss,level:prince?7:5,kind:prince?'raditz':'brute',
  variant:prince?'saiyan-vegeta':'saiyan-nappa',boss:true,bossName:prince?'Vegeta':'Nappa',
  hpScale:prince?.60:.69,powerScale:prince?1.24:1.22,projectilePowerScale:1.27,
  commitWindup:true,radius:84,saiyanArrival:true});
}
function onDefeat(e){
 if(state.stage==='seeds'&&saibamen.some(plant=>plant.id===e.id)){
  if(!state.seedsCleared.includes(e.id))state.seedsCleared.push(e.id);
  if(state.seedsCleared.length===saibamen.length){
   state.stage='nappa-ready';
   game().notice('SAIBAMEN DEFEATED · REGROUP WITH PICCOLO');
   game().clearCombatEffects();
  }
  game().save();
  return;
 }
 if(state.stage==='fight'&&e.id===nappa.id){
  state.stage='report';game().notice('NAPPA DEFEATED · REGROUP');
 }else if(state.stage==='duel'&&e.id===vegeta.id){
  state.stage='ape-ready';game().notice('VEGETA RETREATS · REGROUP AT THE RIDGE');
 }else if(state.stage==='ape'&&e.id===greatApe.id){
  state.stage='ape-finish';game().notice('THE GREAT APE STUMBLES · FIND YAJIROBE');
 }else return;
 ally=null;game().clearCombatEffects();game().save();
}
const BOSS_CELL_W=128,BOSS_CELL_H=192,BOSS_FOOT=180;
const poseRows={idle:0,stepA:1,stepB:2,hurt:3,windup:4,strike:5,charge:6,ko:7};
function bossCel(c,image,pose,dir,x,y,height){
 if(!image?.naturalWidth)return false;
 const k=height/148;
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(image,dir*BOSS_CELL_W,poseRows[pose]*BOSS_CELL_H,BOSS_CELL_W,BOSS_CELL_H,
  x-BOSS_CELL_W*k/2,y-BOSS_FOOT*k,BOSS_CELL_W*k,BOSS_CELL_H*k);
 c.restore();
 return true;
}
function saibamanCel(c,image,dir,frame,x,y,height){
 if(!image?.naturalWidth)return false;
 const scale=height/146;
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*128,dir*192,128,192,x-64*scale,y-180*scale,128*scale,192*scale);
 c.restore();
 return true;
}
const apeClips={idle:[0,4],walk:[1,6],roar:[2,4],swipe:[3,6],'tail-cut':[4,6],hurt:[5,2]};
function apeCel(c,image,clip,dir,frame,x,y,height){
 if(!image?.naturalWidth)return false;
 const [row,count]=apeClips[clip];
 const scale=height/247;
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(image,(frame%count)*256,(row*4+dir)*320,256,320,x-128*scale,y-310*scale,256*scale,320*scale);
 c.restore();
 return true;
}
let apeStep=-1;
function drawApe(c,e){
 const dx=e.attack?.x??e.fx??0,dy=e.attack?.y??e.fy??0;
 const dir=Math.abs(dx)>Math.abs(dy)?dx<0?2:3:dy<0?1:0;
 const attack=e.attack;
 const clip=e.koTime||e.hurt?'hurt':attack?'swipe':e.walking?'walk':'idle';
 const frame=attack?Math.floor(attack.time*8):e.walking?Math.floor((e.gait||0)*.7):Math.floor(performance.now()/240);
 // footfalls (walk frames 0 and 3) shake the ground
 const step=clip==='walk'?frame%6:-1;
 if(step!==apeStep&&(step===0||step===3))game()?.shake?.(.09);
 apeStep=step;
 c.save();
 if(e.koTime)c.globalAlpha*=Math.min(1,e.koTime/.29);
 const painted=apeCel(c,sprites().ape,clip,dir,frame,e.x,e.y,APE_H);
 c.restore();
 return painted;
}
function drawEnemy(c,e){
 if(e.variant==='saiyan-great-ape')return drawApe(c,e);
 if(e.variant==='saiyan-saibaman'){
  const dx=e.attack?.x??e.fx??0,dy=e.attack?.y??e.fy??0;
  const dir=Math.abs(dx)>Math.abs(dy)?dx<0?2:3:dy<0?1:0;
  const strike=e.attack&&e.attack.time>=e.attack.windup&&e.attack.time<e.attack.windup+.18;
  const frame=strike?3:e.walking&&!e.attack?1+Math.floor((e.gait||0)*.32)%2:0;
  c.save();
  if(e.koTime)c.globalAlpha*=Math.min(1,e.koTime/.29);
  c.translate(e.x,e.y);
  if(e.koTime)c.rotate((dir===2?-1:1)*Math.PI/2*(1-e.koTime/.29));
  else if(e.hurt)c.rotate((dir===2?-1:1)*.15);
  const drawn=saibamanCel(c,sprites().saibaman,dir,frame,0,0,24);
  c.restore();
  return drawn;
 }
 const prince=e.variant==='saiyan-vegeta';
 if(!prince&&e.variant!=='saiyan-nappa')return false;
 const angle=Math.atan2(e.attack?.y??e.fy??0,e.attack?.x??e.fx??0);
 if(root.KiEncounterSprites?.draw(c,e,angle,performance.now()/1000))return true;
 const a=sprites(),image=prince?a.vegeta:a.nappa,height=prince?43:51;
 const attack=e.attack,fx=attack?.x??e.fx??0,fy=attack?.y??e.fy??0;
 const dir=Math.abs(fx)>Math.abs(fy)?fx<0?2:3:fy<0?1:0;
 let pose='idle';
 if(e.koTime)pose=e.koTime>.22?'hurt':'ko';
 else if(e.hurt)pose='hurt';
 else if(attack){
  const impact=attack.windup+(attack.lunge?.22:0);
  pose=attack.time<impact?(attack.ranged?'charge':'windup'):attack.time<impact+.15?'strike':'idle';
 }else if(e.walking){
  const phase=(e.gait||0)/(Math.PI*2);
  pose=Math.floor(phase*2)%2?'stepB':'stepA';
 }
 c.save();
 if(e.koTime)c.globalAlpha*=Math.min(1,e.koTime/.29);
 const painted=bossCel(c,image,pose,dir,e.x,e.y,height);
 c.restore();
 return painted;
}
function ownsPiccolo(){return state.piccoloFell||(atRally()&&state.stage!=='aftermath')}
function objects(){
 if(root.KiOtherWorld?.active)return [];
 if(scene)return stageObjects();
 if(ally&&['fight','duel','ape'].includes(state.stage))return [{...ally,storyDraw:c=>{
  if(ally.attack?.kaioken)game().drawRaditzKaioken(ally);
  return root.KiStory?.drawRaditzCompanion(c,ally);
 }}];
 if(atRally()){
  const cast=state.stage==='ape-finish'?'yajirobe':
   ['report','aftermath','ape-ready'].includes(state.stage)?'raditz':state.piccoloFell?'gohan':'piccolo';
  if(cast===game()?.activeFighter)return [];
  // stand one body width beside the arrival point so the active fighter never overlaps this NPC
  const at={x:rally.x+26,y:rally.y};
  return [{...at,actor:cast,conversation:true,storyDraw:c=>{
   if(cast==='yajirobe')drawYajirobe(c,at.x,at.y,0,34);
   else{
    const p=game().player,dir=root.KiCast?.dirTo(at.x,at.y,p.x,p.y);
    root.KiCast?.draw(c,cast,at.x,at.y,{dir});
   }
   c.save();c.translate(at.x,at.y-40);c.rotate(Math.PI/4);
   c.fillStyle='#ffe299';c.strokeStyle='#3c2920';c.lineWidth=1.5;
   c.fillRect(-3,-3,6,6);c.strokeRect(-3,-3,6,6);c.restore();
  }}];
 }
 return [];
}
function drawYajirobe(c,x,y,angle,height){
 const img=sprites().yajirobe;if(!img.naturalWidth)return;
 const width=height*img.naturalWidth/img.naturalHeight;
 c.save();c.translate(x,y);c.rotate(angle);c.imageSmoothingEnabled=true;
 c.drawImage(img,-width/2,-height,width,height);c.restore();
}
function cutscene(){return scene?.m||null}
// ------------------------------------------------------------------ effect art (canvas, no sprites)
const TAU=Math.PI*2,clamp01=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,k)=>a+(b-a)*k;
const easeIO=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,easeIn=k=>k*k;
const hash=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const PAL={
 vegeta:{hot:'#ffe6ff',mid:'#f08cff',edge:'#9b45ff'},
 nappa:{hot:'#fff3c2',mid:'#ffb347',edge:'#ff6a1f'},
 raditz:{hot:'#fff6d0',mid:'#ffd86a',edge:'#ff9b2e'}
};
// a beam body from a to b: the width wanders with two unrelated waves, so the edge moves without repeating a motif
function ribbon(c,ax,ay,bx,by,w0,w1,t,seed){
 const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,n=Math.max(4,Math.ceil(len/3));
 const top=[],bot=[];
 for(let i=0;i<=n;i++){
  const u=i/n,s=u*len,wob=1+.17*Math.sin(s*.37+t*29+seed)+.09*Math.sin(s*.93-t*43+seed*2.1);
  const w=lerp(w0,w1,u)*wob/2,x=ax+dx*u,y=ay+dy*u;
  top.push(x+nx*w,y+ny*w);bot.push(x-nx*w,y-ny*w);
 }
 c.beginPath();c.moveTo(top[0],top[1]);
 for(let i=2;i<top.length;i+=2)c.lineTo(top[i],top[i+1]);
 for(let i=bot.length-2;i>=0;i-=2)c.lineTo(bot[i],bot[i+1]);
 c.closePath();c.fill();
}
function glow(c,x,y,r,stops){
 const g=c.createRadialGradient(x,y,0,x,y,Math.max(.1,r));
 for(const [k,col] of stops)g.addColorStop(k,col);
 c.fillStyle=g;c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);c.fill();
}
// soft smoke puffs that rise, spread and thin out; the top-left of each puff catches the light
function smoke(c,x,y,age,R,seed=0){
 for(let i=0;i<9;i++){
  const a=(age-i*.05)/1.5;if(a<=0||a>=1)continue;
  const px=x+(hash(i+seed)-.5)*R*1.4+a*(hash(i+seed+5)-.5)*14,py=y-a*(12+hash(i+seed+2)*12)+R*.25,r=2.5+a*(7+R*.28)*(.7+.5*hash(i+seed+7));
  c.globalAlpha=.42*(1-a)*(1-a*.3);
  glow(c,px,py,r,[[0,'#7d7277'],[.65,'#6a6065'],[1,'rgba(90,80,85,0)']]);
  glow(c,px-r*.28,py-r*.3,r*.55,[[0,'rgba(200,190,192,.55)'],[1,'rgba(200,190,192,0)']]);
 }
 c.globalAlpha=1;
}
function burst(c,x,y,k,R,pal){
 c.globalCompositeOperation='lighter';
 glow(c,x,y,R*(.45+.9*k),[[0,'#ffffff'],[.35,pal.hot],[.7,pal.mid+'aa'],[1,pal.edge+'00']]);
 c.globalAlpha=1-k;
 c.strokeStyle=pal.hot;c.lineWidth=Math.max(.5,2.6*(1-k));
 c.beginPath();c.ellipse(x,y+R*.35,R*(.3+1.4*k),R*(.13+.6*k),0,0,TAU);c.stroke();
 c.strokeStyle='#ffffff';c.lineWidth=1.2;
 for(let i=0;i<11;i++){
  const a=hash(i*7)*TAU,d0=R*(.3+1.5*k)*(.6+.4*hash(i)),d1=d0+3+5*(1-k);
  c.beginPath();c.moveTo(x+Math.cos(a)*d0,y+Math.sin(a)*d0*.8);c.lineTo(x+Math.cos(a)*d1,y+Math.sin(a)*d1*.8);c.stroke();
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
// Ki blast, t seconds after the charge starts: charge orb at the hand, muzzle flash on release,
// a white-hot core inside layered plasma with a travelling tip, then impact burst and smoke.
// Returns the impact time.
const blastImpact=(from,to,o={})=>(o.charge??.2)+Math.hypot(to.x-from.x,to.y-from.y)/(o.speed||240);
function kiBlast(c,from,to,t,pal,o={}){
 const W=o.width||4,R=o.impact||15,CHARGE=o.charge??.2,ti=blastImpact(from,to,o);
 if(t<0)return ti;
 c.save();c.globalCompositeOperation='lighter';
 if(t<CHARGE+.12){                                      // charge orb grows between the fingers, then flashes
  const k=clamp01(t/CHARGE),fl=t>CHARGE?1-(t-CHARGE)/.12:0,r=W*(.4+.8*k)*(1+.12*Math.sin(t*60))+W*3*fl;
  glow(c,from.x,from.y,r*2,[[0,'#ffffff'],[.3,pal.hot],[.65,pal.mid+'88'],[1,pal.edge+'00']]);
  if(fl>0){
   c.strokeStyle='#ffffff';c.lineWidth=1;c.globalAlpha=fl;
   for(let i=0;i<6;i++){const a=hash(i+3)*TAU+t*3,l=W*(2+3*hash(i+11));c.beginPath();c.moveTo(from.x,from.y);c.lineTo(from.x+Math.cos(a)*l,from.y+Math.sin(a)*l);c.stroke()}
   c.globalAlpha=1;
  }
 }
 if(t>=CHARGE&&t<ti+.3){                                 // beam with a moving head; the tail retracts after impact
  const head=clamp01((t-CHARGE)/(ti-CHARGE)),tail=clamp01((t-ti)/.3);
  const hx=lerp(from.x,to.x,head),hy=lerp(from.y,to.y,head),tx=lerp(from.x,to.x,tail),ty=lerp(from.y,to.y,tail);
  const fade=1-tail;
  c.globalAlpha=.35*fade;c.fillStyle=pal.edge;ribbon(c,tx,ty,hx,hy,W*1.4,W*2.5,t,1);
  c.globalAlpha=.75*fade;c.fillStyle=pal.mid;ribbon(c,tx,ty,hx,hy,W*.9,W*1.6,t,4);
  c.globalAlpha=.95*fade;c.fillStyle=pal.hot;ribbon(c,tx,ty,hx,hy,W*.55,W*1.0,t,7);
  c.globalAlpha=fade;c.fillStyle='#ffffff';ribbon(c,tx,ty,hx,hy,W*.22,W*.42,t*.5,9);
  c.globalAlpha=1;
  if(t<ti)glow(c,hx,hy,W*2.2*(1+.1*Math.sin(t*70)),[[0,'#ffffff'],[.35,pal.hot],[.7,pal.mid+'99'],[1,pal.edge+'00']]);
 }
 c.restore();
 if(t>=ti&&t<ti+.45){c.save();burst(c,to.x,to.y,(t-ti)/.45,R,pal);c.restore()}
 if(t>=ti+.05){c.save();smoke(c,to.x,to.y,t-ti-.05,R,o.seed||0);c.restore()}
 return ti;
}
// The Spirit Bomb: halo, layered plasma body lit from the top left, turning plasma bands,
// a white-hot core and energy streaming in from every side while it gathers.
function spiritBomb(c,x,y,r,t,gather=0,alpha=1){
 c.save();c.globalCompositeOperation='lighter';
 if(gather>0){
  c.lineCap='round';
  for(let i=0;i<60;i++){
   const ph=(t*.5+hash(i))%1,a=hash(i*3+1)*TAU,far=r*2+80+hash(i+9)*70,d=lerp(far,r*.95,easeIn(ph));
   const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.85,len=3+ph*9;
   c.globalAlpha=gather*alpha*Math.min(1,ph*3)*.9;
   c.strokeStyle=i%4?'#bff1ff':'#ffffff';c.lineWidth=i%5?1:1.6;
   c.beginPath();c.moveTo(px,py);c.lineTo(px-Math.cos(a)*len,py-Math.sin(a)*len*.85);c.stroke();
  }
 }
 c.globalAlpha=alpha;
 glow(c,x,y,r*2.1,[[0,'rgba(170,235,255,.55)'],[.5,'rgba(110,200,255,.22)'],[1,'rgba(80,170,255,0)']]);
 c.globalCompositeOperation='source-over';
 const body=c.createRadialGradient(x-r*.28,y-r*.32,r*.05,x,y,r);
 body.addColorStop(0,'#ffffff');body.addColorStop(.3,'#ecfbff');body.addColorStop(.62,'#8fdcff');body.addColorStop(.9,'#3d9fef');body.addColorStop(1,'rgba(50,140,235,0)');
 c.fillStyle=body;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
 c.globalCompositeOperation='lighter';
 c.lineWidth=Math.max(1,r*.07);
 for(let k=0;k<4;k++){
  const rot=t*(.6+.35*k)*(k%2?-1:1)+k*1.7,a0=t*(1.1+k*.4);
  c.strokeStyle=`rgba(255,255,255,${.28-k*.04})`;
  c.beginPath();c.ellipse(x,y,r*(.9-.1*k),r*(.3+.13*k),rot,a0,a0+Math.PI*1.15);c.stroke();
 }
 c.strokeStyle='rgba(220,250,255,.75)';c.lineWidth=1.4;
 c.beginPath();c.arc(x,y,r*(.97+.025*Math.sin(t*9)),0,TAU);c.stroke();
 glow(c,x,y,r*.55,[[0,'#ffffff'],[.6,'rgba(255,255,255,.6)'],[1,'rgba(255,255,255,0)']]);
 c.restore();
}
function shockwave(c,x,y,k,R){
 if(k<=0||k>=1)return;
 c.save();
 c.globalAlpha=.45*(1-k);c.fillStyle='#b08b62';
 c.beginPath();c.ellipse(x,y,R*(.25+k),R*(.25+k)*.42,0,0,TAU);c.fill();
 c.globalCompositeOperation='lighter';
 c.globalAlpha=1-k;c.strokeStyle='#ffffff';c.lineWidth=6*(1-k)+.5;
 c.beginPath();c.ellipse(x,y,R*(.2+k),R*(.2+k)*.42,0,0,TAU);c.stroke();
 c.strokeStyle='#8fdcff';c.lineWidth=3*(1-k)+.5;
 c.beginPath();c.ellipse(x,y,R*(.1+k*.8),R*(.1+k*.8)*.42,0,0,TAU);c.stroke();
 c.restore();
}
function powerBall(c,x,y,r,t){
 c.save();c.globalCompositeOperation='lighter';
 glow(c,x,y,r*3.2,[[0,'rgba(255,250,225,.7)'],[.4,'rgba(255,235,180,.25)'],[1,'rgba(255,220,150,0)']]);
 c.globalCompositeOperation='source-over';
 const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);
 g.addColorStop(0,'#ffffff');g.addColorStop(.7,'#fff6d6');g.addColorStop(1,'#ffe2a4');
 c.fillStyle=g;c.beginPath();c.arc(x,y,r*(1+.03*Math.sin(t*6)),0,TAU);c.fill();
 c.restore();
}
function shadow(c,x,y,w,lift=0){
 const k=Math.max(.35,1-lift/60);
 c.fillStyle='rgba(20,30,20,.28)';c.beginPath();c.ellipse(x,y+1,w*k,w*.34*k,0,0,TAU);c.fill();
}
function scorch(c,x,y){c.fillStyle='rgba(40,28,24,.35)';c.beginPath();c.ellipse(x,y,13,4.5,0,0,TAU);c.fill()}
// ------------------------------------------------------------------ staged cast
const APE_H=118,VEGETA_H=43,NAPPA_H=51;     // ape body ~126 px drawn: ~3.1x Goku (KiCast hero height 41)
const handOffset=(h,dir)=>({x:(dir===2?-52:52)*h/148,y:-73*h/148});
function stageObjects(){
 const s=scene,el=now()-s.t0,pr=(a,b)=>clamp01((el-a)/(b-a)),a=sprites(),list=[],fx=[];
 const t=now(),m=s.m||'',talk=n=>s.who===n;
 // id/h tag each body for framing checks (tests read them; drawing ignores them)
 const cast=(id,p,o={})=>list.push({x:p.x,y:p.y,id,h:root.KiCast?.height(id)||41,storyDraw:c=>root.KiCast?.draw(c,id,p.x,p.y,{talk:talk(o.name||id[0].toUpperCase()+id.slice(1)),t,...o})});
 const boss=(img,pose,dir,p,h,o={})=>list.push({x:p.x,y:p.y,id:img===a.nappa?'nappa':'vegeta',h,lift:o.lift||0,storyDraw:c=>{
  c.save();if(o.alpha!=null)c.globalAlpha*=o.alpha;
  shadow(c,p.x,p.y,h*.22,o.lift||0);
  bossCel(c,img,pose,dir,p.x,p.y-(o.lift||0),h);
  if(o.flash>0){c.globalCompositeOperation='lighter';c.globalAlpha*=o.flash;bossCel(c,img,pose,dir,p.x,p.y-(o.lift||0),h)}
  c.restore();
 }});
 const ape=(clip,dir,frame,p,h,alpha=1)=>list.push({x:p.x,y:p.y,id:'ape',h,storyDraw:c=>{
  c.save();c.globalAlpha*=alpha;shadow(c,p.x,p.y,h*.3);apeCel(c,a.ape,clip,dir,frame,p.x,p.y,h);c.restore();
 }});
 const effect=fn=>fx.push(fn);
 if(s.id==='arrival'){
  const P=POS.arrival,land=m==='saiyans-land'?pr(0,1.1):1,lift=110*(1-easeIO(land));
  cast('piccolo',P.piccolo,{dir:'right'});cast('gohan',P.gohan,{dir:'right'});
  boss(a.nappa,'idle',2,P.nappa,NAPPA_H,{lift});boss(a.vegeta,'idle',2,P.vegeta,VEGETA_H,{lift});
  if(m==='saiyans-land'&&el>1.05)effect(c=>{for(const p of [P.nappa,P.vegeta])shockwave(c,p.x,p.y,(el-1.05)/.6,26)});
  if(m==='saibamen-rise')P.seeds.forEach((p,i)=>{
   const rise=pr(.18+i*.16,.72+i*.16);
   list.push({x:p.x,y:p.y,storyDraw:c=>{
    c.save();c.globalAlpha*=rise;saibamanCel(c,a.saibaman,2,rise<.9?1:0,p.x,p.y+10*(1-rise),24);c.restore();
    c.fillStyle='#8a6a4a';
    for(let j=0;j<5;j++)if(rise<1)c.fillRect(p.x+(j-2)*rise*5,p.y-9*Math.sin(Math.PI*rise)-j%3,1.6,1.6);
   }});
  });
 }else if(s.id==='shield'){
  const P=POS.shield,fallen=['piccolo-fall','brothers-return'].includes(m);
  const blast=m==='piccolo-shield-blast',dash=blast?pr(.05,.35):fallen?1:0;
  const pic={x:lerp(P.piccolo0.x,P.piccolo.x,dash),y:lerp(P.piccolo0.y,P.piccolo.y,dash)};
  const nPose=blast?(el<.5?'charge':el<1.1?'strike':'idle'):'idle';
  boss(a.nappa,nPose,2,P.nappa,NAPPA_H);
  const hit=blast&&el>.7&&el<1.05;
  cast('piccolo',pic,{dir:'right',walk:blast&&dash>0&&dash<1,fall:m==='piccolo-fall'?Math.min(.85,el*2.3):fallen?.85:0,flash:hit?.6:0});
  cast('gohan',P.gohan,{dir:m==='brothers-return'?'left':'right',cry:m==='piccolo-fall'});
  if(blast){
   const h=handOffset(NAPPA_H,2),from={x:P.nappa.x+h.x,y:P.nappa.y+h.y};
   effect(c=>kiBlast(c,from,{x:P.piccolo.x+4,y:P.piccolo.y-20},el-.1,PAL.nappa,{speed:130,impact:16,seed:2}));
  }
  if(m==='brothers-return'){
   const d=easeIO(pr(0,1.1)),lift=120*(1-d);
   cast('goku',P.goku,{dir:'right',lift,fly:lift>2});cast('raditz',P.raditz,{dir:'right',lift});
   if(el>1.1)effect(c=>{shockwave(c,P.goku.x,P.goku.y,(el-1.1)/.5,20);shockwave(c,P.raditz.x,P.raditz.y,(el-1.1)/.5,20)});
  }
 }else if(s.id==='fate'){
  const P=POS.fate,blast=m==='nappa-blast',start=.7;
  cast('goku',P.goku,{dir:'right'});cast('raditz',P.raditz,{dir:'right',lean:.08});
  const h=handOffset(VEGETA_H,2),from={x:P.vegeta.x+h.x,y:P.vegeta.y+h.y},to={x:P.nappa.x,y:P.nappa.y-22};
  const ti=start+blastImpact(from,to,{speed:110});
  const gone=m==='vegeta-standoff'||blast&&el>ti+.12;
  boss(a.vegeta,blast&&el>.2&&el<start+.2?'charge':blast&&el<ti+.6?'strike':'idle',2,P.vegeta,VEGETA_H);
  if(!gone)boss(a.nappa,'hurt',3,P.nappa,NAPPA_H,{flash:blast&&el>ti-.05?1:0});
  else list.push({x:P.nappa.x,y:P.nappa.y-1,storyDraw:c=>scorch(c,P.nappa.x,P.nappa.y)});
  if(blast)effect(c=>kiBlast(c,from,to,el-start,PAL.vegeta,{speed:110,width:4.5,impact:20,seed:5}));
 }else if(s.id==='ape'){
  const P=POS.ape,V=P.vegeta;
  cast('goku',P.goku,{dir:'right',lean:.1});cast('raditz',P.raditz,{dir:'right',lean:.09});
  const ballAt=m==='vegeta-power-ball'?pr(.2,1.5):1,bx=lerp(V.x-10,V.x+44,easeIO(ballAt)),by=lerp(V.y-32,V.y-108,easeIO(ballAt));
  effect(c=>powerBall(c,bx,by,3+7*ballAt,t));
  if(m==='vegeta-power-ball')boss(a.vegeta,'charge',2,V,VEGETA_H);
  else if(m==='vegeta-ape-rise'){
   const grow=easeIO(pr(.4,1.9));
   if(el<.6)boss(a.vegeta,'charge',2,V,VEGETA_H,{alpha:1-pr(.4,.6),flash:.5+.5*Math.sin(el*30)});
   if(el>.4)ape(el<2.6?'roar':'idle',2,el<2.6?Math.min(3,Math.floor((el-.4)*3)):Math.floor(el*4),V,lerp(VEGETA_H,APE_H,grow),pr(.4,.6));
  }else{
   const step=pr(0,1.4),p={x:V.x-14*step,y:V.y+4*step};
   ape(step<1?'walk':'idle',2,Math.floor(el*5),p,APE_H);
  }
 }else if(s.id==='finale'){
  const P=POS.finale,A=P.ape;
  cast('goku',P.goku,{dir:'right',fall:.8});cast('krillin',P.krillin,{dir:'right'});
  // Raditz: dash in for the diversion, then flank right for the Spirit Bomb
  let rad=P.raditz0;
  if(m==='ape-diversion'){const d=pr(.1,.65);rad={x:lerp(P.raditz0.x,P.raditz.x,d),y:lerp(P.raditz0.y,P.raditz.y,d)}}
  else if(m==='ape-tail-cut'||m==='spirit-handoff')rad=P.raditz;
  else{const d=m==='spirit-rebound'?pr(.06,.6):1;rad={x:lerp(P.raditz.x,P.raditzFlank.x,d),y:lerp(P.raditz.y,P.raditzFlank.y,d)}}
  const flankWalk=m==='spirit-rebound'&&el>.06&&el<.6||m==='ape-diversion'&&el>.1&&el<.65;
  cast('raditz',rad,{dir:['ape-diversion','ape-tail-cut','spirit-handoff'].includes(m)||m==='spirit-rebound'&&el<.06?'right':'left',walk:flankWalk&&m!=='ape-diversion',fly:m==='ape-diversion'&&el>.1&&el<.65});
  if(m==='ape-diversion'){
   ape('idle',2,Math.floor(el*4),A,APE_H);
   effect(c=>kiBlast(c,{x:rad.x+9,y:rad.y-22},{x:A.x-14,y:A.y-104},el-.7,PAL.raditz,{speed:300,width:3,impact:12,seed:8}));
  }else if(m==='ape-tail-cut'){
   const revert=pr(1,1.7);
   if(revert<1)ape('tail-cut',2,Math.min(5,Math.floor(el*7)),A,lerp(APE_H,VEGETA_H,easeIO(revert)),1-revert);
   if(revert>0)boss(a.vegeta,'hurt',2,A,VEGETA_H,{alpha:revert});
   const rush=pr(.08,.6),y={x:lerp(P.yajirobe0.x,P.yajirobe.x,rush),y:P.yajirobe.y-30*Math.sin(Math.PI*Math.min(1,rush*1.15))};
   list.push({x:y.x,y:P.yajirobe.y,storyDraw:c=>{shadow(c,y.x,P.yajirobe.y,7);drawYajirobe(c,y.x,y.y,-.2*(1-rush),34)}});
   if(el>.5&&el<.9)effect(c=>{
    const k=(el-.5)/.4;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-k;
    c.strokeStyle='#fff6c8';c.lineWidth=3*(1-k)+.6;c.beginPath();c.arc(A.x+48,A.y-46,22,Math.PI*(.7+.2*k),Math.PI*(1.15+.45*k));c.stroke();c.restore();
   });
  }else{
   list.push({x:P.yajirobe.x,y:P.yajirobe.y,storyDraw:c=>{shadow(c,P.yajirobe.x,P.yajirobe.y,7);drawYajirobe(c,P.yajirobe.x,P.yajirobe.y,0,34)}});
  }
  const K={x:P.krillin.x,y:P.krillin.y-66},G={x:P.gohan.x+26,y:P.gohan.y-46},D=P.dodge,R=34;
  // Vegeta after the tail: faces Raditz when he calls, dodges the throw, takes the rebound
  if(['spirit-handoff','spirit-rebound'].includes(m)||m==='spirit-throw'&&el<.85)
   boss(a.vegeta,'idle',m==='spirit-handoff'||m==='spirit-rebound'&&el<.3?2:3,A,VEGETA_H);
  else if(m==='spirit-throw'||m==='spirit-return'){
   const d=m==='spirit-throw'?easeIO(pr(.85,1.15)):1;
   boss(a.vegeta,'idle',2,{x:lerp(A.x,D.x,d),y:lerp(A.y,D.y,d)},VEGETA_H,{lift:18*d});
  }else if(m==='spirit-impact')
   boss(a.vegeta,el<1.55?'idle':el<1.9?'hurt':'ko',2,D,VEGETA_H,{lift:el<1.55?18:18*(1-pr(1.55,1.9)),flash:el>1.5&&el<1.9?1:0});
  cast('gohan',P.gohan,{dir:'right',pose:m==='spirit-return'||m==='spirit-impact'&&el<.5?'punch':undefined,talk:talk('Gohan')});
  if(m==='spirit-handoff'){const g=easeIO(pr(0,2.8));effect(c=>spiritBomb(c,K.x,K.y,4+(R-4)*g,t,1))}
  else if(m==='spirit-rebound')effect(c=>spiritBomb(c,K.x,K.y,R,t,1));
  else if(m==='spirit-throw'){
   const k1=easeIO(pr(.2,1.15)),k2=easeIO(pr(1.15,1.6)),V={x:A.x,y:A.y-30};
   const x=k2>0?lerp(V.x,G.x,k2):lerp(K.x,V.x,k1),y=k2>0?lerp(V.y,G.y,k2):lerp(K.y,V.y,k1);
   effect(c=>spiritBomb(c,x,y,R,t,.25*(1-k1)));
  }else if(m==='spirit-return')effect(c=>spiritBomb(c,G.x+Math.sin(el*30)*1.2,G.y,R,t,0));
  else if(m==='spirit-impact'){
   const up=easeIO(pr(0,.7)),down=easeIn(pr(.7,1.55)),top={x:D.x-6,y:D.y-120},hit={x:D.x,y:D.y-18-R*.4};
   const x=down>0?lerp(top.x,hit.x,down):lerp(G.x,top.x,up),y=down>0?lerp(top.y,hit.y,down):lerp(G.y,top.y,up);
   const collapse=pr(1.55,1.9);
   effect(c=>{
    if(collapse<1)spiritBomb(c,x,y,R*(1+.35*collapse),t,0,1-collapse);
    if(el>1.55){
     shockwave(c,D.x,D.y,(el-1.55)/.9,90);shockwave(c,D.x,D.y,(el-1.75)/.9,60);
     c.save();burst(c,D.x,D.y-16,clamp01((el-1.55)/.6),34,{hot:'#ecfbff',mid:'#8fdcff',edge:'#3d9fef'});c.restore();
     c.save();smoke(c,D.x,D.y-10,el-1.65,30,3);c.restore();
    }
   });
  }
 }else if(s.id==='after'){
  const P=POS.after;
  cast('goku',P.goku,{dir:'right'});cast('raditz',P.raditz,{dir:'right',lean:m==='vegeta-mercy'?0:.04});
  cast('gohan',P.gohan,{dir:'right'});
  if(m==='piccolo-talk')cast('piccolo',{x:P.piccolo.x-16,y:P.piccolo.y-4},{dir:'right'});
  if(m==='vegeta-retreat')boss(a.vegeta,'idle',2,P.vegeta,VEGETA_H);   // faces the brothers, on screen for his whole line
  else if(m==='vegeta-liftoff'){
   const k=pr(0,1.4);
   boss(a.vegeta,'idle',1,{x:P.vegeta.x+40*k,y:P.vegeta.y},VEGETA_H*(1-k*.3),{lift:90*easeIn(k),alpha:1-k*.9});
  }else if(!['earth-loss','piccolo-talk'].includes(m))boss(a.vegeta,'hurt',2,P.vegeta,VEGETA_H);
 }
 // effects draw after (in front of) the staged cast
 const maxY=Math.max(C.y+30,...list.map(o=>o.y));
 if(fx.length)list.push({x:C.x,y:maxY+.5,storyDraw:c=>{for(const f of fx){c.save();f(c);c.restore()}}});
 return list;
}
function staging(){return !!scene&&!!root.KiCutscene?.active()}
function ridgeCheckpoint(p){
 if(!p||!near(p,rally,125)||root.KiStory?.solid(p.x,p.y))return null;
 return {x:p.x,y:p.y};
}
function save(){
 return {...state,position:active()?ridgeCheckpoint(game()?.player):null};
}
function load(data){
 state=fresh();ally=null;scene=null;
 const stage=data?.stage==='complete'?'report':data?.stage;
 if(!['seeds','nappa-ready','fight','report','duel','ape-ready','ape','ape-finish','aftermath','saiyan-victory'].includes(stage)||root.KiStory?.stage!=='victory')return;
 state.stage=stage;
 state.piccoloFell=data.piccoloFell===true;
 state.seedsCleared=saibamen.map(plant=>plant.id).filter(id=>Array.isArray(data.seedsCleared)&&data.seedsCleared.includes(id));
 state.position=ridgeCheckpoint(data.position);
}
function resume(){
 if(!active())return;
 const g=game();
 const inFight=['seeds','fight','duel','ape'].includes(state.stage);
 warp(g.player,state.position||(inFight?field:rally));
 g.selectStoryFighter(['seeds','nappa-ready'].includes(state.stage)||(state.stage==='report'&&!state.piccoloFell)?'gohan':'goku');
}
root.KiSaiyanArrival={title,objectives,clearScenery,active,awaitingArrival:ready,completed,objective,objectiveTarget,nearby,interact,onDefeat,update,drawEnemy,objects,ownsPiccolo,piccoloFell:()=>state.piccoloFell,cutscene,staging,save,load,resume};
})(window);
