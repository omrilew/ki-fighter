/* Gohan's first survival lesson, running on Earth while Goku trains above. */
(function(root){
'use strict';
const camp={x:2275,y:352};
const berries=[{x:2233,y:322},{x:2301,y:379}];
const boar={id:'gohan-trial-boar',x:2335,y:341};
const focusStone={x:2256,y:386};
const lessonStages=['forage','boar','report','moon','focus','spar','final'];
const title='Gohan · Wilderness Training';
const SPAR_KO_SECONDS=.29;
const game=()=>root.KiGame;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
function localCheckpoint(position){
 // The arc restores to its camp when a save was made in another map or inside terrain.
 if(!position||!near(position,camp,125)||root.KiStory?.solid(position.x,position.y))return null;
 return {x:position.x,y:position.y};
}
const actor=()=>root.KiGame?.player;
const fresh=()=>({arcVersion:2,stage:'idle',gathered:[],position:null,suspended:false});
let state=fresh(),bush=null,ape=null,apeShadow=null,chargeTime=0,sparKOTimer=0;
function active(){return !state.suspended&&lessonStages.includes(state.stage)}
function completed(){return state.stage==='complete'}
function available(){return state.stage==='idle'&&root.KiStory?.stage==='victory'}
function objectiveTarget(){
 if(state.stage==='forage')return berries.find((_,i)=>!state.gathered.includes(i))||camp;
 if(state.stage==='boar')return boar;
 if(state.stage==='focus')return focusStone;
 return camp;
}
function objective(){
 if(!active())return '';
 if(state.stage==='forage')return `Find food · ${state.gathered.length}/${berries.length}`;
 if(state.stage==='boar')return 'Drive off the wild boar';
 if(state.stage==='report')return 'Return to Piccolo';
 if(state.stage==='moon')return 'Talk to Piccolo at camp';
 if(state.stage==='focus')return 'Hold Charge at the focus stone';
 if(state.stage==='spar')return 'Spar with Piccolo';
 if(state.stage==='final')return 'Finish training with Piccolo';
 return '';
}
function warp(p,at){Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,fly:false})}
function begin(mandatory=false){
 if(!available())return;
 const g=game();
 const setting=mandatory?'Meanwhile, on Earth… ':'';
 g.dialog('Piccolo',setting+'Two Saiyans will be here in a year. First, learn to survive a night on your own. Find something to eat and pay attention to what’s moving in the brush.',[
  {label:'Begin survival training',primary:true,run:()=>{
   g.closeDialog();
   state.stage='forage';
   warp(g.player,camp);
   g.selectStoryFighter('gohan');
   g.notice('THE FIRST NIGHT · FIND FOOD');g.save();
  }},
  ...(!mandatory?[{label:'Later',run:g.closeDialog}]:[])
 ]);
}
function nearby(){
 const p=actor();if(!p||!active()||sparKOTimer>0)return false;
 return state.stage==='forage'?berries.some((b,i)=>!state.gathered.includes(i)&&near(p,b,20)):
  ['report','moon','final'].includes(state.stage)&&near(p,camp,28);
}
function interact(){
 if(!nearby())return false;
 const g=game(),p=g.player;
 if(state.stage==='forage'){
  const i=berries.findIndex((b,i)=>!state.gathered.includes(i)&&near(p,b,20));
  if(i<0)return false;
  state.gathered.push(i);
  if(state.gathered.length===berries.length){state.stage='boar';g.notice('A WILD BOAR IS NEARBY')}
  else g.notice('FOOD FOUND · 1/2');
  g.save();return true;
 }
 if(state.stage==='report'){
  g.dialog('Piccolo','You found food and held your ground. Get some rest while you can. Tomorrow we’ll find out what else you can do.',[
   {label:'Finish the first night',primary:true,run:()=>{
    g.closeDialog();state.stage='moon';
    g.grantExperience(90);g.notice('FIRST NIGHT COMPLETE · +90 XP');g.save();
    g.trainingCut?.('gohan','moon');
   }}
  ]);
 }else if(state.stage==='moon'){
  g.dialog('Gohan','The moon’s so bright tonight. I feel… strange.',[
   {label:'Look up',primary:true,run:()=>{
    state.moonScene='full';
    g.dialog('Piccolo','A Great Ape. That’s what happens when he looks at the full moon. I have to stop this before anyone gets hurt.',[
     {label:'Piccolo destroys the moon',primary:true,run:()=>{
      state.moonScene='broken';
      g.dialog('Piccolo','It’s over. He’s himself again. If he can learn to keep that strength under control, Earth might have a chance.',[
       {label:'Continue training',primary:true,run:()=>{
        state.moonScene=false;state.stage='focus';g.closeDialog();
        g.notice('TRAINING · HOLD CHARGE AT THE FOCUS STONE');g.save();
       }}
      ]);
     }}
    ]);
   }}
  ]);
 }else{
  g.dialog('Piccolo','You held your ground, gathered your Ki under pressure and landed a clean hit. That’s enough for today. The Saiyans are coming. Stay close to me when they land.',[
   {label:'Finish wilderness training',primary:true,run:()=>{
    g.closeDialog();state.stage='complete';g.grantExperience(120);
    g.notice('GOHAN IS READY · +120 XP');g.save();
    g.trainingCut?.('gohan','complete');
   }}
  ]);
 }
 return true;
}
function update(dt){
 if(!active()||!game().isPlaying())return;
 state.moonScene=false;
 sparKOTimer=Math.max(0,sparKOTimer-dt);
 if(state.stage==='focus'){
  chargeTime=near(actor(),focusStone,18)&&game().charging()?chargeTime+dt:0;
  if(chargeTime>=2.5){
   state.stage='spar';chargeTime=0;
   const g=game();g.notice('FOCUS COMPLETE · SPAR WITH PICCOLO');g.save();
   g.trainingCut?.('gohan','spar');
  }
 }else if(state.stage==='boar'&&near(actor(),boar,190)){
  if(!game().enemies().some(e=>e.id===boar.id))
   game().spawnEnemy({...boar,kind:'bandit',variant:'wild-boar',level:2,hpScale:.85,radius:74,gohanTrial:true});
 }else if(state.stage==='spar'&&near(actor(),camp,160)){
  if(!game().enemies().some(e=>e.id==='gohan-piccolo-spar'))
   game().spawnEnemy({...camp,id:'gohan-piccolo-spar',kind:'thug',variant:'piccolo-training',level:2,hpScale:.68,radius:64,gohanTrial:true});
 }
}
function onDefeat(enemy){
 if(!active())return;
 if(state.stage==='boar'&&enemy.id===boar.id){
  state.stage='report';game().notice('BOAR DRIVEN OFF · RETURN TO PICCOLO');game().save();
 }else if(state.stage==='spar'&&enemy.id==='gohan-piccolo-spar'){
  sparKOTimer=SPAR_KO_SECONDS;
  state.stage='final';game().notice('SPARRING COMPLETE · SPEAK TO PICCOLO');game().save();
 }
}

