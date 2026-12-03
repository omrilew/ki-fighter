/* Namek ground and scenery in the toon style of the Earth overworld.
 *
 *   KiNamekScenery.setup({shorelines,landPath,land,legacy})   once, from namek-surface.js
 *   KiNamekScenery.ground(c,x,y,w,h)     water, islands, turf, paths (static parts cached in chunks)
 *   KiNamekScenery.props(view)           y-sorted drawables near the view ({y,storyDraw})
 *   KiNamekScenery.blocked(x,y)          prop collision footprints (feet ellipses)
 *   KiNamekScenery.overlay(c,x,y,w,h)    cloud shadows, pollen and the green ambient of Namek's suns
 *   KiNamekScenery.backdrop(c,x,y,w,h)   props behind a cutscene's actors
 *
 * Coordinates are Namek world pixels. Ground chunks are 128 world px square and
 * painted at the screen's resolution, at most one new chunk per frame ahead of
 * the camera, so the live frame only blits canvases plus a few strokes.
 * Every prop is an original design drawn with the shared toon rules: a dark
 * outline, one base, one shadow and one highlight tone, light from the top left.
 */
(function(root){
'use strict';
const OUT='#34221e',LINE=.62,FACE=5,CHUNK=128;
const {S,X,Y,pt,prop}=root.KiNamekGeo;
const C={
 sea:'#2c93a3',deep:'#2a879c',shallowOuter:'#3faaad',shallow:'#5cc2b4',shallowInner:'#84d8c3',
 face:'#4e8f7f',faceDark:'#356d69',faceLight:'#8cc4a2',strata:'#2c5c5a',
 turf:'#6fc17d',turfDark:'#58ad76',turfDeep:'#4a9d73',turfLight:'#90d486',rim:'#b2e796',
 tuft:'#3f9a72',tuftDark:'#2f8068',tuftLight:'#a9e48a',
 path:'#d9c18e',pathEdge:'#a6875a',pathLight:'#ecdcab',pebble:'#b39a6e',
 gravel:'#9cbf88',gravelDark:'#86ab7f',marsh:'#4f9f86',marshDark:'#3f8a7c',scorch:'#5d6b55',
 rock:'#b7bb8e',rockShadow:'#7f8d6c',rockLight:'#e4e5bf',rockDark:'#5f6b52',moss:'#3fa38a',
 leaf:'#2ea7c4',leafShadow:'#1c79a3',leafLight:'#68d0e6',trunk:'#e2cc9c',trunkShadow:'#b0905f',
 stone:'#e9ecdd',stoneShadow:'#b6c2b2',trim:'#3ab3a3',crystal:'#86e9ff',crystalShadow:'#3a9fd3'
};
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function vnoise(x,y){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
const fbm=(x,y)=>(vnoise(x,y)*.6+vnoise(x*2.1+7,y*2.1+3)*.3+vnoise(x*4.3+1,y*4.3+9)*.1);
function mulberry(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const low=()=>!!root.KiQuality?.low;
const shift=(path,dy)=>{const p=new Path2D();p.addPath(path,new DOMMatrix([1,0,0,1,0,dy]));return p};
function segDist(px,py,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l)):0;
 return Math.hypot(px-ax-dx*t,py-ay-dy*t);
}
const lineDist=(x,y,pts)=>{let d=1e9;for(let i=1;i<pts.length;i++)d=Math.min(d,segDist(x,y,...pts[i-1],...pts[i]));return d};

// ------------------------------------------------------------ places
// Story points stay clear of solid scenery: the radius is the open ground a
// scene, fight or escort needs around that point.
const CLEAR=[
 [700,512,36],[725,525,14],[700,500,14],[692,530,12],                       // landing shore, ship, Raditz
 [1127,441,26],[1100,431,46],[1080,456,14],[1127,449,12],[1139,439,12],       // Bulma's hideout
 [1030,504,22],[1183,493,22],[1090,546,22],[1012,517,14],[1045,528,14],[1071,503,14],
 [1212,479,14],[1211,518,14],[1173,527,14],[1072,525,14],[1120,551,14],
 [641,521,30],[614,519,14],[661,496,14],[763,574,30],[743,580,14],[772,562,14],
 [1033,491,30],[1009,474,14],[1052,499,14],[1200,518,30],[1177,537,14],[1220,509,14],
 [1108,333,18],[1099,290,24],[1158,329,20],[1091,277,16],[1068,302,22],[1135,293,22],  // Moori's village
 [1048,280,24],[1117,260,26],[1175,292,24],[1125,327,10],[1089,308,10],
 [1330,342,24],[1371,299,52],[1371,317,18],[1306,327,22],[1404,338,22],[1370,319,14],  // Grand Elder
 [1511,347,26],[1584,302,36],[1584,330,16],[1545,336,30],[1607,342,30],[1526,357,12],  // relay
 [1376,482,30],[1418,476,40],[1436,449,18],[1392,496,22],[1381,515,16],[1404,496,12],  // southern basin
 [669,562,23],[708,568,27],[678,576,20],                                   // Recoome encounter
 [1037,531,34],                                                         // Nail’s cove
 [919,616,55],[942,644,42],[693,570,22],[728,587,22],[688,590,19],                        // Western Shoal and search party
 [1516,518,22],[1547,507,16],[1581,500,38],[1569,524,18],[1608,496,30],[1586,533,16]   // Needle Ridge
].map(pt);
// Worn footpaths between landmarks; purely visual, like Earth's roads.
const TRAILS=[
 [[1125,443],[1111,464],[1087,492],[1056,508],[1032,519]],
 [[1081,335],[1099,320],[1106,299],[1123,285]],
 [[1101,318],[1126,324],[1158,329]],
 [[1326,350],[1343,343],[1356,331],[1364,322],[1371,317]],
 [[680,532],[709,545],[739,551],[765,562]],
 [[688,530],[664,538],[641,532],[613,529]],
 [[1127,452],[1150,471],[1181,494],[1206,512]],
 [[1099,290],[1072,287],[1050,291]],[[1099,290],[1110,272],[1117,265]],[[1104,293],[1140,297],[1170,300]],
 [[1108,333],[1102,310],[1099,290]],
 [[1492,356],[1511,347],[1543,336],[1567,322],[1584,312]],
 [[1584,312],[1600,322],[1612,340]],
 [[1352,503],[1376,486],[1394,494],[1418,479],[1446,472]],
 [[1516,518],[1547,507],[1581,500],[1610,503],[1636,494]]
].map(path=>path.map(pt));
// ground features grow with the islands; the paving, stairs and plots keep their size
const TERRACE={x:X(1371),y:Y(302),rx:56*S,ry:29*S,face:7,steps:[X(1360),18]};
const PLAZA={x:X(1099),y:Y(290),r:17*S};
const GARDENS=[[1030,318,20,10,-.12],[1184,327,16,9,.1],[1060,255,15,8,.05]].map(pt);
const FURROW=[[640,494],[660,498],[681,503],[694,506]].map(pt);
const CAMP={x:X(1584),y:Y(312),rx:34*S,ry:16*S};
const PLATES=[[1560,300],[1570,292],[1603,296],[1612,306]].map(pt);
const PUDDLES=[[1349,470,6,2.6],[1466,505,5,2.2],[1402,530,6,2.4],[1356,525,4,1.8]].map(pt);

// ------------------------------------------------------------ setup
let geo=null,islands=[],foamPts=[],faceTop=null,faceLip=null,foamLine=null,foamDash=null,faceEdge=null,terracePath=null,scale=8;
const PROPS=[],GRID=new Map(),rejected=[];
function setup(data){
 geo=data;
 islands=data.shorelines.map((pts,i)=>{
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const [x,y] of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  return {i,pts,x0,y0,x1,y1};
 });
 faceTop=shift(data.landPath,FACE);faceLip=shift(data.landPath,FACE-2);
 edges();
 terracePath=new Path2D();terracePath.ellipse(TERRACE.x,TERRACE.y,TERRACE.rx,TERRACE.ry,0,0,Math.PI*2);
 placeProps();
}
// The visible outer edge of each island and its bank, found once: the water
// line runs along the bank's foot on the south and the turf's lip on the north.
// Foam and outlines then need no clipping each frame.
function edges(){
 foamLine=new Path2D();foamDash=new Path2D();faceEdge=new Path2D();foamPts=[];
 for(const pts of geo.shorelines){
  const top=[],bottom=[];
  for(let i=0;i<pts.length;i++){
   const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length],len=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(len/1.5));
   let nx=(by-ay)/len,ny=-(bx-ax)/len;
   const mx=(ax+bx)/2,my=(ay+by)/2;
   if(inPoly(mx+nx*1.2,my+ny*1.2,pts)){nx=-nx;ny=-ny}
   for(let k=0;k<n;k++){
    const x=ax+(bx-ax)*k/n,y=ay+(by-ay)*k/n;
    top.push(inPoly(x,y-FACE+.05,pts)?null:[x,y,nx,ny]);
    bottom.push(inPoly(x,y+FACE-.05,pts)?null:[x,y+FACE,nx,ny]);
   }
  }
  const runs=(list,path,off)=>{
   let open=false;
   for(const q of [...list,list[0]]){
    if(!q){open=false;continue}
    const [x,y,nx,ny]=q;
    if(open)path.lineTo(x+nx*off,y+ny*off);else{path.moveTo(x+nx*off,y+ny*off);open=true}
    if(path===foamDash)foamPts.push(x+nx*off,y+ny*off);
   }
  };
  runs(top,foamLine,1.9);runs(bottom,foamLine,1.9);
  runs(top,foamDash,2.6);runs(bottom,foamDash,2.6);
  runs(bottom,faceEdge,0);
 }
}
const islandAt=(x,y)=>islands.find(s=>x>=s.x0&&x<=s.x1&&y>=s.y0&&y<=s.y1&&inPoly(x,y,s.pts));
function inPoly(x,y,pts){
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [ax,ay]=pts[i],[bx,by]=pts[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
}
const onLand=(x,y)=>!!islandAt(x,y);
// Which dressing a place gets. Island order follows namek-surface.js.
function zone(x,y){
 if(x>X(1497)&&y>Y(440))return 'ridge';
 if(x>X(1318)&&x<X(1495)&&y>Y(420))return 'basin';
 if(x>X(1458))return 'relay';
 if(x>X(1255))return 'refuge';
 if(y<Y(372)&&x>X(970))return 'village';
 if(x>X(940))return 'hideout';
 return 'shore';
}

// ------------------------------------------------------------ toon drawing kit
function outlined(g,path,fill,width=LINE){g.lineJoin='round';g.lineCap='round';g.fillStyle=fill;g.fill(path);g.strokeStyle=OUT;g.lineWidth=width;g.stroke(path)}
function circle(x,y,r){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p}
// Puffy canopy: outline the union, then shade each ball with a lit cap.
function puffs(g,balls,base,shadow,light){
 g.fillStyle=OUT;
 for(const [x,y,r] of balls){g.beginPath();g.arc(x,y,r+LINE,0,Math.PI*2);g.fill()}
 for(const [x,y,r] of balls){
  g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();
  g.fillStyle=shadow;g.fillRect(x-r,y-r,r*2,r*2);
  g.fillStyle=base;g.beginPath();g.arc(x-r*.24,y-r*.28,r*.95,0,Math.PI*2);g.fill();
  if(r>2.2){
   // small leaf clumps: scalloped shadow arcs and a few lit leaves
   g.strokeStyle=shadow;g.lineWidth=Math.max(.35,r*.09);g.lineCap='round';
   for(const [u,w] of [[-.35,.1],[.25,-.15],[.05,.42],[.45,.3],[-.5,.45]]){
    const cx=x+u*r,cy=y+w*r,rr=r*.2;
    g.beginPath();g.arc(cx,cy,rr,.15*Math.PI,.85*Math.PI);g.stroke();
   }
   g.fillStyle=light;
   for(const [u,w] of [[-.45,-.45],[-.15,-.6],[-.6,-.15]]){g.beginPath();g.arc(x+u*r,y+w*r,r*.11,0,Math.PI*2);g.fill()}
  }else{g.fillStyle=light;g.beginPath();g.ellipse(x-r*.4,y-r*.5,r*.26,r*.15,-.5,0,Math.PI*2);g.fill()}
  g.restore();
 }
}
function shardPath(pts){const p=new Path2D();p.moveTo(...pts[0]);for(const q of pts.slice(1))p.lineTo(...q);p.closePath();return p}
// Lit-left, shaded-right body for rock shapes.
function rockBody(g,path,cx,base,shadow,light,lean=0){
 g.save();g.clip(path);
 g.fillStyle=base;g.fillRect(cx-60,-120,120,140);
 g.fillStyle=shadow;g.beginPath();g.moveTo(cx+lean*.5+.4,-120);g.lineTo(cx+80,-120);g.lineTo(cx+80,20);g.lineTo(cx+.6,20);g.closePath();g.fill();
 g.restore();
 g.save();g.clip(path);g.strokeStyle=light;g.lineWidth=.8;g.translate(.7,.5);g.stroke(path);g.restore();
 g.strokeStyle=OUT;g.lineWidth=LINE;g.lineJoin='round';g.stroke(path);
}
const KINDS={
 ajissa:{solid:[2.4,1.5],tall:true,sway:1,draw(g,v,r){
  const h=34+r()*14,lean=(r()-.5)*5,top=-h*.6;
  const trunk=new Path2D();
  trunk.moveTo(-1.5,0);trunk.quadraticCurveTo(-1.2+lean*.2,top*.5,-.6+lean,top);
  trunk.lineTo(.7+lean,top);trunk.quadraticCurveTo(1.3+lean*.25,top*.5,1.6,0);
  trunk.quadraticCurveTo(2.6,.6,3.1,.3);trunk.lineTo(-3,.3);trunk.quadraticCurveTo(-2.4,.6,-1.5,0);trunk.closePath();
  outlined(g,trunk,C.trunk);
  g.save();g.clip(trunk);g.fillStyle=C.trunkShadow;g.fillRect(.2+lean*.5,top-2,4,-top+3);g.restore();
  g.strokeStyle=OUT;g.lineWidth=LINE;g.stroke(trunk);
  g.strokeStyle=OUT;g.lineWidth=1.3;g.lineCap='round';
  const crown=[lean,top-h*.12],rad=h*.19;
  for(const s of [-1,1]){g.beginPath();g.moveTo(lean*.95,top+1);g.quadraticCurveTo(lean+s*rad*.4,top-1,lean+s*rad*.75,top-rad*.35);g.stroke()}
  g.strokeStyle=C.trunk;g.lineWidth=.55;
  for(const s of [-1,1]){g.beginPath();g.moveTo(lean*.95,top+1);g.quadraticCurveTo(lean+s*rad*.4,top-1,lean+s*rad*.75,top-rad*.35);g.stroke()}
  // a round crown of many small leaf puffs, like the Ajissa trees beside it
  const balls=[];
  for(let i=0;i<9;i++){
   const a=i/9*Math.PI*2+v,d=i%2?.62:.78;
   balls.push([crown[0]+Math.cos(a)*rad*d*1.05,crown[1]+Math.sin(a)*rad*d*.82,rad*(.42+r()*.1)]);
  }
  balls.push([crown[0]-rad*.15,crown[1]-rad*.2,rad*.5],[crown[0]+rad*.2,crown[1]+rad*.15,rad*.48]);
  if(v%2)balls.push([crown[0]+rad*.05,crown[1]-rad*.95,rad*.4]);
  puffs(g,balls.sort((a,b)=>a[1]-b[1]),C.leaf,C.leafShadow,C.leafLight);
  return h+rad*1.6;
 }},
 sapling:{tall:false,sway:1.4,draw(g,v,r){
  const h=3.6+r()*1.6;
  g.strokeStyle=OUT;g.lineWidth=1.4;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(.2,-h);g.stroke();
  g.strokeStyle=C.trunk;g.lineWidth=.6;g.stroke();
  puffs(g,[[-1.6,-h-.4,1.9],[1.6,-h-.3,1.8],[0,-h-1.9,2.2],[0,-h+.3,1.7]],C.leaf,C.leafShadow,C.leafLight);
  return h+5;
 }},
 needle:{solid:[3,1.8],tall:true,draw(g,v,r){
  const spires=v%3===0?[[0,1,0]]:v%3===1?[[-.2,1,0],[4.3,.55,1]]:[[0,1,0],[-4.6,.5,1],[4,.62,1]];
  let peak=0;
  for(const [dx,k,back] of spires.sort((a,b)=>b[2]-a[2]||a[1]-b[1])){
   const h=(30+r()*18)*k,bw=(5.2+r()*1.8)*Math.sqrt(k),lean=(r()-.5)*3.5;
   peak=Math.max(peak,h);
   const p=shardPath([[dx-bw*.62,0],[dx-bw*.47,-h*.16],[dx-bw*.44,-h*.32],[dx-bw*.3,-h*.36],[dx-bw*.27,-h*.6],
    [dx-bw*.12+lean*.6,-h*.67],[dx-bw*.04+lean*.85,-h*.88],[dx+lean,-h],[dx+bw*.1+lean*.8,-h*.84],[dx+bw*.16+lean*.6,-h*.7],
    [dx+bw*.3,-h*.52],[dx+bw*.38,-h*.47],[dx+bw*.44,-h*.22],[dx+bw*.6,0]]);
   g.save();g.translate(0,back?-.8:0);
   rockBody(g,p,dx,C.rock,C.rockShadow,C.rockLight,lean);
   g.save();g.clip(p);g.strokeStyle=C.rockDark;g.lineWidth=.45;
   for(let s=1;s<4;s++){const y=-h*s*.22;g.beginPath();g.moveTo(dx-bw,y+bw*.25);g.quadraticCurveTo(dx,y-.6,dx+bw,y+.3);g.stroke()}
   g.restore();
   g.restore();
  }
  // rubble at the foot
  for(const [x,w] of [[-4.4,2.6],[4.2,2.2]]){
   const q=shardPath([[x-w/2,.3],[x-w*.3,-1.1],[x+w*.25,-1.3],[x+w/2,.3]]);
   g.save();outlined(g,q,C.rockShadow,.45);g.restore();
  }
  tuftShape(g,-1.5,.4,.9,C.tuft,C.tuftLight);
  return peak;
 }},
 mesa:{solid:[7,3.2],tall:true,draw(g,v,r){
  const w=19+r()*7,h=15+r()*9,tw=w*.8;
  const p=shardPath([[-w/2-1.2,0],[-w*.5,-h*.22],[-w*.44,-h*.3],[-w*.45,-h*.55],[-tw/2-.6,-h*.62],[-tw/2,-h*.82],[-tw/2+.4,-h],
   [tw/2-.2,-h],[tw/2+.5,-h*.7],[w*.46,-h*.58],[w*.44,-h*.34],[w*.52,-h*.26],[w/2+1.4,0],[w*.2,.9],[-w*.25,.9]]);
  rockBody(g,p,w*.16,C.rock,C.rockShadow,C.rockLight);
  g.save();g.clip(p);g.strokeStyle=C.rockDark;g.lineWidth=.5;
  for(let s=1;s<4;s++){const y=-h*s/4.2;g.beginPath();g.moveTo(-w,y+.8);g.quadraticCurveTo(0,y-1.1,w,y+.6);g.stroke()}
  for(const x of [-w*.22,w*.28]){g.beginPath();g.moveTo(x,-h*.9);g.lineTo(x+.6,-h*.55);g.stroke()}
  g.restore();
  // grassy cap with a drooping lip
  const cap=new Path2D();
  cap.ellipse(0,-h,tw/2+1.2,3.4,0,0,Math.PI*2);
  const lip=new Path2D();
  lip.moveTo(-tw/2-1.2,-h);
  for(let i=0;i<=8;i++){const x=-tw/2-1.2+(tw+2.4)*i/8,y=-h+2.6+(i%2?1.6:.4)+Math.sin(i*1.7+v)*.5;lip.lineTo(x,y)}
  lip.lineTo(tw/2+1.2,-h);lip.closePath();
  outlined(g,lip,C.turfDeep);outlined(g,cap,C.turf);
  g.fillStyle=C.turfLight;g.beginPath();g.ellipse(-tw*.14,-h-1,tw*.25,1.2,0,0,Math.PI*2);g.fill();
  if(v%2){g.save();g.translate(tw*.18,-h);KINDS.sapling.draw(g,0,r);g.restore()}
  else for(const x of [-tw*.25,tw*.2]){g.save();g.translate(x,-h+.4);tuftShape(g,0,0,1.1,C.tuft,C.tuftLight,true);g.restore()}
  return h+(v%2?13:4);
 }},
 boulder:{solid:[4.2,2],draw(g,v,r){
  const w=8+r()*5,h=w*.68;
  const p=new Path2D();
  p.moveTo(-w/2,0);p.quadraticCurveTo(-w*.58,-h*.7,-w*.18,-h);p.quadraticCurveTo(w*.3,-h*1.08,w*.5,-h*.45);
  p.quadraticCurveTo(w*.56,-.1,w*.3,.4);p.quadraticCurveTo(0,.9,-w/2,0);p.closePath();
  rockBody(g,p,w*.12,C.rock,C.rockShadow,C.rockLight);
  g.save();g.clip(p);g.fillStyle=C.moss;g.beginPath();g.ellipse(-w*.12,-h*.98,w*.32,h*.2,-.2,0,Math.PI*2);g.fill();g.restore();
  g.strokeStyle=OUT;g.lineWidth=LINE;g.stroke(p);
  if(v%2){const q=circle(w*.55,-.9,1.4);outlined(g,q,C.rockShadow,.45)}
  return h;
 }},
 reeds:{sway:2.2,draw(g,v,r){
  const n=6+(v%3);let top=0;
  for(let i=0;i<n;i++){
   const x=(i-n/2)*.9+(r()-.5)*.6,h=6+r()*6,bend=(x*.35)+(r()-.5)*1.4;top=Math.max(top,h);
   g.strokeStyle=OUT;g.lineWidth=1.05;g.lineCap='round';
   g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x,-h*.6,x+bend,-h);g.stroke();
   g.strokeStyle=i%2?C.tuft:C.tuftLight;g.lineWidth=.45;g.stroke();
   if(i%3===1){g.fillStyle=OUT;g.beginPath();g.ellipse(x+bend,-h-.6,.85,1.6,bend*.08,0,Math.PI*2);g.fill();
    g.fillStyle='#8fd0e0';g.beginPath();g.ellipse(x+bend,-h-.6,.45,1.15,bend*.08,0,Math.PI*2);g.fill()}
  }
  return top+2;
 }},
 bush:{sway:.8,draw(g,v,r){
  const s=.85+r()*.4;
  puffs(g,[[-2.6*s,-2.4*s,2.4*s],[2.5*s,-2.3*s,2.3*s],[0,-3.6*s,2.9*s],[-.2,-1.6*s,2.2*s]],'#38b294','#23846f','#9ae6c0');
  if(v%2)for(const [x,y] of [[-2.2,-4],[1.6,-4.6],[2.9,-2.4]]){g.fillStyle='#fff3d1';g.beginPath();g.arc(x*s,y*s,.55,0,Math.PI*2);g.fill();g.fillStyle='#f2a64a';g.fillRect(x*s-.15,y*s-.15,.3,.3)}
  return 7*s;
 }},
 crystal:{draw(g,v,r){
  const shards=v%2?[[-2,0,-.3,6],[1.3,0,.25,8.5],[3.2,.2,.5,4]]:[[0,0,-.1,7.5],[2.4,.2,.42,5],[-2.3,.2,-.45,4.5]];
  for(const [x,y,lean,h] of shards.sort((a,b)=>a[3]-b[3])){
   const w=1.5;
   const p=shardPath([[x-w,y],[x-w+lean*h*.3,y-h*.75],[x+lean*h*.35,y-h],[x+w+lean*h*.3,y-h*.75],[x+w,y]]);
   g.save();g.clip(p);g.fillStyle=C.crystal;g.fillRect(x-6,y-h-2,12,h+3);
   g.fillStyle=C.crystalShadow;g.beginPath();g.moveTo(x+lean*h*.35,y-h);g.lineTo(x+w+3,y-h);g.lineTo(x+w+3,y+1);g.lineTo(x+.2,y+1);g.closePath();g.fill();
   g.fillStyle='#ffffffcc';g.fillRect(x-w*.6+lean*h*.2,y-h*.7,.45,h*.45);g.restore();
   g.strokeStyle=OUT;g.lineWidth=.5;g.lineJoin='round';g.stroke(p);
  }
  return 9;
 }},
 ruin:{solid:[3.4,1.8],tall:true,draw(g,v,r){
  const h=12+r()*8,w=5.4;
  const p=new Path2D();
  p.moveTo(-w/2,0);p.lineTo(-w/2,-h+1);p.lineTo(-w*.2,-h-1.2);p.lineTo(w*.1,-h+.6);p.lineTo(w*.35,-h-.4);p.lineTo(w/2,-h+1.6);p.lineTo(w/2,0);
  p.quadraticCurveTo(0,1.2,-w/2,0);p.closePath();
  rockBody(g,p,w*.12,C.stone,C.stoneShadow,'#ffffff');
  g.save();g.clip(p);g.fillStyle=C.trim;g.fillRect(-w,-h*.32,w*2,1.3);g.fillStyle='#1f7f76';g.fillRect(w*.12,-h*.32,w,1.3);g.restore();
  g.strokeStyle=OUT;g.lineWidth=LINE;g.stroke(p);
  const block=new Path2D();block.rect(w*.55,-2.4,4.6,2.6);outlined(g,block,C.stoneShadow,.5);
  g.fillStyle=C.stone;g.fillRect(w*.55+.3,-2.4+.3,4,.9);
  return h+2;
 }},
 crate:{solid:[4,2.4],draw(g,v,r){
  const w=7,d=3.2,h=5.2;
  const front=new Path2D();front.rect(-w/2,-h,w,h);
  const top=shardPath([[-w/2,-h],[-w/2+1.4,-h-d],[w/2+1.4,-h-d],[w/2,-h]]);
  const side=shardPath([[w/2,-h],[w/2+1.4,-h-d],[w/2+1.4,-d],[w/2,0]]);
  const tint=v%2?['#d9d4e6','#8f84ad','#665c86']:['#eef1f4','#6aa7d6','#3f75a8'];
  outlined(g,side,tint[2],.5);outlined(g,front,tint[1],.5);outlined(g,top,tint[0],.5);
  g.fillStyle=v%2?'#f2c14e':'#ffffff';g.fillRect(-w/2+.6,-h*.62,w-1.2,1.1);
  g.strokeStyle=OUT;g.lineWidth=.5;g.strokeRect(-w/2,-h,w,h);
  return h+d;
 }},
 pylon:{solid:[2,1.4],tall:true,draw(g,v,r){
  const h=19;
  g.strokeStyle=OUT;g.lineWidth=1.6;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(0,-h);g.stroke();
  g.strokeStyle='#8f84ad';g.lineWidth=.8;g.stroke();
  const base=shardPath([[-2.6,0],[-1.2,-3],[1.2,-3],[2.6,0]]);outlined(g,base,'#665c86',.5);
  const dish=new Path2D();dish.ellipse(1.6,-h+2,2.6,1.4,-.6,0,Math.PI*2);outlined(g,dish,'#d9d4e6',.5);
  g.fillStyle='#ff8a6b';g.beginPath();g.arc(0,-h-.6,1,0,Math.PI*2);g.fill();g.strokeStyle=OUT;g.lineWidth=.4;g.stroke();
  return h+2;
 }}
};
function tuftShape(g,x,y,s,dark,light,outline=false){
 const blade=(bx,h,lean)=>{g.moveTo(x+bx-.5*s,y);g.quadraticCurveTo(x+bx-.1*s,y-h*.55,x+bx+lean,y-h);g.quadraticCurveTo(x+bx+.25*s,y-h*.5,x+bx+.5*s,y);g.closePath()};
 g.beginPath();blade(-1.1*s,2.3*s,-.8*s);blade(1.1*s,2.5*s,.8*s);blade(0,3.1*s,.15*s);
 if(outline){g.strokeStyle=OUT;g.lineWidth=.7;g.lineJoin='round';g.stroke()}
 g.fillStyle=dark;g.fill();
 g.beginPath();blade(0,2.6*s,.15*s);g.fillStyle=light;g.fill();
}

