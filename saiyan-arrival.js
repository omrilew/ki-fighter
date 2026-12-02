/* The first Earth defense chapter becomes available after both training arcs. */
(function(root){
'use strict';
const rally={x:2500,y:360},field={x:2529,y:311},nappa={id:'saiyan-arrival-nappa',x:2561,y:308};
const vegeta={id:'saiyan-arrival-vegeta',x:2569,y:319};
const title='The Saiyans Arrive';
const objectives={
 idle:'Meet Piccolo at Standoff Ridge',
 fight:'Hold the line against Nappa',
 report:'Regroup with Piccolo',
 complete:'Meet Goku and Raditz at the ridge',
 duel:'Defeat Vegeta',
 aftermath:'Speak to Raditz at the ridge'
};
const game=()=>root.KiGame;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const fresh=()=>({stage:'idle',position:null});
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
function active(){return ['fight','report','complete','duel','aftermath'].includes(state.stage)}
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
function atRally(){return ready()||['report','complete','aftermath'].includes(state.stage)}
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
   ['Nappa','You two are the welcoming party? Let’s see how long you last.']
  ],()=>{
   state.stage='fight';warp(g.player,field);g.selectStoryFighter('gohan');
   g.notice('HOLD THE LINE AGAINST NAPPA');g.save();
  });
 }else if(state.stage==='report'){
  sequence([
   ['Vegeta','Enough, Nappa. Let them catch their breath. I want to see who else shows up.'],
   ['Piccolo','You bought us time, Gohan. Get back to the ridge. Goku and Raditz won’t know how little time we have.'],
   ['Gohan','I’ll be ready when they come back. We all will.']
  ],()=>{
   state.stage='complete';
   g.grantExperience(180);g.notice('EARTH DEFENSE · HOLD THE LINE COMPLETE');g.save();
  });
 }else if(state.stage==='complete'){
  sequence([
   ['Goku','Gohan! You held them here. Raditz and I made it back together.'],
   ['Vegeta','You failed me, Nappa. I have no use for you now.','nappa-fate'],
   ['Raditz','Nappa’s dead. You killed one of your own. I know what it feels like to be disposable to you. I’m standing with my brother.'],
   ['Goku','Get Gohan and Piccolo clear. I’ll face Vegeta.']
  ],()=>{
   state.stage='duel';warp(g.player,field);g.clearCombatEffects();g.selectStoryFighter('goku');
   g.notice('BROTHERS ON EARTH · DEFEAT VEGETA');g.save();
  });
 }else{
  sequence([
   ['Raditz','Vegeta is beaten. I’ll stay here and help the others. Earth is my home now, too.'],
   ['Goku','You kept your promise, Raditz. Let’s get everyone somewhere safe.'],
   ['Piccolo','A lot of people need help. When we’re ready, we need to talk about the Dragon Balls.']
  ],()=>{
   state.stage='saiyan-victory';
   g.grantExperience(240);g.notice('BROTHERS ON EARTH COMPLETE');g.save();
  });
 }
 return true;
}
function update(){
 const g=game();
 if(!g.isPlaying())return;
 beat=null;
 const boss=state.stage==='fight'?nappa:state.stage==='duel'?vegeta:null;
 if(!boss||!near(g.player,boss,190)||g.enemies().some(e=>e.id===boss.id))return;
 const prince=boss===vegeta;
 g.spawnEnemy({...boss,level:prince?7:5,kind:prince?'raditz':'brute',
  variant:prince?'saiyan-vegeta':'saiyan-nappa',boss:true,bossName:prince?'Vegeta':'Nappa',
  hpScale:prince?.60:.69,powerScale:prince?1.24:1.22,projectilePowerScale:1.27,
  commitWindup:true,radius:84,saiyanArrival:true});
}
function onDefeat(e){
 if(state.stage==='fight'&&e.id===nappa.id){
  state.stage='report';game().notice('NAPPA FALLS BACK · REGROUP');
 }else if(state.stage==='duel'&&e.id===vegeta.id){
  state.stage='aftermath';game().notice('VEGETA DEFEATED · SPEAK TO RADITZ');
 }else return;
 game().clearCombatEffects();game().save();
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
function ownsPiccolo(){return atRally()&&state.stage!=='aftermath'}
function objects(){
 if(root.KiOtherWorld?.active)return [];
 if(atRally()){
  const cast=state.stage==='aftermath'?'raditz':'piccolo';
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
 if(speaker==='nappa-fate'){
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
  if(state.stage==='complete')root.KiCast?.draw(c,'gohan',w*.77,h*.56,{dir:'left'});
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
 state=fresh();beat=null;beatAction=null;
 if(!['fight','report','complete','duel','aftermath','saiyan-victory'].includes(data?.stage)||root.KiStory?.stage!=='victory')return;
 state.stage=data.stage;
 state.position=ridgeCheckpoint(data.position);
}
function resume(){
 if(!active())return;
 const g=game();
 const inFight=['fight','duel'].includes(state.stage);
 warp(g.player,state.position||(inFight?field:rally));
 g.selectStoryFighter(['duel','aftermath'].includes(state.stage)?'goku':'gohan');
}
root.KiSaiyanArrival={title,objectives,active,completed,objective,objectiveTarget,nearby,interact,onDefeat,update,drawEnemy,objects,ownsPiccolo,cutscene,paint,save,load,resume};
})(window);
