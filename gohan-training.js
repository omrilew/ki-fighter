/* Gohan's first survival lesson, running on Earth while Goku trains above. */
(function(root){
'use strict';
const camp={x:2275,y:352};
const berries=[{x:2233,y:322},{x:2301,y:379}];
const boar={id:'gohan-trial-boar',x:2335,y:341};
const title='Gohan · The First Night';
const game=()=>root.KiGame;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const actor=()=>root.KiGame?.player;
const fresh=()=>({stage:'idle',gathered:[],position:null});
let state=fresh(),bush=null;
function active(){return ['forage','boar','report'].includes(state.stage)}
function available(){return state.stage==='idle'&&root.KiStory?.stage==='victory'}
function objectiveTarget(){
 if(state.stage==='forage')return berries.find((_,i)=>!state.gathered.includes(i))||camp;
 if(state.stage==='boar')return boar;
 return camp;
}
function objective(){
 if(state.stage==='forage')return `Find food · ${state.gathered.length}/${berries.length}`;
 if(state.stage==='boar')return 'Drive off the wild boar';
 if(state.stage==='report')return 'Return to Piccolo';
 return '';
}
function warp(p,at){Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,fly:false})}
function begin(){
 if(!available())return;
 const g=game();
 g.dialog('Piccolo','Two Saiyans will be here in a year. First, learn to survive a night on your own. Find something to eat and pay attention to what’s moving in the brush.',[
  {label:'Begin survival training',primary:true,run:()=>{
   g.closeDialog();
   state.stage='forage';
   warp(g.player,camp);
   g.selectStoryFighter('gohan');
   g.notice('THE FIRST NIGHT · FIND FOOD');g.save();
  }},
  {label:'Later',run:g.closeDialog}
 ]);
}
function nearby(){
 const p=actor();if(!p||!active())return false;
 return state.stage==='forage'?berries.some((b,i)=>!state.gathered.includes(i)&&near(p,b,20)):
  state.stage==='report'&&near(p,camp,28);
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
 g.dialog('Piccolo','You found food and held your ground. Tomorrow, the wilderness will ask more of you. Get some rest while you can.',[
  {label:'Finish the first night',primary:true,run:()=>{
   g.closeDialog();state.stage='complete';
   g.grantExperience(90);g.notice('SURVIVAL TRIAL COMPLETE · +90 XP');
   g.save();
  }}
 ]);
 return true;
}
function update(){
 if(state.stage!=='boar'||!game().isPlaying()||!near(actor(),boar,190))return;
 if(game().enemies().some(e=>e.id===boar.id))return;
 game().spawnEnemy({...boar,kind:'bandit',variant:'wild-boar',level:2,hpScale:.85,radius:74,gohanTrial:true});
}
function onDefeat(enemy){
 if(state.stage!=='boar'||enemy.id!==boar.id)return;
 state.stage='report';game().notice('BOAR DRIVEN OFF · RETURN TO PICCOLO');game().save();
}
function marker(c,x,y){
 c.save();c.strokeStyle='#3c2920';c.fillStyle='#ffe299';c.lineWidth=1.6;
 c.beginPath();c.moveTo(x,y-10);c.lineTo(x+3,y-6);c.lineTo(x,y-2);c.lineTo(x-3,y-6);c.closePath();c.fill();c.stroke();c.restore();
}
function objects(){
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
 if(state.stage==='report')return [{...camp,storyDraw:c=>{
  root.KiCast?.draw(c,'piccolo',camp.x,camp.y,{dir:'down'});
  marker(c,camp.x,camp.y-46);
 }}];
 return [];
}
function save(){
 const p=actor();return {...state,position:active()&&p?{x:p.x,y:p.y}:null};
}
function load(data){
 state=fresh();
 if(root.KiStory?.stage!=='victory'||!['forage','boar','report','complete'].includes(data?.stage))return;
 state.stage=data.stage;
 state.gathered=Array.isArray(data.gathered)?[...new Set(data.gathered.filter(i=>i===0||i===1))]:[];
 state.position=Number.isFinite(data.position?.x)&&Number.isFinite(data.position?.y)?data.position:null;
}
function resume(){
 if(!active())return;
 warp(actor(),state.position||camp);
 game().selectStoryFighter('gohan');
}
root.KiGohanTraining={title,active,available,begin,nearby,interact,update,onDefeat,objective,objectiveTarget,objects,save,load,resume};
})(window);