// ------------------------------------------------------------ prop sprites
const sprites=new Map();let spriteRes=0;
// sprite boxes in world px (width, height); the foot sits 3 px above the bottom
const BOX={ajissa:[40,72],sapling:[10,16],needle:[24,58],mesa:[30,50],boulder:[18,14],reeds:[16,20],
 bush:[16,13],crystal:[14,13],ruin:[18,24],crate:[14,14],pylon:[12,26]};
function sprite(kind,variant){
 // drawn near screen resolution: downscaling a much larger canvas costs fill rate
 const RES=Math.max(3,Math.min(8,Math.ceil(scale))),key=kind+variant;
 if(RES!==spriteRes){spriteRes=RES;sprites.clear()}
 if(sprites.has(key))return sprites.get(key);
 const [cw,ch]=BOX[kind],foot=3;
 const canvas=document.createElement('canvas');canvas.width=cw*RES;canvas.height=ch*RES;
 const g=canvas.getContext('2d');
 g.scale(RES,RES);g.translate(cw/2,ch-foot);
 const k=KINDS[kind];
 if(k.solid||k.tall)shadows(g,0,0,k.solid?k.solid[0]*1.5:4);
 const height=KINDS[kind].draw(g,variant,mulberry(variant*977+kind.length*131+7));
 const out={canvas,ax:cw/2,ay:ch-foot,w:cw,h:ch,height};
 sprites.set(key,out);
 return out;
}
function windAt(x,y){
 if(low())return 0;
 const t=performance.now()/1000,gust=.5+.5*Math.sin(t*.35+x*.0016-y*.0011);
 return (Math.sin(t*1.6+x*.031+y*.017)*.6+Math.sin(t*2.7+x*.07)*.25)*.035*(.35+gust);
}
// Two soft shadows: Namek has more than one sun in its sky.
function shadows(c,x,y,rx){
 c.fillStyle='#14382f3d';c.beginPath();c.ellipse(x+rx*.28,y+.6,rx,rx*.3,0,0,Math.PI*2);c.fill();
 c.fillStyle='#14382f22';c.beginPath();c.ellipse(x-rx*.42,y+.4,rx*.8,rx*.24,0,0,Math.PI*2);c.fill();
}
function opacity(o,s){
 if(!KINDS[o.kind].tall)return 1;
 const g=root.KiGame,list=g?.player?[g.player,...(g.enemies?.()||[])]:[];
 const half=Math.max(6,o.reach);
 for(const f of list){
  if(f.hp<=0||f.y>=o.y||o.y-f.y>s.height*o.scale*.92||Math.abs(f.x-o.x)>half)continue;
  return .42;
 }
 return 1;
}
function drawProp(c,o){
 const s=sprite(o.kind,o.variant),k=KINDS[o.kind];
 c.save();
 c.globalAlpha*=opacity(o,s);
 c.translate(o.x,o.y);
 if(k.sway)c.transform(1,0,windAt(o.x,o.y)*k.sway,1,0,0);
 c.scale(o.flip?-o.scale:o.scale,o.scale);
 c.imageSmoothingEnabled=true;
 c.drawImage(s.canvas,-s.ax,-s.ay,s.w,s.h);
 c.restore();
}

