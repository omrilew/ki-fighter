/* Cartoon cast (assets/cast-toon, scripts/build-cast-toon.py). PARTIAL pack:
 * illustrated directional poses with dedicated locomotion sheets where available.
 * Static cast uses procedural breathing and reactions.
 *   KiCast.draw(c, id, x, y, opts)  feet at (x, y)
 *     opts: {dir:'down'|'up'|'left'|'right', talk, walk, fly, cry, lift, alpha, flash, fall 0..1, lean, t,
 *            talkClip (explicit talk atlas cue), carry (Raditz holding Gohan; with fly: carry-fly)}
 *   KiCast.clip(id)  last clip drawn for id (tests)
 *   KiCast.dirTo(fromX, fromY, toX, toY)  facing toward a point
 *   KiCast.has(id)
 */
(function(root){
'use strict';
const meta=root.KiCastToon||{chars:{}};
const art=new Image();art.src='assets/cast-toon/cast.webp?v=3';
const ready=()=>art.complete&&art.naturalWidth>0;
const HERO_H=41;      // on-screen height of the hero in world px (cartoon Goku)
const GOHAN_FRAME_WIDTH=128,GOHAN_FRAME_HEIGHT=192,GOHAN_FEET=184,GOHAN_SCALE=HERO_H/meta.sourceHeight*.92;
const gohanMotion=Object.fromEntries([['idle',4,5],['walk',6,11],['fly',4,9]].map(([action,count,fps])=>{
 const image=new Image();image.src='assets/cast-toon/gohan-'+action+'.png?v='+ (action==='walk'?'5':'4');
 return [action,{image,count,fps,scale:GOHAN_SCALE,feet:GOHAN_FEET}];
}));
// Goku in cutscenes and story scenes uses the same approved toon sheets as the
// playable hero (assets/goku-toon), scaled to the cast height (150 px body).
const GOKU_SCALE=HERO_H/150;
const gokuMotion=Object.fromEntries([['idle',4,3,.47],['charge',4,8,.47],['walk',6,10,.4441],['fly',4,9,.3939]].map(([action,count,fps,clipScale])=>{
 const image=new Image();image.src='assets/goku-toon/goku-'+action+'.png';
 return [action,{image,count,fps,scale:GOKU_SCALE*clipScale/.47,feet:180}];
}));
const gokuSurgeMotion=Object.fromEntries([['idle',4,3],['charge',4,8]].map(([action,count,fps])=>{
 const image=new Image();image.src='assets/goku-toon/goku-ssj-'+action+'.png';
 return [action,{image,count,fps,scale:GOKU_SCALE,feet:180}];
}));
const gokuRelease=new Image();
gokuRelease.src='assets/goku-toon/goku-ssj-beamfire.png';
gokuSurgeMotion.release={image:gokuRelease,count:4,scale:GOKU_SCALE*.4517/.47,feet:180};
const raditzSurge=new Image();
raditzSurge.src='assets/cast-toon/raditz-ssj-motion.webp?v=2';
const castMotion={gohan:gohanMotion,goku:gokuMotion};
const gohanActions=new Image();
gohanActions.src='assets/cast-toon/gohan-actions.webp';
const gohanActionRows={charge:0,masenkoGather:1,masenkoRelease:2,punch:3,kick:4,kiShot:5,hurt:6,ko:7,dash:8};
const directionRows={down:0,up:1,left:2,right:3};
const raditzMotion={
 image:new Image(),cell:[128,192],feet:[64,184],scale:48.8/192,stride:24,
 clips:{walk:{start:0,count:4},windup:{start:4,count:2},release:{start:6,count:2},hurt:{start:8,count:2},fly:{start:10,count:2}}
};
raditzMotion.image.src='assets/cast-toon/raditz-motion.webp?v=1';
const progressFrame=(progress,count)=>Math.max(0,Math.min(count-1,Math.floor(progress*count)));
function rightReleaseMuzzle(id,progress){
 if(id==='raditz'){
  const [x,y]=[[117,98],[115,97]][progressFrame(progress,2)];
  return [(x-64)*raditzMotion.scale,(y-184)*raditzMotion.scale];
 }
 const frame=root.KiHeroToonManifest.clips.ssj.beamRelease.right.frames[progressFrame(progress,4)];
 const [x,y]=frame.muzzle,k=gokuSurgeMotion.release.scale;
 return [(x-frame.feet[0])*k,(y-frame.feet[1])*k];
}
function drawRaditzMotion(c,x,y,dir,o,t){
 const {cell:[w,h],feet:[cx,cy],scale,stride,clips}=raditzMotion;
 const image=o.surge?raditzSurge:raditzMotion.image;
 const action=o.pose||(o.fly?'fly':o.walk&&!o.talk?'walk':o.charge||o.surge?'windup':null),clip=clips[action];
 if(!clip||!image.naturalWidth)return false;
 const progress=o.progress??(action==='walk'?((o.distance??t*32)%stride)/stride:t*2%1);
 const frame=clip.start+progressFrame(progress,clip.count);
 const lift=o.lift||0;
 c.save();
 c.globalAlpha*=o.alpha??1;
 c.fillStyle='#24243952';c.beginPath();c.ellipse(x,y+1,9,2.8,0,0,Math.PI*2);c.fill();
 if(o.flash)c.filter='brightness(1.5)';
 c.imageSmoothingEnabled=true;
 c.drawImage(image,frame*w,(directionRows[dir]??0)*h,w,h,x-cx*scale,y-lift-cy*scale,w*scale,h*scale);
 c.restore();
 return true;
}
// Kidnap scene atlases (scripts/build-kidnap-cast.py, assets/cast-toon/kidnap-cast.json): 128x192 cells,
// rows down/up/left/right, feet at (64,180). Carry = Raditz holding Gohan (hold 0-3, fly 4-5);
// talk = one held 21_npc talk pose per character, sized to that character's cast height.
const kidnapArt={carry:new Image(),talk:new Image()};
kidnapArt.carry.src='assets/cast-toon/raditz-carry.webp?v=1';
kidnapArt.talk.src='assets/cast-toon/talk.webp?v=1';
const CARRY_SCALE=HERO_H*1.12/150*149/176,talkCols={bulma:[0,145],krillin:[1,125],roshi:[2,120],gohan:[3,95],raditz:[4,180]};
const lastClip={};
function blitCell(c,image,col,row,x,y,k,o,shadowW){
 const lift=o.lift||0,shade=Math.max(.35,1-lift/40);
 c.save();
 c.globalAlpha*=o.alpha??1;
 c.fillStyle='rgba(20,30,20,.28)';c.beginPath();c.ellipse(x,y+1,shadowW*shade,shadowW*.32*shade,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;
 const draw=()=>c.drawImage(image,col*128,row*192,128,192,x-64*k,y-lift-180*k,128*k,192*k);
 draw();
 if(o.flash>0){c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,o.flash)*.7;draw()}
 c.restore();
}
function drawSceneClip(c,id,x,y,dir,o,t,m){
 const row=directionRows[dir]??0;
 if(id==='raditz'&&o.carry&&kidnapArt.carry.naturalWidth){
  const col=o.fly?4+Math.floor(t*4)%2:Math.floor(t*5)%4;
  blitCell(c,kidnapArt.carry,col,row,x,y,CARRY_SCALE,o,10);
  lastClip[id]=o.fly?'carry-fly':'carry-hold';
  return true;
 }
 const tc=o.talkClip&&talkCols[id];
 if(tc&&kidnapArt.talk.naturalWidth&&!o.walk&&!o.fly&&!o.fall){
  const k=HERO_H*m.scale*m.views.down[3]/meta.sourceHeight/tc[1];
  const bob=-Math.abs(Math.sin(t*7))*1-(o.lift||0),sx=o.cry?Math.sin(t*40)*.5:0;
  blitCell(c,kidnapArt.talk,tc[0],row,x+sx,y+bob,k,{...o,lift:0},9);
  lastClip[id]='talk';
  return true;
 }
 return false;
}
function dirTo(ax,ay,bx,by){const dx=bx-ax,dy=by-ay;return Math.abs(dx)>Math.abs(dy)*1.2?(dx<0?'left':'right'):(dy<0?'up':'down')}
function draw(c,id,x,y,o={}){
 if(root.KiLibrarySprites?.drawVillager(c,id,x,y,o))return true;
 const m=meta.chars[id];if(!m||!ready())return false;
 const t=o.t??performance.now()/1000,dir=o.dir||'down',flip=dir==='left';
 const speaker=root.KiCutscene?.speaker?.();
 const canTalk=!o.walk&&!o.fly&&!o.fall&&!o.surge&&!o.charge&&!o.pose&&!o.flash;
 const talking=canTalk&&(speaker?speaker.toLowerCase()===id||id==='roshi'&&speaker==='Master Roshi':o.talk);
 // Bulma, Raditz and Gohan use their kidnap designs only on explicit scene cues.
 const sharedTalk=id==='krillin'||id==='roshi';
 const talkClip=o.talkClip||!!(talking&&sharedTalk);
 if((o.carry||talkClip)&&drawSceneClip(c,id,x,y,dir,{...o,talkClip},t,m))return true;
 if(talking&&!o.talk)o={...o,talk:true};
 const speech=talking?(1-Math.cos(t*13))*.5:0;
 lastClip[id]=o.walk?'walk':o.fly?'fly':o.pose||(talking?'talk-motion':'idle');
 if(id==='raditz'&&!o.fall&&drawRaditzMotion(c,x,y,dir,o,t))return true;
 if(o.walk&&!o.talk&&!o.fly&&!o.cry&&!o.fall&&!o.flash){
  if(root.KiLibrarySprites?.drawNpcWalk(c,id,x,y,dir,HERO_H*m.scale/meta.sourceHeight,t,o.alpha))return true;
 }
 const action=id==='gohan'?gohanActionRows[o.pose]:undefined;
 if(action!==undefined&&gohanActions.naturalWidth){
  const [w,h]=[GOHAN_FRAME_WIDTH,GOHAN_FRAME_HEIGHT];
  const facing=directionRows[dir]??0;
  const lift=o.lift||0,scale=GOHAN_SCALE;
  const breath=o.pose==='charge'||o.pose==='masenkoGather'?.6*Math.sin(t*14):0;
  c.save();
  c.globalAlpha*=o.alpha??1;
  c.fillStyle='rgba(20,30,20,.28)';
  c.beginPath();c.ellipse(x,y+1,8,3,0,0,Math.PI*2);c.fill();
  c.imageSmoothingEnabled=true;
  c.drawImage(gohanActions,facing*w,action*h,w,h,x-w*scale/2,y-lift+breath-GOHAN_FEET*scale,w*scale,h*scale);
  c.restore();
  return true;
 }
 // Gohan and Goku: the same toon sheets as gameplay in every state, so a scene
 // never swaps to a differently proportioned static view mid-conversation.
 const motion=id==='goku'&&o.surge?gokuSurgeMotion[o.pose==='release'?'release':o.charge?'charge':'idle']:castMotion[id]&&!o.cry&&castMotion[id][o.fly?'fly':o.walk&&!o.talk?'walk':o.charge?'charge':'idle'];
 if(motion&&motion.image.naturalWidth){
  const phase=id==='gohan'&&motion===gohanMotion.walk&&o.gait!==undefined?o.gait/(2*Math.PI):t*motion.fps/motion.count;
  const frame=o.progress==null?Math.floor(phase*motion.count)%motion.count:progressFrame(o.progress,motion.count),row=directionRows[dir]??0;
  const lift=o.lift||0,shadow=Math.max(.4,1-lift/40),k=motion.scale;
  const lean=(o.lean||0)+speech*.07;
  const [fw,fh]=[GOHAN_FRAME_WIDTH,GOHAN_FRAME_HEIGHT];
  c.save();
  c.globalAlpha*=o.alpha??1;
  c.fillStyle='rgba(20,30,20,.28)';c.beginPath();c.ellipse(x,y+1,9*shadow,3*shadow,0,0,Math.PI*2);c.fill();
  c.translate(x,y-lift);
  if(lean)c.transform(1,0,(flip?1:-1)*lean,1,0,0);
  if(o.fall)c.rotate((flip?-1:1)*Math.PI/2*Math.min(1,o.fall));
  c.imageSmoothingEnabled=true;
  c.scale(1,1-speech*.065);
  const blit=()=>c.drawImage(motion.image,frame*fw,row*fh,fw,fh,-fw*k/2,-motion.feet*k,fw*k,fh*k);
  blit();
  if(o.flash>0){c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,o.flash)*.7;blit()}
  c.restore();
  return true;
 }
 const [sx,sy,sw,sh]=m.views[dir==='left'?'right':dir]||m.views.down;
 const k=HERO_H/meta.sourceHeight*m.scale,w=sw*k,h=sh*k,lift=o.lift||0,ph=(x*.37+y*.11)%6.28;
 let bob=0,squash=1,lean=0,shakeX=0;
 if(o.walk){bob=-Math.abs(Math.sin(t*9+ph))*1.6;lean=.05}
 if(o.lean)lean=o.lean;
 if(talking){lean+=speech*.07;squash=1-speech*.065}
 else if(!o.lean)squash=1+Math.sin(t*2.2+ph)*.012;                     // breathing
 if(o.cry)shakeX=Math.sin(t*40)*.5;
 c.save();
 c.globalAlpha*=o.alpha??1;
 // ground shadow (smaller when airborne)
 const sh2=Math.max(.35,1-lift/40);
 c.fillStyle='rgba(20,30,20,.28)';c.beginPath();c.ellipse(x,y+1,w*.34*sh2,w*.11*sh2,0,0,Math.PI*2);c.fill();
 c.translate(x+shakeX,y-lift+bob);
 if(lean)c.transform(1,0,(flip?1:-1)*lean,1,0,0);
 if(o.fall)c.rotate((flip?-1:1)*Math.PI/2*Math.min(1,o.fall));   // knocked down: tip over at the feet
 // The static Bulma profile in cast.webp faces left.
 const mirror=id==='bulma'&&(dir==='left'||dir==='right')?!flip:flip;
 c.scale(mirror?-1:1,squash);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(art,sx,sy,sw,sh,-w/2,-h,w,h);
 if(o.flash>0){c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,o.flash)*.7;c.drawImage(art,sx,sy,sw,sh,-w/2,-h,w,h)}   // hit flash: additive redraw of the sprite only
 c.restore();
 return true;
}
function saiyanAura(c,x,y,t,power=.65){
 c.save();
 const height=46;
 const glow=c.createRadialGradient(x,y-22,3,x,y-22,35);
 glow.addColorStop(0,'rgba(255,226,106,'+power*.36+')');
 glow.addColorStop(1,'rgba(255,166,31,0)');
 c.fillStyle=glow;c.fillRect(x-35,y-57,70,70);
 for(let i=0;i<9;i++){
  const phase=(t*(1.3+i*.07)+i*.17)%1,side=i%2?1:-1;
  const dx=side*(10+i%4*3+phase*5),dy=-phase*height;
  c.strokeStyle=i%3?'#ffbd2e':'#fff6ba';
  c.globalAlpha=power*Math.sin(phase*Math.PI);
  c.lineWidth=i%3?1.5:.8;
  c.beginPath();c.moveTo(x+dx,y+dy+9);
  c.lineTo(x+dx+side*3,y+dy+2);c.lineTo(x+dx+side*2,y+dy);
  c.lineTo(x+dx+side*6,y+dy-10);c.stroke();
 }
 c.restore();
}
root.KiCast={saiyanAura,draw,dirTo,rightReleaseMuzzle,clip:id=>lastClip[id],has:id=>!!meta.chars[id],height:id=>meta.chars[id]?HERO_H*meta.chars[id].scale:0};
})(typeof window!=='undefined'?window:globalThis);
