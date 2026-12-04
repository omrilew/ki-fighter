/* Namek's wish ceremony and Piccolo's arrival, staged around the approved cast. */
(function(root){
'use strict';
const clamp=(value)=>Math.max(0,Math.min(1,value));
const ease=value=>1-(1-clamp(value))**3;
const itemPath='assets/ki-fighter-art-library/master-art-pack/20_items_ui/';
const dragonPath='assets/namek-wishes/porunga.png';
let dragon,orbs;
function prepare(){
 if(!dragon){dragon=new Image();dragon.src=dragonPath}
}
function balls(c,spot,t,active=0){
 if(!orbs)orbs=Array.from({length:7},(_,i)=>{
  const image=new Image();
  image.src=itemPath+'item-dragonball-'+(i+1)+'.png';
  return image;
 });
 for(const [i,image] of orbs.entries()){
  const a=i/7*Math.PI*2,x=spot.x+Math.cos(a)*13,y=spot.y-6+Math.sin(a)*5;
  const glow=active*(.7+.3*Math.sin(t*6+i*.45));
  if(glow){
   const light=c.createRadialGradient(x,y,0,x,y,13);
   light.addColorStop(0,'rgba(255,193,83,'+glow+')');
   light.addColorStop(1,'rgba(255,193,83,0)');
   c.fillStyle=light;c.fillRect(x-13,y-13,26,26);
  }
  if(image.naturalWidth)c.drawImage(image,x-4.5,y-4.5,9,9);
 }
}
function summon(c,spot,t,reveal,wish,speaking){
 prepare();
 c.save();
 c.globalAlpha=reveal;
 const top=spot.y-189+(1-reveal)*52;
 const light=c.createRadialGradient(spot.x,spot.y-47,0,spot.x,spot.y-47,155);
 light.addColorStop(0,'rgba(255,191,83,.35)');
 light.addColorStop(.68,'rgba(245,167,67,.08)');
 light.addColorStop(1,'rgba(245,167,67,0)');
 c.fillStyle=light;c.fillRect(spot.x-155,spot.y-202,310,310);
 for(let i=0;i<31;i++){
  const p=(i*.137+t*(.21+i%3*.036))%1;
  const x=spot.x+Math.sin(i*2.4+p*8)*(12+p*64),y=spot.y-5-p*185;
  c.globalAlpha=reveal*Math.sin(p*Math.PI)*(.48+wish*.4);
  c.fillStyle=i%4?'#ffcc66':'#fff1ba';c.fillRect(x,y,i%3+1,1.2);
 }
 c.globalAlpha=reveal;
 if(dragon.naturalWidth){
  const width=163,height=width*dragon.naturalHeight/dragon.naturalWidth;
  const bob=Math.sin(t*2)*3;
  c.translate(spot.x,top+bob);
  c.rotate(Math.sin(t*1.4)*.027+(speaking?Math.sin(t*6)*.019:0));
  c.scale(1+Math.sin(t*2)*.014,1-Math.sin(t*2)*.018);
  c.imageSmoothingEnabled=true;
  c.drawImage(dragon,-width/2,0,width,height);
 }
 c.restore();
}
function paint(c,w,h,background,scene,ceremony,drawVegeta){
 const {shot,speaker,line,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const baseline=h*(ceremony?.58:.48);
 const push=ease(elapsed*.65);
 const k=ceremony?Math.min(w/192,baseline/207)*(.94+push*.06):1.27+push*.065;
 const cameraX=shot.x,cameraY=shot.y-6;
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-cameraX,-cameraY);
 const x=cameraX-w/(2*k),y=cameraY-baseline/k;
 background(c,x,y,w/k,h/k,false);
 const rise=ceremony?(line===1?ease((t-.16)/1.3):line>1&&line<7?1:line===7?1-clamp(t/.88):0):0;
 const wish=ceremony&&[4,5].includes(line)?Math.sin(clamp(t/.85)*Math.PI):0;
 if(rise){
  c.fillStyle='rgba(12,30,53,'+rise*.69+')';c.fillRect(x,y,w/k,h/k);
  if(line===1&&t<1.4){
   c.save();
   const flash=Math.sin(clamp(t/1.4)*Math.PI);
   c.globalAlpha=flash*.8;
   c.strokeStyle='#ffcd72';c.lineWidth=1.8+flash*2;
   c.beginPath();c.moveTo(shot.x,shot.y-7);
   for(let i=1;i<=8;i++)c.lineTo(shot.x+Math.sin(i*2+t*14)*(5+i*2),shot.y-7-i*21);
   c.stroke();
   c.restore();
  }
  summon(c,shot,elapsed,rise,wish,speaker==='Porunga');
 }
 if(ceremony){
  balls(c,shot,elapsed,Math.max(rise*.9,wish));
  const approach=line===6?Math.max(0,1-t/.85):0;
  const cast=[
   {id:'dende',x:shot.x+23,y:shot.y+3,dir:'left'},
   {id:'goku',x:shot.x-24,y:shot.y+16,dir:'right'},
   {id:'raditz',x:shot.x+1,y:shot.y+34,dir:'up'}
  ];
  if(line>=6)cast.push({id:'vegeta',x:shot.x+47+approach*20,y:shot.y+12,dir:'left'});
  for(const actor of cast.sort((a,b)=>a.y-b.y)){
   if(actor.id==='dende')root.KiNamekVillage.drawDende(c,{...actor,row:2},t,false,speaker==='Dende');
   else if(actor.id==='vegeta')drawVegeta(c,actor,elapsed,approach>0);
   else root.KiCast.draw(c,actor.id,actor.x,actor.y,{dir:actor.dir,t:elapsed,talk:speaker.toLowerCase()===actor.id});
  }
 }else{
  const incoming=Math.max(0,1-elapsed/.85);
  root.KiCast.draw(c,'piccolo',shot.x-13,shot.y-7-incoming*13,{dir:'down',t:elapsed,walk:incoming>0,talk:speaker==='Piccolo'});
  root.KiCast.draw(c,'goku',shot.x+18,shot.y+12,{dir:'left',t:elapsed,talk:speaker==='Goku'});
 }
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiNamekWishes={balls,summon,paint,prepare};
})(window);
