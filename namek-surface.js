/* The brothers' first inland route. All positions use Namek world coordinates. */
(function(root){
'use strict';
const landing={x:700,y:522};
const radio={x:700,y:500};
const hideout={x:1127,y:441};
const bunker={x:1100,y:431,rx:33,ry:15};
const islands=[
 {x:700,y:536,rx:133,ry:87},
 {x:915,y:580,rx:52,ry:29},
 {x:1110,y:482,rx:155,ry:107}
];
const patrol=[
 {id:'namek-shore-scout-west',x:1030,y:504},
 {id:'namek-shore-scout-east',x:1183,y:493}
];
const objectiveText={
 signal:'Answer Bulma’s signal',
 hideout:'Reach Bulma’s hideout',
 patrol:'Defeat the shoreline patrol',
 report:'Report to Bulma',
 complete:'Explore the Namek shore'
};
const vegetation='assets/ki-fighter-art-library/master-art-pack/27_world/vegetation/';
const props=[
 ['prop-round-1.png',631,545,39],['prop-round-1.png',783,563,35],
 ['bush-flowers.png',702,591,19],['bush-flowers.png',933,586,18],
 ['prop-round-1.png',1008,458,41],['prop-round-1.png',1204,439,44],
 ['prop-round-1.png',1142,551,37],['bush-flowers.png',1203,529,22],
 ['bush-flowers.png',1041,535,17],['bush-flowers.png',1153,411,15]
];
const art=new Map();
function tinted(src,filter,size,atlas=false){
 if(!art.has(src)){
  const asset={canvas:null};
  art.set(src,asset);
  const image=new Image();
  image.onload=()=>{
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=size;
   const ink=canvas.getContext('2d');
   ink.filter=filter;
   if(atlas)ink.drawImage(image,0,0,256,256,0,0,size,size);
   else ink.drawImage(image,0,0,size,size);
   asset.canvas=canvas;
  };
  image.src=src;
 }
 return art.get(src).canvas;
}
function drawProp(c,src,x,y,size){
 const filter=src.startsWith('prop-')?'hue-rotate(72deg) saturate(.78)':'hue-rotate(32deg)';
 const im=tinted(vegetation+src,filter,128);
 if(im)c.drawImage(im,x-size/2,y-size,size,size);
}
const g=()=>root.KiGame;
const inside=(x,y,s)=>((x-s.x)/s.rx)**2+((y-s.y)/s.ry)**2<1;
const land=(x,y)=>islands.some(island=>inside(x,y,island));
const close=(p,at,r)=>Math.hypot(p.x-at.x,p.y-at.y)<r;
let stage='signal',cleared=new Set(),lastLand=landing;
function target(){
 if(stage==='signal')return radio;
 if(stage==='hideout'||stage==='report')return hideout;
 if(stage==='patrol'){
  const scout=patrol.find(e=>!cleared.has(e.id));
  return g().enemies().find(e=>e.id===scout?.id)||scout;
 }
 return null;
}
function nearby(){return ['signal','hideout','report'].includes(stage)&&close(g().player,target(),25)&&!g().player.fly}
function talk(who,line,next){
 g().dialog(who,line,[{label:'Continue',primary:true,run:()=>{
  g().closeDialog();
  stage=next;
  g().save();
 }}]);
}
function interact(){
 if(!nearby())return false;
 if(stage==='signal')talk('Bulma','I’ve set up a hideout on the next island. Follow the signal and fly over the channel. Land before you come up to the shelter.','hideout');
 else if(stage==='hideout')talk('Bulma','Gohan and Krillin saw Frieza’s troops moving toward a village. Two scouts doubled back. Stop them before they find us.','patrol');
 else talk('Raditz','Those scouts were searching for the Dragon Balls. Bulma, mark the village Gohan saw. That’s where we go next.','complete');
 return true;
}
function flyMove(p,dx,dy){
 p.x=Math.max(539,Math.min(1282,p.x+dx));
 p.y=Math.max(354,Math.min(646,p.y+dy));
}
function update(){
 const p=g().player;
 if(!p.fly){
  if(!solid(p.x,p.y))lastLand={x:p.x,y:p.y};
  else{
   Object.assign(p,lastLand,{vx:0,vy:0});
   g().notice('OUT OF KI · BACK TO SHORE');
  }
 }
 if(stage!=='patrol')return;
 for(const scout of patrol){
  if(!cleared.has(scout.id)&&!g().enemies().some(e=>e.id===scout.id)){
   g().spawnEnemy({...scout,kind:'soldier',variant:'namek-scout',name:'Frieza Force Scout',level:8,radius:76,powerScale:.75,commitWindup:true});
  }
 }
}
function onDefeat(e){
 if(stage!=='patrol'||!patrol.some(scout=>scout.id===e.id))return false;
 cleared.add(e.id);
 if(cleared.size===patrol.length){
  stage='report';
  g().notice('PATROL CLEARED · REPORT TO BULMA');
 }
 g().save();
 return true;
}
function retry(){
 if(stage!=='patrol')return false;
 for(const scout of patrol)g().removeEnemy(scout.id);
 g().clearCombatEffects();
 const p=g().player;
 Object.assign(p,hideout,{vx:0,vy:0,fly:false,hp:p.max,ki:p.mki,hurt:0,inv:1});
 g().notice('BULMA PATCHED YOU UP · TRY AGAIN');
 g().save();
 return true;
}
function solid(x,y){return !land(x,y)||inside(x,y,bunker)}
function load(data){
 stage=Object.hasOwn(objectiveText,data?.stage)?data.stage:'signal';
 const ids=Array.isArray(data?.cleared)?data.cleared:[];
 cleared=new Set(patrol.filter(e=>ids.includes(e.id)).map(e=>e.id));
 if(stage==='patrol'&&cleared.size===patrol.length)stage='report';
 lastLand=landing;
}
function ellipse(c,s,color,extra=0){
 c.fillStyle=color;c.beginPath();c.ellipse(s.x,s.y,s.rx+extra,s.ry+extra,0,0,Math.PI*2);c.fill();
}
function terrain(c){
 for(const island of islands){
  ellipse(c,island,'#52a9a8',10);
  ellipse(c,island,'#d4d78c');
  ellipse(c,island,'#62a996',-6);
 }
}
function background(c,x,y,w,h){
 c.fillStyle='#297687';c.fillRect(x,y,w,h);
 c.strokeStyle='#69bdc34a';c.lineWidth=2;
 for(let row=Math.floor(y/27);row<=(y+h)/27;row++){
  for(let col=Math.floor(x/58)-1;col<=(x+w)/58;col++){
   const px=col*58+(row%2)*24,py=row*27;
   c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+8,py-3,px+18,py);c.stroke();
  }
 }
 terrain(c);
 const grass=tinted('assets/ground-textures.png','hue-rotate(75deg) saturate(.68)',256,true);
 if(grass){
  c.save();c.beginPath();
  for(const s of islands){c.moveTo(s.x+s.rx-6,s.y);c.ellipse(s.x,s.y,s.rx-6,s.ry-6,0,0,Math.PI*2)}
  c.clip();c.globalAlpha=.55;
  for(let row=Math.floor(y/128);row<=(y+h)/128;row++){
   for(let col=Math.floor(x/128);col<=(x+w)/128;col++)c.drawImage(grass,col*128,row*128,128,128);
  }
  c.restore();
 }
 const at=target();
 if(at)ellipse(c,{...at,rx:13,ry:6},'#ffe19c');
}
function map(c){
 const {width,height}=c.canvas;
 const scale=Math.min(width/800,height/345);
 c.fillStyle='#245e71';c.fillRect(0,0,width,height);
 c.save();c.translate((width-800*scale)/2,(height-345*scale)/2);c.scale(scale,scale);c.translate(-510,-328);
 terrain(c);
 const p=g().player,at=target();
 c.fillStyle='#e1e5cc';c.fillRect(bunker.x-16,bunker.y-9,32,18);
 if(at){
  c.save();c.translate(at.x,at.y);c.rotate(Math.PI/4);
  c.fillStyle='#ffd26a';c.fillRect(-2.5/scale,-2.5/scale,5/scale,5/scale);
  c.restore();
 }
 ellipse(c,{x:p.x,y:p.y,rx:2/scale,ry:2/scale},'#ffffff');
 c.restore();
}
function actors(drawShip){
 return [
  ...props.map(([src,x,y,size])=>({y,storyDraw:c=>drawProp(c,src,x,y,size)})),
  {y:501,storyDraw:c=>drawShip(c,700,505,64)},
  {y:bunker.y,storyDraw:c=>root.KiToonBuildings.draw(c,'dome-hut',bunker.x,bunker.y,84)},
  {y:hideout.y,storyDraw:c=>root.KiCast?.draw(c,'bulma',hideout.x+12,hideout.y-2,{dir:'down'})},
  stage==='signal'||stage==='hideout'
   ?{y:525,storyDraw:c=>root.KiCast?.draw(c,'raditz',725,525,{dir:'right'})}
   :{y:456,storyDraw:c=>root.KiCast?.draw(c,'raditz',1080,456,{dir:'right'})}
 ];
}
function journal(){
 const order=['signal','hideout','patrol','report'];
 return {title:'Frieza’s Shadow',steps:order.map((step,i)=>({
  label:objectiveText[step],state:stage===step?'current':stage==='complete'||i<order.indexOf(stage)?'done':'pending'
 }))};
}
root.KiNamekSurface={target,nearby,interact,flyMove,update,onDefeat,retry,solid,load,background,map,actors,journal,
 lastLand:()=>lastLand,objective:()=>objectiveText[stage],
 region:x=>x>980?'Bulma’s Hideout':'Namek · Landing Shore',
 save:()=>({stage,cleared:[...cleared]})};
})(window);
