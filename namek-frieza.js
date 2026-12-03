/* Western Shoal: Frieza's arrival and the end of the first-form duel. */
(function(root){
'use strict';
const clamp=value=>Math.max(0,Math.min(1,value));
const cast=(c,id,x,y,t,options)=>root.KiCast.draw(c,id,x,y,{t,...options});
function actors(spot,frieza,t,drawVegeta,ending,piccolo=false,showRaditz=true){
 const figures=[
  {y:spot.y-13,storyDraw:c=>drawVegeta(c,{x:spot.x-5,y:spot.y-13,angle:0},t)},
  {y:spot.y-7,storyDraw:c=>{
   const opponent={...frieza,x:spot.x+24,y:spot.y-7,visualLift:ending?4+Math.sin(t*4):2};
   root.KiEncounterSprites.draw(c,opponent,Math.PI,t);
   if(ending)pressure(c,opponent.x,opponent.y,t,.32);
  }}
 ];
 if(showRaditz)figures.unshift({y:spot.y+5,storyDraw:c=>cast(c,'raditz',spot.x-24,spot.y+5,t,{dir:'right'})});
 if(piccolo)figures.push({y:spot.y+7,storyDraw:c=>cast(c,'piccolo',spot.x+8,spot.y+7,t,{dir:'right'})});
 return figures;
}
function pressure(c,x,y,t,amount){
 c.save();
 const size=23+amount*16,light=c.createRadialGradient(x,y-19,1,x,y-19,size);
 light.addColorStop(0,'rgba(255,213,234,'+amount*.8+')');
 light.addColorStop(.62,'rgba(225,98,170,'+amount*.57+')');
 light.addColorStop(1,'rgba(225,98,170,0)');
 c.fillStyle=light;c.fillRect(x-size,y-19-size,size*2,size*2);
 c.strokeStyle='rgba(255,201,251,'+amount*.83+')';c.lineWidth=.85;
 for(let i=0;i<14;i++){
  const p=(t*.9+i*.217)%1,a=i*2.4;
  const dx=Math.cos(a)*(13+p*14),dy=-p*42;
  c.beginPath();c.moveTo(x+dx,y+dy);c.lineTo(x+dx*1.07,y+dy-3-p*4);c.stroke();
 }
 c.restore();
}
function paint(c,w,h,background,scene,frieza,drawVegeta,aftermath){
 const {shot,line,speaker,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const mobile=w<h,baseline=h*(mobile?.42:.48);
 const k=(mobile?1:1.18)+.11*(1-Math.exp(-elapsed*2.6));
 const incoming=aftermath?0:1-clamp(elapsed/1.1);
 const changing=aftermath&&line===2?clamp(t/.95):0;
 const x=shot.x+33+incoming*10,y=shot.y-4-incoming*11;
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-shot.x,-shot.y);
 background(c,shot.x-w/(2*k),shot.y-baseline/k,w/k,h/k,false);
 drawVegeta(c,{x:shot.x-6,y:shot.y-13,angle:0,talk:speaker==='Vegeta'},elapsed);
 root.KiEncounterSprites.draw(c,{...frieza,x,y,visualLift:incoming*33+changing*6,
  talk:speaker==='Frieza',hurt:aftermath&&line===0&&t<.25?.08:0},Math.PI,elapsed);
 cast(c,'goku',shot.x-20,shot.y+15,elapsed,{dir:'right',talk:speaker==='Goku'});
 cast(c,'raditz',shot.x+7,shot.y+21,elapsed,{dir:'right',talk:speaker==='Raditz'});
 if(changing)pressure(c,x,y,elapsed,changing*.8);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
function paintSecond(c,w,h,background,scene,first,second,drawVegeta,report){
 const {shot,speaker,line,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const opening=line===0,change=opening&&!report?clamp(t/.72):1;
 const intervene=opening&&report?clamp(t/.69):1;
 const baseline=h*(w<h?.44:.51),k=(w<h?1.03:1.19)+.09*(1-Math.exp(-elapsed*2));
 const x=shot.x+37,y=shot.y-8;
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-shot.x,-shot.y);
 background(c,shot.x-w/(2*k),shot.y-baseline/k,w/k,h/k,false);
 drawVegeta(c,{x:shot.x-17-(report?intervene*9:0),y:shot.y-9,angle:0,talk:speaker==='Vegeta',
  hurt:report&&opening&&t<.44?.08:0},elapsed);
 cast(c,'goku',shot.x-12,shot.y+15,elapsed,{dir:'right'});
 cast(c,'raditz',shot.x+13,shot.y+22,elapsed,{dir:'right',talk:speaker==='Raditz'});
 if(report)cast(c,'piccolo',shot.x+7-24*(1-intervene),shot.y+2-10*(1-intervene),elapsed,
  {dir:'right',walk:intervene<1,talk:speaker==='Piccolo'&&intervene===1});
 const recoil=report&&opening?Math.sin(intervene*Math.PI):0;
 root.KiEncounterSprites.draw(c,{...(change<.67?first:second),x:x+recoil*9,y,
  visualLift:change<1?9+Math.sin(change*Math.PI)*11:0,talk:speaker===second.bossName,
  hurt:recoil>.35?.08:0},Math.PI,elapsed);
 if(change<1||report&&line===3)pressure(c,x,y,elapsed,change<1?.92*Math.sin(change*Math.PI):clamp(t)*.55);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
function paintThird(c,w,h,background,scene,second,third,drawVegeta,report){
 const {shot,speaker,line,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const change=!report&&line===0?clamp(t/1.05):1;
 const evade=!report&&line===1?clamp(t/.66):!report&&line>1?1:0;
 const baseline=h*(w<h?.44:.49),k=(w<h?.87:.95)+.07*(1-Math.exp(-elapsed*2));
 const x=shot.x+42,y=shot.y-11;
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-shot.x,-shot.y);
 background(c,shot.x-w/(2*k),shot.y-baseline/k,w/k,h/k,false);
 drawVegeta(c,{x:shot.x-24,y:shot.y-11,angle:0,talk:speaker==='Vegeta'},elapsed);
 cast(c,'goku',shot.x-15,shot.y+16,elapsed,{dir:'right'});
 cast(c,'raditz',shot.x+12,shot.y+23,elapsed,{dir:'right',talk:speaker==='Raditz'});
 cast(c,'piccolo',shot.x-2-23*evade,shot.y+4+evade*5,elapsed,
  {dir:evade>0&&evade<1?'left':'right',walk:evade>0&&evade<1,talk:speaker==='Piccolo'});
 const firing=!report&&line===1&&t<.4;
 const enemy={...(change<.60?second:third),x,y,visualLift:Math.sin(change*Math.PI)*13,
  talk:speaker===third.bossName};
 if(firing)Object.assign(enemy,{poseClip:'beam',poseProgress:t/.4});
 root.KiEncounterSprites.draw(c,enemy,Math.PI,elapsed);
 if(firing){
  const muzzle=root.KiEncounterSprites.muzzle({...enemy,faceAngle:Math.PI},elapsed);
  c.save();c.translate(x+(muzzle?.x??0),y+(muzzle?.y??-22));
  c.globalAlpha=1-clamp(t/.4);
  c.lineCap='round';c.strokeStyle='#e87aff';c.lineWidth=7;
  c.beginPath();c.moveTo(0,0);c.lineTo(-86*t/.4,0);c.stroke();
  c.strokeStyle='#fff0ff';c.lineWidth=2;c.stroke();c.restore();
 }
 if(change<1||report&&line===2)pressure(c,x,y,elapsed,change<1?Math.sin(change*Math.PI):clamp(t)*.70);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiFriezaChapter={actors,paint,paintSecond,paintThird};
})(window);