// ------------------------------------------------------------ prop layout
// Hand-placed landmarks first, then scattered dressing per region. Every
// placement is checked: on land, clear of story points and paths, and the
// tall ones never stand just in front of a story point.
const LANDMARKS=[
 // landing shore
 ['mesa',598,532,1,1.05],['ajissa',612,553,1],['boulder',628,571,2],['reeds',592,560,1],['reeds',806,538,2],['needle',776,498,1,.9],
 ['boulder',758,600,1],['ajissa',742,476,0,.95],['bush',671,594,1],['crystal',720,590,0],['reeds',660,602,0],
 // Bulma's hideout
 ['crate',1074,425,0],['crate',1080,418,2],['crate',1146,424,1],['boulder',1012,470,1],['mesa',1171,402,2,.9],
 ['ajissa',1236,445,1],['ajissa',1225,535,2],['reeds',986,526,1],['reeds',1239,483,0],['bush',1160,560,1],['needle',1060,418,0,.8],
 // Moori's village
 ['ruin',1028,296,0],['ruin',1150,250,1],['sapling',1023,318,0],['sapling',1033,316,1],['sapling',1043,320,2],
 ['sapling',1179,326,0],['sapling',1189,328,1],['sapling',1057,254,2],['sapling',1064,256,1],['ajissa',1002,295,1],
 ['ajissa',1190,262,2],['ajissa',1078,240,3],['mesa',1196,312,3,.85],['bush',1040,345,1],['bush',1123,352,0],
 // Grand Elder's refuge, its plateau ringed by grass-topped pillars
 ['mesa',1309,294,1,1.15],['mesa',1427,300,3,1.05],['needle',1336,275,2,1.1],['needle',1403,270,1,1],['ajissa',1290,350,1],
 ['crystal',1345,322,1],['crystal',1398,321,0],['ajissa',1425,355,2],['bush',1282,326,1],['reeds',1360,374,1],
 // Frieza Force relay
 ['crate',1560,288,1],['crate',1567,283,3],['crate',1622,310,1],['pylon',1534,312,0],['pylon',1638,330,0],
 ['needle',1480,330,1,.9],['mesa',1640,290,0,.95],['boulder',1530,382,1],['ajissa',1598,372,2],['boulder',1650,346,0],
 // Southern Basin: lush lowland, reeds and mossy boulders
 ['reeds',1340,478,1],['reeds',1462,500,2],['reeds',1398,534,0],['reeds',1352,522,1],['boulder',1350,456,1],
 ['ajissa',1380,448,1],['ajissa',1470,465,3],['bush',1445,530,1],['mesa',1404,432,2,.8],['boulder',1480,488,0],
 // Needle Ridge: a crown of needle spires around the duel ground
 ['needle',1530,470,2,1.15],['needle',1588,458,1,1.25],['needle',1645,478,2,1.1],['needle',1652,515,0,1],
 ['needle',1508,540,1,.95],['needle',1614,545,2,1.05],['crystal',1556,480,1],['crystal',1636,530,0],['crystal',1526,500,0],
 ['boulder',1575,555,1],['boulder',1495,512,0],['mesa',1560,462,1,.85]
].map(prop);
const SCATTER={
 shore:[['bush',6],['reeds',5],['boulder',3],['ajissa',3]],
 hideout:[['bush',6],['reeds',5],['boulder',4],['ajissa',4],['needle',2]],
 village:[['bush',5],['reeds',3],['boulder',2],['ajissa',2]],
 refuge:[['bush',4],['crystal',3],['reeds',3],['ajissa',2]],
 relay:[['boulder',4],['reeds',3],['bush',3],['needle',2]],
 basin:[['reeds',8],['bush',5],['boulder',2]],
 ridge:[['crystal',5],['boulder',3],['needle',3]]
};
function placeOk(kind,x,y,scale=1){
 const k=KINDS[kind],solid=!!k.solid,fr=(k.solid?k.solid[0]:2.5)*scale;
 for(const [dx,dy] of [[0,0],[fr+3,0],[-fr-3,0],[0,fr*.6+3],[0,-3]])if(!onLand(x+dx,y+dy))return 'water';
 if(Math.hypot(x-TERRACE.x,(y-TERRACE.y)*TERRACE.rx/TERRACE.ry)<TERRACE.rx+fr&&y>TERRACE.y-TERRACE.ry*.4)return 'terrace';
 for(const [cx,cy,r] of CLEAR){
  const d=Math.hypot(x-cx,y-cy);
  if(d<(solid?r+fr:r*.55))return 'clear '+cx+','+cy;
  if(k.tall&&y>cy&&y-cy<44*scale&&Math.abs(x-cx)<16*scale)return 'covers '+cx+','+cy;
 }
 for(const pts of TRAILS)if(lineDist(x,y,pts)<(solid?fr+7:3.5))return 'trail';
 for(const o of PROPS)if(Math.hypot(o.x-x,(o.y-y)*1.6)<o.gap+(solid?fr+3:fr))return 'crowded';
 for(const o of geo.legacy||[])if(Math.hypot(o.x-x,(o.y-y)*1.6)<o.size*.38+(solid?fr+3:fr))return 'crowded';
 return null;
}
function addProp(kind,x,y,variant,scale=1){
 const why=placeOk(kind,x,y,scale);
 if(why){rejected.push([kind,x,y,why]);return false}
 const k=KINDS[kind],o={kind,x,y,variant,scale,flip:hash(x,y)>.5,gap:(k.solid?k.solid[0]:2.5)*scale,
  reach:(kind==='ajissa'?11:kind==='mesa'?10:kind==='needle'?6:5)*scale};
 if(k.solid){o.rx=k.solid[0]*scale;o.ry=k.solid[1]*scale}
 PROPS.push(o);
 return true;
}
function placeProps(){
 PROPS.length=0;rejected.length=0;GRID.clear();
 // a landmark that would block a story point slides to the nearest open spot
 for(const [kind,x,y,variant,scale=1] of LANDMARKS){
  let spot=null;
  for(let r=0;r<=27&&!spot;r+=3)for(let a=0;a<12&&!spot;a++){
   const px=Math.round(x+Math.cos(a*Math.PI/6)*r),py=Math.round(y+Math.sin(a*Math.PI/6)*r*.8);
   if(placeOk(kind,px,py,scale)===null)spot=[px,py];
   if(!r)break;
  }
  if(spot)addProp(kind,spot[0],spot[1],variant,scale);else rejected.push([kind,x,y,placeOk(kind,x,y,scale)]);
 }
 const rnd=mulberry(9241);
 for(const island of islands){
  const cx=(island.x0+island.x1)/2,cy=(island.y0+island.y1)/2,plan=SCATTER[zone(cx,cy)]||[];
  for(const [kind,base] of plan){
   const count=Math.round(base*S*S);
   let placed=0;
   for(let attempt=0;attempt<count*40&&placed<count;attempt++){
    const x=island.x0+rnd()*(island.x1-island.x0),y=island.y0+rnd()*(island.y1-island.y0);
    if(zone(x,y)!==zone(cx,cy))continue;
    // big solid pieces keep to the rim and leave the open middle for fights
    if(KINDS[kind].solid&&[[24,0],[-24,0],[0,18],[0,-18]].every(([dx,dy])=>onLand(x+dx,y+dy)))continue;
    if(placeOk(kind,x,y,1)===null){addProp(kind,Math.round(x),Math.round(y),Math.floor(rnd()*4),.85+rnd()*.3);placed++}
   }
  }
 }
 // the original tree and rock art gets the same kind of feet footprint, where it
 // leaves the story points open
 for(const l of geo.legacy||[]){
  if(l.kind==='shrubs')continue;
  const o={...l,rx:l.kind==='tree'?2.4:l.size*.34,ry:l.kind==='tree'?1.5:l.size*.11};
  if(CLEAR.every(([cx,cy,r])=>Math.hypot(o.x-cx,o.y-cy)>r+o.rx)&&TRAILS.every(pts=>lineDist(o.x,o.y,pts)>o.rx+5))addSolid(o);
  else rejected.push([l.kind,l.x,l.y,'legacy footprint']);
 }
 for(const o of PROPS)if(o.rx)addSolid(o);
}
function addSolid(o){
 const key=Math.floor(o.x/32)+','+Math.floor(o.y/32);
 if(!GRID.has(key))GRID.set(key,[]);
 GRID.get(key).push(o);
}
function blocked(x,y){
 const gx=Math.floor(x/32),gy=Math.floor(y/32);
 for(let j=gy-1;j<=gy+1;j++)for(let i=gx-1;i<=gx+1;i++){
  const list=GRID.get(i+','+j);if(!list)continue;
  for(const o of list){if(((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<1&&(!o.when||o.when()))return true}
 }
 return false;
}
function props(view){
 const out=[];
 for(const o of PROPS){
  if(view&&(o.x<view.x-40||o.x>view.x+view.w+40||o.y<view.y-6||o.y>view.y+view.h+70))continue;
  out.push(o.drawable||(o.drawable={y:o.y,storyDraw:c=>drawProp(c,o)}));
 }
 return out;
}
function backdrop(c,x,y,w,h){
 const limit=y+h*.36;
 for(const o of PROPS)if(o.y<limit&&o.x>x-40&&o.x<x+w+40&&o.y>y-6)drawProp(c,o);
}

// ------------------------------------------------------------ ground chunks
const chunks=new Map(),queue=[];
let res=0;
const MAX_CHUNKS=()=>res>=5?24:48;
function blobs(g,x0,y0,step,test,color,radius){
 g.fillStyle=color;g.beginPath();
 for(let y=Math.floor((y0-radius)/step)*step;y<y0+CHUNK+radius;y+=step)
  for(let x=Math.floor((x0-radius)/step)*step;x<x0+CHUNK+radius;x+=step){
   if(!test(x,y))continue;
   // an isolated cell would read as a polka dot: keep only cells inside a patch
   if((test(x+step,y)?1:0)+(test(x-step,y)?1:0)+(test(x,y+step)?1:0)+(test(x,y-step)?1:0)<2)continue;
   const j=hash(x*.13,y*.71),px=x+(j-.5)*step*.6,py=y+(hash(y,x)-.5)*step*.6,r=radius*(.75+j*.5);
   g.moveTo(px+r,py);g.arc(px,py,r,0,Math.PI*2);
  }
 g.fill();
}
function strokeTrail(g,pts,w,color){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.stroke()}
function flower(g,x,y,v){
 const petal=['#fff6df','#ffe27a','#d9c2ff','#ffd2e4'][v%4];
 g.fillStyle=OUT;g.beginPath();g.arc(x,y,1.35,0,Math.PI*2);g.fill();
 g.fillStyle=petal;
 for(let i=0;i<5;i++){const a=i*1.2566+v;g.beginPath();g.arc(x+Math.cos(a)*.62,y+Math.sin(a)*.55,.55,0,Math.PI*2);g.fill()}
 g.fillStyle='#f29b38';g.beginPath();g.arc(x,y,.36,0,Math.PI*2);g.fill();
}
function sprout(g,x,y){
 const p=shardPath([[x-.8,y],[x-.3,y-2.6],[x+.2,y-3.4],[x+.8,y-2.2],[x+.9,y]]);
 g.fillStyle=C.crystal;g.fill(p);g.fillStyle=C.crystalShadow;g.fillRect(x+.15,y-2.4,.6,2.4);
 g.strokeStyle=OUT;g.lineWidth=.35;g.lineJoin='round';g.stroke(p);
}
function pebble(g,x,y,r){g.fillStyle=OUT;g.beginPath();g.ellipse(x,y,r+.35,r*.7+.35,0,0,Math.PI*2);g.fill();g.fillStyle=C.pebble;g.beginPath();g.ellipse(x,y,r,r*.7,0,0,Math.PI*2);g.fill();g.fillStyle='#e7d8b0';g.fillRect(x-r*.5,y-r*.4,r*.5,r*.25)}
const nearTrail=(x,y,m)=>TRAILS.some(pts=>lineDist(x,y,pts)<m);
function paintChunk(cx,cy){
 const x0=cx*CHUNK,y0=cy*CHUNK,canvas=document.createElement('canvas');
 canvas.width=canvas.height=CHUNK*res;
 const g=canvas.getContext('2d');
 g.scale(res,res);g.translate(-x0,-y0);
 g.lineJoin='round';g.lineCap='round';
 // open water with darker deep patches; every tone has a hard cel edge
 g.fillStyle=C.sea;g.fillRect(x0,y0,CHUNK,CHUNK);
 blobs(g,x0,y0,9,(x,y)=>fbm(x/80,y/80)>.58,C.deep,7.5);
 const near=islands.some(s=>s.x1+40>x0&&s.x0-40<x0+CHUNK&&s.y1+44>y0&&s.y0-40<y0+CHUNK);
 const glints=[];
 if(near){
  g.strokeStyle=C.shallowOuter;g.lineWidth=34;g.stroke(faceTop);
  g.strokeStyle=C.shallow;g.lineWidth=21;g.stroke(faceTop);
  g.strokeStyle=C.shallowInner;g.lineWidth=11;g.stroke(faceTop);
  // the bank: a two-tone earth face below every island edge
  g.fillStyle=C.faceDark;g.fill(faceTop);
  g.fillStyle=C.face;g.fill(faceLip);
  g.save();g.clip(faceTop);g.strokeStyle=C.strata;g.lineWidth=.5;g.setLineDash([2.2,3.4]);
  g.stroke(shift(geo.landPath,FACE-1.6));g.setLineDash([]);g.restore();
  g.strokeStyle=C.faceLight;g.lineWidth=1.6;g.stroke(shift(geo.landPath,.7));
  // turf
  g.fillStyle=C.turf;g.fill(geo.landPath);
  g.save();g.clip(geo.landPath);
  blobs(g,x0,y0,7,(x,y)=>fbm(x/46,y/46)>.6,C.turfDark,5.6);
  blobs(g,x0,y0,7,(x,y)=>fbm(x/46+4.1,y/46+2.3)>.64,C.turfLight,5);
  blobs(g,x0,y0,6,(x,y)=>fbm(x/30,y/30)>.66&&zone(x,y)!=='ridge',C.turfDeep,3.6);
  blobs(g,x0,y0,6,(x,y)=>zone(x,y)==='ridge'&&fbm(x/34+9,y/34)>.47,C.gravel,4.6);
  blobs(g,x0,y0,6,(x,y)=>zone(x,y)==='ridge'&&fbm(x/22+3,y/22+5)>.62,C.gravelDark,3);
  blobs(g,x0,y0,7,(x,y)=>zone(x,y)==='basin'&&fbm(x/38+2,y/38+7)>.5,C.marsh,5.4);
  blobs(g,x0,y0,6,(x,y)=>zone(x,y)==='basin'&&fbm(x/24+6,y/24+1)>.64,C.marshDark,3.2);
  // scenes with their own ground
  terrace(g);gardens(g);furrow(g);camp(g);puddles(g);
  for(const pts of TRAILS){
   strokeTrail(g,pts,9.4,C.pathEdge);strokeTrail(g,pts,7.6,C.path);
   g.setLineDash([.1,4.2]);strokeTrail(g,pts,1.3,C.pathLight);g.setLineDash([]);
  }
  for(const pts of TRAILS)for(let i=1;i<pts.length;i++){
   const [ax,ay]=pts[i-1],[bx,by]=pts[i],n=Math.floor(Math.hypot(bx-ax,by-ay)/5);
   for(let k=0;k<n;k++){const h=hash(ax+k*3.1,ay+k),u=k/n;if(h<.55)continue;pebble(g,ax+(bx-ax)*u+(h-.75)*9,ay+(by-ay)*u+(hash(k,ax)-.5)*5,.5+h*.35)}
  }
  plaza(g);
  // grass tufts, flowers and crystal sprouts on a jittered grid
  const step=low()?9:6;
  for(let y=Math.floor(y0/step)*step;y<y0+CHUNK+4;y+=step)for(let x=Math.floor(x0/step)*step;x<x0+CHUNK+4;x+=step){
   const h=hash(x,y),px=x+(hash(y,x)-.5)*step*.9,py=y+(h-.5)*step*.8;
   if(!onLand(px,py-2)||!onLand(px,py+2.5)||nearTrail(px,py,5.5)||onTerraceFace(px,py)||onPlaza(px,py))continue;
   const z=zone(px,py),roll=hash(px*.7,py*1.3);
   if(z==='ridge'){
    if(roll<.08)sprout(g,px,py);else if(roll<.2)pebble(g,px,py,.6+h*.4);else if(roll<.42)tuftShape(g,px,py,.85,C.tuftDark,C.tuft);
   }else if(roll<(z==='refuge'?.1:z==='village'?.06:.04))flower(g,px,py,Math.floor(h*8));
   else if(z==='refuge'&&roll<.12)sprout(g,px,py);
   else if(roll<(z==='basin'?.72:z==='relay'?.4:.58)){
    const dark=fbm(px/46,py/46)>.6;
    tuftShape(g,px,py,.8+h*.45,dark?C.tuftDark:C.tuft,dark?C.tuft:C.tuftLight);
   }
  }
  // sunlit lip along the island edge
  g.strokeStyle=C.rim;g.lineWidth=2.2;g.stroke(geo.landPath);
  g.restore();
  // static foam band and the crisp outlines are baked too: the live frame only adds sparkle
  g.strokeStyle='#e9fbf1';g.globalAlpha=.55;g.lineWidth=2.8;g.stroke(foamLine);g.globalAlpha=1;
  g.strokeStyle=OUT;g.lineWidth=LINE;g.stroke(faceEdge);g.stroke(geo.landPath);
 }
 // water sparkle positions for the live layer
 const r=mulberry(cx*7919+cy*104729+3);
 for(let n=0;n<70;n++){
  const x=x0+r()*CHUNK,y=y0+r()*CHUNK;
  if(onLand(x,y)||onLand(x,y-FACE-6))continue;
  glints.push(x,y,r()*6.283,r());
 }
 const foam=[];
 for(let k=0;k<foamPts.length;k+=6){
  const x=foamPts[k],y=foamPts[k+1];
  if(x>=x0&&x<x0+CHUNK&&y>=y0&&y<y0+CHUNK)foam.push(x,y,hash(x,y)*6.283);
 }
 return {canvas,glints,foam};
}
function onTerraceFace(x,y){
 const d=((x-TERRACE.x)/TERRACE.rx)**2+((y-TERRACE.y-TERRACE.face)/TERRACE.ry)**2;
 return d<1&&((x-TERRACE.x)/TERRACE.rx)**2+((y-TERRACE.y)/TERRACE.ry)**2>=1;
}
const onPlaza=(x,y)=>Math.hypot(x-PLAZA.x,(y-PLAZA.y)*1.5)<PLAZA.r+1||GARDENS.some(([gx,gy,w,h])=>Math.abs(x-gx)<w/2+1.5&&Math.abs(y-gy)<h/2+1.5)||Math.hypot((x-CAMP.x)/CAMP.rx,(y-CAMP.y)/CAMP.ry)<1;
function terrace(g){
 const {x,y,rx,ry,face,steps:[sx,sw]}=TERRACE;
 const base=new Path2D();base.ellipse(x,y+face,rx,ry,0,0,Math.PI*2);
 g.fillStyle=C.rockShadow;g.fill(base);
 g.save();g.clip(base);
 g.fillStyle=C.rock;g.fill(shift(terracePath,face*.45));
 g.strokeStyle=C.rockDark;g.lineWidth=.5;g.setLineDash([3,2.5]);g.stroke(shift(terracePath,face*.72));g.setLineDash([]);
 g.restore();
 g.strokeStyle=OUT;g.lineWidth=LINE;g.stroke(base);
 g.fillStyle=C.turfLight;g.fill(terracePath);
 g.save();g.clip(terracePath);
 blobs(g,x-rx,y-ry,6,(px,py)=>fbm(px/26,py/26)>.55,C.turf,4);
 // paved ring in front of the Elder's house
 g.fillStyle=C.stoneShadow;g.beginPath();g.ellipse(x,y+8,30,12,0,0,Math.PI*2);g.fill();
 g.fillStyle=C.stone;g.beginPath();g.ellipse(x,y+7.4,28.6,11,0,0,Math.PI*2);g.fill();
 g.strokeStyle=C.stoneShadow;g.lineWidth=.45;
 for(let a=0;a<12;a++){const t=a/12*Math.PI*2;g.beginPath();g.moveTo(x+Math.cos(t)*12,y+7.4+Math.sin(t)*4.6);g.lineTo(x+Math.cos(t)*28.6,y+7.4+Math.sin(t)*11);g.stroke()}
 g.beginPath();g.ellipse(x,y+7.4,19,7.4,0,0,Math.PI*2);g.stroke();
 g.restore();
 g.strokeStyle='#d8f2b2';g.lineWidth=.9;g.save();g.clip(terracePath);g.translate(.6,.6);g.stroke(terracePath);g.restore();
 g.strokeStyle=OUT;g.lineWidth=LINE;g.stroke(terracePath);
 // stone stairs cut into the south face
 const top=y+ry*Math.sqrt(Math.max(0,1-((sx-x)/rx)**2))-1.2;
 for(let i=0;i<4;i++){
  const yy=top+i*2.1,w=sw+i*1.4;
  g.fillStyle=OUT;g.fillRect(sx-w/2-.35,yy-.35,w+.7,2.5);
  g.fillStyle=i%2?C.stoneShadow:C.stone;g.fillRect(sx-w/2,yy,w,1.8);
  g.fillStyle='#ffffff';g.fillRect(sx-w/2+.4,yy+.2,w-.8,.35);
 }
}
function plaza(g){
 const {x,y,r}=PLAZA;
 g.fillStyle=C.pathEdge;g.beginPath();g.ellipse(x,y,r+1.2,(r+1.2)/1.5,0,0,Math.PI*2);g.fill();
 g.fillStyle=C.path;g.beginPath();g.ellipse(x,y,r,r/1.5,0,0,Math.PI*2);g.fill();
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;pebble(g,x+Math.cos(a)*(r+.6),y+Math.sin(a)*(r+.6)/1.5,.95)}
 // a ring of stones around a small Ajissa seedling bed
 g.fillStyle=C.turfDark;g.beginPath();g.ellipse(x-1,y-1,4.2,2.8,0,0,Math.PI*2);g.fill();
 g.strokeStyle=OUT;g.lineWidth=.45;g.stroke();
}
function gardens(g){
 for(const [x,y,w,h,a] of GARDENS){
  g.save();g.translate(x,y);g.rotate(a);
  g.fillStyle=OUT;g.fillRect(-w/2-.6,-h/2-.6,w+1.2,h+1.2);
  g.fillStyle='#8a6a4a';g.fillRect(-w/2,-h/2,w,h);
  g.strokeStyle='#6b4f37';g.lineWidth=.7;
  for(let yy=-h/2+2;yy<h/2;yy+=2.6){g.beginPath();g.moveTo(-w/2+1,yy);g.lineTo(w/2-1,yy);g.stroke()}
  g.strokeStyle='#a98a63';g.lineWidth=.35;
  for(let yy=-h/2+1.2;yy<h/2;yy+=2.6){g.beginPath();g.moveTo(-w/2+1,yy);g.lineTo(w/2-1,yy);g.stroke()}
  for(let xx=-w/2+2;xx<w/2-1;xx+=3.4)for(let yy=-h/2+2;yy<h/2;yy+=2.6)tuftShape(g,xx,yy,.45,C.tuft,C.tuftLight);
  g.restore();
 }
}
function furrow(g){
 // the ship's skid across the landing meadow
 strokeTrail(g,FURROW,8.2,OUT);strokeTrail(g,FURROW,7,'#8a6a4a');strokeTrail(g,FURROW,3.2,'#6f533b');
 for(let i=0;i<9;i++){const [x,y]=FURROW[Math.min(3,Math.floor(i/3))],h=hash(i,x);pebble(g,x+(h-.5)*12,y+(i%2?-5:5),.8+h*.6)}
}
function camp(g){
 const {x,y,rx,ry}=CAMP;
 g.fillStyle=C.scorch;g.beginPath();g.ellipse(x,y,rx+1.2,ry+1,0,0,Math.PI*2);g.fill();
 g.fillStyle='#8f9a72';g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
 blobs(g,x-rx,y-ry,5,(px,py)=>Math.hypot((px-x)/rx,(py-y)/ry)<.9&&fbm(px/14,py/14)>.6,C.scorch,2.6);
 for(const [px,py] of PLATES){
  const p=new Path2D();
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const q=[px+Math.cos(a)*5,py+Math.sin(a)*2.8];i?p.lineTo(...q):p.moveTo(...q)}
  p.closePath();
  g.fillStyle='#b8b3c8';g.fill(p);g.fillStyle='#d9d4e6';g.fill(shift(p,-.5));
  g.strokeStyle=OUT;g.lineWidth=.5;g.stroke(p);
  g.fillStyle='#665c86';g.fillRect(px-1.2,py-.4,2.4,.8);
 }
}
function puddles(g){
 for(const [x,y,rx,ry] of PUDDLES){
  g.fillStyle=OUT;g.beginPath();g.ellipse(x,y,rx+.5,ry+.5,0,0,Math.PI*2);g.fill();
  g.fillStyle=C.shallow;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
  g.fillStyle=C.shallowInner;g.beginPath();g.ellipse(x-rx*.25,y-ry*.3,rx*.5,ry*.35,0,0,Math.PI*2);g.fill();
 }
}
function chunk(cx,cy,force){
 const k=cx+','+cy;
 let ch=chunks.get(k);
 if(ch){chunks.delete(k);chunks.set(k,ch);return ch}
 if(!force)return null;
 ch=paintChunk(cx,cy);chunks.set(k,ch);
 while(chunks.size>MAX_CHUNKS())chunks.delete(chunks.keys().next().value);
 return ch;
}
function ground(c,x,y,w,h){
 if(!geo)return;
 const t=performance.now()/1000,m=c.getTransform();
 scale=Math.hypot(m.a,m.b);
 // ground detail is flat colour, so it is cached a little under screen resolution
 const want=Math.max(2,Math.min(6,Math.ceil(scale*.62)));
 if(want!==res){res=want;chunks.clear();queue.length=0}
 const c0=Math.floor(x/CHUNK),c1=Math.floor((x+w)/CHUNK),r0=Math.floor(y/CHUNK),r1=Math.floor((y+h)/CHUNK);
 let painted=0;
 c.save();c.imageSmoothingEnabled=true;
 for(let cy=r0;cy<=r1;cy++)for(let cx=c0;cx<=c1;cx++){
  // a missing chunk in view is painted now, but no more than two per frame
  let ch=chunk(cx,cy,false);
  if(!ch&&painted<2){ch=chunk(cx,cy,true);painted++}
  if(ch)c.drawImage(ch.canvas,cx*CHUNK,cy*CHUNK,CHUNK+.05,CHUNK+.05);
  else{c.fillStyle=C.sea;c.fillRect(cx*CHUNK,cy*CHUNK,CHUNK,CHUNK);c.fillStyle=C.turf;c.save();c.beginPath();c.rect(cx*CHUNK,cy*CHUNK,CHUNK,CHUNK);c.clip();c.fill(geo.landPath);c.restore()}
  if(ch)glint(c,ch,t,x,y,w,h);
 }
 // prefetch one chunk of the ring around the view
 if(!painted)for(let cy=r0-1;cy<=r1+1&&!painted;cy++)for(let cx=c0-1;cx<=c1+1;cx++){
  if(cx>=c0&&cx<=c1&&cy>=r0&&cy<=r1)continue;
  if(!chunks.has(cx+','+cy)){chunk(cx,cy,true);painted++;break}
 }
 c.restore();
}
// Living water with plain rect fills only: crests drift on open water and
// foam flecks rise and fade along the baked foam band.
function glint(c,ch,t,vx,vy,w,h){
 const list=ch.glints,foam=ch.foam;
 c.fillStyle='#ffffff';
 for(let k=0;k<foam.length;k+=3){
  const x=foam[k],y=foam[k+1];
  if(x<vx-3||x>vx+w+3||y<vy-3||y>vy+h+3)continue;
  const a=Math.sin(t*1.8+foam[k+2]);
  if(a<.1)continue;
  c.globalAlpha=a*.85;c.fillRect(x-1.3+Math.sin(t+foam[k+2])*.6,y-.35,2.6,.7);
 }
 for(let k=0;k<list.length;k+=4){
  const x=list[k],y=list[k+1],ph=list[k+2],kind=list[k+3];
  if(x<vx-4||x>vx+w+4||y<vy-4||y>vy+h+4)continue;
  if(kind<.7){
   const swell=Math.sin(t*.9+x*.045+y*.02+ph);
   if(swell<.45)continue;
   c.fillStyle='#b9f0e2';c.globalAlpha=(swell-.45)*1.4;
   c.fillRect(x-2.2,y,4.4,.55);c.fillRect(x-1.2,y-.5,2.4,.5);
  }else{
   const s=Math.sin(t*2.3+ph*3.7);
   if(s<.9)continue;
   c.fillStyle='#ffffff';c.globalAlpha=(s-.9)*10;
   c.fillRect(x-.25,y-1.1,.5,2.2);c.fillRect(x-1.1,y-.25,2.2,.5);
  }
 }
 c.globalAlpha=1;
}

// ------------------------------------------------------------ atmosphere
function overlay(c,x,y,w,h){
 // drifting Ajissa pollen on the shared weather layer (a capped particle count)
 root.KiAtmos?.draw(c,x,y,w,h,'pollen',{clouds:false});
}
root.KiNamekScenery={setup,ground,props,blocked,overlay,backdrop,zone,
 debug:()=>({props:PROPS.length,rejected:rejected.slice(),chunks:chunks.size,res,list:PROPS.map(o=>({kind:o.kind,x:o.x,y:o.y,rx:o.rx,ry:o.ry}))}),
 clearance:CLEAR,trails:TRAILS};
})(window);
