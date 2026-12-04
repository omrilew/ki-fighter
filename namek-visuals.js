/* Shared Namek scenery for the world and its cutscenes. Coordinates are world pixels. */
(function(root){
'use strict';
const props={
 hut:{},hall:{},sanctuary:{},
 tree:{wind:true},rocks:{},shrubs:{wind:true}
};
const images=new Map();
const clock=()=>performance.now()/1000;
const fract=n=>n-Math.floor(n);
function asset(kind){
 if(!images.has(kind)){
  const image=new Image();
  image.src='assets/namek-scenery/'+kind+'.webp';
  images.set(kind,image);
 }
 return images.get(kind);
}
function draw(c,kind,x,y,w,t=clock()){
 const model=props[kind],image=asset(kind);
 if(!image.naturalWidth)return false;
 const height=w*image.naturalHeight/image.naturalWidth;
 c.save();
 c.translate(x,y);
 c.fillStyle='#163d4861';
 c.beginPath();c.ellipse(2,1,w*.41,w*.10,0,0,Math.PI*2);c.fill();
 if(model.wind)c.rotate(Math.sin(t*1.7+x*.39)*.022);
 c.imageSmoothingEnabled=true;
 c.drawImage(image,-w/2,-height,w,height);
 c.restore();
 return true;
}
function building(c,kind,x,y,w){
 if(!draw(c,kind,x,y,w))root.KiToonBuildings.draw(c,'dome-hut',x,y,w);
}
function water(c,x,y,w,h,t){
 const ocean=c.createLinearGradient(0,185,0,675);
 ocean.addColorStop(0,'#206e81');ocean.addColorStop(.46,'#277f90');ocean.addColorStop(1,'#154b66');
 c.fillStyle=ocean;c.fillRect(x,y,w,h);
 c.save();
 c.lineCap='round';
 const spacing=root.KiQuality?.low?34:24;
 for(let row=Math.floor(y/spacing)-1;row<=(y+h)/spacing;row++){
  for(let col=Math.floor(x/39)-1;col<=(x+w)/39;col++){
   const phase=fract(Math.sin(row*56.23+col*17.7)*8192.81);
   const px=col*39+phase*30+Math.sin(t*.65+phase*8)*5;
   const py=row*spacing+phase*15;
   const length=4+phase*13;
   c.strokeStyle=phase<.67?'#91ead338':'#cfefc764';
   c.lineWidth=phase<.67?.55:.8;
   c.globalAlpha=.35+.65*(.5+.5*Math.sin(t*1.25+phase*13));
   c.beginPath();c.moveTo(px,py);
   c.quadraticCurveTo(px+length*.46,py-1.1,px+length,py+.25);c.stroke();
   if(phase>.72){
    c.strokeStyle='#103c5f56';
    c.beginPath();c.moveTo(px+1,py+2.2);c.lineTo(px+length*.66,py+2.2);c.stroke();
   }
  }
 }
 c.restore();
}
function shoreline(c,path,t){
 c.save();c.lineCap='round';c.lineJoin='round';
 c.strokeStyle='#72dbc77a';c.lineWidth=16+2*Math.sin(t*1.6);c.stroke(path);
 c.strokeStyle='#c0f7d79d';c.lineWidth=9;c.setLineDash([9,16]);c.lineDashOffset=-t*4;c.stroke(path);
 c.restore();
}
function floorDetail(c,x,y,w,h,landPath){
 if(root.KiQuality?.low)return;
 c.save();c.clip(landPath);
 for(let row=Math.floor(y/13);row<=(y+h)/13;row++){
  for(let col=Math.floor(x/17);col<=(x+w)/17;col++){
   const n=fract(Math.sin(row*51.3+col*61.1)*3928.12);
   if(n<.57)continue;
   const px=col*17+n*10,py=row*13+n*8;
   c.strokeStyle=n>.93?'#acf0d480':'#286d8380';c.lineWidth=.6;
   c.beginPath();c.moveTo(px-1,py-2);c.lineTo(px,py);c.lineTo(px+1.4,py-2.6);c.stroke();
   if(n>.93){c.fillStyle='#e2e7a2';c.fillRect(px+1,py-3,1,1)}
  }
 }
 c.restore();
}
function trail(c,points,width=6){
 c.save();c.lineJoin='round';c.lineCap='round';
 c.strokeStyle='#2a607567';c.lineWidth=width+2;
 const [start,...rest]=points;
 c.beginPath();c.moveTo(...start);
 for(const point of rest)c.lineTo(...point);
 c.stroke();
 c.strokeStyle='#c8b9939f';c.lineWidth=width;c.stroke();
 c.strokeStyle='#ecdfac82';c.lineWidth=.65;c.setLineDash([1,3]);c.stroke();
 c.restore();
}
function beacon(c,at,t=clock()){
 const pulse=.5+.5*Math.sin(t*3.1);
 c.save();
 c.translate(at.x,at.y);
 c.fillStyle='#fff2a431';c.strokeStyle='#ffe08f';c.lineWidth=.8;
 c.beginPath();c.ellipse(0,0,10+pulse*3,4+pulse,0,0,Math.PI*2);c.fill();c.stroke();
 c.translate(0,-8-pulse*2);c.rotate(Math.PI/4);
 c.fillStyle='#ffdc79';c.strokeStyle='#614932';c.strokeRect(-2,-2,4,4);c.fillRect(-2,-2,4,4);
 c.restore();
}
function flightWake(c,p,overWater){
 const speed=Math.hypot(p.vx,p.vy);
 if(!p.fly||speed<20)return;
 c.save();
 c.translate(p.x,p.y+1);
 c.rotate(Math.atan2(p.vy,p.vx));
 const t=clock();
 for(const offset of [-1,1]){
  c.lineCap='round';
  for(let n=0;n<3;n++){
   const phase=(t*2.2+n/3)%1;
   const x=-8-23*phase;
   const y=offset*(3+phase*5);
   c.strokeStyle=overWater?'#a4f3dc':'#d9efcc';
   c.globalAlpha=(overWater?.48:.23)*(1-phase);
   c.lineWidth=1.1-phase*.55;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-4,y+offset*.6,x-8,y+offset*1.9);c.stroke();
  }
 }
 c.restore();
}
function lens(c,w,h){
 const shade=c.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#142b394d');shade.addColorStop(.28,'#18334000');shade.addColorStop(.60,'#14293600');shade.addColorStop(1,'#091a29bc');
 c.fillStyle=shade;c.fillRect(0,0,w,h);
}
// Cutscene staging. Cast entries {id,x,y,draw} and scenery {y,draw} are drawn
// in world-space feet order. The cast of the last staged frame (feet, body box
// and canvas-relative screen box) is kept as a read-only copy for tests.
const bodies={goku:[19,41],raditz:[22,46],bulma:[17,43],gohan:[15,38],krillin:[14,43],dende:[14,28],
 nail:[21,46],guru:[58,53],vegeta:[18,43],ginyu:[24,51],'ginyu-down':[46,26],recoome:[28,53],burter:[22,52],jeice:[20,44],
 dodoria:[30,50],guldo:[24,34],zarbon:[20,48],scout:[20,40],hull:[64,50],
 piccolo:[21,46],frieza:[22,47],'frieza-down':[36,20],'vegeta-down':[36,18]};
let staged=[];
function boxes(c,list){
 const m=c.getTransform(),cw=c.canvas.width,ch=c.canvas.height;
 return list.filter(l=>l.id).map(({id,x,y,body=id,size})=>{
  const [w,h]=size||bodies[body]||[20,42];
  return {id,x,y,w,h,screen:{left:(m.a*(x-w/2)+m.e)/cw,right:(m.a*(x+w/2)+m.e)/cw,top:(m.d*(y-h)+m.f)/ch,feet:(m.d*y+m.f)/ch}};
 });
}
function stage(c,layers){
 const sorted=layers.slice().sort((a,b)=>a.y-b.y);
 staged=boxes(c,sorted);
 for(const layer of sorted)layer.draw(c);
}
// Hand-painted scenes keep their own draw order and only record their cast: {id,x,y,body?,size?}.
function note(c,cast){staged=boxes(c,cast)}
const staging=()=>staged.map(o=>({...o,screen:{...o.screen}}));
root.KiNamekVisuals={draw,building,water,shoreline,floorDetail,trail,beacon,flightWake,lens,clock,stage,note,staging};
})(window);
