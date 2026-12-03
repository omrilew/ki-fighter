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
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
function clearScenery(x,y){
 const at={x,y};
 return near(at,rally,22)||near(at,field,24)||near(at,vegeta,35);
}
const fresh=()=>({stage:'idle',position:null,piccoloFell:false,seedsCleared:[]});
const support={reach:25,windup:.23,recovery:.39,cooldown:2.2};
let ally=null;
let state=fresh(),art,beat=null,beatSpeaker=null,beatStart=0,beatAction=null;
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
 if(completed())return null;
 if(state.stage==='seeds')return saibamen.find(s=>!state.seedsCleared.includes(s.id))||rally;
 const opponent=state.stage==='fight'?nappa:state.stage==='duel'?vegeta:state.stage==='ape'?greatApe:null;
 return opponent?game()?.enemies().find(e=>e.id===opponent.id)||opponent:rally;
}
function warp(p,at){Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,fly:false})}
function atRally(){return ready()||['nappa-ready','report','ape-ready','ape-finish','aftermath'].includes(state.stage)}
function nearby(){
 const p=game()?.player;
 return p&&!root.KiOtherWorld?.active&&atRally()&&near(p,rally,30);
}
function sequence(lines,done){
 const g=game();
 let i=0;
 const show=()=>{
  const [speaker,text,scene=speaker]=lines[i];
  beat=scene;beatSpeaker=speaker;beatStart=performance.now();
  beatAction=g.dialog(speaker,text,[{label:i===lines.length-1?'Continue':'Next',primary:true,run:()=>{
   i++;
   if(i<lines.length){show();return}
   beat=null;beatAction=null;g.closeDialog();done();
  }}]);
 };
 show();
}
function interact(){
 if(!nearby())return false;
 const g=game();
 if(ready()){
  sequence([
   ['Piccolo','Two pods came down beyond the ridge. Stay with me, Gohan. Remember to move when you see an attack coming.'],
   ['Vegeta','Let’s see what this planet is worth. Nappa, plant the seeds.', 'saibamen-rise'],
   ['Piccolo','Those things are alive. Stay light on your feet, Gohan. Don’t let them surround you.', 'saibamen-rise']
  ],()=>startBattle(g,'seeds','THE SAIBAMEN EMERGE','gohan'));
 }else if(state.stage==='nappa-ready'){
  sequence([
   ['Nappa','You beat the seeds. Let’s see how you handle a real Saiyan.', 'piccolo-shield'],
   ['Gohan','Piccolo! You took the whole blast for me.', 'piccolo-fall'],
   ['Goku','Gohan! The wish brought us both back. Raditz, take Nappa’s flank while I keep his attention.'],
   ['Raditz','Just like we practiced on King Kai’s planet. Let’s go, brother.']
  ],()=>{
   state.piccoloFell=true;
   startBattle(g,'fight','BROTHERS ON EARTH · FIGHT NAPPA');
  });
 }else if(state.stage==='report'){
  sequence([
   ['Vegeta','You failed me, Nappa. I have no use for you now.','nappa-fate'],
   ['Raditz','He fought for you his whole life. I know what it feels like to be disposable to you.', 'vegeta-standoff'],
   ['Goku','Gohan, get clear. Raditz, stay with me. We’re taking Vegeta together.', 'vegeta-standoff']
  ],()=>{
   startBattle(g,'duel','BROTHERS ON EARTH · FIGHT VEGETA');
  });
 }else if(state.stage==='ape-ready'){
  sequence([
   ['Vegeta','This planet has no moon? Fine. I’ll make my own.', 'vegeta-power-ball'],
   ['Raditz','Don’t look at it! That light is going to turn him into a Great Ape!', 'vegeta-ape-rise'],
   ['Goku','We can slow him down. Keep him looking at us, Raditz.', 'vegeta-ape-rise']
  ],()=>startBattle(g,'ape','VEGETA TRANSFORMS · SURVIVE THE GREAT APE'));
 }else if(state.stage==='ape-finish'){
  sequence([
   ['Raditz','I’ll keep his eyes on me. Yajirobe, get behind him and cut the tail!', 'ape-diversion'],
   ['Yajirobe','Hey, over here! I’m only doing this once!', 'ape-tail-cut'],
   ['Goku','Krillin, take the energy I gathered. I’m counting on you and Gohan.', 'spirit-handoff'],
   ['Raditz','Vegeta! Over here. Krillin, throw it while he’s looking at me!', 'spirit-rebound'],
   ['Krillin','Gohan, he’s coming your way! Send it back at him!', 'spirit-rebound'],
   ['Gohan','I can do it. Dad, watch!', 'spirit-rebound']
  ],()=>{
   state.stage='aftermath';
   g.notice('VEGETA IS DOWN · SPEAK TO RADITZ');
   g.save();
  });
 }else{
  sequence([
   ['Raditz','Vegeta is beaten. I’ll stay here and help the others. Earth is my home now, too.'],
   ['Goku','Let Vegeta go. You got another chance, Raditz. Maybe he’ll do something with his.'],
   ['Raditz','I know what he used to be to me. I’ll let him go. Come on, brother.', 'vegeta-mercy'],
   ['Vegeta','You’ll regret letting me leave.','vegeta-retreat'],
   state.piccoloFell?['Gohan','Kami vanished when Piccolo died. Earth’s Dragon Balls are gone too. There has to be another way.','earth-loss']:['Piccolo','A lot of people need help. When we’re ready, we need to talk about the Dragon Balls.']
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
 beat=null;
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
function drawApe(c,e){
 const dx=e.attack?.x??e.fx??0,dy=e.attack?.y??e.fy??0;
 const dir=Math.abs(dx)>Math.abs(dy)?dx<0?2:3:dy<0?1:0;
 const attack=e.attack;
 const clip=e.koTime||e.hurt?'hurt':attack?'swipe':e.walking?'walk':'idle';
 const frame=attack?Math.floor(attack.time*8):e.walking?Math.floor((e.gait||0)*.7):Math.floor(performance.now()/240);
 c.save();
 if(e.koTime)c.globalAlpha*=Math.min(1,e.koTime/.29);
 const painted=apeCel(c,sprites().ape,clip,dir,frame,e.x,e.y,74);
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
function cutscene(){return beatAction?.isConnected&&beatAction.closest('dialog')?.open?beat:null}
function paintRidge(c,w,h,t){
 const sky=c.createLinearGradient(0,0,0,h*.65);
 sky.addColorStop(0,'#4d425f');sky.addColorStop(.65,'#bd7e78');sky.addColorStop(1,'#f1b98b');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const glow=c.createRadialGradient(w*.22,h*.39,0,w*.22,h*.39,w*.44);
 glow.addColorStop(0,'#ffca9080');glow.addColorStop(1,'#ffc69000');
 c.fillStyle=glow;c.fillRect(0,0,w,h*.60);
 c.fillStyle='#ffd9bd32';
 for(const [i,x,y] of [[0,.17,.18],[1,.71,.25],[2,.43,.33]]){
  const drift=((t*(1+i*.2))%w+w)%w;
  for(const wrap of [-w,0]){
   const cx=x*w+drift+wrap;
   c.beginPath();c.ellipse(cx,y*h,w*(.14+i*.016),Math.min(5,h*.02),0,0,Math.PI*2);c.fill();
  }
 }
 // Layers have progressively warmer rock faces where they catch the low sun.
 const strata=[
  {base:.57,peaks:[.42,.32,.40,.29,.39,.33,.44,.37,.40],color:'#9c7980'},
  {base:.62,peaks:[.46,.43,.49,.39,.45,.42,.48,.40,.47],color:'#806869'},
  {base:.67,peaks:[.56,.53,.56,.48,.53,.50,.57,.50,.54],color:'#665b5c'}
 ];
 for(const {base,peaks,color} of strata){
  c.fillStyle=color;
  c.beginPath();c.moveTo(0,h*base);
  peaks.forEach((peak,i)=>c.lineTo(i*w/(peaks.length-1),h*peak));
  c.lineTo(w,h*base);c.closePath();c.fill();
 }
 const ground=c.createLinearGradient(0,h*.48,0,h*.90);
 ground.addColorStop(0,'#ba956e');ground.addColorStop(1,'#897050');
 c.fillStyle=ground;c.beginPath();c.moveTo(0,h*.51);
 c.quadraticCurveTo(w*.24,h*.44,w*.5,h*.48);
 c.quadraticCurveTo(w*.78,h*.48,w,h*.43);
 c.lineTo(w,h);c.lineTo(0,h);c.fill();
 for(let i=0;i<26;i++){
  const y=h*(.59+(i*17%41)/100),x=w*(i*37%101)/101;
  c.fillStyle=i%3===0?'#e1bb863f':'#694f442f';
  c.beginPath();c.ellipse(x,y,1.2+(i%4)*.9,.45+(i%3)*.28,0,0,Math.PI*2);c.fill();
 }
}
function paint(c,w,h,speaker){
 paintRidge(c,w,h,performance.now()/1000);
 const a=sprites(),rock=a.ridgeRock;
 if(rock.naturalWidth){
  for(const [x,y,size] of [[.10,.49,23],[.91,.56,28],[.16,.67,17]]){
   const height=size*rock.naturalHeight/rock.naturalWidth;
   c.drawImage(rock,w*x-size/2,h*y-height,size,height);
  }
 }
 if(speaker==='piccolo-shield'||speaker==='piccolo-fall'){
  const age=(performance.now()-beatStart)/1000;
  const shielding=speaker==='piccolo-shield';
  const pose=!shielding?'idle':age<.12?'charge':'strike';
  bossCel(c,a.nappa,pose,3,w*.27,h*.54,Math.min(65,w*.35));
  if(shielding&&age>.12&&age<.52){
   const gradient=c.createLinearGradient(w*.32,0,w*.54,0);
   gradient.addColorStop(0,'#ffdb74');gradient.addColorStop(1,'#fff4cd');
   c.save();c.globalAlpha=1-(age-.12)/.4;c.strokeStyle=gradient;c.lineWidth=3;
   c.beginPath();c.moveTo(w*.32,h*.49);c.lineTo(w*.53,h*.51);c.stroke();c.restore();
  }
  root.KiCast?.draw(c,'piccolo',w*.53,h*.55,{dir:'left',fall:shielding?0:Math.min(.85,age*2.3),flash:shielding?.24:0});
  root.KiCast?.draw(c,'gohan',w*.72,h*.57,{dir:'left'});
 }else if(speaker==='vegeta-standoff'||speaker==='vegeta-mercy'||speaker==='vegeta-retreat'){
  const mercy=speaker!=='vegeta-standoff';
  root.KiCast?.draw(c,'goku',w*.23,h*.55,{dir:'right',talk:beatSpeaker==='Goku'});
  root.KiCast?.draw(c,'raditz',w*.42,h*.56,{dir:'right',talk:beatSpeaker==='Raditz',lean:mercy?0:.08});
  if(speaker!=='vegeta-retreat'){
   bossCel(c,a.vegeta,mercy?'hurt':'idle',2,w*.72,h*.54,Math.min(46,w*.30));
   return;
  }
  const progress=Math.min(1,(performance.now()-beatStart)/1100);
  c.save();c.globalAlpha=1-progress*.85;
  bossCel(c,a.vegeta,'idle',1,w*(.54+.24*progress),h*(.55-.27*progress),Math.min(54,w*.35)*(1-progress*.45));
  c.restore();
 }else if(['vegeta-power-ball','vegeta-ape-rise','ape-diversion','ape-tail-cut','spirit-handoff','spirit-rebound'].includes(speaker)){
  paintVegetaFinale(c,w,h,speaker,a);
 }else if(speaker==='saibamen-rise'){
  const t=(performance.now()-beatStart)/1000;
  bossCel(c,a.nappa,'idle',0,w*.75,h*.50,Math.min(52,w*.24));
  bossCel(c,a.vegeta,'idle',0,w*.84,h*.48,Math.min(43,w*.20));
  root.KiCast?.draw(c,'piccolo',w*.20,h*.54,{dir:'right'});
  root.KiCast?.draw(c,'gohan',w*.32,h*.57,{dir:'right'});
  for(let i=0;i<3;i++){
   const x=w*(.47+i*.08),y=h*(.58+i%2*.035);
   const lift=Math.max(0,Math.min(1,(t-.18-i*.16)/.54));
   c.save();c.globalAlpha=lift;
   saibamanCel(c,a.saibaman,2,lift<.9?1:0,x,y+10*(1-lift),24);
   c.restore();
   c.fillStyle='#e3b67c';
   for(let j=0;j<4;j++){
    const spread=(j-1.5)*lift*8;
    if(lift<1)c.fillRect(x+spread,y-9*Math.sin(Math.PI*lift)-j,2,2);
   }
  }
 }else if(speaker==='nappa-fate'){
  const age=(performance.now()-beatStart)/1000;
  root.KiCast?.draw(c,'goku',w*.13,h*.56,{dir:'right'});
  root.KiCast?.draw(c,'raditz',w*.25,h*.57,{dir:'right',lean:.08});
  bossCel(c,a.nappa,age<.16?'hurt':'ko',3,w*.39,h*.53,Math.min(65,w*.35));
  bossCel(c,a.vegeta,age<.14?'charge':'strike',2,w*.65,h*.51,Math.min(54,w*.35));
  if(age>.12&&age<.32){
   c.save();
   c.fillStyle='#f2bcff';
   c.globalAlpha=.8*(1-(age-.12)/.2);
   c.beginPath();c.ellipse(w*.43,h*.47,10,4,-.2,0,Math.PI*2);c.fill();
   c.restore();
  }
 }else if(speaker==='earth-loss'){
  root.KiCast?.draw(c,'goku',w*.31,h*.54,{dir:'right'});
  root.KiCast?.draw(c,'gohan',w*.50,h*.56,{dir:'left',talk:true});
  root.KiCast?.draw(c,'raditz',w*.71,h*.54,{dir:'left'});
 }else if(speaker==='Goku'||speaker==='Raditz'){
  root.KiCast?.draw(c,'goku',w*.41,h*.52,{dir:'right',talk:speaker==='Goku'});
  root.KiCast?.draw(c,'raditz',w*.63,h*.54,{dir:'left',talk:speaker==='Raditz'});
  if(state.stage==='idle')root.KiCast?.draw(c,'gohan',w*.77,h*.56,{dir:'left'});
 }else if(speaker==='Nappa'||speaker==='Vegeta'){
  bossCel(c,a.nappa,'idle',0,w*.39,h*.53,Math.min(65,w*.35));
  bossCel(c,a.vegeta,'idle',0,w*.65,h*.51,Math.min(54,w*.35));
 }else{
  root.KiCast?.draw(c,'piccolo',w*.41,h*.52,{dir:'right',talk:speaker==='Piccolo'});
  root.KiCast?.draw(c,'gohan',w*.62,h*.54,{dir:'left',talk:speaker==='Gohan'});
 }
}
function paintVegetaFinale(c,w,h,beat,art){
 const t=Math.max(0,(performance.now()-beatStart)/1000),ground=h*.58;
 const progress=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
 if(beat.startsWith('vegeta-')||beat==='ape-tail-cut'||beat==='ape-diversion'){
  const ballY=h*.19+(1-progress(0,1))*h*.17,ballX=w*.66;
  const color=c.createRadialGradient(ballX,ballY,3,ballX,ballY,40);
  color.addColorStop(0,'#fffde8');color.addColorStop(.4,'#f9d9ab');color.addColorStop(1,'#ffdba500');
  c.fillStyle=color;c.beginPath();c.arc(ballX,ballY,40,0,Math.PI*2);c.fill();
  root.KiCast?.draw(c,'goku',w*.26,ground,{dir:'right',lean:.10,t});
  const diversion=beat==='ape-diversion'||beat==='ape-tail-cut';
  const dash=beat==='ape-tail-cut'?1:progress(.10,.65);
  const rx=w*(.40+(diversion?.11*dash:0));
  const ry=ground+4-(diversion?9*Math.sin(Math.PI*dash):0);
  root.KiCast?.draw(c,'raditz',rx,ry,{dir:'right',lean:diversion?.23:.09,fly:diversion&&dash>0&&dash<1,t});
  if(beat==='ape-diversion'&&dash>.58){
   c.save();c.globalAlpha=1-progress(.61,1.05);
   c.strokeStyle='#ffdf9d';c.lineWidth=2;
   c.beginPath();c.moveTo(rx+7,ry-19);c.lineTo(w*.61,ground-51);c.stroke();c.restore();
  }
  if(beat==='vegeta-power-ball'){
   bossCel(c,art.vegeta,'charge',2,w*.66,ground,42);
   return;
  }
  const cut=beat==='ape-tail-cut';
  const revert=cut?progress(1,1.7):0;
  const apeHeight=Math.min(105,h*.48);
  const height=cut?apeHeight+(39-apeHeight)*revert:apeHeight*(.35+.65*progress(.08,.9));
  if(revert<1){
   c.save();c.globalAlpha*=1-revert;
   apeCel(c,art.ape,cut?'tail-cut':'roar',2,Math.min(cut?5:3,Math.floor(t*7)),w*.66,ground,height);
   c.restore();
  }
  if(revert>0){
   c.save();c.globalAlpha*=revert;
   bossCel(c,art.vegeta,'hurt',2,w*.66,ground,39);
   c.restore();
  }
  if(cut){
   const rush=progress(.08,.64),x=w*(.90-.18*rush),y=ground-12*Math.sin(Math.PI*rush);
   drawYajirobe(c,x,y,-.20*(1-rush),32);
   if(t>.49&&t<.84){
    c.strokeStyle='#fff3b4';c.lineWidth=2;
    c.beginPath();c.arc(x,y-15,17,Math.PI*.75,Math.PI*1.55);c.stroke();
   }
  }
  return;
 }
 const throwProgress=beat==='spirit-rebound'?progress(.24,.69):0;
 const bounce=beat==='spirit-rebound'?progress(.69,1.25):0;
 const flank=beat==='spirit-rebound'?progress(.06,.42):0;
 const raditzX=w*(.87+.06*flank);
 root.KiCast?.draw(c,'raditz',raditzX,ground+5,{dir:'left',walk:flank>0&&flank<1,talk:beatSpeaker==='Raditz',t});
 const bx=w*(.29+.24*throwProgress+.23*bounce);
 const by=ground-23-14*Math.sin(Math.PI*bounce);
 root.KiCast?.draw(c,'krillin',w*.24,ground,{dir:'right',talk:beat==='spirit-rebound',t});
 root.KiCast?.draw(c,'gohan',w*.53,ground,{dir:'right',pose:throwProgress>=1?'punch':undefined,t});
 root.KiCast?.draw(c,'goku',w*.12,ground+8,{dir:'right',fall:.8,t});
 bossCel(c,art.vegeta,bounce>=1?'hurt':'idle',2,w*.78,ground,40);
 const impact=beat==='spirit-rebound'?progress(1.25,1.65):0;
 if(impact<1){
  const radius=14+impact*18;
  const energy=c.createRadialGradient(bx,by,1,bx,by,radius);
  energy.addColorStop(0,'#ffffff');energy.addColorStop(.42,'#7ee8ff');energy.addColorStop(1,'#42c4ff00');
  c.save();c.globalAlpha*=1-impact;
  c.fillStyle=energy;c.beginPath();c.arc(bx,by,radius,0,Math.PI*2);c.fill();
  c.restore();
 }
}
function ridgeCheckpoint(p){
 if(!p||!near(p,rally,125)||root.KiStory?.solid(p.x,p.y))return null;
 return {x:p.x,y:p.y};
}
function save(){
 return {...state,position:active()?ridgeCheckpoint(game()?.player):null};
}
function load(data){
 state=fresh();ally=null;beat=null;beatAction=null;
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
root.KiSaiyanArrival={title,objectives,clearScenery,active,awaitingArrival:ready,completed,objective,objectiveTarget,nearby,interact,onDefeat,update,drawEnemy,objects,ownsPiccolo,piccoloFell:()=>state.piccoloFell,cutscene,paint,save,load,resume};
})(window);
