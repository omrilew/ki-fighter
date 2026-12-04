/* Story mode for Ki Fighter: Chapter One, "The Brother from Space".
 *
 * Lives inside the main game world, east of the Cedar Dojo, on the same
 * map, HUD, combat, levels, items, saves and music. The engine (index.html)
 * calls the hooks below; this file never reaches into engine internals
 * except through window.KiGame.
 *
 *   Kame Coast      x 1480-1960  Bulma, seaside house, training ground (dummies)
 *   Landing Ravine  x 1960-2380  crash pod, plating pickups, raider camps
 *   Standoff Ridge  x 2380-2760  Piccolo, ki lookout (meditation), raider camp, Raditz
 *
 * Conversations come from campaign/dialogue.js (KFDialogue).
 */
(function(root){
'use strict';
const Talk=root.KFDialogue;
const REGIONS=[
 {id:'coast',name:'Kame Coast',from:1480,to:1960,music:'coast'},
 {id:'ravine',name:'Landing Ravine',from:1960,to:2380,music:'ravine'},
 {id:'ridge',name:'Standoff Ridge',from:2380,to:2760,music:'ridge'},
];
const STORY_START=1440;
const img=src=>{const i=new Image();i.src=src;return i};
const art={
 buildings:img('assets/campaign-buildings.png?v=3'),
 forest:img('assets/forest-detail.webp'),
 npcs:img('assets/campaign-cast/npc-atlas.png'),
 raditz:img('assets/campaign-cast/raditz/raditz-atlas.png?v=1'),
};
const ready=i=>i.complete&&i.naturalWidth>0;

// ------------------------------------------------------------- world layout
const buildings=[
 {kind:'sea-house',frame:2,x:1575,y:214,w:113,h:108,solidW:113,solidH:36},
 {kind:'dome-hut',frame:1,x:1890,y:196,w:81,h:78,solidW:82,solidH:31},
 {kind:'round-tower',frame:3,x:2735,y:170,w:62,h:111,solidW:48,solidH:22},
];
const pod={x:2170,y:196,w:64,h:62,solidW:58,solidH:19,frame:5};
const npcs=[
 {id:'bulma',actor:'bulma',x:1660,y:258,name:'Bulma'},
 {id:'piccolo',actor:'piccolo',x:2470,y:236,name:'Piccolo'},
 {id:'raditz',actor:'raditz',x:2668,y:270,name:'Raditz'},
 // the opening at Kame House (positions follow the island, see placeCast)
 {id:'roshi',actor:'roshi',x:0,y:0,name:'Master Roshi'},
 {id:'krillin',actor:'krillin',x:0,y:0,name:'Krillin'},
 {id:'gohan',actor:'gohan',x:0,y:0,name:'Gohan'},
];
const npc=id=>npcs.find(n=>n.id===id);
const BULMA_HOME={x:1660,y:258};
const places=[
 {id:'inspect-pod',name:'Impact site',x:2170,y:226},
 {id:'ridge-lookout',name:'Ridge lookout',x:2545,y:392,quest:'ki-focus',training:true},
 {id:'training-ground',name:'Seaside training ground',x:1805,y:350,sign:true},
];
const pickups=[
 {id:'scrap-1',x:2088,y:214},{id:'scrap-2',x:2246,y:246},{id:'scrap-3',x:2140,y:318},
];
// rock clusters: [x, y, scale, layout]
const rocks=[
 [1990,170,1.6,0],[2030,438,1.3,2],[2330,212,1.7,3],[2210,420,1.2,1],[2105,120,1.4,4],
 [2405,150,2,2],[2440,430,1.5,0],[2600,436,1.8,3],[2700,190,1.3,1],[2560,120,1.6,4],
];
const dummies=[{x:1782,y:372},{x:1828,y:392},{x:1874,y:370}];
const camps=[
 {id:'ravine-west',x:2060,y:372,kinds:['bandit','thug'],variants:['hooded-raider','mohawk-brawler'],level:2},
 {id:'ravine-north',x:2300,y:140,kinds:['thug','soldier'],level:3},
 {id:'ridge-north',x:2600,y:180,kinds:['soldier','ninja','thug'],level:4},
];
const RAIDER_REGION='ravine';
// regional looks for camp enemies (assets/enemy-variants.png)
const VARIANT={bandit:'dune-raider',thug:'rock-brute',ninja:'ravine-stalker',soldier:'ridge-sentry'};
const raditzHome={x:2668,y:270};
const shore=x=>440+Math.sin(x/53)*9+Math.sin(x/19)*3;
const inCoast=x=>x>=1480&&x<1960;

// ------------------------------------------------------------- state
const state={stage:'journey',seen:new Set(),quests:{},collected:new Set(),rewards:new Set(),meditate:0,meditateReady:0};
const respawn={};      // camp/dummy id -> time when it may come back
let clock=0,lastRegion=null,raditzDown=false;
const storyState=()=>({stage:state.stage,quests:state.quests});
const G=()=>root.KiGame;

const VALLEY_H=560;   // story regions are the east end of the Cedar valley strip
function regionAt(x,y=0){return y>=0&&y<VALLEY_H?REGIONS.find(r=>x>=r.from&&x<r.to)||null:null}
function inStory(){const p=G()?.player;return !!p&&(p.x>STORY_START||state.stage==='journey'||stageAtLeast('victory')||nearKame(p))}
function kameSite(){const s=root.KiExplore?.sites().find(s=>s.id==='kame-house');return s?{x:s.x,y:s.y}:null}
function nearKame(p){const k=kameSite();return !!k&&Math.hypot(p.x-k.x,p.y-k.y)<700}
function stageAtLeast(stage){return Talk.stages.indexOf(state.stage)>=Talk.stages.indexOf(stage)}

// ------------------------------------------------------------- painting
function paintGround(bg){
 // Ravine: warm dry earth; ridge: cooler moss and stone. Painted as many
 // overlapping soft patches whose density falls off toward the region's
 // edges, so regions melt into each other with no straight borders.
 let seed=91;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const patches=(cx,half,colors,count)=>{
  for(let i=0;i<count;i++){
   // triangular distribution: dense in the middle, sparse at the edges
   const x=cx+(rnd()-rnd())*half*1.25,y=40+rnd()*480,r=18+rnd()*58;
   const col=colors[i%colors.length];
   const g=bg.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
   bg.fillStyle=g;bg.fillRect(x-r,y-r,r*2,r*2);
  }
 };
 patches(2170,240,['#8a6440a0','#6e4e32a0','#a07a4c80','#5c4430a0'],260);
 patches(2570,220,['#5a6a4c80','#6b7458a0','#4a5a4480','#7d7a6060'],170);
 for(let i=0;i<1400;i++){
  const x=2170+(rnd()-rnd())*300,y=rnd()*560;
  bg.fillStyle=i%3?'#5a402a40':'#c49a6a30';
  bg.fillRect(x,y,.6+rnd()*1.8,.5+rnd());
 }
 // crater around the pod
 const crater=bg.createRadialGradient(pod.x,pod.y-4,4,pod.x,pod.y-4,60);
 crater.addColorStop(0,'#26190f');crater.addColorStop(.5,'#47301f');crater.addColorStop(.82,'#8a6644');crater.addColorStop(1,'#8a664400');
 bg.fillStyle=crater;bg.beginPath();bg.ellipse(pod.x,pod.y-4,62,32,0,0,Math.PI*2);bg.fill();
 bg.strokeStyle='#d2a77088';bg.lineWidth=1.2;bg.beginPath();bg.ellipse(pod.x,pod.y-6,48,22,0,Math.PI*1.05,Math.PI*1.95);bg.stroke();
 // coast: sand, sea and foam along the southern edge
 bg.beginPath();bg.moveTo(1470,560);
 for(let x=1470;x<=1970;x+=4)bg.lineTo(x,shore(x)-16);
 bg.lineTo(1970,560);bg.closePath();
 const sand=bg.createLinearGradient(0,400,0,470);sand.addColorStop(0,'#d9c08a');sand.addColorStop(1,'#b49a6a');
 bg.fillStyle=sand;bg.fill();
 bg.beginPath();bg.moveTo(1470,560);
 for(let x=1470;x<=1970;x+=4)bg.lineTo(x,shore(x));
 bg.lineTo(1970,560);bg.closePath();
 const sea=bg.createLinearGradient(0,430,0,560);sea.addColorStop(0,'#3f8f95');sea.addColorStop(.4,'#22607a');sea.addColorStop(1,'#173d5c');
 bg.fillStyle=sea;bg.fill();
 for(let i=0;i<220;i++){const x=1475+rnd()*490,y=shore(x)+6+rnd()*110;bg.fillStyle=i%3?'#7fc0c455':'#e8f6f070';bg.fillRect(x,y,3+rnd()*8,.7)}
 bg.strokeStyle='#eef8f0b0';bg.lineWidth=1.1;bg.beginPath();
 for(let x=1470;x<=1970;x+=3){const y=shore(x)+Math.sin(x/5)*.8;x===1470?bg.moveTo(x,y):bg.lineTo(x,y)}
 bg.stroke();
}

// keep trees away from the story spots, the sea and most of the ravine
function clear(x,y){
 if(y>=VALLEY_H||y<0)return false;
 if(x<STORY_START-20)return false;
 if(inCoast(x)&&y>shore(x)-30)return true;
 if(x>=2000&&x<2340&&((x*7+y*13)%10)<6)return true;          // ravine: sparser trees
 if(Math.hypot(x-pod.x,(y-pod.y)*1.4)<90)return true;
 if(dummies.some(d=>Math.hypot(x-d.x,y-d.y)<45))return true;
 if([...npcs,...places,...pickups,...camps].some(o=>Math.hypot(x-o.x,y-o.y)<42))return true;
 if(buildings.some(b=>Math.abs(x-b.x)<b.w*.7+10&&y>b.y-b.h-10&&y<b.y+26))return true;
 if(rocks.some(([rx,ry,s])=>Math.hypot(x-rx,y-ry)<22*s))return true;
 return false;
}

function solid(x,y){
 if(y>=VALLEY_H||y<0)return false;
 if(x<STORY_START)return false;
 if(inCoast(x)&&y>shore(x)-2)return true;
 for(const b of [...buildings,pod])if(Math.abs(x-b.x)<b.solidW/2&&y>b.y-b.solidH&&y<b.y+2)return true;
 for(const [rx,ry,s] of rocks)if(Math.abs(x-rx)<11*s&&y>ry-6*s&&y<ry+3)return true;
 if(!stageAtLeast('fight')&&Math.hypot(x-raditzHome.x,y-raditzHome.y)<9)return true;
 return false;
}

// ------------------------------------------------------------- drawing
const rockCell=[554,75,55,15,11];
const rockLayouts=[
 [[-7,0,1.5,0],[6,1,1.15,1],[0,3,.8,0]],[[-4,0,1.7,1],[9,2,.9,0]],
 [[-8,1,1.1,0],[3,-1,1.55,1],[11,3,.7,0],[-1,4,.65,1]],[[0,0,1.6,0],[-9,3,.75,1]],
 [[-5,0,1.3,1],[7,0,1.3,0],[1,4,.8,0]],
];
function shadow(c,w,depth=.1){c.fillStyle='#14282155';c.beginPath();c.ellipse(w*.05,1,w*.38,Math.max(1.5,w*depth),0,0,Math.PI*2);c.fill()}
function drawRocks(c,o){
 if(!ready(art.forest))return;
 const [sx,sw,sh,w,h]=rockCell;
 c.save();c.translate(o.x,o.y);c.scale(o.s,o.s);c.imageSmoothingEnabled=false;shadow(c,30,.12);
 for(const [ox,oy,k,flip] of [...rockLayouts[o.layout]].sort((a,b)=>a[1]-b[1])){
  c.save();c.translate(ox,oy);c.scale(flip?-k:k,k);c.drawImage(art.forest,sx,0,sw,sh,-w/2,-h+2,w,h);c.restore();
 }
 c.restore();
}
function drawBuilding(c,b){
 if(root.KiToonBuildings?.draw(c,b.kind||'pod',b.x,b.y+(b.sink||0),b.w*1.2))return;   // cartoon art when available
 if(!ready(art.buildings))return;
 c.save();c.translate(b.x,b.y);c.imageSmoothingEnabled=false;shadow(c,b.w,.09);
 const h=b.h*224/200;
 c.drawImage(art.buildings,b.frame*224,0,224,224,-b.w/2,-h+4+(b.sink||0),b.w,h);
 c.restore();
}
function label(c,text,x,y){
 if(root.KiCutscene?.hideLabels())return;
 c.save();c.font='bold 5.2px Verdana,system-ui';c.textAlign='center';c.lineWidth=1.7;c.lineJoin='round';
 c.strokeStyle='#1c271f';c.fillStyle='#ffe5a7';c.strokeText(text,x,y);c.fillText(text,x,y);c.restore();
}
function bang(c,mark,x,y){
 if(root.KiCutscene?.hideLabels())return;
 const bob=Math.sin(clock*5.5)*1.5;
 c.save();c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c271f';
 c.font=mark==='!'?'bold 12px system-ui':'bold 10px system-ui';c.fillStyle=mark==='!'?'#ffd36b':'#cfe3ff';
 c.strokeText(mark,x,y+bob);c.fillText(mark,x,y+bob);c.restore();
}
function marker(n){
 const topics=Talk.topicsFor(n.actor,storyState()).filter(t=>!state.seen.has(t.id)||t.repeat);
 if(topics.some(t=>t.main||t.finish||(t.start&&!state.seen.has(t.id))))return '!';
 if(topics.some(t=>!t.repeat&&!state.seen.has(t.id)))return '…';
 return '';
}
// ---- Raditz sprite pack (KiRaditzManifest): 4 directions, feet at (32,88)
const RADITZ_SCALE=.63;
function dir4(angle){
 const x=Math.cos(angle),y=Math.sin(angle);
 return Math.abs(x)>Math.abs(y)*1.15?(x<0?'left':'right'):(y<0?'up':'down');
}
function raditzFrame(action,direction,t,progress){
 const clip=root.KiRaditzManifest?.clips?.[action]?.[direction];
 if(!clip)return null;
 const frames=clip.frames;
 if(progress!==undefined)return frames[Math.min(frames.length-1,Math.floor(progress*frames.length))];
 const total=frames.reduce((a,f)=>a+f.durationMs,0);
 let left=clip.loop?(t*1000)%total:Math.min(t*1000,total-1);
 for(const f of frames){left-=f.durationMs;if(left<0)return f}
 return frames[frames.length-1];
}
function blitRaditz(c,frame,x,y,alpha=1,flash=0,scale=RADITZ_SCALE){
 if(!frame||!ready(art.raditz))return false;
 const [sx,sy,w,h]=frame.rect,[fx,fy]=frame.feet,k=scale;
 c.save();c.translate(Math.round(x),Math.round(y));c.imageSmoothingEnabled=false;c.globalAlpha*=alpha;
 c.fillStyle='#203e2c9e';c.beginPath();c.ellipse(0,2,12,3,0,0,Math.PI*2);c.fill();
 if(flash>0)c.filter='brightness(1.7)';
 c.drawImage(art.raditz,sx,sy,w,h,-fx*k,-fy*k,w*k,h*k);
 c.restore();
 return true;
}
// Boss rendering, called by the engine for enemies of kind 'raditz'.
function drawRaditz(c,o){
 const direction=dir4(o.faceAngle??Math.atan2(o.fy||0,o.fx||-1));
 if(root.KiCast?.has('raditz')){
  const opt={dir:direction,t:clock+(o.phase||0),flash:o.flash||0};
  if(o.koTime)opt.fall=1-o.koTime/.29;
  else if(o.hurt){opt.pose='hurt';opt.progress=1-o.hurt/.1;opt.lean=-.12;opt.flash=Math.max(opt.flash,.6)}
  else if(o.attack){const {time,windup}=o.attack;opt.lean=time<windup?-.1*time/windup:.22;if(time<windup)opt.flash=.25*Math.sin(time*40)**2}
  else if(o.stride>.15){opt.walk=true;opt.distance=o.gait===undefined?undefined:o.gait/(Math.PI*2)*24}
  if(root.KiCast.draw(c,'raditz',o.x,o.y,opt))return true;
 }
 let frame;
 if(o.koTime)frame=raditzFrame('knockdown',direction,0,Math.min(.99,1-o.koTime/.29));
 else if(o.hurt)frame=raditzFrame('hurt',direction,0,.5);
 else if(o.attack){
  const {time,windup,ranged}=o.attack;
  frame=time<windup?raditzFrame('rushTell',direction,0,time/windup)
   :raditzFrame(ranged?'kiShot':'rush',direction,0,Math.min(.99,(time-windup)/.22));
 }else if(o.stride>.15)frame=raditzFrame('walk',direction,clock);
 else frame=raditzFrame('idle',direction,clock+(o.phase||0));
 if(!blitRaditz(c,frame,o.x,o.y,1,o.flash))return false;
 return true;
}

function drawRaditzCompanion(c,o){
 const dir=dir4(o.faceAngle);
 const attack=o.attack;
 if(o.surge)root.KiCast?.saiyanAura(c,o.x,o.y,performance.now()/1000);
 if(attack){
  const {time,windup,ranged}=attack;
  if(ranged&&root.KiCast?.draw(c,'raditz',o.x,o.y,{dir,surge:o.surge,pose:time<windup?'windup':'release',
   progress:time<windup?time/windup:(time-windup)/.22}))return true;
  const frame=time<windup?raditzFrame('rushTell',dir,0,time/windup)
   :raditzFrame(ranged?'kiShot':'rush',dir,0,Math.min(.99,(time-windup)/.22));
  if(blitRaditz(c,frame,o.x,o.y,1,0,.51))return true;
 }
 return root.KiCast?.draw(c,'raditz',o.x,o.y,{dir,surge:o.surge,walk:o.stride>.15,distance:o.distance})||drawRaditz(c,o);
}

function drawNpc(c,n){
 if(scene&&n.actor==='piccolo'){
  const k=Math.min(1,scene.t/.6),from={x:n.x,y:n.y},to=scene.piccolo;
  n={...n,x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k,walking:k<1,dir:root.KiCast?.dirTo(from.x,from.y,to.x,to.y)};
 }
 const p=G()?.player;
 if(n.actor==='raditz'){
  const dir=!p?'left':dir4(Math.atan2(p.y-n.y,p.x-n.x));
  if(!root.KiCast?.draw(c,'raditz',n.x,n.y,{dir,talk:talking===n,t:clock}))blitRaditz(c,raditzFrame(talking===n?'talk':'idle',dir,clock),n.x,n.y);
 }else if(root.KiCast?.has(n.actor)){
  const dir=!p?'down':root.KiCast.dirTo(n.x,n.y,p.x,p.y);
  root.KiCast.draw(c,n.actor,n.x,n.y,{dir:n.dir||dir,talk:talking===n||!!n.speaking,lean:n.lean,walk:n.walking,fly:n.flying,lift:n.lift||0,t:clock,cry:n.cry,talkClip:!!kid&&!!n.speaking});
 }else{
  const sprite=root.KFCampaignCast?.getSprite(n.actor);
  if(!sprite||!ready(art.npcs))return;
  const dir=!p?'down':Math.abs(p.x-n.x)>Math.abs(p.y-n.y)*1.3?(p.x<n.x?'left':'right'):(p.y<n.y?'up':'down');
  const frame=root.KFCampaignCast.resolveFrame(sprite,dir,talking===n?'talk':'idle',clock*1000);
  const [sx,sy,w,h]=frame.rect,scale=.59;
  c.save();c.translate(n.x,n.y);c.imageSmoothingEnabled=false;
  c.fillStyle='#16291f90';c.beginPath();c.ellipse(0,3,8,3,0,0,Math.PI*2);c.fill();
  c.drawImage(art.npcs,sx,sy,w,h,-frame.feet[0]*scale,-frame.feet[1]*scale,w*scale,h*scale);c.restore();
 }
 if(n.id==='gohan'&&!n.cry)return;          // the follower needs no name tag
 const top=n.y-(root.KiCast?.has(n.actor)?root.KiCast.height(n.actor)+12:(n.actor==='raditz'?60:54));
 label(c,n.name,n.x,top);
 const m=marker(n);if(m)bang(c,m,n.x,top+11);
}
function drawPickup(c,o){
 const glint=(Math.sin(clock*4+o.x)+1)/2;
 c.save();c.translate(Math.round(o.x),Math.round(o.y));
 c.fillStyle='#14282155';c.beginPath();c.ellipse(0,1,6,2,0,0,Math.PI*2);c.fill();
 const shard=[[-5,0],[-3,-4],[3,-5],[6,-2],[4,1]];
 c.fillStyle='#2b2930';c.beginPath();shard.forEach(([x,y],i)=>i?c.lineTo(x,y+1):c.moveTo(x-1,y+1));c.closePath();c.fill();
 c.fillStyle='#d9d4cc';c.beginPath();shard.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
 c.fillStyle=`rgba(255,255,255,${.35+.65*glint})`;c.fillRect(-1+Math.round(glint*3),-4,2,1);
 c.restore();
 bang(c,'!',o.x,o.y-12);
}
function drawPlace(c,o){
 if(o.sign){
  c.save();c.translate(o.x,o.y);
  c.fillStyle='#4a3024';c.fillRect(-1,-14,3,14);
  c.fillStyle='#8a6038';c.fillRect(-13,-22,27,10);c.fillStyle='#c79a62';c.fillRect(-12,-21,25,2);
  c.fillStyle='#2a1c14';c.font='bold 5px system-ui';c.textAlign='center';c.fillText('TRAIN',0,-14);
  c.restore();
  label(c,o.name,o.x,o.y-27);
  return;
 }
 const active=placeAvailable(o);
 if(o.training||active)label(c,o.name,o.x,o.y-14);
 if(active)bang(c,'!',o.x,o.y-3);
 if(o.training){
  // meditation mat
  c.save();c.translate(o.x,o.y);c.fillStyle='#3c2d4a';c.beginPath();c.ellipse(0,0,10,4,0,0,Math.PI*2);c.fill();
  c.strokeStyle='#d6b475';c.lineWidth=.8;c.stroke();c.restore();
  if(state.meditate>0){
   const p=G().player;c.save();c.strokeStyle='#8ff0ff';c.globalAlpha=.6+.3*Math.sin(clock*8);c.lineWidth=1.2;
   c.beginPath();c.arc(p.x,p.y-18,8+state.meditate*6,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,state.meditate/3));c.stroke();c.restore();
  }
 }
}
function placeAvailable(o){
 if(o.id==='inspect-pod')return state.stage==='investigate';
 if(o.quest)return Talk.questState(storyState(),o.quest)==='active';
 return false;
}
function npcVisible(n){
 if(n.hidden||scene&&['gohan','piccolo'].includes(n.actor))return false;
 if(n.actor==='raditz')return !kid&&!stageAtLeast('fight');
 if(n.actor==='gohan'&&state.stage==='victory')return false;
 if(n.actor==='krillin'&&root.KiExpeditionPrep?.ownsKrillin())return false;
 if(n.actor==='piccolo')return !root.KiGohanTraining?.active()&&!root.KiSaiyanArrival?.ownsPiccolo?.();
 return true;
}
function objects(){
 if(!G()?.player)return [];
 const list=[];
 for(const b of buildings)list.push({x:b.x,y:b.y,storyDraw:c=>drawBuilding(c,b)});
 list.push({x:pod.x,y:pod.y,storyDraw:c=>drawBuilding(c,{...pod,sink:8})});
 for(const [x,y,s,layout] of rocks)list.push({x,y,storyDraw:c=>drawRocks(c,{x,y,s,layout})});
 for(const n of npcs){
  const duplicatesPlayer=n.id==='gohan'&&!kid&&!n.cry&&G().activeFighter==='gohan';
  if(npcVisible(n)&&!duplicatesPlayer)list.push({x:n.x,y:n.y,actor:n.actor,conversation:n.id!=='gohan'||n.cry,storyDraw:c=>drawNpc(c,n)});
 }
 if(kid)list.push({x:kid.r.x,y:kid.r.y,lift:kid.r.lift,conversation:true,storyDraw:drawKidnap});
 for(const o of places)list.push({x:o.x,y:o.y,storyDraw:c=>drawPlace(c,o)});
 for(const o of pickups)if(Talk.questState(storyState(),'pod-scrap')==='active'&&!state.collected.has(o.id))list.push({x:o.x,y:o.y,storyDraw:c=>drawPickup(c,o)});
 if(scene){
  // each finisher actor sorts by its own feet (AGENTS §5); `conversation` lets the engine fade a tree that would hide them
  for(const a of sceneActors())list.push({x:a.x,y:a.y,conversation:true,storyDraw:a.draw});
  list.push({x:scene.raditz.x,y:scene.raditz.y+60,storyDraw:drawScene});   // after the actors, still inside the view
 }
 return list;
}

// ------------------------------------------------------------- talking
let talking=null;
const near=(o,r)=>{const p=G().player;return Math.hypot(p.x-o.x,p.y-o.y)<r};
function nearby(){
 if(!G()?.player||!inStory())return null;
 for(const n of npcs){if(!npcVisible(n)||(n.id==='gohan'&&!n.cry))continue;if(near(n,30))return n}   // a following Gohan never takes over Interact
 for(const o of places)if(near(o,26)&&(placeAvailable(o)||o.sign||o.training))return o;
 for(const o of pickups)if(Talk.questState(storyState(),'pod-scrap')==='active'&&!state.collected.has(o.id)&&near(o,18))return o;
 return null;
}
function interact(){
 const t=nearby();
 if(!t)return false;
 if(t.actor)openConversation(t);
 else if(t.sign)G().dialog(t.name,'Wooden dummies for practice. Strike them to train: they stand back up after a few seconds. Each one gives a little experience.',[{label:'Close',close:true}]);
 else if(t.training&&!placeAvailable(t))G().dialog(t.name,'A flat stone above the valley. Stand on the mat and hold Charge (R) to meditate. Focusing here grants experience once a minute.',[{label:'Close',close:true}]);
 else if(t.id&&t.id.startsWith('scrap-'))pickUp(t);
 else openPlace(t);
 return true;
}
function playLines(name,lines,done,speaker){   // speaker: cast id for the dialogue portrait
 let i=0;
 const show=()=>{
  root.KiAudio?.sfx('blip');
  const last=i===lines.length-1;
  G().dialog(name,lines[i],[{label:last?'Continue':'Next',primary:true,run:()=>{if(last)done();else{i++;show()}}}],speaker);
 };
 show();
}
function openConversation(n){
 talking=n;
 const who=Talk.characters[n.actor];
 const due=Talk.topicsFor(n.actor,storyState()).find(t=>t.main&&!state.seen.has(t.id));
 root.KiAudio?.sfx('select');
 if(due)playTopic(n,due);
 else playLines(who.name,Talk.greetingFor(n.actor,storyState()),()=>topicMenu(n),n.actor);
}
function topicMenu(n){
 const who=Talk.characters[n.actor];
 const topics=Talk.topicsFor(n.actor,storyState()).filter(t=>!t.main||!state.seen.has(t.id));
 const buttons=topics.map(t=>({label:(t.start||t.finish?'◆ ':'')+t.label,seen:state.seen.has(t.id)&&!t.main,run:()=>{root.KiAudio?.sfx('confirm');playTopic(n,t)}}));
 buttons.push({label:'Goodbye',close:true});
 G().dialog(who.name,topics.length?'What do you want to talk about?':Talk.greetingFor(n.actor,storyState())[0],buttons,n.actor);
}
function playTopic(n,topic){
 state.seen.add(topic.id);
 playLines(Talk.characters[n.actor].name,topic.lines,()=>{
  applyEffects(topic);
  if(topic.fight||topic.kidnap){G().closeDialog();talking=null;return}
  topicMenu(n);
 },n.actor);
}
const REWARDS={
 'pod-scrap':{xp:70,item:'capsule_band',text:'Capsule Band'},
 'ki-focus':{xp:110,item:'weighted_cape',text:'Weighted Cape'},
 'raider-bounty':{xp:140,item:'wind_charm',text:'Wind Charm'},
};
function applyEffects(e){
 const g=G();
 if(e.next&&!e.kidnap){state.stage=e.next;root.KiAudio?.sfx('quest');g.notice('NEW OBJECTIVE · '+objective().toUpperCase())}
 if(e.start){state.quests[e.start]={count:0};root.KiAudio?.sfx('quest');g.notice('NEW QUEST · '+Talk.quests[e.start].title.toUpperCase())}
 if(e.finish){
  state.quests[e.finish].done=true;
  const r=REWARDS[e.finish];
  if(r&&!state.rewards.has(e.finish)){state.rewards.add(e.finish);g.grantExperience(r.xp);if(r.item)g.collectItem(r.item)}
  root.KiAudio?.sfx('levelUp');
  g.notice('QUEST COMPLETE · +'+(r?.xp||0)+' XP'+(r?.item?' · '+r.text.toUpperCase():''));
 }
 if(e.fight)startFight();
 if(e.kidnap){g.closeDialog();talking=null;startKidnap();return}
 g.save();
}
function openPlace(o){
 const entry=Talk.places[o.id];
 if(!entry)return;
 playLines(o.name,entry.lines,()=>{
  G().closeDialog();
  if(o.quest){state.quests[o.quest].count=Talk.quests[o.quest].goal;root.KiAudio?.sfx('quest');G().notice('YOU SENSED HIS ENERGY · TELL PICCOLO')}
  else if(entry.next)applyEffects({next:entry.next});
  G().save();
 });
}
function pickUp(o){
 state.collected.add(o.id);
 state.quests['pod-scrap'].count++;
 root.KiAudio?.sfx('pickup');
 const left=Talk.quests['pod-scrap'].goal-state.quests['pod-scrap'].count;
 G().notice(left>0?`POD PLATING · ${left} MORE TO FIND`:'ALL PLATING FOUND · RETURN TO BULMA');
 G().save();
}

// ------------------------------------------------------------- combat hooks
function startFight(){
 const g=G();
 g.selectStoryFighter('goku');
 g.spawnEnemy({id:'raditz',kind:'raditz',level:6,x:raditzHome.x,y:raditzHome.y,radius:150,boss:true,
  hpScale:1.10,powerScale:1.10,projectilePowerScale:1.15,commitWindup:true});
 root.KiAudio?.music('battle');
 g.notice('RADITZ ATTACKS!');
}
function spawn(){
 // called after the engine (re)builds its enemy list
 const g=G();
 if(state.stage==='fight'&&!raditzDown&&!g.enemies().some(e=>e.id==='raditz'))startFight();
}
function finishRaditz(x,y){
 raditzDown=true;
 state.stage='victory';
 state.raditzAt=[Math.round(x),Math.round(y)];
 if(!state.rewards.has('raditz')){state.rewards.add('raditz');G().grantExperience(300);G().collectItem('saiyan_scouter')}
 root.KiAudio?.sfx('levelUp');
 G().notice('RADITZ DEFEATED · +300 XP · SAIYAN SCOUTER');
 G().save();
}

// ------------------------------------------------------------- finisher cutscene
// When Raditz is worn down, Goku pins him and Piccolo fires the Special Beam
// Cannon through them both (the approved Chapter One ending).
let scene=null;
const FINISH_AT=.28;
const GOHAN_STRIKE=1.12, GOKU_GRAB=1.73, BEAM_FIRE=4.05, SCENE_END=6.2;
const sceneProgress=(t,start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)));
const easeOut=t=>1-(1-t)**3;
// Directed by KiCutscene: letterbox, wide framing of Goku/Raditz/Piccolo, charge build-up, white-flash release, impact, fade, camera return.
// scene.t is the choreography clock (drives the sprites and effects); beats wait on it with sceneAt().
function sceneAt(at){
 return new Promise(res=>{if(!scene||scene.t>=at||root.KiCutscene.state().skipped)res();else scene.waits.push({at,res})});
}

