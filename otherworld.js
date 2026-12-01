/* Chapter Two opens after Raditz. Local coordinates, independent of Earth. */
(function(root){
'use strict';
const start={x:95,y:282}, landing={x:1380,y:282}, planet={x:1528,y:282};
const kai={x:1567,y:244}, exit={x:1473,y:264};
const gates=[{x:432},{x:830},{x:1190}];
const stations=[{x:1478,y:318},{x:1583,y:340},{x:1613,y:268}];
const floor=76;
const stages=['road','meet','gravity','report','complete'];
const title='Chapter Two · Rivals on Snake Way';
const game=()=>root.KiGame;
const roadY=x=>282+Math.sin(Math.PI*(x-start.x)/(landing.x-start.x)*4)*52;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const within=(p,q,r)=>distance(p,q)<r;
let state=fresh();
function fresh(){return {stage:'road',gate:0,station:0,active:false,origin:null,position:null}}
let art;
function sprites(){
 if(!art){
  art={};
  for(const [key,path] of Object.entries({
   house:'assets/ki-fighter-art-library/master-art-pack/27_world/buildings/bldg-capsulehome.png',
   kai:'assets/otherworld/king-kai.webp',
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
 if(story?.stage!=='victory')return null;
 const at=story.save().raditzAt||[2668,270];
 return {x:at[0]-28,y:at[1]+22};
}
function objective(){
 if(!state.active)return portal()&&state.stage!=='complete'?'Enter Snake Way':null;
 switch(state.stage){
  case 'road':return state.gate<gates.length?`Cross Snake Way · ${state.gate}/${gates.length}`:'Reach King Kai’s planet';
  case 'meet':return 'Meet King Kai';
  case 'gravity':return `Gravity training · ${state.station}/${stations.length}`;
  case 'report':return 'Report to King Kai';
  default:return 'Return to Earth';
 }
}
function region(){return state.active?(game().player.x<1434?'Snake Way':'King Kai’s Planet'):null}
function solid(x,y){
 return !((x>66&&x<1448&&Math.abs(y-roadY(Math.min(landing.x,x)))<floor/2)||
    Math.hypot((x-planet.x)/131,(y-planet.y)/106)<1);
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
function enter(){
 const g=game(),p=g.player;
 state.origin={x:p.x,y:p.y,fighter:g.activeFighter};
 state.active=true;
 g.switchRealm(true);
 warp(p,checkpoint());
 g.notice(region());g.save();
}
function leave(){
 const g=game(),p=g.player,origin=state.origin||portal()||{x:2635,y:288};
 state.active=false;
 g.switchRealm(false,origin.fighter);
 warp(p,origin);
 state.origin=null;state.position=null;
 g.notice('RETURNED TO EARTH');g.save();
}
function nearby(){
 const p=game()?.player;if(!p)return false;
 if(!state.active){const gate=portal();return !!gate&&within(p,gate,32)}
 return (state.stage!=='road'&&(within(p,kai,30)||within(p,exit,18)))||within(p,start,22);
}
function interact(){
 if(!nearby())return false;
 const g=game(),p=g.player;
 if(!state.active){
  g.dialog(title,'Beyond this gate, Snake Way leads to King Kai. Follow the road on foot and pass its three waypoints.',[
   {label:'Enter Snake Way',primary:true,run:()=>{g.closeDialog();enter()}},
   {label:'Stay on Earth',run:g.closeDialog}
  ]);
 }else if(within(p,start,22)||within(p,exit,18)){
  g.dialog('Return Gate','Return to Earth? Your training progress is saved.',[
   {label:'Return to Earth',primary:true,run:()=>{g.closeDialog();leave()}},
   {label:'Keep training',run:g.closeDialog}
  ]);
 }else if(state.stage==='meet'){
  g.dialog('King Kai','Welcome, Goku! Gravity is stronger here. Cross the three marked training rings in order, then come back to me.',[
   {label:'Start gravity training',primary:true,run:()=>{state.stage='gravity';g.closeDialog();g.save()}}
  ]);
 }else if(state.stage==='report'){
  g.dialog('King Kai','You found your footing under heavier gravity. Remember the rhythm: focus, then release the power in short bursts.',[
   {label:'Finish training',primary:true,run:()=>{state.stage='complete';g.closeDialog();g.grantExperience(180);g.notice('KING KAI TRAINING COMPLETE · +180 XP');g.save()}}
  ]);
 }else{
  g.dialog('King Kai',state.stage==='complete'?'Earth is counting on you. The return gate is west of here.':'Follow the glowing ring. Take the course in order.',[{label:'Continue',run:g.closeDialog}]);
 }
 return true;
}
function update(){
 const g=game(),p=g.player;
 if(!state.active||!g.isPlaying())return;
 if(state.stage==='road'){
  const next=gates[state.gate];
  if(next&&p.x>=next.x){state.gate++;g.notice(`SNAKE WAY · ${state.gate}/${gates.length}`);g.save()}
  if(state.gate===gates.length&&p.x>=1450){state.stage='meet';g.notice('KING KAI’S PLANET');g.save()}
 }else if(state.stage==='gravity'&&within(p,stations[state.station],13)){
  state.station++;
  if(state.station===stations.length)state.stage='report';
  g.notice(`GRAVITY TRAINING · ${state.station}/${stations.length}`);
  g.save();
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
function background(c,x,y,w,h){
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
 c.lineJoin='round';c.lineCap='round';
 track(c,66,1450);c.strokeStyle='#6e3c57';c.lineWidth=floor+7;c.stroke();
 c.strokeStyle='#a15a70';c.lineWidth=floor;c.stroke();
 c.strokeStyle='#efbb96';c.lineWidth=floor-10;c.stroke();
 c.strokeStyle='#ffe4b4';c.lineWidth=2;c.setLineDash([8,12]);c.stroke();c.setLineDash([]);
 for(let s=94;s<1434;s+=33){
  const py=roadY(s);c.strokeStyle='#c78873';c.lineWidth=1;
  c.beginPath();c.moveTo(s,py-28);c.lineTo(s,py-12);c.moveTo(s,py+12);c.lineTo(s,py+28);c.stroke();
 }
 c.beginPath();c.ellipse(planet.x,planet.y+12,132,106,0,0,Math.PI*2);
 c.fillStyle='#476142';c.fill();
 c.beginPath();c.ellipse(planet.x,planet.y,131,106,0,0,Math.PI*2);
 const grass=c.createLinearGradient(0,planet.y-106,0,planet.y+106);
 grass.addColorStop(0,'#c1e37e');grass.addColorStop(1,'#85b65a');c.fillStyle=grass;c.fill();
 c.strokeStyle='#5b7242';c.lineWidth=3;c.stroke();
 for(let i=0;i<66;i++){
  const ox=Math.sin(i*12.34)*108,oy=Math.cos(i*63.75)*86;
  if(Math.hypot(ox/120,oy/94)<1){
   c.fillStyle=i%4?'#75a75399':'#fff0a3';c.fillRect(planet.x+ox,planet.y+oy,3,i%4?1:2)
  }
 }
 for(const [i,gate] of gates.entries())ring(c,{x:gate.x,y:roadY(gate.x)},i<state.gate?'#a5f0a2':'#fff3b6',i===state.gate);
 ring(c,start,'#ffe294',true);
 if(state.stage!=='road'){
  ring(c,exit,'#ffe294',true);
  if(state.stage==='gravity')stations.forEach((s,i)=>ring(c,s,i<state.station?'#bef8a5':'#ffe89b',i===state.station));
 }
}
function image(c,art,p,width){
 if(!art?.naturalWidth)return;
 const h=width*art.naturalHeight/art.naturalWidth;
 c.imageSmoothingEnabled=true;c.drawImage(art,p.x-width/2,p.y-h,width,h);
}
function actors(){
 const art=sprites();
 return [
  {x:1532,y:227,storyDraw:c=>image(c,art.house,{x:1532,y:227},99)},
  {x:1437,y:233,storyDraw:c=>image(c,art.tree,{x:1437,y:233},48)},
  {x:1609,y:223,storyDraw:c=>image(c,art.tree,{x:1609,y:223},49)},
  {x:1624,y:315,storyDraw:c=>image(c,art.tree,{x:1624,y:315},38)},
  {...kai,storyDraw:c=>{
   image(c,art.kai,kai,33);
   if(state.stage!=='road'){
    c.font='bold 7px system-ui';c.textAlign='center';c.strokeStyle='#343430';c.lineWidth=2;c.strokeText('King Kai',kai.x,kai.y-36);c.fillStyle='#fff0c7';c.fillText('King Kai',kai.x,kai.y-36);
   }
  }}
 ];
}
function map(c){
 const w=c.canvas.width,h=c.canvas.height;
 c.fillStyle='#eec49c';c.fillRect(0,0,w,h);
 c.save();c.scale(w/1720,h/540);
 track(c,66,1450);c.strokeStyle='#a15a70';c.lineWidth=28;c.stroke();
 c.fillStyle='#8bb65a';c.beginPath();c.ellipse(planet.x,planet.y,131,106,0,0,Math.PI*2);c.fill();
 const p=game().player;
 const next=state.stage==='road'?(gates[state.gate]||landing):state.stage==='gravity'?stations[state.station]:state.stage==='complete'?exit:kai;
 c.fillStyle='#fff0a1';c.fillRect(next.x-21,(next.y??roadY(next.x))-24,42,48);
 c.fillStyle='#392644';c.beginPath();c.ellipse(p.x,p.y,17,21,0,0,Math.PI*2);c.fill();c.restore();
}
function save(){
 const p=game()?.player;
 return {...state,position:state.active&&p?{x:p.x,y:p.y}:null};
}
function load(data){
 state=fresh();
 if(!data||!stages.includes(data.stage))return;
 state.stage=data.stage;state.gate=Math.max(0,Math.min(gates.length,Number.isInteger(data.gate)?data.gate:0));
 state.station=Math.max(0,Math.min(state.stage==='gravity'?stations.length-1:stations.length,Number.isInteger(data.station)?data.station:0));
 state.active=data.active===true&&root.KiStory?.stage==='victory';
 state.origin=Number.isFinite(data.origin?.x)&&Number.isFinite(data.origin?.y)?data.origin:null;
 state.position=Number.isFinite(data.position?.x)&&Number.isFinite(data.position?.y)?data.position:null;
}
function resume(){
 if(!state.active)return;
 game().switchRealm(true);
 warp(game().player,state.position&&!solid(state.position.x,state.position.y)?state.position:checkpoint());
}
root.KiOtherWorld={get active(){return state.active},get stage(){return state.stage},title,objective,region,solid,nearby,interact,update,renderPortal,portal,background,actors,map,save,load,resume,
 speed:()=>state.active&&game().player.x>=1434?.67:1};
})(window);
