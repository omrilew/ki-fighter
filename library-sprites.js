/* Master Art Pack 21_npc and 22_npc_combat. Partial pose-based animation.
 * Both source manifests define 128x192 cells, down/up/left/right rows,
 * and a shared feet anchor at (64, 180).
 */
(function(root){
'use strict';
const base='assets/ki-fighter-art-library/master-art-pack/';
const width=128,height=192,foot=180;
const rows={down:0,up:1,left:2,right:3};
const movement=['idle','walk','talk'];
const villagers={farmer:'villager-1',grandpa:'villager-2',granny:'villager-3',chef:'villager-4'};
const castWalks=new Set(['kid','masked','girl','piccolo']);
const walkSheets=new Map();
function drawNpcWalk(c,id,x,y,dir,scale,t,alpha=1){
 const name=villagers[id]||id;
 if(!villagers[id]&&!castWalks.has(id))return false;
 if(!walkSheets.has(name)){
  const image=new Image();
  image.src='assets/npc-walks/'+name+'.png';
  walkSheets.set(name,image);
 }
 const image=walkSheets.get(name);
 if(!image.naturalWidth)return false;
 const frame=Math.floor(t*9)%6;
 c.save();
 c.globalAlpha*=alpha;
 c.fillStyle='rgba(20,30,20,.28)';
 c.beginPath();c.ellipse(x,y+1,32*scale,8*scale,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*width,(rows[dir]??0)*height,width,height,
  x-width*scale/2,y-foot*scale,width*scale,height*scale);
 c.restore();
 return true;
}
const enemyHeight={bandit:34,thug:35,ninja:34,soldier:36,brute:38};
const colorByRegion={
 'dune-raider':'hue-rotate(28deg)','rock-brute':'saturate(.75)',
 'ravine-stalker':'hue-rotate(-32deg)','ridge-sentry':'hue-rotate(32deg)',
 'sand-reaver':'sepia(.31) saturate(.9)','frost-guard':'saturate(.64) brightness(1.10)',
 'wood-shade':'hue-rotate(88deg)','waste-ogre':'sepia(.26) saturate(1.16)',
 'reef-pirate':'hue-rotate(-20deg)'
};
const sheets=new Map();
const forceAssets=['crimson-crest','lavender-spike','blue-fin','appule','green-horn','orange-cyclops','gold-reptile','four-arm','pink-amphibian','silver-scouter','tusked-heavy'];
const scoutSpecies=new Map(forceAssets.map(name=>['frieza-'+name,name]));
const scoutClips=['idle','walk','telegraph','attack','hurt','ko'];
const blueSideClips=new Set(['walk','telegraph','attack']);
function sheet(id,action,variant,dir){
 const scout=scoutClips.includes(action)&&scoutSpecies.get(variant);
 const side=scout==='blue-fin'&&dir==='left'&&blueSideClips.has(action);
 const name=id+'-'+action+(scout?'-'+scout:'')+(side?'-left':'');
 if(!sheets.has(name)){
  const image=new Image();
  if(scout)image.src='assets/frieza-force/'+scout+'/'+action+(side?'-left':'')+'.png?v=stride-2';
  else image.src=base+(movement.includes(action)?'21_npc/':'22_npc_combat/')+id+'-'+action+'.png';
  sheets.set(name,image);
 }
 return sheets.get(name);
}
const clamp=value=>Math.max(0,Math.min(1,value));
function draw(c,id,action,x,y,dir,size,progress,o={}){
 const requested=sheet(id,action,o.variant,dir);
 const image=requested.naturalWidth?requested:sheet(id,'idle',o.variant);
 if(!image.naturalWidth)return;
 const count=image.naturalWidth/width;
 const frame=Math.min(count-1,Math.floor(clamp(progress)*count));
 const scale=size/150;
 const lift=o.lift||0;
 c.save();
 c.globalAlpha*=o.alpha??1;
 c.fillStyle='rgba(20,30,20,.28)';
 c.beginPath();c.ellipse(x,y+1,size*.24,size*.065,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;
 c.filter=o.filter||'none';
 const row=image.naturalHeight===height?0:(rows[dir]??0);
 c.drawImage(image,frame*width,row*height,width,height,
  x-width*scale/2,y-lift-foot*scale,width*scale,height*scale);
 c.restore();
}
function drawVillager(c,id,x,y,o){
 const sprite=villagers[id];
 if(!sprite||o.fall||o.flash||o.cry||o.pose||o.fly)return false;
 const t=o.t??performance.now()/1000;
 if(o.walk&&!o.talk&&drawNpcWalk(c,id,x,y,o.dir,41/150,t,o.alpha))return true;
 const action=o.talk?'talk':'idle';
 draw(c,sprite,action,x,y,o.dir,41,(t*(o.talk?1.5:.7))%1,o);
 return true;
}
const dirAngle={down:Math.PI/2,up:-Math.PI/2,left:Math.PI,right:0};
function drawEnemy(c,o,dir,t){
 const size=enemyHeight[o.kind];
 if(!size)return false;
 const tint=colorByRegion[o.variant];
 // The five original Earth enemies: drawn cycles, one path (encounter-sprites.js, HR3).
 if(root.KiEncounterSprites?.draw(c,o,dirAngle[dir]??Math.PI/2,t,{height:o.boss?size*1.25:size,filter:tint}))return true;
 if(o.koFall&&root.KiEncounterSprites?.drawFall(c,o,(o.boss?size*1.25:size)/150,tint))return true;
 if(scoutSpecies.has(o.variant))for(const clip of scoutClips)sheet(o.kind,clip,o.variant,dir);
 let action='idle',phase=(t*.72+o.phase)%1;
 if(o.koTime){action='ko';phase=1-o.koTime/.29}
 else if(o.hurt){action='hurt';phase=1-o.hurt/.1}
 else if(o.attack){
  const {time,windup}=o.attack;
  action=time<windup?'telegraph':'attack';
  phase=action==='telegraph'?time/windup:(time-windup)/((o.attack.lunge?.22:0)+(o.attackRecovery??.22));
 }else if(o.walking||o.stride>.15){action='walk';phase=((o.gait||0)/(Math.PI*2))%1}
 const filter=[colorByRegion[o.variant],o.hurt?'brightness(1.3)':''].filter(Boolean).join(' ');
 draw(c,o.kind,action,o.x,o.y,dir,o.boss?size*1.25:size,phase,{
  alpha:o.koTime?clamp(o.koTime/.29):1,filter,variant:o.variant
 });
 return true;
}
function portrait(id){
 const sprite=villagers[id];
 return sprite?base+'21_npc/'+sprite+'-idle.png':null;
}
root.KiLibrarySprites={drawNpcWalk,drawVillager,drawEnemy,portrait};
})(window);
