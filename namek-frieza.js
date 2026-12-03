/* Western Shoal: Frieza's arrival and the end of the first-form duel. */
(function(root){
'use strict';
const clamp=value=>Math.max(0,Math.min(1,value));
const cast=(c,id,x,y,t,options)=>root.KiCast.draw(c,id,x,y,{t,...options});
function actors(spot,frieza,t,drawVegeta,ending){
 return [
  {y:spot.y+5,storyDraw:c=>cast(c,'raditz',spot.x-24,spot.y+5,t,{dir:'right'})},
  {y:spot.y-13,storyDraw:c=>drawVegeta(c,{x:spot.x-5,y:spot.y-13,angle:0},t)},
  {y:spot.y-7,storyDraw:c=>{
   const opponent={...frieza,x:spot.x+24,y:spot.y-7,visualLift:ending?4+Math.sin(t*4):2};
   root.KiEncounterSprites.draw(c,opponent,Math.PI,t);
   if(ending)pressure(c,opponent.x,opponent.y,t,.32);
  }}
 ];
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
root.KiFriezaChapter={actors,paint};
})(window);
