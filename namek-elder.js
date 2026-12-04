/* Dende leads the Earthlings to the Grand Elder and his Dragon Ball. */
(function(root){
'use strict';
const geo=root.KiNamekGeo;
const gate=geo.at(1330,342),house=geo.at(1371,299),audience=geo.at(1371,317);
const guards=[
 {id:'namek-elder-scout-west',x:1306,y:327,variant:'frieza-crimson-crest'},
 {id:'namek-elder-scout-east',x:1404,y:338,variant:'frieza-silver-scouter'}
].map(geo.place);
const labels={briefing:'Ask Dende about the Grand Elder',approach:'Meet Nail at the Grand Elder’s refuge',
 defense:'Defend the refuge',audience:'Speak to the Grand Elder'};
const phases=[...Object.keys(labels),'complete'];
const game=()=>root.KiGame;
let stage='briefing',defeated=new Set(),scene=null;
const images={};
const ball=new Image();
ball.src='assets/ki-fighter-art-library/master-art-pack/20_items_ui/item-dragonball-1.png';
function draw(c,id,x,y,elapsed=0,gesture=false,row=0){
 if(!images[id]){
  images[id]=new Image();
  images[id].src='assets/namek-elder/'+id+'.png?v=approved-1';
 }
 const sprite=images[id];
 if(!sprite.naturalWidth)return;
 const width=id==='guru'?65:40;
 const gestureFrame=Math.floor(elapsed/(id==='guru'?.44:.19));
 const frame=gesture?(id==='guru'?Math.min(3,gestureFrame):gestureFrame%4):Math.floor(elapsed*2)%2;
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(sprite,frame*128,row*192,128,192,x-width/2,y-width*180/128,width,width*1.5);
 c.restore();
}
function target(hideout){
 if(stage==='defense'){
  const pending=guards.find(e=>!defeated.has(e.id));
  return game().enemies().find(e=>e.id===pending?.id)||pending||audience;
 }
 return {briefing:hideout,approach:gate,audience}[stage]||null;
}
function nearby(hideout){
 const p=game().player,at=target(hideout);
 return stage!=='defense'&&at&&!p.fly&&Math.hypot(p.x-at.x,p.y-at.y)<23;
}
function sequence(lines,onFinish){
 let i=0;
 function next(){
  const [speaker,line,shot]=lines[i],last=i===lines.length-1;
  const button=game().dialog(speaker,line,[{label:last?'Continue':'Next',primary:true,run:()=>{
   if(!last){i++;next();return}
   scene=null;game().closeDialog();onFinish();game().save();
  }}]);
  scene={speaker,shot,button,started:performance.now()};
 }
 next();
}
function interact(hideout,cleanup){
 if(!nearby(hideout))return false;
 if(stage==='briefing')sequence([
  ['Dende','The Grand Elder lives across the eastern channel. Nail guards his home. I can show you where to land.','hideout'],
  ['Gohan','Let’s go. If he knows where the Dragon Balls are, we can reach them before Frieza does.','hideout']
 ],()=>{stage='approach';game().selectStoryFighter('gohan')});
 else if(stage==='approach')sequence([
  ['Nail','Dende. I’m glad you’re safe. The Grand Elder will see you.','gate'],
  ['Dende','Two soldiers followed us from the channel!','gate'],
  ['Gohan','Get inside with Nail. I’ll keep them away from the house.','gate']
 ],()=>{cleanup();stage='defense'});
 else sequence([
  ['Grand Elder Guru','Dende told me how you protected him. Come closer, child. There is strength in you that you have yet to find.','audience'],
  ['Gohan','It feels like my Ki just got a whole lot stronger.','audience'],
  ['Grand Elder Guru','Take the One-Star Dragon Ball. Find the others and keep them from Frieza. Dende can speak the words when the time comes.','ball']
 ],()=>{
  const g=game();
  stage='complete';
  g.selectStoryFighter('goku');
  g.notice('ONE-STAR DRAGON BALL ACQUIRED');
 });
 return true;
}
function update(){
 if(stage!=='defense')return;
 const g=game();
 for(const e of guards){
  if(defeated.has(e.id)||g.enemies().some(other=>other.id===e.id))continue;
  g.spawnEnemy({...e,kind:'soldier',name:'Frieza Force Pursuer',level:6,hpScale:.78,powerScale:.72,
   radius:110,attackReach:29,attackWindup:.46,attackLunge:58,attackRecovery:.34});
 }
}
function defeat(e){
 if(stage!=='defense'||!guards.some(guard=>guard.id===e.id))return false;
 defeated.add(e.id);
 if(guards.every(guard=>defeated.has(guard.id)))stage='audience';
 game().save();
 return true;
}
function retry(){
 if(stage!=='defense')return false;
 const g=game(),p=g.player;
 for(const guard of guards)g.removeEnemy(guard.id);
 Object.assign(p,gate,{hp:p.max,ki:p.mki,hurt:0,inv:1,vx:0,vy:0,fly:false});
 g.clearCombatEffects();g.save();
 return true;
}
function load(data){
 stage=phases.includes(data?.stage)?data.stage:'briefing';
 defeated=new Set(guards.filter(e=>Array.isArray(data?.defeated)&&data.defeated.includes(e.id)).map(e=>e.id));
 if(stage==='defense'&&defeated.size===guards.length)stage='audience';
 scene=null;
}
function actors(hideout){
 const objects=[{y:house.y,storyDraw:c=>root.KiNamekVisuals.building(c,'sanctuary',house.x,house.y,102)}];
 if(stage==='briefing'){
  objects.push({y:hideout.y+9,storyDraw:c=>root.KiNamekVillage.drawDende(c,{x:hideout.x-18,y:hideout.y+9},performance.now()/1000)});
 }else if(stage==='approach'||stage==='defense'){
  objects.push({y:gate.y-11,storyDraw:c=>draw(c,'nail',gate.x+9,gate.y-11,performance.now()/1000,stage==='defense')});
 }
 return objects;
}
function paint(c,w,h,background,hideout){
 const t=(performance.now()-scene.started)/1000;
 const at=scene.shot==='hideout'?hideout:scene.shot==='gate'?gate:audience;
 const meeting=scene.shot==='audience'||scene.shot==='ball';
 // The audience frames sit a little higher so the seated Elder keeps his head in shot.
 const scale=1.26+(1-Math.exp(-t*3))*.13,baseline=h*(w<h?.40:.52),focusY=at.y-(meeting?8:0);
 c.save();c.translate(w/2,baseline);c.scale(scale,scale);c.translate(-at.x,-focusY);
 background(c,at.x-w/(2*scale),focusY-baseline/scale,w/scale,h/scale,false);
 const stageCast=root.KiNamekVisuals.stage;
 // Gohan and Dende hold the left of frame; the host of each shot holds the right.
 const gohan={x:at.x-(meeting?42:30),y:at.y+(meeting?4:6)},dende={x:at.x-(meeting?16:4),y:at.y+(meeting?5:8)};
 const cast=[
  {id:'gohan',...gohan,draw:c=>root.KiCast.draw(c,'gohan',gohan.x,gohan.y,{dir:'right',t,talk:scene.speaker==='Gohan'})},
  {id:'dende',...dende,draw:c=>root.KiNamekVillage.drawDende(c,dende,t,false,scene.speaker==='Dende')}
 ];
 if(meeting){
  const wall=c.createRadialGradient(at.x,at.y-28,6,at.x,at.y-19,108);
  wall.addColorStop(0,'#61756a');wall.addColorStop(1,'#243b3a');
  c.fillStyle=wall;c.fillRect(at.x-190,at.y-150,380,280);
  c.fillStyle='#485951';c.beginPath();c.ellipse(at.x,at.y+1,79,45,0,0,Math.PI*2);c.fill();
  c.fillStyle='#667a6c';c.beginPath();c.ellipse(at.x,at.y-7,76,43,0,0,Math.PI*2);c.fill();
  c.strokeStyle='#8c9f8f';c.lineWidth=.9;c.stroke();
  c.strokeStyle='#9da9965e';c.beginPath();c.ellipse(at.x,at.y-7,69,38,0,0,Math.PI*2);c.stroke();
  for(const dx of [-63,63]){
   c.fillStyle='#72887b';c.fillRect(at.x+dx-3,at.y-68,6,36);
   c.fillStyle='#91a49a';c.fillRect(at.x+dx-4,at.y-33,8,3);
  }
  cast.push({id:'guru',x:at.x+28,y:at.y-2,draw:c=>draw(c,'guru',at.x+28,at.y-2,t,true)});
  stageCast(c,cast);
  if(scene.shot==='audience'){
   const glow=c.createRadialGradient(gohan.x,gohan.y-26,1,gohan.x,gohan.y-26,27);
   glow.addColorStop(0,'#fff4ad90');glow.addColorStop(1,'#ffe98b00');
   c.save();c.globalAlpha=.45+.35*Math.sin(t*3)**2;c.fillStyle=glow;
   c.fillRect(gohan.x-28,gohan.y-54,56,56);c.restore();
  }
 }else{
  if(scene.shot==='gate'){
   cast.push({y:house.y,draw:c=>root.KiNamekVisuals.building(c,'sanctuary',house.x,house.y,102)});
   cast.push({id:'nail',x:at.x+26,y:at.y+2,draw:c=>draw(c,'nail',at.x+26,at.y+2,t,scene.speaker==='Nail',2)});
  }else cast.push({id:'bulma',x:at.x+24,y:at.y+3,draw:c=>root.KiCast.draw(c,'bulma',at.x+24,at.y+3,{dir:'left',t})});
  stageCast(c,cast);
 }
 if(scene.shot==='ball'){
  const x=at.x+6,y=at.y-17+Math.sin(t*3)*1.4;
  if(ball.naturalWidth)c.drawImage(ball,x-5,y-5,10,10);
 }
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiNamekElder={
 drawGuru:(c,x,y,t,talk)=>draw(c,'guru',x,y,t,talk),
 house,drawNail:(c,x,y,t,talking,row)=>draw(c,'nail',x,y,t,talking,row),nearby,target,interact,update,defeat,retry,actors,paint,load,
 cutscene:()=>scene?.button?.closest('dialog')?.open?'elder':null,
 save:()=>({stage,defeated:[...defeated],balls:stage==='complete'?[1]:[]}),
 objective:()=>labels[stage]||(stage==='complete'?'One-Star Dragon Ball secured':''),
 canFly:()=>stage!=='defense',potentialUnlocked:()=>stage==='complete',
 resume:()=>{if(['approach','defense','audience'].includes(stage))game().selectStoryFighter('gohan')},
 journal:()=>({title:'The Grand Elder',steps:Object.entries(labels).map(([key,label],i)=>({
  label,state:key===stage?'current':phases.indexOf(stage)>i?'done':'pending'
 }))})
};
})(window);
