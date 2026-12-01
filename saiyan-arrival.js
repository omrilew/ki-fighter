/* The first Earth defense chapter becomes available after both training arcs. */
(function(root){
'use strict';
const rally={x:2500,y:360},field={x:2529,y:311},nappa={id:'saiyan-arrival-nappa',x:2561,y:308};
const title='The Saiyans Arrive · Hold the Line';
const game=()=>root.KiGame;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const fresh=()=>({stage:'idle',position:null});
let state=fresh(),art,beat=null;
function sprites(){
 if(!art){
  art={};
  for(const [key,asset] of Object.entries({
   nappa:'23_bosses/nappa-idle.png',nappaAttack:'25_boss_combat/nappa-heavy.png',
   vegeta:'23_bosses/vegeta-idle.png'
  })){
   art[key]=new Image();
   art[key].src='assets/ki-fighter-art-library/master-art-pack/'+asset;
  }
 }
 return art;
}
function ready(){return state.stage==='idle'&&root.KiGohanTraining?.completed()&&root.KiOtherWorld?.stage==='complete'}
function active(){return ['fight','report'].includes(state.stage)}
function objective(){
 if(ready())return 'Meet Piccolo at Standoff Ridge';
 if(state.stage==='fight')return 'Hold the line against Nappa';
 if(state.stage==='report')return 'Regroup with Piccolo';
 return '';
}
function objectiveTarget(){return state.stage==='fight'?nappa:rally}
function warp(p,at){Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,fly:false})}
function nearby(){
 const p=game()?.player;
 return p&&!root.KiOtherWorld?.active&&(ready()||state.stage==='report')&&near(p,rally,30);
}
function sequence(lines,done){
 const g=game();
 let i=0;
 const show=()=>{
  const [speaker,text]=lines[i];
  beat=speaker;
  g.dialog(speaker,text,[{label:i===lines.length-1?'Continue':'Next',primary:true,run:()=>{
   i++;
   if(i<lines.length){show();return}
   beat=null;g.closeDialog();done();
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
 }else{
  sequence([
   ['Vegeta','Enough, Nappa. Let them catch their breath. I want to see who else shows up.'],
   ['Piccolo','You bought us time, Gohan. Get back to the ridge. Goku and Raditz won’t know how little time we have.'],
   ['Gohan','I’ll be ready when they come back. We all will.']
  ],()=>{
   state.stage='complete';
   g.grantExperience(180);g.notice('EARTH DEFENSE · HOLD THE LINE COMPLETE');g.save();
  });
 }
 return true;
}
function update(){
 const g=game();
 if(!g.isPlaying())return;
 beat=null;
 if(state.stage==='fight'&&near(g.player,nappa,190)&&!g.enemies().some(e=>e.id===nappa.id)){
  g.spawnEnemy({...nappa,level:5,kind:'brute',variant:'saiyan-nappa',boss:true,bossName:'Nappa',
   hpScale:.38,radius:84,saiyanArrival:true});
 }
}
function onDefeat(e){
 if(state.stage!=='fight'||e.id!==nappa.id)return;
 state.stage='report';game().notice('NAPPA FALLS BACK · REGROUP');game().save();
}
function cell(c,image,x,y,width,direction=0,frame=0){
 if(!image?.naturalWidth)return false;
 c.imageSmoothingEnabled=true;
 const k=width/128;
 c.drawImage(image,frame*128,direction*192,128,192,x-width/2,y-180*k,width,192*k);
 return true;
}
function drawEnemy(c,e){
 if(e.variant!=='saiyan-nappa')return false;
 const a=sprites(),fx=e.fx||0,fy=e.fy||0;
 const side=Math.abs(fx)>Math.abs(fy);
 const dir=side?(fx<0?2:3):fy<0?1:0;
 c.save();c.globalAlpha*=e.koTime?e.koTime/.29:1;
 c.fillStyle='#34283255';c.beginPath();c.ellipse(e.x,e.y+2,14,4,0,0,Math.PI*2);c.fill();
 if(e.hurt)c.filter='brightness(1.4)';
 const bob=e.walking?Math.abs(Math.sin(e.gait||0))*1.4:0;
 let painted=false;
 if(e.attack&&side&&a.nappaAttack.naturalWidth){
  const progress=Math.max(0,e.attack.time-e.attack.windup)/.22;
  c.translate(e.x,e.y);if(fx<0)c.scale(-1,1);
  painted=cell(c,a.nappaAttack,0,0,39,0,Math.min(5,Math.floor(progress*5)));
 }else painted=cell(c,a.nappa,e.x,e.y-bob,39,dir);
 c.restore();return painted;
}
function objects(){
 if(root.KiOtherWorld?.active)return [];
 if(ready()||state.stage==='report'){
  return [{...rally,storyDraw:c=>root.KiCast?.draw(c,'piccolo',rally.x,rally.y,{dir:'right'})}];
 }
 return [];
}
function cutscene(){return game()?.isPlaying()?null:beat}
function paint(c,w,h,speaker){
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#654a54');sky.addColorStop(.46,'#ce9671');sky.addColorStop(1,'#666044');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 c.fillStyle='#7d6953';
 for(let i=0;i<7;i++){
  const x=i*w/6;
  c.beginPath();c.moveTo(x-w*.16,h*.61);c.lineTo(x,h*(.24+(i%3)*.07));c.lineTo(x+w*.20,h*.61);c.fill();
 }
 c.fillStyle='#ac8963';c.beginPath();c.ellipse(w*.5,h*.71,w*.66,h*.23,0,0,Math.PI*2);c.fill();
 const a=sprites();
 if(speaker==='Nappa'||speaker==='Vegeta'){
  cell(c,a.nappa,w*.39,h*.53,Math.min(52,w*.33));
  cell(c,a.vegeta,w*.65,h*.51,Math.min(48,w*.30));
 }else{
  root.KiCast?.draw(c,'piccolo',w*.41,h*.52,{dir:'right',talk:speaker==='Piccolo'});
  root.KiCast?.draw(c,'gohan',w*.62,h*.54,{dir:'left',talk:speaker==='Gohan'});
 }
}
function save(){
 const p=game()?.player;
 return {...state,position:active()&&p?{x:p.x,y:p.y}:null};
}
function load(data){
 state=fresh();beat=null;
 if(!['fight','report','complete'].includes(data?.stage)||root.KiStory?.stage!=='victory')return;
 state.stage=data.stage;
 state.position=Number.isFinite(data.position?.x)&&Number.isFinite(data.position?.y)?data.position:null;
}
function resume(){
 if(!active())return;
 const g=game();warp(g.player,state.position||(state.stage==='fight'?field:rally));g.selectStoryFighter('gohan');
}
root.KiSaiyanArrival={title,active,objective,objectiveTarget,nearby,interact,onDefeat,update,drawEnemy,objects,cutscene,paint,save,load,resume};
})(window);
