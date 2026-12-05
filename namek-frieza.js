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
function finalActors(spot,frieza,drawVegeta,awakened){
 const t=performance.now()/1000;
 return [
  {x:spot.x-17,y:spot.y-9,storyDraw:c=>drawVegeta(c,{x:spot.x-17,y:spot.y-9,angle:0,
   groundedProgress:awakened?1:undefined},t)},
  {x:spot.x-38,y:spot.y+4,storyDraw:c=>cast(c,'krillin',spot.x-38,spot.y+4,t,{dir:'right'})},
  {x:spot.x+7,y:spot.y+23,storyDraw:c=>cast(c,'raditz',spot.x+7,spot.y+23,t,{dir:'right',surge:awakened})},
  {x:spot.x+38,y:spot.y-13,storyDraw:c=>root.KiEncounterSprites.draw(c,{...frieza,x:spot.x+38,y:spot.y-13,
   fullPower:0,groundedProgress:awakened?1:undefined,visualLift:awakened?0:3},Math.PI,t)}
 ];
}
function shockRing(c,x,y,progress,color,radius){
 if(progress<=0||progress>=1)return;
 c.save();c.globalAlpha=(1-progress)*.84;
 c.strokeStyle=color;c.lineWidth=1.5+2*(1-progress);
 c.beginPath();c.ellipse(x,y,5+progress*radius,3+progress*radius*.34,0,0,Math.PI*2);c.stroke();
 c.restore();
}
function ascent(c,x,y,t,power){
 if(power<=0)return;
 c.save();
 const light=c.createRadialGradient(x,y-25,2,x,y-25,47);
 light.addColorStop(0,'#fff4b090');light.addColorStop(.45,'#ffc74365');light.addColorStop(1,'#ff9d2700');
 c.fillStyle=light;c.globalAlpha=power;c.fillRect(x-48,y-74,96,96);
 for(let i=0;i<16;i++){
  const q=(t*(.7+i*.033)+i*.19)%1,side=i%2?-1:1;
  const dx=(11+(i%5)*3+q*14)*side,dy=-q*70;
  c.globalAlpha=power*Math.sin(q*Math.PI);
  c.strokeStyle=i%3?'#ffd157':'#fffbdb';c.lineWidth=i%3?1.25:2;
  c.beginPath();c.moveTo(x+dx,y+dy+12);
  c.lineTo(x+dx+side*5,y+dy+2);c.lineTo(x+dx+side*2,y+dy-3);
  c.lineTo(x+dx+side*7,y+dy-13);c.stroke();
 }
 c.restore();
}
function strikeLine(c,x,y,endX,endY,color,width,alpha){
 c.save();c.globalAlpha=alpha;c.lineCap='round';
 c.beginPath();c.moveTo(x,y);c.lineTo(endX,endY);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
 c.strokeStyle='#fff8ed';c.lineWidth=width*.38;c.stroke();
 c.restore();
}
function paintFinal(c,w,h,background,scene,third,finalForm,full,drawVegeta,stage){
 const {shot,speaker,line,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const reveal=stage==='friezaFinalNext',falling=stage==='friezaFinalFall',powerUp=stage==='friezaFullPower',
  report=stage==='friezaFinalReport';
 const change=reveal&&line===0?clamp(t/1.15):1;
 const burst=falling&&line===0?clamp((t-.50)/.60):0;
 const fall=powerUp||report||falling&&line>=3?1:falling&&line===2?clamp((t-1.15)/.62):0;
 const knockback=falling&&line===0?burst:falling&&line===1?1-clamp((t-.20)/.82):0;
 const ignition=falling&&line===4?clamp(t/3.55):powerUp||report||falling&&line>4?1:0;
 const surge=ignition>=.67,charging=ignition>0&&ignition<.89;
 const lastShot=report&&line===1;
 const fired=lastShot&&t>=1.10&&t<1.57;
 const counter=lastShot&&t>=1.32&&t<2.10;
 const impact=lastShot?clamp((t-1.64)/.65):0;
 const rescue=powerUp||report||falling&&line>3?1:falling&&line===3?clamp(t/.73):0;
 const kx=shot.x-61+rescue*8,ky=shot.y-2-rescue*4-(report?12:0);
 const fullPower=report&&line<2?1:powerUp?(line===0?0:line===1?clamp(t/1.9):1):0;
 // The cast spans about 99 units, from Vegeta's and Frieza's heads (shot.y-62) to the brothers'
 // feet (shot.y+38). Desktop fits that span between a top margin and the story box; phone is
 // width-bound (Krillin to Frieza) and sits a little lower so the group fills the frame.
 const mobile=w<h,k=mobile?1.10:Math.min(1.22,h*.625/99);
 const baseline=mobile?h*.50:h*.03+62*k,cx=shot.x+(mobile?4:0);
 const quaking=Math.sin(burst*Math.PI)+Math.sin(fullPower*Math.PI)+Math.sin(ignition*Math.PI);
 const shake=Math.sin(t*56)*quaking*3;
 const x=shot.x+48+(report?Math.min(6,t*9):0),y=shot.y-12;
 c.save();c.translate(w/2+shake,baseline);c.scale(k,k);c.translate(-cx,-shot.y);
 background(c,cx-(w/2+shake)/k,shot.y-baseline/k,w/k,h/k,false);
 const enemy={...(change<.48?third:fullPower>0?full:finalForm),fullPower,x,y,
  visualLift:(1-change)*13+(powerUp&&line===1?Math.sin(fullPower*Math.PI)*9:0),
  talk:!report&&speaker.startsWith('Frieza')};
 if(falling&&line===0)Object.assign(enemy,t<.5?{poseClip:'charge',poseProgress:t/.5}
  :{poseClip:t<1.06?'beam':'recovery',poseProgress:clamp((t-.5)/.56)});
 if(report){
  if(line===0)Object.assign(enemy,{poseClip:'hurt',poseProgress:clamp(.15+t*.38)});
  else if(lastShot&&t<1.64)Object.assign(enemy,{poseClip:t<1.10?'charge':'beam',poseProgress:clamp(t<1.10?t/1.10:(t-1.10)/.46)});
  else enemy.groundedProgress=lastShot?impact:1;
 }
 root.KiEncounterSprites.draw(c,enemy,Math.PI,elapsed);
 if(change<1)pressure(c,x,y,elapsed,.95*Math.sin(change*Math.PI));
 if(powerUp&&line===1){
  pressure(c,x,y,elapsed,.34*fullPower+.60*Math.sin(fullPower*Math.PI));
  shockRing(c,x,y,clamp((t-1.27)/.74),'#ff8aac',84);
 }
 const faceAngle=Math.atan2(ky-22-y,kx-x);
 if(fired){
  const palm=root.KiEncounterSprites.muzzle({...enemy,faceAngle},elapsed);
  if(palm){
   const fromX=x+palm.x,fromY=y+palm.y;
   // Frieza aims at Krillin. The brothers intercept before the beam reaches him.
   const reach=.63*clamp((t-1.10)/.23);
   strikeLine(c,fromX,fromY,fromX+(kx-fromX)*reach,fromY+(ky-22-fromY)*reach,'#ff5292',3,1);
  }
 }
 if(lastShot)shockRing(c,x,y-7,impact,'#ffdf9b',66);
 if(falling&&line===0){
  shockRing(c,x,y,burst,'#ff769d',117);
  shockRing(c,x,y,clamp((t-.66)/.66),'#ffe6ed',102);
 }
 const vx=shot.x-22-11*knockback-6*fall,vy=shot.y-18-3*knockback;
 drawVegeta(c,{x:vx,y:vy,angle:0,talk:speaker==='Vegeta'&&!fall,hurt:falling&&line<3?.06:0,
  groundedProgress:fall||undefined},elapsed);
 cast(c,'krillin',kx,ky,elapsed,{dir:'right',walk:rescue>0&&rescue<1,talk:speaker==='Krillin'});
 const brothers=[['raditz',shot.x+21,shot.y+30],['goku',shot.x-14,shot.y+34]];
 const staged=[{id:'frieza',x,y:y-enemy.visualLift,body:enemy.groundedProgress>=.8?'frieza-down':'frieza'},
  {id:'vegeta',x:vx,y:vy,body:fall?'vegeta-down':'vegeta'},{id:'krillin',x:kx,y:ky}];
 for(const [id,groundX,groundY] of brothers){
  const recoil=knockback*10;
  const bx=groundX-recoil,by=groundY+recoil*.32;
  staged.push({id,x:bx,y:by});
  if(ignition>0){
   ascent(c,bx,by,elapsed,charging?Math.min(1,ignition*1.32):.54);
   shockRing(c,bx,by,charging?clamp((ignition-.66)*3.4):0,'#ffdf74',60);
  }
  const release=counter?clamp((t-1.32)/.30):null;
  cast(c,id,bx,by,elapsed,{dir:'right',surge,charge:charging,fall:knockback*.66,talk:speaker.toLowerCase()===id,
   ...(counter?{pose:'release',progress:release}:{}),flash:charging?Math.max(0,1-Math.abs(ignition-.67)*12):0});
  if(counter){
   const [mx,my]=root.KiCast.rightReleaseMuzzle(id,release);
   const reach=clamp((t-1.38)/.26);
   const opacity=1-clamp((t-1.80)/.30);
   strikeLine(c,bx+mx,by+my,bx+mx+(x-bx-mx)*reach,by+my+(y-21-by-my)*reach,
    id==='goku'?'#7eeaff':'#d1a3ff',id==='goku'?6:3,opacity);
  }
 }
 if(charging){
  c.save();
  for(let i=0;i<22;i++){
   const q=(elapsed*.77+i*.171)%1,a=i*2.399,dx=Math.cos(a)*(15+q*40);
   c.globalAlpha=ignition*Math.sin(q*Math.PI);c.fillStyle=i%2?'#76655c':'#b19163';
   c.fillRect(shot.x+3+dx,shot.y+33-q*(23+i%4*13),2+i%3,2+i%2);
  }
  c.restore();
 }
 root.KiNamekVisuals.note(c,staged);
 c.restore();
 const flash=charging?Math.max(0,1-Math.abs(ignition-.67)*12)*.52:
  falling&&line===0?Math.max(0,1-Math.abs(burst-.15)*6)*.26:0;
 if(flash){
  c.save();c.globalAlpha=flash;c.fillStyle=charging?'#fff1a3':'#ffc5de';c.fillRect(0,0,w,h);c.restore();
 }
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiFriezaChapter={actors,paint,paintSecond,paintThird,finalActors,paintFinal};
})(window);