function marker(c,x,y){
 c.save();c.strokeStyle='#3c2920';c.fillStyle='#ffe299';c.lineWidth=1.6;
 c.beginPath();c.moveTo(x,y-10);c.lineTo(x+3,y-6);c.lineTo(x,y-2);c.lineTo(x-3,y-6);c.closePath();c.fill();c.stroke();c.restore();
}
function objects(){
 if(!active())return [];
 if(state.stage==='forage'){
  if(!bush){bush=new Image();bush.src='assets/ki-fighter-art-library/master-art-pack/27_world/vegetation/bush-berries.png'}
  return berries.filter((_,i)=>!state.gathered.includes(i)).map(at=>({...at,storyDraw:c=>{
   if(bush.naturalWidth){
    const w=24,h=w*bush.naturalHeight/bush.naturalWidth;
    c.imageSmoothingEnabled=true;c.drawImage(bush,at.x-w/2,at.y-h,w,h);
   }
   marker(c,at.x,at.y-19);
  }}));
 }
 if(state.stage==='focus')return [{...focusStone,storyDraw:c=>{
  c.save();c.fillStyle='#7b7561';c.strokeStyle='#ffe299';c.lineWidth=2;
  c.beginPath();c.ellipse(focusStone.x,focusStone.y,12,6,0,0,Math.PI*2);c.fill();c.stroke();
  if(chargeTime){c.strokeStyle='#a1ecff';c.beginPath();c.arc(focusStone.x,focusStone.y-6,7,-Math.PI/2,-Math.PI/2+2*Math.PI*chargeTime/2.5);c.stroke()}
  c.restore();marker(c,focusStone.x,focusStone.y-13);
 }}];
 if(sparKOTimer===0&&['report','moon','final'].includes(state.stage))return [{...camp,storyDraw:c=>{
  root.KiCast?.draw(c,'piccolo',camp.x,camp.y,{dir:'down'});
  marker(c,camp.x,camp.y-46);
 }}];
 return [];
}
function save(){
 const p=actor();const {moonScene,...stored}=state;
 return {...stored,position:active()?localCheckpoint(p):state.suspended?state.position:null};
}
function load(data){
 state=fresh();chargeTime=0;sparKOTimer=0;
 if(root.KiStory?.stage!=='victory'||![...lessonStages,'complete'].includes(data?.stage))return;
 state.stage=data.stage==='complete'&&!data.arcVersion?'moon':data.stage;
 state.gathered=Array.isArray(data.gathered)?[...new Set(data.gathered.filter(i=>i===0||i===1))]:[];
 state.position=Number.isFinite(data.position?.x)&&Number.isFinite(data.position?.y)?localCheckpoint(data.position):null;
 state.suspended=data.suspended===true&&lessonStages.includes(state.stage);
}
function suspend(){
 if(!active())return false;
 state.position=localCheckpoint(actor());
 state.suspended=true;
 return true;
}
function resume(fromIntercut=false){
 if(!lessonStages.includes(state.stage)||(state.suspended&&!fromIntercut))return false;
 state.suspended=false;
 warp(actor(),state.position||camp);
 game().selectStoryFighter('gohan');
 return true;
}
function moonScene(){return !!state.moonScene&&!game().isPlaying()}
function paintMoonScene(c,w,h){
 if(!ape){ape=new Image();ape.src='assets/ki-fighter-art-library/master-art-pack/26_great_ape/great-ape-idle.png'}
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#191939');sky.addColorStop(1,'#6b526c');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 c.fillStyle='#fff1cb';
 if(state.moonScene==='broken'){
  for(let i=0;i<10;i++){
   const a=i*2.4,x=w*.76+Math.cos(a)*(10+i*1.9),y=h*.23+Math.sin(a)*(9+i*1.6);
   c.beginPath();c.arc(x,y,1+i%3,0,Math.PI*2);c.fill();
  }
 }else{c.beginPath();c.arc(w*.76,h*.23,Math.min(w,h)*.10,0,Math.PI*2);c.fill()}
 c.fillStyle='#68594c';c.beginPath();c.ellipse(w*.5,h*.65,w*.65,h*.19,0,0,Math.PI*2);c.fill();
 if(state.moonScene==='broken')root.KiCast?.draw(c,'gohan',w*.38,h*.56,{dir:'right',fall:.85});
 else if(ape.naturalWidth){
  if(!apeShadow){
   apeShadow=document.createElement('canvas');apeShadow.width=128;apeShadow.height=192;
   const ink=apeShadow.getContext('2d');
   ink.drawImage(ape,0,0,128,192,0,0,128,192);
   ink.globalCompositeOperation='source-in';ink.fillStyle='#211a2d';ink.fillRect(0,0,128,192);
  }
  const width=Math.min(w*.60,84),height=width*1.5;
  c.imageSmoothingEnabled=true;c.drawImage(apeShadow,w*.39-width/2,h*.55-height,width,height);
 }
 root.KiCast?.draw(c,'piccolo',w*.72,h*.56,{dir:'left'});
}
root.KiGohanTraining={title,active,completed,available,begin,moonScene,paintMoonScene,nearby,interact,update,onDefeat,objective,objectiveTarget,objects,save,load,suspend,resume};
})(window);
