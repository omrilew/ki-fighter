/* The relay raid and Guldo’s interception. Only story progress is saved. */
(function(root){
'use strict';
const game=()=>root.KiGame;
const camp={x:1511,y:347},relay={x:1584,y:302},cache={x:1584,y:330};
const hideout={x:1127,y:441},basin={x:1376,y:482},guldoSpot={x:1418,y:476};
const pod={x:1436,y:449,rx:10,ry:6};
const guldo={id:'namek-ginyu-guldo',...guldoSpot,kind:'soldier',variant:'ginyu-guldo',
 name:'Guldo',bossName:'Guldo',boss:true,radius:130};
const fighters=[
 {id:'namek-relay-sentry',x:1545,y:336,kind:'soldier',variant:'frieza-green-horn',name:'Relay Sentry',radius:115},
 {id:'namek-relay-captain',x:1607,y:342,kind:'ninja',variant:'frieza-tusked-heavy',name:'Relay Captain',bossName:'Relay Captain',boss:true,radius:130}
];
const objectives={briefing:'Speak to Raditz at the refuge',approach:'Scout the Frieza Force relay',
 sentry:'Clear the relay entrance',captain:'Defeat the relay captain',recover:'Recover the stolen Dragon Ball'};
const ginyuObjectives={complete:'Warn Bulma at the hideout',intercept:'Intercept the pod in the southern basin',
 guldo:'Defeat Guldo',regroup:'Speak to Raditz',reinforcements:'Guldo defeated · Ginyu Force inbound'};
const rally={x:1392,y:496};
const order=[...Object.keys(objectives),...Object.keys(ginyuObjectives)];
const shipmentRecovered=()=>order.indexOf(stage)>=order.indexOf('complete');
const basinOpen=()=>shipmentRecovered()&&stage!=='complete';
let stage='briefing',scene=null,ally=null;
const image=new Image();
image.src='assets/ki-fighter-art-library/master-art-pack/20_items_ui/item-dragonball-2.png';
function opponent(){return stage==='sentry'?fighters[0]:stage==='captain'?fighters[1]:stage==='guldo'?guldo:null}
function target(refuge){
 const enemy=opponent();
 if(enemy)return game().enemies().find(e=>e.id===enemy.id)||enemy;
 return {briefing:refuge,approach:camp,recover:cache,complete:hideout,intercept:basin,regroup:rally}[stage]||null;
}
function nearby(refuge){
 const p=game().player,at=target(refuge);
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
function interact(refuge,cleanup){
 if(!nearby(refuge))return false;
 if(stage==='briefing')sequence([
  ['Raditz','I picked up a shipment order on the scouter. A patrol took a Dragon Ball to the relay across the eastern channel.'],
  ['Goku','Then we’ll get it back together. Let’s land on the western shore and approach on foot.']
 ],refuge,()=>{stage='approach';game().selectStoryFighter('goku')});
 else if(stage==='approach')sequence([
  ['Raditz','The sentry is between us and the relay. I’ll flank him. Watch for the captain’s Ki shots.'],
  ['Goku','Ready when you are.']
 ],camp,()=>{cleanup();stage='sentry';ally=null});
 else if(stage==='recover')sequence([
  ['Goku','Two stars. That makes two Dragon Balls with the one Guru gave us.'],
  ['Raditz','The captain sent a distress call. Frieza is calling in the Ginyu Force to pick up the remaining balls.'],
  ['Goku','We’d better get word to Bulma before they land.']
 ],cache,()=>{
  stage='complete';
  ally=null;
  game().notice('TWO-STAR DRAGON BALL ACQUIRED');
 });
 else if(stage==='complete')sequence([
  ['Bulma','Five pods just dropped out of orbit. One broke formation over the southern basin.'],
  ['Raditz','That’ll be their scout. If he marks this hideout, the others will know where we’re keeping the Dragon Balls.'],
  ['Goku','Leave the balls here. We’ll head south and stop him before he reports back.']
 ],hideout,()=>{stage='intercept';game().selectStoryFighter('goku')});
 else if(stage==='intercept')sequence([
  ['Guldo','Two Saiyans? Hold still. I can stop you both without breaking a sweat.'],
  ['Raditz','Look at the ground when he holds his breath. Get clear of that ring before he lets it go.'],
  ['Goku','Right. We hit him when he’s catching his breath.']
 ],basin,()=>{cleanup();stage='guldo';ally=null});
 else sequence([
  ['Raditz','Guldo’s scouter already sent his last position. Four more pods are closing in.'],
  ['Goku','Then we keep them here, away from Bulma and the Dragon Balls.']
 ],rally,()=>{stage='reinforcements'});
 return true;
}
function update(dt){
 const details=opponent();
 if(!details)return;
 const g=game();
 let enemy=g.enemies().find(e=>e.id===details.id);
 if(!enemy){
  g.spawnEnemy(details===guldo
   ?{...guldo,level:11,hpScale:2.45,powerScale:.66,specialCd:1.65,attackArc:1.04,attackLunge:68,commitWindup:true}
   :{...details,level:9,hpScale:details.boss?2.15:1.42,powerScale:details.boss?.72:.78,
    attackReach:31,attackWindup:.52,attackLunge:55,attackRecovery:.38,commitWindup:true});
  enemy=g.enemies().find(e=>e.id===details.id);
 }
 if(!enemy||enemy.hp<=0)return;
 const landing=details===guldo?basin:camp;
 ally??={x:landing.x+5,y:landing.y+(details===guldo?33:14),distance:0,faceAngle:0,cd:.85,stride:0};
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
 const flankAngle=details===guldo?Math.atan2(enemy.y+38-ally.y,enemy.x-ally.x):angle;
 ally.stride=distance>48?1:0;
 if(ally.stride){
  const x=ally.x,y=ally.y;
  g.moveAlly(ally,Math.cos(flankAngle)*62*dt,Math.sin(flankAngle)*62*dt);
  ally.distance+=Math.hypot(ally.x-x,ally.y-y);
 }else if(ally.cd<=0&&enemy.engaged&&g.activeFighter!=='raditz'){
  ally.attack={time:0,windup:.31,ranged:true};
  ally.cd=2.9;
 }
}
function defeat(enemy){
 if(opponent()?.id!==enemy.id)return false;
 if(ally)ally.attack=null;
 stage=stage==='sentry'?'captain':stage==='captain'?'recover':'regroup';
 game().save();
 return true;
}
function retry(){
 if(!opponent())return false;
 const g=game(),p=g.player;
 for(const enemy of [...fighters,guldo])g.removeEnemy(enemy.id);
 g.clearCombatEffects();
 ally=null;
 Object.assign(p,stage==='guldo'?basin:camp,{hp:p.max,ki:p.mki,hurt:0,inv:1,vx:0,vy:0,fly:false});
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
function basinActors(){
 return [
  {y:pod.y,storyDraw:c=>root.KiToonBuildings.draw(c,'pod',pod.x,pod.y,34)},
  ...[['tree',1343,462,27],['rocks',1469,486,22],['shrubs',1427,521,22],
   ['rocks',1359,507,14],['tree',1458,520,25]].map(([kind,x,y,size])=>({
    y,storyDraw:c=>root.KiNamekVisuals.draw(c,kind,x,y,size)
   }))
 ];
}
function drawGuldo(c,x,y,t,talk=false){
 root.KiEncounterSprites.draw(c,{variant:guldo.variant,x,y,talk},Math.PI,t);
}
function actors(from){
 const list=[{y:relay.y,storyDraw:scenery},...[
  ['tree',1491,320,27],['rocks',1520,371,21],['shrubs',1552,365,17],
  ['tree',1635,314,29],['rocks',1627,365,22],['shrubs',1562,293,17]
 ].map(([kind,x,y,size])=>({y,storyDraw:c=>root.KiNamekVisuals.draw(c,kind,x,y,size)}))];
 if(basinOpen())list.push(...basinActors());
 if(stage==='intercept')list.push({y:guldoSpot.y,storyDraw:c=>drawGuldo(c,guldoSpot.x,guldoSpot.y,performance.now()/1000)});
 const at=({briefing:{x:from.x-15,y:from.y+10},approach:{x:camp.x+15,y:camp.y},
  complete:{x:hideout.x-16,y:hideout.y+8},regroup:{x:rally.x+12,y:rally.y},reinforcements:{x:rally.x+12,y:rally.y}})[stage]||ally;
 if(at&&game().activeFighter!=='raditz'){
  list.push({y:at.y,storyDraw:c=>{
   if(at===ally&&root.KiStory.drawRaditzCompanion(c,ally))return;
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
 else if(shot===hideout)root.KiNamekVisuals.building(c,'hall',1100,431,84);
 else if(shot===basin||shot===rally){
  for(const prop of basinActors())prop.storyDraw(c);
 }else{
  const {x,y}=root.KiNamekElder.house;
  root.KiNamekVisuals.building(c,'sanctuary',x,y,102);
 }
 root.KiCast.draw(c,'goku',shot.x-20,shot.y+13,{dir:'right',talk:speaker==='Goku',t});
 const intercept=shot===basin;
 root.KiCast.draw(c,'raditz',shot.x+(intercept?1:20),shot.y+(intercept?25:11),
  {dir:intercept?'right':'left',talk:speaker==='Raditz',t});
 if(shot===hideout)root.KiCast.draw(c,'bulma',shot.x+9,shot.y-10,{dir:'down',talk:speaker==='Bulma',t});
 if(shot===basin)drawGuldo(c,shot.x+43,shot.y-7,t,speaker==='Guldo');
 if(shot===cache)drawBall(c,t);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiNamekRelay={
 relay,basin,pod,basinOpen,target,nearby,interact,update,defeat,retry,actors,paint,
 cutscene:()=>scene?.button?.closest('dialog')?.open?'relay':null,
 save:()=>({stage,balls:shipmentRecovered()?[2]:[]}),
 load(data){stage=order.includes(data?.stage)?data.stage:'briefing';scene=null;ally=null},
 resume(){if(opponent())game().selectStoryFighter('goku')},
 canFly:()=>!opponent(),objective:()=>objectives[stage]||ginyuObjectives[stage],
 journal:()=>{
  const chapter=shipmentRecovered()?ginyuObjectives:objectives;
  return {title:shipmentRecovered()?'The Ginyu Force Arrives':'The Stolen Shipment',
   steps:Object.entries(chapter).map(([key,label])=>({
    label,state:key===stage&&key!=='reinforcements'?'current':order.indexOf(stage)>=order.indexOf(key)?'done':'pending'
   }))};
 }
};
})(window);