function beginFinisher(e){
 const g=G();
 const side=e.x+110<2740?1:-1;            // Piccolo stands on this side
 scene={t:0,side,raditz:{x:e.x,y:e.y},piccolo:{x:e.x+side*56,y:e.y},cues:new Set(),waits:[]};
 g.removeEnemy('raditz');
 // Goku starts at a distance and closes in once Gohan hits Raditz.
 Object.assign(g.player,{x:e.x-side*26,y:e.y-1,vx:0,vy:0,fx:side,fy:0,faceAngle:side>0?0:Math.PI,cardinal:'right',walking:false,walkSettle:0,stride:0,attack:0,hurt:0});
 const r=scene.raditz,p=scene.piccolo;
 const mid={x:r.x+side*(GOHAN_MARK-26)/2,y:r.y-20};       // frames Goku, Raditz, Piccolo and Gohan together
 const hand={x:p.x-side*5,y:p.y-27};
 const line=(who,text)=>({who,text,auto:1.4});
 // bodies a spoken line must leave clear of the dialogue box (director clamps its lift to them)
 const keep=()=>[...sceneActors().map(a=>({x:a.x,y:a.y,h:root.KiCast?.height(a.id)||40})),{x:g.player.x,y:g.player.y,h:root.KiCast?.height('goku')||40}];
 root.KiCutscene.play([
  {music:{stop:true,duck:false},camera:{x:mid.x,y:mid.y,zoom:1.12,dur:1.2,keep},say:line('GOHAN','Get away from my dad!')},
  {call:()=>sceneAt(GOHAN_STRIKE)},
  {sfx:'hit',shake:{amp:.8,dur:.18},flash:.08,camera:{x:r.x,y:r.y-20,zoom:1.3,dur:.3}},
  {call:()=>sceneAt(GOKU_GRAB)},
  {camera:{x:mid.x,y:mid.y,zoom:1.22,dur:.6,keep},say:line('GOKU','Piccolo, now!')},
  {call:()=>sceneAt(2.45)},
  {sfx:['charge'],shake:{amp:.3,dur:.2},camera:{x:(hand.x+r.x)/2,y:hand.y,zoom:1.4,dur:1.1}},
  {call:()=>sceneAt(3.2)},
  {sfx:'charge',shake:{amp:.4,dur:.25}},
  {call:()=>sceneAt(3.35)},
  {camera:{x:mid.x,y:mid.y-4,zoom:1.3,dur:.5,keep},say:line('PICCOLO','Special Beam Cannon!')},
  {call:()=>sceneAt(BEAM_FIRE)},
  {sfx:'beam',flash:{dur:.45},shake:{amp:1.6,dur:.9},camera:{x:mid.x,y:mid.y-4,zoom:1.42,dur:.25,ease:'out'}},
  {call:()=>sceneAt(BEAM_FIRE+.22)},
  {sfx:'hit',shake:{amp:1.2,dur:.6},camera:{x:mid.x,y:r.y-22,zoom:1.42,dur:.5}},
  {call:()=>sceneAt(SCENE_END-.8)},
  {fade:{to:'white',dur:.7}},
  {call:()=>sceneAt(SCENE_END)},
  {call:()=>{const at=scene?scene.raditz:r;scene=null;finishRaditz(at.x,at.y)},fade:{to:null,dur:.8}},
 ]).then(()=>root.KiOtherWorld?.beginAfterlife());
}
function cinematic(dt){
 if(kid){kidnapStep(dt);return}
 if(!scene)return;
 if(!root.KiCutscene.state().line)scene.t+=dt;      // choreography holds while a line is on screen
 const w=scene.waits;
 for(const x of w.slice())if(scene.t>=x.at||root.KiCutscene.state().skipped){w.splice(w.indexOf(x),1);x.res()}
}
// Charge orb, layered beam, impact burst and debris, drawn in world space above everything.
// Beam anchor is the fingertip hand anchor (fx,fy); the tip travels, nothing is tiled.
function drawScene(c){
 if(!scene)return;
 const {t:elapsed,side,raditz:r,piccolo:p}=scene;
 const fx=p.x-side*5,fy=p.y-27;               // two fingers at the forehead / chest height of the target
 const dir=-side;
 c.save();c.imageSmoothingEnabled=true;
 const hit=sceneProgress(elapsed,GOHAN_STRIKE,GOHAN_STRIKE+.34);
 if(elapsed>=GOHAN_STRIKE&&hit<1){
  c.globalAlpha=(1-hit)*.82;
  c.strokeStyle='#fff1ad';
  c.lineWidth=1.5*(1-hit)+.2;
  c.beginPath();c.ellipse(r.x,r.y-16,4+22*hit,3+10*hit,0,0,Math.PI*2);c.stroke();
  c.globalAlpha=1;
 }
 const glow=(x,y,rad,col,a)=>{const gr=c.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(255,255,255,0)');c.globalAlpha=a;c.fillStyle=gr;c.beginPath();c.arc(x,y,rad,0,Math.PI*2);c.fill();c.globalAlpha=1};
 // charge: glow grows at the hand, sparks stream in, orb shivers
 const ct=elapsed-2.35;
 if(ct>0&&elapsed<BEAM_FIRE+.15){
  const k=Math.min(1,ct/1.5),rel=elapsed>=BEAM_FIRE?Math.max(0,1-(elapsed-BEAM_FIRE)/.15):1;
  const rad=(1+k*1.8+Math.sin(elapsed*40)*.35)*rel;
  glow(fx,fy,rad*5,'rgba(255,236,120,.9)',.35+.25*k);
  glow(fx,fy,rad*2.6,'#fff6b0',.8);
  c.fillStyle='#fff';c.beginPath();c.arc(fx,fy,rad*.8,0,Math.PI*2);c.fill();
  c.strokeStyle='#ffd34d';c.lineWidth=.6;c.beginPath();c.arc(fx,fy,rad+1.4+Math.sin(elapsed*25)*.5,0,Math.PI*2);c.stroke();
  c.globalAlpha=.9*rel;
  for(let i=0;i<10;i++){
   const ph=((elapsed*1.6+i*.173)%1),a=i*2.4+elapsed*3,d=(1-ph)*(5+8*k);
   c.fillStyle=i%2?'#ffe98a':'#ffffff';c.fillRect(fx+Math.cos(a)*d-.4,fy+Math.sin(a)*d*.7-.4,.8,.8);
  }
  c.globalAlpha=1;
 }
 // beam: soft outer glow, plasma body with a shimmering edge, white-hot core, travelling tip
 const bt=elapsed-BEAM_FIRE;
 if(bt>=0&&bt<1.1){
  const k=Math.min(1,bt/.2),fade=bt>.75?Math.max(0,1-(bt-.75)/.35):1;
  const len=100*(1-(1-k)**2),thick=(.55+.45*Math.min(1,bt/.12))*fade;
  const x0=fx,x1=fx+dir*len;
  const edge=(amp,ph)=>{c.beginPath();c.moveTo(x0,fy);for(let i=0;i<=24;i++){const u=i/24,x=x0+dir*len*u;c.lineTo(x,fy+Math.sin(u*14-elapsed*38+ph)*amp*Math.min(1,u*4))}};
  c.globalAlpha=fade;
  c.lineCap='round';c.lineJoin='round';
  for(const [w,col,a,amp] of [[9,'rgba(168,92,255,.22)',1,.4],[6,'rgba(190,130,255,.45)',1,.7],[3.8,'#ffe066',1,.5]]){
   edge(amp*thick,w);c.strokeStyle=col;c.globalAlpha=fade*a;c.lineWidth=w*thick;c.stroke();
  }
  c.globalAlpha=fade;
  edge(.3*thick,2);c.strokeStyle='#fffbe0';c.lineWidth=2*thick;c.stroke();
  c.beginPath();c.moveTo(x0,fy);c.lineTo(x1,fy);c.strokeStyle='#fff';c.lineWidth=.9*thick;c.stroke();
  if(k<1){glow(x1,fy,6,'#ffffff',.9*fade);}
  glow(fx,fy,5*thick,'#fff6b0',.8*fade);
  c.globalAlpha=1;
  // impact on Raditz once the tip arrives
  if(len>=Math.abs(r.x-fx)){
   const ik=Math.max(0,Math.min(1,(bt-.12)/.9));
   glow(r.x,fy,10+9*Math.sin(Math.PI*Math.min(1,ik*1.6)),'#ffffff',.85*(1-ik*.6));
   c.strokeStyle='#ffe066';c.globalAlpha=.8*(1-ik);c.lineWidth=1.2*(1-ik)+.2;
   c.beginPath();c.arc(r.x,fy,3+22*ik,0,Math.PI*2);c.stroke();
   c.globalAlpha=1;
   // debris and dust, deterministic from the beam clock
   const dt2=Math.max(0,bt-.12);
   for(let i=0;i<14;i++){
    const a=i*1.9+.4,sp=26+(i*13%22),life=Math.max(0,1-dt2/(.7+(i%3)*.15));
    if(!life)continue;
    const px=r.x+Math.cos(a)*sp*dt2*.9+dir*(-8)*dt2,py=r.y-8+Math.sin(a)*sp*dt2*.5+(60*dt2*dt2)-(i%2?10*dt2:0);
    c.globalAlpha=life;c.fillStyle=i%3?'#9b6a3a':'#d9b27a';c.fillRect(px-.7,py-.7,1.4,1.4);
   }
   for(let i=0;i<5;i++){
    const life=Math.max(0,1-dt2/1);if(!life)continue;
    const a=(i-2)*.55,px=r.x+Math.cos(a)*(8+dt2*18)*(i%2?1:-1),py=r.y+4-dt2*5;
    glow(px,py,3+dt2*5,'rgba(222,200,160,.9)',.35*life);
   }
   c.globalAlpha=1;
  }
 }
 c.restore();
}
// Finisher blocking: Piccolo on one side of Raditz, Goku holding him from the other. Gohan waits behind
// Piccolo (clear of his body and of any foreground tree), flies in for the head-butt and recoils back to
// the same mark, so Raditz's fall after the beam never lands on him.
const GOHAN_MARK=78,GOHAN_HIT=9;
function sceneActors(){
 if(!scene)return [];
 const {t,side,raditz:r,piccolo:p}=scene;
 const toward=side>0?'left':'right';
 const recoil=sceneProgress(t,GOHAN_STRIKE,GOKU_GRAB);
 const hit=t>=GOHAN_STRIKE&&t<GOKU_GRAB;
 const fall=sceneProgress(t,BEAM_FIRE+.23,BEAM_FIRE+1.35);
 const approach=sceneProgress(t,.42,GOHAN_STRIKE);
 const retreat=sceneProgress(t,GOHAN_STRIKE,GOHAN_STRIKE+.58);
 const span=GOHAN_MARK-GOHAN_HIT;
 const gx=r.x+side*(GOHAN_MARK-span*approach**2+span*easeOut(retreat));
 const gy=r.y+4;
 const lift=9*Math.sin(Math.PI*approach)+8*Math.sin(Math.PI*retreat);
 const dir=side>0?'right':'left';
 const rx=r.x-side*(hit?7*Math.sin(Math.PI*recoil):0);
 const beamHit=t>=BEAM_FIRE+.16&&t<BEAM_FIRE+.45;
 return [
  {id:'piccolo',x:p.x,y:p.y,draw:c=>root.KiCast?.draw(c,'piccolo',p.x,p.y,{dir:toward,t,talk:t>3.35&&t<BEAM_FIRE,lean:t>=BEAM_FIRE&&t<BEAM_FIRE+.6?.12:0})},
  {id:'gohan',x:gx,y:gy,draw:c=>root.KiCast?.draw(c,'gohan',gx,gy,{dir:toward,t,lift,cry:approach===0,fly:approach>0&&approach<1,pose:retreat>0&&retreat<1?'hurt':undefined})},
  {id:'raditz',x:rx,y:r.y,draw:c=>{
   if(root.KiCast?.draw(c,'raditz',rx,r.y,{dir,t,lean:hit?.28:0,flash:hit?1-recoil:beamHit?1:0,fall}))return;
   const frame=fall>0?raditzFrame('knockdown',dir,0,Math.min(.99,fall)):raditzFrame('restrained',dir,t);
   blitRaditz(c,frame,rx,r.y,1,beamHit?1:0);
  }}
 ];
}

function onDefeat(e){
 if(e.id==='raditz'){if(!scene)beginFinisher(e);return}
 if(e.storyCamp){
  respawn[e.id]=clock+(e.kind==='dummy'?6:28);
  if(e.storyCamp!=='training'&&regionAt(e.homeX,e.homeY)?.id===RAIDER_REGION){
   const q=state.quests['raider-bounty'];
   if(q&&!q.done&&q.count<Talk.quests['raider-bounty'].goal){
    q.count++;
    const left=Talk.quests['raider-bounty'].goal-q.count;
    G().notice(left>0?`RAIDERS · ${left} MORE`:'RAIDERS CLEARED · RETURN TO BULMA');
    G().save();
   }
  }
 }
}

function update(dt){
 clock+=dt;
 const g=G();
 if(!g?.player)return;
 const p=g.player;
 placeCast(dt);
 // music follows the region (battle while Raditz is up)
 const region=regionAt(p.x,p.y);
 const theme=state.stage==='fight'&&g.enemies().some(e=>e.id==='raditz')&&region?.id==='ridge'?'battle':region?region.music:root.KiWorld?.music(p.x,p.y)||'village';
 if(theme!==lastRegion){lastRegion=theme;root.KiAudio?.music(theme)}
 if(!g.isPlaying())return;
 if(state.stage==='fight'&&!scene){
  const boss=g.enemies().find(e=>e.id==='raditz');
  if(boss&&boss.hp<=boss.max*FINISH_AT&&(boss.hp<=0||near(boss,160))){beginFinisher(boss);return}
 }
 // camps and training dummies come back after a while, only when nearby
 const live=new Set(g.enemies().map(e=>e.id));
 const want=[];
 dummies.forEach((d,i)=>want.push({id:'dummy-'+i,kind:'dummy',x:d.x,y:d.y,radius:1,storyCamp:'training'}));
 for(const camp of camps)camp.kinds.forEach((kind,i)=>want.push({id:camp.id+'-'+i,kind,variant:camp.variants?.[i]??VARIANT[kind],level:camp.level,x:camp.x+(i-1)*22,y:camp.y+(i%2)*14,radius:70,storyCamp:camp.id}));
 for(const w of want){
  if(live.has(w.id)||(respawn[w.id]||0)>clock)continue;
  if(Math.abs(p.x-w.x)>420||Math.abs(p.y-w.y)>420)continue;
  if(Math.hypot(p.x-w.x,p.y-w.y)<120)continue;     // never pop in next to the player
  g.spawnEnemy(w);
 }
 // meditation training at the lookout
 const look=places.find(o=>o.training);
 if(near(look,16)&&g.charging()){
  state.meditate+=dt;
  if(state.meditate>=3){
   state.meditate=0;
   if(placeAvailable(look)){openPlace(look);return}
   if(clock>=state.meditateReady){
    state.meditateReady=clock+60;
    const xp=25+5*(p.level||1);
    g.grantExperience(xp);root.KiAudio?.sfx('quest');g.notice('MEDITATION · +'+xp+' XP');g.save();
   }else g.notice('YOUR FOCUS NEEDS REST · '+Math.ceil(state.meditateReady-clock)+'S');
  }
 }else state.meditate=Math.max(0,state.meditate-dt*2);
}

// ------------------------------------------------------------- the opening cast
// Roshi and Krillin live at Kame House; Bulma is there for the reunion, then
// tracks the pod from Kame Coast. Gohan follows Goku until Raditz takes him,
// waits by Raditz on the ridge, then belongs to the wilderness and defense chapters.
function placeCast(dt){
 const k=kameSite(),p=G().player;
 const ro=npc('roshi'),kr=npc('krillin'),bu=npc('bulma'),go=npc('gohan');
 if(k){Object.assign(ro,{x:k.x-30,y:k.y+40});Object.assign(kr,{x:k.x+28,y:k.y+46})}
 ro.hidden=kr.hidden=!k;
 if(state.stage==='journey'&&k)Object.assign(bu,{x:k.x+66,y:k.y+34});else Object.assign(bu,BULMA_HOME);
 if(kid?.st){const S=kid.st;Object.assign(ro,S.roshi);Object.assign(kr,S.krillin);Object.assign(bu,S.bulma)}   // kidnap staging: one tight row
 if(kid)return;                                       // the cutscene moves Gohan
 if(state.stage==='victory'){go.hidden=true;return}
 const kidnapped=stageAtLeast('investigate')&&!stageAtLeast('victory');
 go.hidden=kidnapped&&!stageAtLeast('confront');      // locked in the pod until the standoff
 go.cry=kidnapped;
 if(kidnapped){Object.assign(go,{x:raditzHome.x+26,y:raditzHome.y-8,lift:0,walking:false,flying:false,dir:'left'});return}
 // follower: trails Goku, flies with him, catches up if left far behind
 let tx=p.x-(p.fx||0)*22-8,ty=p.y-(p.fy||0)*16+4;
 // never stand on top of the hero: keep about one body width (26px) away, to the left when facing is unknown
 {let ox=tx-p.x,oy=ty-p.y,od=Math.hypot(ox,oy);if(od<26){if(od<1){ox=-1;oy=0;od=1}tx=p.x+ox/od*26;ty=p.y+oy/od*26;if(solid(tx,ty)){tx=p.x-ox/od*26;ty=p.y-oy/od*26}}}
 const dx=tx-go.x,dy=ty-go.y,d=Math.hypot(dx,dy);
 if(!go.x&&!go.y||d>420){go.x=tx;go.y=ty}
 else if(d>6){const sp=Math.min(d,Math.max(40,d*3.2)*dt);go.x+=dx/d*sp;go.y+=dy/d*sp}
 go.flying=!!p.fly;go.walking=!go.flying&&d>8;
 if(d>8)go.dir=root.KiCast?.dirTo(0,0,dx,dy);
 const lift=go.lift||0;
 go.lift=lift+((go.flying?10:0)-lift)*Math.min(1,dt*5);
}
// ------------------------------------------------------------- the kidnapping
let kid=null;
// Directed by KiCutscene: letterbox, camera on Raditz's landing, speaker-facing cast, exit with camera follow.
function startKidnap(){
 const g=G(),go=npc('gohan'),ro=npc('roshi'),kr=npc('krillin'),p=g.player,k=kameSite()||{x:p.x,y:p.y};
 g.selectStoryFighter('goku');
 go.hidden=false;
 // staging: one tight row in front of the house (everyone stays in one band the dialogue lift can clear)
 const B={x:k.x+4,y:k.y+58};
 const st={gohan:{x:B.x-46,y:B.y+2},roshi:{x:B.x-26,y:B.y-3},goku:{x:B.x-6,y:B.y+3},krillin:{x:B.x+12,y:B.y-3},raditz:{x:B.x+47,y:B.y+3},bulma:{x:B.x+66,y:B.y-3}};
 Object.assign(p,{x:st.goku.x,y:st.goku.y,vx:0,vy:0});
 Object.assign(go,st.gohan,{walking:false,flying:false,lift:0});   // a follower caught mid-step must not walk in place
 const L=st.raditz;
 kid={phase:'land',t:0,r:{x:L.x,y:L.y,lift:160},go:{x:go.x,y:go.y},who:'',st};
 const cast={Goku:p,Krillin:kr,Roshi:ro,Gohan:go,Raditz:kid.r};
 const at=who=>cast[who]||p;
 // everyone turns toward the speaker; the speaker gets the talk bob
 const faceNow=who=>{
  const s=at(who);
  for(const a of Object.values(cast)){
   if(a===s)continue;
   if(a===p){const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy)||1;Object.assign(p,{fx:dx/d,fy:dy/d,faceAngle:Math.atan2(dy,dx)})}
   else if(a!==kid.r&&kid.phase!=='fly')a.dir=root.KiCast?.dirTo(a.x,a.y,s.x,s.y);
  }
  for(const n of [ro,kr,go])n.speaking=n===s;
  kid.who=who;
 };
 const tidy=()=>{for(const n of [ro,kr,go]){delete n.dir;delete n.speaking;delete n.lean}};
 const wide={x:(L.x+p.x)/2,y:(L.y+p.y)/2-22};
 const KZ=1.0,bu=npc('bulma'),grp={x:B.x+9,y:B.y-12};
 const lines=Talk.scenes.kidnap;
 const beats=[
  {music:{stop:true,duck:false},call:()=>{g.notice('A HUGE ENERGY IS COMING...');faceNow('Raditz')},sfx:'charge',camera:{x:L.x,y:L.y-26,zoom:1.12,dur:1.3},wait:1.5},
  {shake:{amp:1,dur:.35},flash:.18,sfx:'hit',call:()=>{kid.phase='talk';kid.t=0;kr.lean=.12;ro.lean=.08},wait:.7},
 ];
 lines.forEach(([who,text],i)=>{
  const to=at(who);
  const keep=()=>[p,kr,ro,go,bu,kid&&kid.r].filter(Boolean).map(a=>({x:a.x,y:a.y-(a.lift||0),h:(root.KiCast?.height(a===kid?.r?'raditz':a===p?'goku':'npc')||40)+6}));
  // one wide framing on the whole group (feet and heads), so no one is cut by the bars or the screen edge
  beats.push({camera:{x:grp.x,y:grp.y,zoom:KZ,dur:i===0?.9:.5,keep}});
  beats.push({call:()=>{faceNow(who);if(who==='Gohan')go.cry=true;if(who==='Goku')kr.lean=-.1;if(who==='Krillin')kr.lean=.14},say:{who,text}});
 });
 beats.push(
  {call:()=>{kid.phase='grab';kid.t=0;faceNow('Raditz')},sfx:'dash',shake:{amp:.6,dur:.2},camera:{x:(kid.r.x+kid.go.x)/2,y:kid.r.y-30,zoom:1.2,dur:.5},wait:.6},
  {call:()=>{kid.phase='fly';kid.t=0;g.notice('GOHAN!')},sfx:'dash',camera:{x:kid.r.x-20,y:kid.r.y-34,zoom:1.05,dur:.8},wait:1.5},
  {fade:{to:'black',dur:.9},wait:1.0},
  {call:()=>{
   kid=null;tidy();state.stage='investigate';state.seen.add('roshi-reunion');
   root.KiAudio?.sfx('quest');
   g.notice('RADITZ TOOK GOHAN! · FOLLOW HIM TO LANDING RAVINE');g.save();
  },fade:{to:null,dur:.7}}
 );
 root.KiCutscene.play(beats);
}
function kidnapStep(dt){
 const go=npc('gohan');
 kid.t+=dt;
 if(kid.phase==='land')kid.r.lift=Math.max(0,160*(1-kid.t/1.4));
 else if(kid.phase==='talk')kid.r.lift=0;
 else if(kid.phase==='grab'){
  const k=Math.min(1,kid.t/.45);
  kid.gx??=kid.r.x;kid.r.x=kid.gx-4*k;               // he steps in to snatch Gohan; Krillin and Bulma recoil,
  const kr=npc('krillin'),bu=npc('bulma');kid.kx??=kr.x;kid.bx??=bu.x;   // which leaves him a clear lane straight up
  kr.x=kid.kx-5*k;bu.x=kid.bx+10*k;                  // (the cast is not re-placed while the cutscene runs)
  go.x=kid.go.x+(kid.r.x-8-kid.go.x)*k;go.y=kid.go.y+(kid.r.y-kid.go.y)*k;go.cry=true;go.walking=false;
  if(k>=1){go.hidden=true;kid.carry=true}            // Raditz now holds him: one carry sprite, no second Gohan
 }else if(kid.phase==='fly'){
  const k=Math.min(2.4,kid.t)/2;
  go.hidden=true;kid.carry=true;
  // straight up and out of the top of the frame, between Krillin and Bulma: nothing stands in front of
  // his ground point there, so no tree or cast member is drawn over the carry sprite
  kid.r.lift=Math.min(360,k*k*420);
  go.x=kid.r.x;go.y=kid.r.y;
 }
}
function drawKidnap(c){
 if(!kid)return;
 const p=G().player,dir=kid.phase==='fly'?'left':root.KiCast?.dirTo(kid.r.x,kid.r.y,p.x,p.y);
 if(kid.r.lift>4){c.save();c.globalAlpha=.6;c.strokeStyle='#fff';c.lineWidth=1;for(let i=0;i<4;i++){c.beginPath();c.moveTo(kid.r.x-8+i*5,kid.r.y-kid.r.lift-48);c.lineTo(kid.r.x-8+i*5,kid.r.y-kid.r.lift-48+(kid.phase==='fly'?66:-18));c.stroke()}c.restore()}
 const talk=kid.phase==='talk'&&kid.who==='Raditz';
 root.KiCast?.draw(c,'raditz',kid.r.x,kid.r.y,{dir,lift:kid.r.lift,talk,talkClip:talk,carry:!!kid.carry,fly:!!kid.carry&&kid.phase==='fly',t:clock});
}

