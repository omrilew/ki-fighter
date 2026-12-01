/* Directional candidate poses from the Ki Fighter Art Library. */
(function(root){
'use strict';
const library='assets/ki-fighter-art-library/enemy-sprite-candidates/';
const profiles={
 'blue-armored-trooper':{views:['front','left','rear','right'],height:34,speed:40,reach:29,windup:.43,recovery:.45},
 'hooded-raider':{views:['front','front-three-quarter','rear'],height:33,speed:51,reach:35,lunge:104,windup:.35,recovery:.32},
 'mohawk-brawler':{views:['front','left','rear','right'],height:36,speed:29,reach:28,windup:.56,recovery:.60},
 'blue-wolf':{views:['front','left','rear-a'],height:26,speed:59,reach:48,lunge:155,windup:.48,recovery:.44},
 'wild-boar':{views:['front-three-quarter','left','rear'],height:27,speed:43,reach:45,lunge:132,windup:.52,recovery:.50},
 'ember-raptor':{views:['front-three-quarter','left','rear','right'],height:46,speed:42,reach:62,lunge:185,windup:.64,recovery:.70}
};
const sheets=new Map();
function sprites(id,profile){
 if(!sheets.has(id))sheets.set(id,profile.views.map(view=>{
  const image=new Image();
  image.src=library+id+'/'+id+'-'+view+'.png';
  return image;
 }));
 return sheets.get(id);
}
function draw(c,o,angle,t){
 const profile=profiles[o.variant];
 if(!profile)return false;
 const art=sprites(o.variant,profile),side=Math.cos(angle),vertical=Math.sin(angle);
 const right=!art[3]?1:3;
 const index=vertical<-.72?2:vertical>.72?0:side<0?1:right;
 const image=art[index];
 if(!image.complete||!image.naturalWidth)return false;
 const mirror=index===1&&side>0;
 const height=profile.height,width=height*image.naturalWidth/image.naturalHeight;
 const attack=o.attack,windup=attack&&attack.time<attack.windup;
 const progress=windup?attack.time/attack.windup:0;
 const airborne=attack?.lunge&&!windup&&attack.time<attack.windup+.22;
 const step=Math.sin(o.gait||0),direction=Math.sign(side)||1;
 let lift=o.walking?Math.abs(step)*1.8:Math.sin(t*3+o.phase)*.4;
 if(airborne)lift=Math.sin(Math.min(1,(attack.time-attack.windup)/.22)*Math.PI)*5;
 if(attack&&!windup&&!airborne)lift=-1.25;
 c.save();
 c.fillStyle='#203e2c80';
 c.beginPath();c.ellipse(o.x,o.y+1,width*.33,3,0,0,Math.PI*2);c.fill();
 c.translate(o.x,o.y-lift);
 if(o.koTime){c.globalAlpha=o.koTime/.29;c.rotate(direction*1.15*(1-o.koTime/.29))}
 else if(o.hurt){c.translate(o.hurtX*2,o.hurtY*2);c.filter='brightness(1.35)'}
 else if(airborne)c.rotate(direction*.16);
 else if(o.walking)c.rotate(step*.055);
 c.scale(mirror?-1:1,windup?1-progress*.17:1);
 c.imageSmoothingEnabled=true;
 c.drawImage(image,-width/2,-height,width,height);
 c.restore();
 return true;
}
root.KiEncounterSprites={profiles,draw};
})(window);
