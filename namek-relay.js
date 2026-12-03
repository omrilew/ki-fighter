/* The stolen Dragon Ball shipment. Only story progress is saved. */
(function(root){
'use strict';
const game=()=>root.KiGame;
const camp={x:1511,y:347},relay={x:1584,y:302},cache={x:1584,y:330};
const fighters=[
 {id:'namek-relay-sentry',x:1545,y:336,kind:'soldier',variant:'frieza-green-horn',name:'Relay Sentry',radius:115},
 {id:'namek-relay-captain',x:1607,y:342,kind:'ninja',variant:'frieza-tusked-heavy',name:'Relay Captain',boss:true,radius:130}
];
const objectives={briefing:'Speak to Raditz at the refuge',approach:'Scout the Frieza Force relay',
 sentry:'Clear the relay entrance',captain:'Defeat the relay captain',recover:'Recover the stolen Dragon Ball'};
const order=[...Object.keys(objectives),'complete'];
let stage='briefing',scene=null,ally=null;
const image=new Image();
image.src='assets/ki-fighter-art-library/master-art-pack/20_items_ui/item-dragonball-2.png';
function opponent(){return stage==='sentry'?fighters[0]:stage==='captain'?fighters[1]:null}
function target(hideout){
 const enemy=opponent();
 if(enemy)return game().enemies().find(e=>e.id===enemy.id)||enemy;
 return {briefing:hideout,approach:camp,recover:cache}[stage]||null;
}
function nearby(hideout){
 const p=game().player,at=target(hideout);
 return !!(at&&!p.fly&&!opponent()&&Math.hypot(at.x-p.x,at.y-p.y)<24);
}
function sequence(lines,shot,finish){
 function show(i){
  const [speaker,text]=lines[i],last=i===lines.length-1;
  const button=game().dialog(speaker,text,[{label:last?'Continue':'Next',primary:true,run:()=>{
   if(!last){show(i+1);return}
   scene=null;
   game().closeDialog();
   finish();
   game().save();
  }}]);
  scene={speaker,shot,button,start:performance.now()};
 }
 show(0);
}
function interact(hideout,cleanup){
 if(!nearby(hideout))return false;
 if(stage==='briefing')sequence([
  ['Raditz','I picked up a shipment order on the scouter. A patrol took a Dragon Ball to the relay across the eastern channel.'],
  ['Goku','Then we’ll get it back together. Let’s land on the western shore and approach on foot.']
 ],hideout,()=>{stage='approach';game().selectStoryFighter('goku')});
 else if(stage==='approach')sequence([
  ['Raditz','The sentry is between us and the relay. I’ll flank him. Watch for the captain’s Ki shots.'],
  ['Goku','Ready when you are.']
 ],camp,()=>{cleanup();stage='sentry';ally=null});
 else sequence([
  ['Goku','Two stars. That makes two Dragon Balls with the one Guru gave us.'],
  ['Raditz','The captain sent a distress call. Frieza is calling in the Ginyu Force to pick up the remaining balls.'],
  ['Goku','We’d better get word to Bulma before they land.']
 ],cache,()=>{
  stage='complete';
  ally=null;
  game().notice('TWO-STAR DRAGON BALL ACQUIRED');
 });
 return true;
}
function update(dt){
 const details=opponent();
 if(!details)return;
 const g=game();
 let enemy=g.enemies().find(e=>e.id===details.id);
 if(!enemy){
  g.spawnEnemy({...details,level:9,hpScale:details.boss?2.15:1.42,powerScale:details.boss?.72:.78,
   attackReach:31,attackWindup:.52,attackLunge:55,attackRecovery:.38,commitWindup:true});
  enemy=g.enemies().find(e=>e.id===details.id);
 }
 if(!enemy||enemy.hp<=0)return;
 ally??={x:camp.x+5,y:camp.y+24,distance:0,faceAngle:0,cd:.85,stride:0};
 const angle=Math.atan2(enemy.y-ally.y,enemy.x-ally.x);
 ally.faceAngle=angle;
 if(ally.attack){
  const attack=ally.attack,previous=attack.time;
  ally.attack.time+=dt;
  if(previous<attack.windup&&attack.time>=attack.windup)g.raditzVolley(ally,enemy,1.4);
  if(attack.time>=attack.windup+.22)ally.attack=null;
  return;
 }
 ally.cd-=dt;
 const distance=Math.hypot(enemy.x-ally.x,enemy.y-ally.y);
 ally.stride=distance>48?1:0;
 if(ally.stride){
  const x=ally.x,y=ally.y;
  g.moveAlly(ally,Math.cos(angle)*62*dt,Math.sin(angle)*62*dt);
  ally.distance+=Math.hypot(ally.x-x,ally.y-y);
 }else if(ally.cd<=0&&enemy.engaged&&g.activeFighter!=='raditz'){
  ally.attack={time:0,windup:.31,ranged:true};
  ally.cd=2.9;
 }
}
function defeat(enemy){
 if(opponent()?.id!==enemy.id)return false;
 if(ally)ally.attack=null;
 stage=stage==='sentry'?'captain':'recover';
 game().save();
 return true;
}
function retry(){
 if(!opponent())return false;
 const g=game(),p=g.player;
 for(const enemy of fighters)g.removeEnemy(enemy.id);
 g.clearCombatEffects();
 ally=null;
 Object.assign(p,camp,{hp:p.max,ki:p.mki,hurt:0,inv:1,vx:0,vy:0,fly:false});
 g.save();
 return true;
}
function scenery(c){
 root.KiNamekVisuals.building(c,'hall',relay.x,relay.y,74);
 const t=performance.now()/1000;
 c.save();
 c.strokeStyle='#273e54';
 c.lineWidth=2;
 c.beginPath();c.moveTo(relay.x+28,relay.y);c.lineTo(relay.x+28,relay.y-46);c.stroke();
 c.fillStyle=Math.sin(t*5)>.1?'#ffdd97':'#b66950';
 c.beginPath();c.arc(relay.x+28,relay.y-46,2.4,0,Math.PI*2);c.fill();
 c.restore();
}
function drawBall(c,t){
 if(!image.naturalWidth)return;
 c.drawImage(image,cache.x-6,cache.y-13+Math.sin(t*3)*1.3,12,12);
}
function actors(from){
 const list=[{y:relay.y,storyDraw:scenery},...[
  ['tree',1491,320,27],['rocks',1520,371,21],['shrubs',1552,365,17],
  ['tree',1635,314,29],['rocks',1627,365,22],['shrubs',1562,293,17]
 ].map(([kind,x,y,size])=>({y,storyDraw:c=>root.KiNamekVisuals.draw(c,kind,x,y,size)}))];
 const at=stage==='briefing'?{x:from.x-15,y:from.y+10}:stage==='approach'?{x:camp.x+15,y:camp.y}:ally;
 if(at&&stage!=='complete'&&game().activeFighter!=='raditz'){
  list.push({y:at.y,storyDraw:c=>{
   if(ally&&root.KiStory.drawRaditzCompanion(c,ally))return;
   root.KiCast.draw(c,'raditz',at.x,at.y,{dir:'right'});
  }});
 }
 if(stage==='recover')list.push({y:cache.y,storyDraw:c=>drawBall(c,performance.now()/1000)});
 return list;
}
function paint(c,w,h,background){
 const {shot,speaker,start}=scene,t=(performance.now()-start)/1000;
 const k=1.27+(1-Math.exp(-t*3))*.13,baseline=h*(w<h?.4:.52);
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-shot.x,-shot.y);
 background(c,shot.x-w/(2*k),shot.y-baseline/k,w/k,h/k,false);
 if(shot===camp||shot===cache)scenery(c);
 else{
  const {x,y}=root.KiNamekElder.house;
  root.KiNamekVisuals.building(c,'sanctuary',x,y,102);
 }
 root.KiCast.draw(c,'goku',shot.x-20,shot.y+13,{dir:'right',talk:speaker==='Goku',t});
 root.KiCast.draw(c,'raditz',shot.x+20,shot.y+11,{dir:'left',talk:speaker==='Raditz',t});
 if(shot===cache)drawBall(c,t);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiNamekRelay={
 relay,target,nearby,interact,update,defeat,retry,actors,paint,
 cutscene:()=>scene?.button?.closest('dialog')?.open?'relay':null,
 save:()=>({stage,balls:stage==='complete'?[2]:[]}),
 load(data){stage=order.includes(data?.stage)?data.stage:'briefing';scene=null;ally=null},
 resume(){if(opponent())game().selectStoryFighter('goku')},
 canFly:()=>!opponent(),objective:()=>objectives[stage]||'Two Dragon Balls secured',
 journal:()=>({title:'The Stolen Shipment',steps:Object.entries(objectives).map(([key,label],i)=>({
  label,state:key===stage?'current':order.indexOf(stage)>i?'done':'pending'
 }))})
};
})(window);
