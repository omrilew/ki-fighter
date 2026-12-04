/* The advance party's flashback at Moori's village. */
(function(root){
'use strict';
const geo=root.KiNamekGeo;
const trail=geo.at(1108,333),square=geo.at(1099,290),shelter=geo.at(1158,329);
const child=geo.at(1091,277);
const huts=[geo.at(1048,280),{...geo.at(1117,260),hall:true},geo.at(1175,292)];
const guard=[
 {id:'namek-village-west',x:1068,y:302,variant:'frieza-orange-cyclops'},
 {id:'namek-village-east',x:1135,y:293,variant:'frieza-gold-reptile'}
].map(geo.place);
const steps=['available','approach','fight','rescue','escort','complete'];
const labels={
 available:'Hear Gohan’s account',approach:'Investigate the village',fight:'Drive back the scouts',
 rescue:'Reach Dende',escort:'Escort Dende to the cove'
};
const g=()=>root.KiGame;
const moveTo=(actor,at)=>Object.assign(actor,at,{vx:0,vy:0,fly:false});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let stage='available',cleared=new Set(),dende={...child},scene=null;
const active=()=>!['available','complete'].includes(stage);
const art={};
function body(c,actor,t,step=false,talking=false){
 const action=step?'walk':talking?'talk':'idle';
 if(!art[action]){
  art[action]=new Image();
  art[action].src='assets/namek-village/dende-'+action+'.png?v=approved-1';
 }
 const image=art[action];
 if(!image.naturalWidth)return;
 const frame=step?Math.floor((actor.travel??0)/3.6)%4:talking?Math.floor(t*7)%5:Math.floor(t*2)%2;
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*128,(actor.row??0)*192,128,192,actor.x-13,actor.y-36,25.6,38.4);
 c.restore();
}
function target(hideout){
 const points={available:hideout,approach:square,
  rescue:child,escort:shelter};
 if(stage==='fight'){
  const pending=guard.find(e=>!cleared.has(e.id));
  return g().enemies().find(e=>e.id===pending?.id)||pending;
 }
 return points[stage]||null;
}
function nearby(hideout){
 const at=target(hideout),p=g().player;
 return at&&!p.fly&&stage!=='fight'&&distance(p,at)<22&&
  (stage!=='escort'||distance(dende,shelter)<24);
}
function talk(lines,done){
 let beat=0;
 function draw(){
  const [speaker,line,shot]=lines[beat],last=beat===lines.length-1;
  const button=g().dialog(speaker,line,[{label:last?'Continue':'Next',primary:true,run:()=>{
   if(!last){beat++;draw();return}
   scene=null;g().closeDialog();done();g().save();
  }}]);
  scene={shot,speaker,button,at:performance.now()};
 }
 draw();
}
function interact(hideout,cleanup){
 if(!nearby(hideout))return false;
 if(stage==='available')talk([
  ['Bulma','Before you arrived, Gohan and Krillin saw Frieza’s men attack Moori’s village. Gohan, tell your father what happened.','hideout'],
  ['Gohan','The elder broke their scouters. When we saw that kid was still alive, we had to get him out.','hideout']
 ],()=>{
  cleanup();
  stage='approach';moveTo(g().player,trail);g().selectStoryFighter('gohan');
 });
 else if(stage==='approach')talk([
  ['Krillin','The elder destroyed the scouters they were using to find the villages. Frieza’s group moved on, but two soldiers are still here.','village'],
  ['Gohan','There’s someone behind that dome. I’ll draw the soldiers away.','village']
 ],()=>{stage='fight'});
 else if(stage==='rescue')talk([
  ['Dende','You came back for me?','village'],
  ['Gohan','I’m Gohan. Follow me to Krillin. We’ll get you away from here.','village']
 ],()=>{stage='escort';dende={...child}});
 else talk([
  ['Krillin','You made it. Stay low until we reach the cave.','cove'],
  ['Dende','The Grand Elder might be able to help you. I can lead you to him.','cove'],
  ['Bulma','And that’s how we learned about the Grand Elder. Now we know where to look next.','hideout']
 ],()=>{
  stage='complete';moveTo(g().player,{x:hideout.x,y:hideout.y+8});g().selectStoryFighter('goku');
 });
 return true;
}
function update(dt){
 if(stage==='fight'){
  for(const enemy of guard){
   if(!cleared.has(enemy.id)&&!g().enemies().some(e=>e.id===enemy.id)){
    g().spawnEnemy({...enemy,kind:'soldier',name:'Frieza Force Guard',level:5,hpScale:.72,powerScale:.68,radius:105,
     attackReach:29,attackWindup:.46,attackLunge:58,attackRecovery:.34});
   }
  }
 }
 if(stage!=='escort')return;
 const p=g().player,dx=p.x-dende.x,dy=p.y-dende.y,dist=Math.hypot(dx,dy);
 dende.walking=dist>13;
 if(!dende.walking)return;
 const speed=Math.min(dist-13,76*dt)/dist;
 dende.row=Math.abs(dx)>Math.abs(dy)?dx<0?2:3:dy<0?1:0;
 // Dende can steer around a house with the same collision as the player.
 const {x,y}=dende;
 g().moveAlly(dende,dx*speed,dy*speed);
 const traveled=Math.hypot(dende.x-x,dende.y-y);
 dende.walking=traveled>.001;
 dende.travel=(dende.travel??0)+traveled;
}
function defeat(enemy){
 if(stage!=='fight'||!guard.some(e=>e.id===enemy.id))return false;
 cleared.add(enemy.id);
 if(guard.every(e=>cleared.has(e.id)))stage='rescue';
 g().save();
 return true;
}
function retry(){
 if(stage!=='fight')return false;
 for(const e of guard)g().removeEnemy(e.id);
 g().clearCombatEffects();
 const p=g().player;
 moveTo(p,trail);
 Object.assign(p,{hp:p.max,ki:p.mki,hurt:0,inv:1});
 g().save();
 return true;
}
function save(){return {stage,cleared:[...cleared],dende:{x:dende.x,y:dende.y}}}
function load(value){
 stage=steps.includes(value?.stage)?value.stage:'available';
 cleared=new Set(guard.filter(e=>Array.isArray(value?.cleared)&&value.cleared.includes(e.id)).map(e=>e.id));
 dende=Number.isFinite(value?.dende?.x)&&Number.isFinite(value?.dende?.y)?{...value.dende}:{...child};
 scene=null;
}
function actors(){
 const placement=huts.map(({x,y,hall})=>({y,storyDraw:c=>{
  const relay=root.KiNamekRelay;
  if(relay?.peace())root.KiNamekHomecoming.home(c,{x,y,hall},!relay.restored(),relay.restored());
  else root.KiNamekVisuals.building(c,hall?'hall':'hut',x,y,hall?60:53);
 }}));
 if(active()){
  placement.push({y:shelter.y,storyDraw:c=>root.KiCast.draw(c,'krillin',shelter.x,shelter.y,{dir:'left'})});
  placement.push({y:dende.y,storyDraw:c=>body(c,dende,performance.now()/1000,dende.walking)});
 }
 return placement;
}
function cutscene(){return scene?.button?.closest('dialog')?.open?'village':null}
function paint(c,w,h,background,hideout){
 const {shot,speaker,at}=scene;
 const elapsed=(performance.now()-at)/1000;
 const ease=1-Math.exp(-elapsed*3);
 const place=shot==='hideout'?hideout:shot==='cove'?shelter:square;
 const zoom=1.26+ease*.17,cameraX=place.x-7*(1-ease),cameraY=place.y;
 const ground=h*(w<h?.38:.52);
 c.save();c.translate(w/2,ground);c.scale(zoom,zoom);c.translate(-cameraX,-cameraY);
 background(c,cameraX-w/(2*zoom),cameraY-ground/zoom,w/zoom,h/zoom,false);
 // One readable lineup per shot: every body keeps its own lane on a shallow
 // depth band, so nobody covers a speaker or reaches the dialog box.
 const cast=shot==='hideout'?[
  {id:'goku',x:place.x-30,y:place.y+6,dir:'right'},
  {id:'gohan',x:place.x-4,y:place.y+8,dir:'left'},
  {id:'bulma',x:place.x+22,y:place.y+4,dir:'left'}
 ]:[{id:'gohan',x:place.x-26+ease*6,y:place.y+6,dir:'right'},{id:'krillin',x:place.x+28,y:place.y+3,dir:'left'}];
 const layers=shot==='hideout'?[{y:place.y-8,draw:c=>root.KiNamekVisuals.building(c,'hall',place.x-26,place.y-8,84)}]:
  huts.map(({x,y,hall})=>({y,draw:c=>root.KiNamekVisuals.building(c,hall?'hall':'hut',x,y,hall?60:53)}));
 // Dende is still hiding behind the dome while Krillin and Gohan scout the square.
 if(shot!=='hideout'&&stage!=='approach'){
  const dende={x:place.x+3,y:place.y+8};
  layers.push({id:'dende',...dende,draw:c=>body(c,dende,elapsed,false,speaker==='Dende')});
 }
 for(const actor of cast)layers.push({...actor,draw:c=>root.KiCast.draw(c,actor.id,actor.x,actor.y,{
  t:elapsed,dir:actor.dir,talk:speaker.toLowerCase()===actor.id})});
 root.KiNamekVisuals.stage(c,layers);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
function journal(){
 return {title:'Rescue Dende',steps:steps.slice(0,-1).map((step,i)=>({
  label:labels[step],state:stage===step?'current':steps.indexOf(stage)>i?'done':'pending'
 }))};
}
root.KiNamekVillage={active,target,nearby,interact,update,defeat,retry,save,load,actors,cutscene,paint,journal,
 objective:()=>labels[stage],resume:()=>{if(active())g().selectStoryFighter('gohan')},
 canFly:()=>!active(),completed:()=>stage==='complete',drawDende:body,houses:huts,trail};
})(window);
