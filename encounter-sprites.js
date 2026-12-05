/* Directional animation cels adapted from the Ki Fighter Art Library. */
(function(root){
'use strict';
const motion=root.KiEncounterMotion;
const profiles={
 'frieza-final':{height:43,speed:91,reach:34,lunge:150,windup:.43,recovery:.49},
 'frieza-third':{height:55,speed:78,reach:34,lunge:140,windup:.50,recovery:.47},
 'frieza-second':{height:57,speed:68,reach:37,lunge:113,windup:.62,recovery:.56},
 'frieza-first':{height:38,speed:74,reach:32,lunge:94,windup:.58,recovery:.49},
 'frieza-zarbon':{height:48,speed:63,reach:35,lunge:112,windup:.52,recovery:.54},
 'frieza-zarbon-beast':{height:51,speed:69,reach:39,lunge:140,windup:.47,recovery:.51},
 'frieza-dodoria':{height:50,speed:54,reach:37,lunge:108,windup:.52,recovery:.5},
 'ginyu-captain':{height:51,speed:61,reach:38,lunge:105,windup:.59,recovery:.55},
 'ginyu-jeice':{height:44,speed:55,reach:30,windup:.56,recovery:.52},
 'ginyu-burter':{height:52,speed:83,reach:40,lunge:145,windup:.46,recovery:.56},
 'ginyu-recoome':{height:53,speed:54,reach:38,lunge:116,windup:.57,recovery:.56},
 'ginyu-guldo':{height:34,speed:36,reach:30,windup:.58,recovery:.33},
 'blue-armored-trooper':{height:34,speed:40,reach:29,windup:.43,recovery:.45},
 'hooded-raider':{height:33,speed:51,reach:35,lunge:104,windup:.35,recovery:.32},
 'mohawk-brawler':{height:36,speed:29,reach:28,windup:.56,recovery:.60},
 'blue-wolf':{height:26,speed:59,reach:48,lunge:155,windup:.48,recovery:.44},
 'wild-boar':{height:27,speed:43,reach:45,lunge:132,windup:.52,recovery:.50},
 'ember-raptor':{height:46,speed:42,reach:62,lunge:185,windup:.64,recovery:.70}
};
const sheets=new Map();
const bossVisuals={'saiyan-nappa':{height:51,recovery:.22},'saiyan-vegeta':{height:43,recovery:.22},'story-raditz':{recovery:.22},'story-piccolo':{recovery:.22}};
const starts={};
let column=0;
for(const [clip,count] of Object.entries(motion?.clips||{})){
 starts[clip]=column;
 column+=count;
}
function sprite(id){
 if(!sheets.has(id)){
  const image=new Image();
  const version=id==='frieza-third'?'?v=full-body-2':id==='frieza-dodoria'?'?v=grounded-2':id==='ginyu-guldo'?'?v=approved-1':motion?.earth?.anchors[id]?'?v=hr3-1':id==='saiyan-saibaman'?'?v=hr4-1':'';
  image.src='assets/encounter-motion/'+id+'.webp'+version;
  sheets.set(id,image);
 }
 return sheets.get(id);
}
const authored={
 'frieza-final':root.KiFriezaFinalMotion,
 'frieza-third':root.KiFriezaThirdMotion,
 'frieza-second':root.KiFriezaSecondMotion,
 'frieza-first':root.KiFriezaFirstMotion,
 'ginyu-guldo':root.KiGuldoMotion,
 'ginyu-captain':root.KiCaptainGinyuMotion,
 'ginyu-jeice':root.KiJeiceMotion,
 'ginyu-burter':root.KiBurterMotion,
 'ginyu-recoome':root.KiRecoomeMotion,
 'frieza-zarbon':root.KiZarbonMotion,
 'frieza-zarbon-beast':root.KiZarbonBeastMotion,
 'frieza-dodoria':root.KiDodoriaMotion
};
for(const id of Object.keys(authored))sprite(id);
const clamp=n=>Math.max(0,Math.min(1,n));
function pose(o,angle,t){
 const boss=bossVisuals[o.variant];
 const profile=profiles[o.variant]||boss;
 const atlas=authored[o.variant];
 if(!profile||(!atlas&&!motion?.roster[o.variant]))return null;
 if(o.attack&&(o.variant==='frieza-final'||o.variant==='frieza-third'||o.variant==='frieza-first'||o.variant==='frieza-second'||o.variant==='frieza-dodoria'||o.variant==='frieza-zarbon'||o.variant==='frieza-zarbon-beast'||o.variant==='ginyu-recoome'||o.variant==='ginyu-jeice'||o.variant==='ginyu-burter'||o.variant==='ginyu-captain'))angle=Math.atan2(o.attack.y,o.attack.x);
 const vertical=Math.sin(angle);
 const row=vertical<-.72?1:vertical>.72?0:Math.cos(angle)<0?2:3;
 const attack=o.attack;
 let clip='idle',phase=(t*.75+(o.phase||0))%1,lift=0;
 if(o.poseClip&&atlas?.clips[o.poseClip]){clip=o.poseClip;phase=o.poseProgress}
 else if(o.transformProgress!=null&&atlas?.clips.transform){clip='transform';phase=o.transformProgress}
 else if(o.groundedProgress!=null){clip='ko';phase=o.groundedProgress}
 else if(o.koTime){clip='ko';phase=1-o.koTime/.29}
 else if(o.hurt){clip='hurt';phase=1-o.hurt/.1}
 else if(atlas&&o.talk){clip='talk';phase=(t/atlas.clips.talk.duration)%1}
 else if(attack){
  const elapsed=attack.time-attack.windup;
  if(elapsed<0){clip=(boss?.height||atlas)&&(attack.ranged||attack.special)?'charge':'telegraph';phase=attack.time/attack.windup}
  else{
   const lunge=attack.lunge?.22:0;
   const recovery=attack.special?.55:profile.recovery;
   const strike=attack.special?.beam&&atlas?.clips.beam?'beam':attack.special&&atlas?.clips.special?'special':'attack';
   const strikeEnd=lunge+(atlas?.clips[strike].duration??recovery);
   clip=strike;phase=elapsed/strikeEnd;
   if(atlas&&elapsed>=strikeEnd){
    clip=strike==='beam'&&atlas.clips.beamRecovery?'beamRecovery':'recovery';
    phase=(elapsed-strikeEnd)/Math.max(.07,lunge+recovery-strikeEnd);
   }
   if(lunge&&elapsed<lunge)lift=Math.sin(elapsed/lunge*Math.PI)*5;
  }
 }else if(o.walking||o.stride>.15){clip='walk';phase=((o.gait||0)/(Math.PI*2))%1}
 const {start,count}=atlas?atlas.clips[clip]:{start:starts[clip],count:motion.clips[clip]};
 const index=Math.min(count-1,Math.floor(clamp(phase)*count));
 const {cell:[w,h],feet:[cx,cy]}=atlas||motion;
 const visual=atlas||motion.roster[o.variant];
 const bodyHeight=visual.drawHeights?.[row]??profile.height;
 const scale=bodyHeight/(visual.baseHeights?.[row]??112);
 return {row,frame:start+index,w,h,cx,cy,scale,lift,bodyHeight,anchors:atlas?.anchors[clip][row][index]};
}
// KO fall (manifest.fall): falls away from the attacker, lies still, then fades.
const fall=motion?.fall;
const fallSheets=new Map();
function fallId(o){
 if(!fall||o.variant==='saiyan-saibaman')return null;
 if(fall.anchors[o.variant])return o.variant;
 if(String(o.variant||'').startsWith('frieza-'))return null;
 return fall.anchors[o.kind]?o.kind:null;
}
function koSpan(o){
 const ko=riggedSet(o)?.clips.ko;
 if(ko)return {time:ko.duration+ko.hold+ko.fade,impact:ko.duration*ko.impactFrame/ko.count};
 return fallId(o)?{time:fall.duration+fall.hold+fall.fade,impact:fall.duration*4/fall.frames}:null;
}
function drawFall(c,o,scale,filter){
 const id=fallId(o);
 if(!id||!o.koFall)return false;
 if(!fallSheets.has(id)){
  const image=new Image();
  image.src='assets/encounter-motion/'+id+'-ko.webp?v=1';
  fallSheets.set(id,image);
 }
 const image=fallSheets.get(id);
 if(!image.naturalWidth)return false;
 const angle=o.koAngle??o.faceAngle??0,vertical=Math.sin(angle);
 const row=vertical<-.72?1:vertical>.72?0:Math.cos(angle)<0?2:3;
 if(scale==null){
  const visual=motion.roster[id];
  scale=(profiles[id]?.height||34)/(visual?.baseHeights?.[row]??112);
 }
 const elapsed=o.koMax-o.koTime;
 const frame=Math.min(fall.frames-1,Math.floor(clamp(elapsed/fall.duration)*fall.frames));
 const {feet:[fx,fy],centre:[mx]}=fall.anchors[id][row][frame];
 const [w,h]=motion.cell;
 c.save();
 c.globalAlpha*=clamp(o.koTime/fall.fade);
 const lying=frame/(fall.frames-1);
 c.fillStyle='#203e2c80';
 c.beginPath();c.ellipse(o.x+(mx-fx)*scale*lying,o.y+1,(40+lying*14)*scale,3,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;
 if(filter)c.filter=filter;
 c.drawImage(image,frame*w,row*h,w,h,o.x-fx*scale,o.y-fy*scale,w*scale,h*scale);
 c.restore();
 return true;
}
// HR3: drawn cycles of the five original Earth enemies (manifest.earth, <kind>.webp).
// KiLibrarySprites.drawEnemy passes style {height, filter}; nothing else draws these kinds.
// HR4: the Saibaman (manifest.saibaman, saiyan-saibaman.webp) plays through the same path,
// with its own KO clip; KiSaiyanArrival passes style {height}.
const earth=motion?.earth,saibaman=motion?.saibaman;
function earthKind(o){
 if(!earth?.anchors[o.kind]||profiles[o.variant]||motion.roster[o.variant]||o.variant==='saiyan-saibaman')return null;
 return String(o.variant||'').startsWith('frieza-')?null:o.kind;
}
function riggedSet(o){
 if(saibaman&&o.variant==='saiyan-saibaman')return saibaman;
 return earthKind(o)?earth:null;
}
function rigged(o){
 const set=riggedSet(o);
 if(!set)return null;
 const id=set===earth?o.kind:o.variant;
 return {set,id,anchors:set===earth?earth.anchors[id]:set.anchors};
}
function earthPose(o,angle,t){
 const {set,anchors}=rigged(o);
 const vertical=Math.sin(angle);
 const row=vertical<-.72?1:vertical>.72?0:Math.cos(angle)<0?2:3;
 const {clips}=set;
 let clip='idle',phase=(t*clips.idle.fps/clips.idle.count+(o.phase||0))%1;
 if(o.koTime&&clips.ko){clip='ko';phase=((o.koMax??o.koTime)-o.koTime)/clips.ko.duration}
 else if(o.hurt){clip='hurt';phase=1-o.hurt/.1}
 else if(o.attack){
  const {time,windup}=o.attack;
  if(time<windup){clip='telegraph';phase=time/windup}
  else{clip='attack';phase=(time-windup)/((o.attack.lunge?.22:0)+(o.attackRecovery??.22))}
 }else if(o.walking||o.stride>.15){clip='walk';phase=((o.gait||0)/(Math.PI*2))%1}
 const {start,count}=clips[clip];
 const index=Math.min(count-1,Math.floor(clamp(phase)*count));
 return {row,clip,index,frame:start+index,anchors:anchors[clip][row][index]};
}
function drawEarth(c,o,angle,t,style){
 const {set,id}=rigged(o),scale=style.height/(set.scaleRef||150);
 if(set===earth&&o.koFall&&drawFall(c,o,scale,style.filter))return true;
 const image=sprite(id);
 if(!image.naturalWidth)return true;   // sheet still loading: draw nothing rather than old art
 const {row,frame}=earthPose(o,o.koTime&&set.clips.ko?o.koAngle??angle:angle,t);
 const [w,h]=set.cell,[fx,fy]=set.feet;
 c.save();
 if(o.koTime)c.globalAlpha*=clamp(o.koTime/(set.clips.ko?.fade??.29));
 c.fillStyle='rgba(20,30,20,.28)';
 c.beginPath();c.ellipse(o.x,o.y+1,style.height*.24,style.height*.065,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;
 if(style.filter)c.filter=style.filter;
 c.drawImage(image,frame*w,row*h,w,h,o.x-fx*scale,o.y-fy*scale,w*scale,h*scale);
 c.restore();
 return true;
}
function draw(c,o,angle,t,style){
 if(style&&riggedSet(o))return drawEarth(c,o,angle,t,style);
 if(o.koFall&&motion?.roster[o.variant]&&drawFall(c,o))return true;
 const frameData=pose(o,angle,t);
 if(!frameData)return false;
 const image=sprite(o.variant);
 if(!image.naturalWidth)return false;
 const {row,frame,w,h,cx,cy,scale,lift,bodyHeight}=frameData;
 const rise=o.visualLift||0,power=o.fullPower||0;
 c.save();
 if(o.koTime)c.globalAlpha*=clamp(o.koTime/.29);
 c.fillStyle='#203e2c80';
 c.beginPath();c.ellipse(o.x,o.y+1,bodyHeight*.28,3,0,0,Math.PI*2);c.fill();
 if(power&&!o.koTime&&o.groundedProgress==null){
  c.save();
  const aura=c.createRadialGradient(o.x,o.y-23,5,o.x,o.y-23,35);
  aura.addColorStop(0,'#fc9de98c');aura.addColorStop(1,'#ff449600');
  c.globalAlpha=.38+power*.22+Math.sin(t*10)*.1;c.fillStyle=aura;
  c.fillRect(o.x-36,o.y-60,72,72);c.restore();
 }
 c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*w,row*h,w,h,o.x-cx*scale,o.y-cy*scale-lift-rise,w*scale,h*scale);
 c.restore();
 return true;
}
function muzzle(o,t){
 const frame=pose(o,o.faceAngle,t);
 const point=frame?.anchors?.muzzle;
 if(!point)return null;
 return {x:(point[0]-frame.cx)*frame.scale,y:(point[1]-frame.cy)*frame.scale-frame.lift};
}
root.KiEncounterSprites={profiles,draw,muzzle,koSpan,drawFall,earthPose};
})(window);
