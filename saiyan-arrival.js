/* The first Earth defense chapter becomes available after both training arcs. */
(function(root){
'use strict';
const rally={x:2500,y:360},field={x:2529,y:311},nappa={id:'saiyan-arrival-nappa',x:2561,y:308};
const vegeta={id:'saiyan-arrival-vegeta',x:2569,y:319};
const title='The Saiyans Arrive';
const objectives={
 idle:'Meet Piccolo at Standoff Ridge',
 fight:'Fight Nappa with Raditz',
 report:'Regroup at Standoff Ridge',
 duel:'Fight Vegeta with Raditz',
 aftermath:'Speak to Raditz at the ridge'
};
const game=()=>root.KiGame;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const fresh=()=>({stage:'idle',position:null,piccoloFell:false});
const support={reach:25,windup:.23,recovery:.39,cooldown:2.2};
let ally=null;
let state=fresh(),art,beat=null,beatStart=0,beatAction=null;
function sprites(){
 if(!art){
  art={};
  // Transparent cels extracted directly from the uploaded Master Pack
  // reference boards. Source paths and hashes are in the asset manifest.
  for(const [key,asset] of Object.entries({
   nappa:'nappa-idle',nappaWalk:'nappa-walk',nappaMelee:'nappa-melee',
   nappaBlast:'nappa-blast',nappaHurt:'nappa-hurt',nappaKO:'nappa-ko',
   vegeta:'vegeta-idle',vegetaWalk:'vegeta-walk',vegetaPunch:'vegeta-punch',
   vegetaKick:'vegeta-kick',vegetaCharge:'vegeta-charge',vegetaGalickEnd:'vegeta-galick-end',
   vegetaGuard:'vegeta-guard',
   vegetaHurt:'vegeta-hurt',vegetaKO:'vegeta-ko'
  })){
   art[key]=new Image();
   art[key].src='assets/saiyan-bosses/'+asset+'.png';
  }
  art.ridgeRock=new Image();
  art.ridgeRock.src='assets/ki-fighter-art-library/master-art-pack/27_world/scenery/rock.png';
 }
 return art;
}
function ready(){return state.stage==='idle'&&root.KiGohanTraining?.completed()&&root.KiOtherWorld?.stage==='complete'}
function active(){return ['fight','report','duel','aftermath'].includes(state.stage)}
function completed(){return state.stage==='saiyan-victory'}
function objective(){
 if(completed())return 'Earth defense complete';
 return state.stage==='idle'&&!ready()?'':objectives[state.stage]||'';
}
function objectiveTarget(){
 if(completed())return null;
 const opponent=state.stage==='fight'?nappa:state.stage==='duel'?vegeta:null;
 return opponent?game()?.enemies().find(e=>e.id===opponent.id)||opponent:rally;
}
function warp(p,at){Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,fly:false})}
function atRally(){return ready()||['report','aftermath'].includes(state.stage)}
function nearby(){
 const p=game()?.player;
 return p&&!root.KiOtherWorld?.active&&atRally()&&near(p,rally,30);
}
function sequence(lines,done){
 const g=game();
 let i=0;
 const show=()=>{
  const [speaker,text,scene=speaker]=lines[i];
  beat=scene;beatStart=performance.now();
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
   ['Vegeta','So this is the planet Raditz couldn’t handle. Nappa, show them what a Saiyan can do.'],
   ['Nappa','I’m done waiting. Take this, kid!', 'piccolo-shield'],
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
   ['Raditz','He fought for you his whole life. I know what it feels like to be disposable to you.'],
   ['Goku','Gohan, get clear. Raditz, stay with me. We’re taking Vegeta together.']
  ],()=>{
   startBattle(g,'duel','BROTHERS ON EARTH · FIGHT VEGETA');
  });
 }else{
  sequence([
   ['Raditz','Vegeta is beaten. I’ll stay here and help the others. Earth is my home now, too.'],
   ['Goku','Let Vegeta go. You got another chance, Raditz. Maybe he’ll do something with his.'],
   ['Vegeta','You’ll regret letting me leave.','vegeta-retreat'],
   state.piccoloFell?['Gohan','Kami vanished when Piccolo died. Earth’s Dragon Balls are gone too. There has to be another way.']:['Piccolo','A lot of people need help. When we’re ready, we need to talk about the Dragon Balls.']
  ],()=>{
   state.stage='saiyan-victory';
   g.grantExperience(240);g.notice('BROTHERS ON EARTH COMPLETE');g.save();
  });
 }
 return true;
}
function startBattle(g,stage,message){
 state.stage=stage;warp(g.player,field);g.clearCombatEffects();g.selectStoryFighter('goku');
 ally=null;g.notice(message);g.save();
}
function updateAlly(g,boss,dt){
 const p=g.player;
 if(!ally)ally={x:p.x-17,y:p.y+9,faceAngle:0,attack:null,stride:0,distance:0,cooldown:.45};
 ally.cooldown=Math.max(0,ally.cooldown-dt);
 if(ally.attack){
  const attack=ally.attack;
  attack.time+=dt;
  if(!attack.hit&&attack.time>=attack.windup){
   attack.hit=true;
   if(boss?.hp>0&&attack.ranged&&near(ally,boss,115))g.raditzVolley(ally,boss);
   else if(boss?.hp>0&&near(ally,boss,support.reach+3))g.allyStrike(boss,boss.max*.045);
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
  ally.attack={time:0,windup:ranged?.34:support.windup,hit:false,ranged};return;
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
 const boss=state.stage==='fight'?nappa:state.stage==='duel'?vegeta:null;
 if(!boss){ally=null;return}
 if(!near(g.player,boss,190)){ally=null;return}
 const live=g.enemies().find(e=>e.id===boss.id);
 if(live){updateAlly(g,live,dt);return}
 const prince=boss===vegeta;
 g.spawnEnemy({...boss,level:prince?7:5,kind:prince?'raditz':'brute',
  variant:prince?'saiyan-vegeta':'saiyan-nappa',boss:true,bossName:prince?'Vegeta':'Nappa',
  hpScale:prince?.60:.69,powerScale:prince?1.24:1.22,projectilePowerScale:1.27,
  commitWindup:true,radius:84,saiyanArrival:true});
}
function onDefeat(e){
 if(state.stage==='fight'&&e.id===nappa.id){
  state.stage='report';game().notice('NAPPA DEFEATED · REGROUP');
 }else if(state.stage==='duel'&&e.id===vegeta.id){
  state.stage='aftermath';game().notice('VEGETA DEFEATED · SPEAK TO RADITZ');
 }else return;
 ally=null;game().clearCombatEffects();game().save();
}
const BOSS_CELL_W=128,BOSS_CELL_H=192,BOSS_FOOT=180;
function cell(c,image,x,y,width,direction=0,frame=0,mirror=false){
 if(!image?.naturalWidth)return false;
 // Clip scale is based on original painted height, independent of cell padding.
 const k=width/160;
 c.save();c.translate(x,y);
 if(mirror)c.scale(-1,1);
 c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*BOSS_CELL_W,direction*BOSS_CELL_H,BOSS_CELL_W,BOSS_CELL_H,
  -BOSS_CELL_W*k/2,-BOSS_FOOT*k,BOSS_CELL_W*k,BOSS_CELL_H*k);
 c.restore();return true;
}
function clipFrame(time,span,count){
 return Math.min(count-1,Math.floor(Math.max(0,time)/span*count));
}
function drawEnemy(c,e){
 if(e.variant!=='saiyan-nappa'&&e.variant!=='saiyan-vegeta')return false;
 const a=sprites(),prince=e.variant==='saiyan-vegeta',idle=prince?a.vegeta:a.nappa;
 const fx=e.attack?.x??e.fx??0,fy=e.attack?.y??e.fy??0;
 const side=Math.abs(fx)>Math.abs(fy);
 const dir=side?(fx<0?2:3):fy<0?1:0;
 const idleFrame=prince?Math.floor(performance.now()/210)%4:0;
 const idleWidth=prince?105:94,combatWidth=prince?105:84;
 c.save();c.globalAlpha*=e.koTime?Math.min(1,e.koTime/.29):1;
 let painted=false;
 if(e.koTime){
  const clip=prince?a.vegetaKO:a.nappaKO;
  painted=cell(c,clip,e.x,e.y,combatWidth,0,clipFrame(.29-e.koTime,.29,6),fx<0);
 }else if(e.hurt){
  if(dir!==1){
   const clip=prince?a.vegetaHurt:a.nappaHurt;
   painted=cell(c,clip,e.x,e.y,combatWidth,0,clipFrame(.14-e.hurt,.14,4),fx<0);
  }
 }else if(e.attack&&dir!==1){
  const {time,windup,ranged,lunge}=e.attack;
  if(prince&&ranged){
   const charging=time<windup;
   const clip=charging?a.vegetaCharge:a.vegetaGalickEnd;
   const frame=charging?clipFrame(time,windup,4):clipFrame(time-windup,.22,4);
   painted=cell(c,clip,e.x,e.y,combatWidth,0,frame,fx<0);
  }else if(prince&&dir===0&&time<windup){
   painted=cell(c,a.vegetaGuard,e.x,e.y,combatWidth,0,clipFrame(time,windup,4));
  }else{
   const clip=prince?(side?a.vegetaPunch:a.vegetaKick)
    :(ranged?a.nappaBlast:a.nappaMelee);
   const impact=windup+(lunge?.22:0);
   const strike=time<impact?clipFrame(time,impact,2):2+clipFrame(time-impact,.22,4);
   painted=cell(c,clip,e.x,e.y,combatWidth,0,strike,fx<0);
  }
 }else if(e.walking){
  const count=prince?8:2;
  const walkFrame=Math.floor((e.gait||0)*count/(Math.PI*2))%count;
  const walkWidth=prince?(side?119:109):81;
  // Both side pairs on Nappa's authored walk board face right.
  painted=cell(c,prince?a.vegetaWalk:a.nappaWalk,e.x,e.y,walkWidth,dir,walkFrame,!prince&&dir===2);
 }
 // The authored boards supply front/side combat and a separate rear stance.
 if(!painted)painted=cell(c,idle,e.x,e.y,idleWidth,dir,idleFrame);
 c.restore();return painted;
}
function ownsPiccolo(){return state.piccoloFell||(atRally()&&state.stage!=='aftermath')}
function objects(){
 if(root.KiOtherWorld?.active)return [];
 if(ally&&['fight','duel'].includes(state.stage))return [{...ally,storyDraw:c=>root.KiStory?.drawRaditzCompanion(c,ally)}];
 if(atRally()){
  const cast=state.stage==='aftermath'?'raditz':state.piccoloFell?'gohan':'piccolo';
  return [{...rally,storyDraw:c=>root.KiCast?.draw(c,cast,rally.x,rally.y,{dir:'right'})}];
 }
 return [];
}
function cutscene(){return beatAction?.isConnected&&beatAction.closest('dialog')?.open?beat:null}
function paint(c,w,h,speaker){
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#654a54');sky.addColorStop(.46,'#ce9671');sky.addColorStop(1,'#666044');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 c.fillStyle='#7d6953';
 for(let i=0;i<7;i++){
  const x=i*w/6;
  c.beginPath();c.moveTo(x-w*.16,h*.61);c.lineTo(x,h*(.24+(i%3)*.07));c.lineTo(x+w*.20,h*.61);c.fill();
 }
 c.fillStyle='#ac8963';c.beginPath();c.ellipse(w*.5,h*.71,w*.66,h*.23,0,0,Math.PI*2);c.fill();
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
  const frame=clipFrame(age,.46,4);
  if(!shielding||!cell(c,a.nappaBlast,w*.27,h*.54,Math.min(97,w*.62),0,frame))
   cell(c,a.nappa,w*.27,h*.54,Math.min(97,w*.62));
  if(shielding&&age>.12&&age<.52){
   const gradient=c.createLinearGradient(w*.32,0,w*.54,0);
   gradient.addColorStop(0,'#ffdb74');gradient.addColorStop(1,'#fff4cd');
   c.save();c.globalAlpha=1-(age-.12)/.4;c.strokeStyle=gradient;c.lineWidth=3;
   c.beginPath();c.moveTo(w*.32,h*.49);c.lineTo(w*.53,h*.51);c.stroke();c.restore();
  }
  root.KiCast?.draw(c,'piccolo',w*.53,h*.55,{dir:'left',fall:shielding?0:Math.min(.85,age*2.3),flash:shielding?.24:0});
  root.KiCast?.draw(c,'gohan',w*.72,h*.57,{dir:'left'});
 }else if(speaker==='vegeta-retreat'){
  const progress=Math.min(1,(performance.now()-beatStart)/1100);
  c.save();c.globalAlpha=1-progress*.85;
  cell(c,a.vegeta,w*(.54+.24*progress),h*(.55-.27*progress),Math.min(100,w*.56)*(1-progress*.45),1);
  c.restore();
 }else if(speaker==='nappa-fate'){
  const age=(performance.now()-beatStart)/1000;
  const frame=clipFrame(age-.15,.38,6),size=Math.min(97,w*.62);
  if(!cell(c,a.nappaKO,w*.39,h*.53,size*.9,0,frame))cell(c,a.nappa,w*.39,h*.53,size);
  cell(c,a.vegeta,w*.65,h*.51,Math.min(100,w*.56));
  if(age>.12&&age<.32){
   c.save();
   c.fillStyle='#f2bcff';
   c.globalAlpha=.8*(1-(age-.12)/.2);
   c.beginPath();c.ellipse(w*.43,h*.47,10,4,-.2,0,Math.PI*2);c.fill();
   c.restore();
  }
 }else if(speaker==='Goku'||speaker==='Raditz'){
  root.KiCast?.draw(c,'goku',w*.41,h*.52,{dir:'right',talk:speaker==='Goku'});
  root.KiCast?.draw(c,'raditz',w*.63,h*.54,{dir:'left',talk:speaker==='Raditz'});
  if(state.stage==='idle')root.KiCast?.draw(c,'gohan',w*.77,h*.56,{dir:'left'});
 }else if(speaker==='Nappa'||speaker==='Vegeta'){
  cell(c,a.nappa,w*.39,h*.53,Math.min(97,w*.62));
  cell(c,a.vegeta,w*.65,h*.51,Math.min(100,w*.56));
 }else{
  root.KiCast?.draw(c,'piccolo',w*.41,h*.52,{dir:'right',talk:speaker==='Piccolo'});
  root.KiCast?.draw(c,'gohan',w*.62,h*.54,{dir:'left',talk:speaker==='Gohan'});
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
 if(!['fight','report','duel','aftermath','saiyan-victory'].includes(stage)||root.KiStory?.stage!=='victory')return;
 state.stage=stage;
 state.piccoloFell=data.piccoloFell===true;
 state.position=ridgeCheckpoint(data.position);
}
function resume(){
 if(!active())return;
 const g=game();
 const inFight=['fight','duel'].includes(state.stage);
 warp(g.player,state.position||(inFight?field:rally));
 g.selectStoryFighter(state.stage==='report'&&!state.piccoloFell?'gohan':'goku');
}
root.KiSaiyanArrival={title,objectives,active,completed,objective,objectiveTarget,nearby,interact,onDefeat,update,drawEnemy,objects,ownsPiccolo,piccoloFell:()=>state.piccoloFell,cutscene,paint,save,load,resume};
})(window);
