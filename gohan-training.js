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
let state=fresh(),bush=null,chargeTime=0,sparKOTimer=0;
let moon=null,moonArt=null;
const moonReduced=matchMedia('(prefers-reduced-motion: reduce)');
const moonGrowth=1.65,moonRelease=1.75;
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
  moonBeat('look','Gohan','The moon’s so bright tonight. I feel… strange.','Look up',()=>{
   moonBeat('rise','Piccolo','A Great Ape. I need to cut off the moonlight.','Piccolo destroys the moon',()=>{
    moonBeat('release','Piccolo','Hold on, Gohan. I’ve got you.','Continue training',()=>{
     moon=null;state.stage='focus';g.closeDialog();
     g.notice('TRAINING · HOLD CHARGE AT THE FOCUS STONE');g.save();
    },moonRelease);
   },moonGrowth);
  });
 }else{
  g.dialog('Piccolo','You held your ground and landed a clean hit. Keep practicing the Masenko. Hold your hands high, gather your Ki, then send it forward. The Saiyans are coming. Stay close to me when they land.',[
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
 moon=null;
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
 if(sparKOTimer===0&&['report','moon','final'].includes(state.stage))return [{...camp,conversation:true,storyDraw:c=>{
  root.KiCast?.draw(c,'piccolo',camp.x,camp.y,{dir:'down'});
  marker(c,camp.x,camp.y-46);
 }}];
 return [];
}
function save(){
 const p=actor();
 return {...state,position:active()?localCheckpoint(p):state.suspended?state.position:null};
}
function load(data){
 state=fresh();moon=null;chargeTime=0;sparKOTimer=0;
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
function moonBeat(phase,speaker,text,label,advance,hold=0){
 if(!moonArt){
  const ape=new Image(),tree=new Image();
  ape.src='assets/gohan-great-ape/moon-poses.webp';
  tree.src='assets/ki-fighter-art-library/master-art-pack/27_world/vegetation/tree-round.png';
  moonArt={ape,tree};
 }
 moon={phase,start:performance.now(),action:null};
 const beat=moon;
 const action=game().dialog(speaker,text,[{label,primary:true,run:advance}]);
 beat.action=action;
 if(!hold||moonReduced.matches)return;
 action.disabled=true;
 setTimeout(()=>{
  if(moon!==beat||!action.isConnected)return;
  action.disabled=false;
  action.focus({preventScroll:true});
 },hold*1000);
}
function moonScene(){return !!moon?.action?.closest('dialog')?.open}
function drawApe(c,frame,x,y,size,alpha){
 const {ape}=moonArt;
 if(!ape.naturalWidth)return;
 const cell=ape.naturalWidth/6,foot=500/512;
 c.save();
 c.globalAlpha=alpha;
 c.drawImage(ape,cell*frame,0,cell,ape.naturalHeight,x-size/2,y-size*foot,size,size);
 c.restore();
}
function paintMoonScene(c,w,h){
 const t=moonReduced.matches?3:(performance.now()-moon.start)/1000;
 const looking=moon.phase==='look',releasing=moon.phase==='release';
 const impact=.74,shattered=releasing&&t>=impact;
 const mx=w*.73,my=h*.17,r=Math.min(w,h)*.068;
 const x=w*.40,y=h*.63,px=w*.73;
 const size=Math.min(w*.65,h*.47);
 c.save();
 c.imageSmoothingEnabled=true;
 const sky=c.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#121937');sky.addColorStop(.64,'#465279');sky.addColorStop(1,'#273c3e');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 for(let i=0;i<30;i++){
  c.fillStyle=i%3===0?'#a6abce':'#e2d6b1';
  c.fillRect(w*((i*31%101)/101),h*((i*17%47)/110),i%3===0?.55:.85,.65);
 }
 if(!shattered){
  const glow=c.createRadialGradient(mx,my,r*.5,mx,my,r*2.2);
  glow.addColorStop(0,'#fff1bb83');glow.addColorStop(1,'#e7e4ba00');
  c.fillStyle=glow;c.fillRect(mx-r*2.2,my-r*2.2,r*4.4,r*4.4);
  c.fillStyle='#fff4cb';c.beginPath();c.arc(mx,my,r,0,Math.PI*2);c.fill();
  c.fillStyle='#c6bca570';
  for(const [dx,dy,k] of [[-.29,-.27,.27],[.28,.12,.31],[-.29,.46,.13]]){
   c.beginPath();c.arc(mx+r*dx,my+r*dy,r*k,0,Math.PI*2);c.fill();
  }
 }else if(!moonReduced.matches&&t-impact<.55){
  const age=t-impact;
  c.globalAlpha=1-age/.55;c.fillStyle='#fff0ba';
  for(let i=0;i<15;i++){
   const angle=i*2.4,travel=r*(.4+age*(3+i%4));
   c.fillRect(mx+Math.cos(angle)*travel,my+Math.sin(angle)*travel,1+i%3,1+i%2);
  }
  c.globalAlpha=1;
 }
 const ground=c.createLinearGradient(0,h*.52,0,h);
 ground.addColorStop(0,'#425653');ground.addColorStop(.45,'#344240');ground.addColorStop(1,'#202f32');
 c.fillStyle=ground;c.beginPath();
 c.moveTo(0,h*.58);c.quadraticCurveTo(w*.46,h*.43,w,h*.57);
 c.lineTo(w,h);c.lineTo(0,h);c.fill();
 const {tree}=moonArt;
 if(tree.naturalWidth){
  c.save();c.filter='brightness(.48) saturate(.7)';
  for(const [at,foot,scale] of [[.02,.59,.36],[.15,.54,.22],[.94,.54,.25],[1.02,.62,.36]]){
   const tall=h*scale,wide=tall*tree.naturalWidth/tree.naturalHeight;
   c.drawImage(tree,w*at-wide/2,h*foot-tall,wide,tall);
  }
  c.restore();
 }
 const grow=Math.max(0,Math.min(1,(t-.22)/1.22));
 const fade=shattered?Math.min(1,(t-impact)/.77):0;
 if(looking||(!releasing&&grow<.37)||fade>.56){
  const alpha=looking?1:releasing?Math.min(1,(fade-.56)/.35):1-grow/.37;
  root.KiCast?.draw(c,'gohan',x,y,{dir:'right',alpha,fall:shattered?.85:0});
 }
 if(!looking&&fade<1){
  const frame=releasing?(shattered?(fade<.49?4:5):2):grow<.41?0:grow<.78?1:t<2.5?3:2;
  const scale=releasing?1-fade*.52:.44+grow*.56;
  const alpha=releasing?1-fade:Math.min(1,grow*3.1);
  c.fillStyle='rgba(19,30,40,'+alpha*.49+')';c.beginPath();
  c.ellipse(x,y+1,size*.29*scale,3*scale,0,0,Math.PI*2);c.fill();
  drawApe(c,frame,x,y,size*scale,alpha);
 }
 root.KiCast?.draw(c,'piccolo',px,y,{dir:looking?'left':'up',lean:releasing&&t<impact?.12:0});
 if(releasing&&t<impact&&!moonReduced.matches){
  const sx=px,sy=y-28;
  const travel=Math.max(0,(t-.18)/(impact-.18));
  const bx=sx+(mx-sx)*travel,by=sy+(my-sy)*travel;
  const aura=c.createRadialGradient(bx,by,0,bx,by,9);
  aura.addColorStop(0,'#fffef1');aura.addColorStop(.32,'#ffedb0');aura.addColorStop(1,'#ffc26000');
  c.fillStyle=aura;c.fillRect(bx-9,by-9,18,18);
  if(travel>0){
   c.strokeStyle='#ffda81';c.lineWidth=1.6;c.beginPath();
   c.moveTo(bx,by);c.lineTo(bx-(mx-sx)*.11,by-(my-sy)*.11);c.stroke();
  }
 }
 c.restore();
}
root.KiGohanTraining={title,active,completed,available,begin,moonScene,paintMoonScene,nearby,interact,update,onDefeat,objective,objectiveTarget,objects,save,load,suspend,resume};
})(window);
