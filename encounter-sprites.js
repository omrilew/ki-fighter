/* Directional animation cels adapted from the Ki Fighter Art Library. */
(function(root){
'use strict';
const motion=root.KiEncounterMotion;
const profiles={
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
  image.src='assets/encounter-motion/'+id+'.webp';
  sheets.set(id,image);
 }
 return sheets.get(id);
}
const guldo='ginyu-guldo';
const guldoMotion=root.KiGuldoMotion;
sprite(guldo);
const clamp=n=>Math.max(0,Math.min(1,n));
function draw(c,o,angle,t){
 const boss=bossVisuals[o.variant];
 const profile=profiles[o.variant]||boss;
 if(!profile||(o.variant!==guldo&&!motion?.roster[o.variant]))return false;
 const image=sprite(o.variant);
 if(!image.naturalWidth)return false;
 const vertical=Math.sin(angle);
 const row=vertical<-.72?1:vertical>.72?0:Math.cos(angle)<0?2:3;
 const attack=o.attack;
 const isGuldo=o.variant===guldo;
 let clip='idle',phase=(t*.75+(o.phase||0))%1,lift=0;
 if(o.koTime){clip='ko';phase=1-o.koTime/.29}
 else if(o.hurt){clip='hurt';phase=1-o.hurt/.1}
 else if(isGuldo&&o.talk){clip='talk';phase=(t/guldoMotion.clips.talk.duration)%1}
 else if(attack){
  const elapsed=attack.time-attack.windup;
  if(elapsed<0){clip=(boss?.height||isGuldo)&&(attack.ranged||attack.special)?'charge':'telegraph';phase=attack.time/attack.windup}
  else{
   const lunge=attack.lunge?.22:0;
   clip='attack';phase=elapsed/(lunge+(attack.special?.55:profile.recovery));
   if(isGuldo&&elapsed>=lunge+.22){
    clip='recovery';
    phase=(elapsed-lunge-.22)/Math.max(.07,(attack.special?.55:profile.recovery)-.22);
   }
   if(lunge&&elapsed<lunge)lift=Math.sin(elapsed/lunge*Math.PI)*5;
  }
 }else if(o.walking||o.stride>.15){clip='walk';phase=((o.gait||0)/(Math.PI*2))%1}
 const {start,count}=isGuldo?guldoMotion.clips[clip]:{start:starts[clip],count:motion.clips[clip]};
 const frame=start+Math.min(count-1,Math.floor(clamp(phase)*count));
 const {cell:[w,h],feet:[cx,cy]}=isGuldo?guldoMotion:motion;
 const visual=isGuldo?{baseHeights:[112,112,112,112]}:motion.roster[o.variant];
 const bodyHeight=visual.drawHeights?.[row]??profile.height;
 const scale=bodyHeight/visual.baseHeights[row];
 c.save();
 if(o.koTime)c.globalAlpha*=clamp(o.koTime/.29);
 c.fillStyle='#203e2c80';
 c.beginPath();c.ellipse(o.x,o.y+1,bodyHeight*.28,3,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*w,row*h,w,h,o.x-cx*scale,o.y-cy*scale-lift,w*scale,h*scale);
 c.restore();
 return true;
}
root.KiEncounterSprites={profiles,draw};
})(window);
