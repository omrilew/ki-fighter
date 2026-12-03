/* The Last Guardian: stage the existing cast against the Namek shoreline. */
(function(root){
'use strict';
const clamp=value=>Math.max(0,Math.min(1,value));
const cast=(c,id,x,y,t,options)=>root.KiCast.draw(c,id,x,y,{t,...options});
function wounded(c,x,y,t,talk=false,alpha=1){
 c.save();
 c.globalAlpha*=alpha;
 // Anchor Nail's injured pose to his feet as his breathing rocks his torso.
 c.translate(x,y);
 c.rotate(-1.07+Math.sin(t*2.2)*.025);
 c.scale(.92,.76);
 root.KiNamekElder.drawNail(c,0,0,t,talk,0);
 c.restore();
}
function drawCove(c,at,t){
 wounded(c,at.x+14,at.y+1,t);
 cast(c,'piccolo',at.x-13,at.y+1,t,{dir:'down'});
}
function drawShoal(c,at,t,drawVegeta){
 drawVegeta(c,{x:at.x+24,y:at.y-8,angle:-Math.PI/2},t);
 if(root.KiGame.activeFighter!=='raditz')cast(c,'raditz',at.x-18,at.y+4,t,{dir:'up'});
}
function joining(c,x,y,t){
 const pulse=Math.sin(clamp((t-.42)/1.25)*Math.PI);
 if(pulse<=0)return;
 c.save();
 const r=9+pulse*38;
 const glow=c.createRadialGradient(x,y,1,x,y,r);
 glow.addColorStop(0,'rgba(247,255,219,'+pulse+')');
 glow.addColorStop(.4,'rgba(179,249,141,'+pulse*.62+')');
 glow.addColorStop(1,'rgba(92,222,141,0)');
 c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
 c.strokeStyle='rgba(226,255,189,'+pulse*.8+')';c.lineWidth=.8+pulse;
 for(let i=0;i<15;i++){
  const a=i*2.4+t*2.4,d=(i%6+1)*r/7;
  c.beginPath();c.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.71);
  c.lineTo(x+Math.cos(a)*(d+3),y+Math.sin(a)*(d+3)*.71-2);c.stroke();
 }
 c.restore();
}
function paint(c,w,h,background,scene,kind,drawVegeta){
 const {shot,speaker,line,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const mobile=w<h,report=kind==='report',fusion=kind==='fusion';
 const k=(mobile?1.03:1.18)+(1-Math.exp(-elapsed*2.5))*.11;
 const baseline=h*(mobile?.42:.48);
 const cameraX=shot.x,cameraY=shot.y;
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-cameraX,-cameraY);
 background(c,cameraX-w/(2*k),cameraY-baseline/k,w/k,h/k,false);
 if(report){
  drawVegeta(c,{x:shot.x+26,y:shot.y-12,angle:-Math.PI/2,talk:speaker==='Vegeta'},elapsed);
  cast(c,'raditz',shot.x-21,shot.y-6,elapsed,{dir:line===3?'up':'right',talk:speaker==='Raditz'});
  cast(c,'goku',shot.x+3,shot.y+15,elapsed,{dir:'up',talk:speaker==='Goku'});
  if(line===3){
   const x=shot.x+22,y=shot.y-69;
   c.save();
   c.globalAlpha=clamp(t*2)*(.7+Math.sin(t*4)*.1);
   c.fillStyle='#f3c4ff';c.beginPath();c.ellipse(x,y,2.2,1.35,0,0,Math.PI*2);c.fill();
   c.strokeStyle='#eed4f6';c.lineWidth=.65;
   c.beginPath();c.ellipse(x,y+6,5+t%2*7,1.6+t%2,0,0,Math.PI*2);c.stroke();
   c.restore();
  }
 }else{
  const merged=fusion&&line>2,transfer=fusion&&line===2;
  const advance=transfer?clamp(t/.45):0;
  const piccoloX=shot.x-13+(merged?12:advance*12);
  const nailX=shot.x+22;
  if(!merged)wounded(c,nailX,shot.y+5,t,speaker==='Nail',transfer?1-clamp((t-.69)/.52):1);
  cast(c,'piccolo',piccoloX,shot.y+6,elapsed,{
   dir:'down',walk:advance>0&&advance<1,lean:transfer?.14*Math.sin(clamp(t/1.65)*Math.PI):0,
   talk:speaker==='Piccolo'
  });
  cast(c,'goku',shot.x-37,shot.y+18,elapsed,{dir:'right',talk:speaker==='Goku'});
  if(transfer)joining(c,shot.x+3,shot.y-7,t);
 }
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiNailChapter={drawCove,drawShoal,paint};
})(window);