// ------------------------------------------------------------- HUD hooks
const OBJECTIVES={
 journey:'Take Gohan to Kame House, on a little island far across the southern sea. Press F to fly. Talk to Master Roshi.',
 investigate:'Raditz took Gohan! Find his pod in Landing Ravine, east of the Cedar dojo.',
 'meet-piccolo':'Continue east to Standoff Ridge and find Piccolo.',
 confront:'Approach the traveler on Standoff Ridge.',
 challenge:'Talk to Raditz. Recommended level 5: train at the coast and ravine first.',
 fight:'Defeat Raditz on Standoff Ridge.',
 victory:'Chapter One complete! Gohan is safe. Take him home, or keep training.',
};
function objective(){
 if(!G()?.player)return null;
 return OBJECTIVES[state.stage];
}
function targets(){
 const s=state.stage;
 if(s==='journey')return [npc('roshi')];
 if(s==='investigate')return [places[0]];
 if(s==='meet-piccolo')return [npcs[1]];
 if(s==='confront'||s==='challenge')return [npcs[2]];
 if(s==='fight')return [raditzHome];
 return [];
}
function sideTargets(id){
 const status=Talk.questState(storyState(),id);
 if(status==='ready')return [npc(id==='ki-focus'?'piccolo':'bulma')];
 if(status!=='active')return [];
 if(id==='ki-focus')return places.filter(place=>place.quest===id);
 if(id==='pod-scrap')return pickups.filter(item=>!state.collected.has(item.id));
 return camps.filter(camp=>regionAt(camp.x,camp.y)?.id===RAIDER_REGION);
}
// Friendly characters for the minimap; quest marks a side quest they can still give.
function mapNpcs(){
 return npcs.filter(n=>n.actor!=='raditz'&&npcVisible(n)&&(n.x||n.y)).map(n=>({id:n.id,x:n.x,y:n.y,name:n.name,
  quest:(Talk.characters[n.actor]?.topics||[]).some(t=>t.start&&Talk.questState(storyState(),t.start)==='none')}));
}
function region(x,y=0){return regionAt(x,y)?.name||null}

// ------------------------------------------------------------- save / load
function save(){return {raditzAt:state.raditzAt,stage:state.stage,seen:[...state.seen],quests:state.quests,collected:[...state.collected],rewards:[...state.rewards]}}
function load(data){
 state.stage=data?.stage==='briefing'?'journey':Talk.stages.includes(data?.stage)?data.stage:'journey';
 kid=null;
 state.seen=new Set(Array.isArray(data?.seen)?data.seen:[]);
 state.collected=new Set(Array.isArray(data?.collected)?data.collected:[]);
 state.rewards=new Set(Array.isArray(data?.rewards)?data.rewards:[]);
 state.quests={};
 for(const [id,q] of Object.entries(data?.quests||{}))if(Talk.quests[id]&&Number.isInteger(q?.count))state.quests[id]={count:q.count,done:!!q.done};
 raditzDown=state.stage==='victory';
 state.raditzAt=Array.isArray(data?.raditzAt)&&data.raditzAt.length===2?data.raditzAt:null;
 lastRegion=null;
 for(const k of Object.keys(respawn))delete respawn[k];
}

root.KiStory={cinematic,finisherCast:()=>sceneActors().map(({id,x,y})=>({id,x,y})),drawRaditz,drawRaditzCompanion,paintGround,clear,solid,objects,nearby,interact,update,onDefeat,spawn,objective,targets,sideTargets,mapNpcs,region,save,load,
 get stage(){return state.stage}, get kidnap(){return kid?kid.phase:null}, regions:REGIONS};
})(typeof window!=='undefined'?window:globalThis);
