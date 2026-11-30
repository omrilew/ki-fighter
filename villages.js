/* Ki Fighter villages: hand-tuned layouts generated around a cobbled plaza,
 * built from the cartoon scenery atlas (KiWorld.drawKind) and the illustrated
 * buildings (KiToonBuildings). Each village is a ring of houses facing the
 * plaza, market stalls and a well in the middle, gardens with fences, clutter
 * (barrels, crates, pots, sacks, lanterns, banners) and trees around the edge.
 *
 *   KiVillages.objects(vx,vy,w,h)  y-sorted drawables in view
 *   KiVillages.solid(x,y)          building and prop collision
 *   KiVillages.list()              [{id,name,x,y}] for maps
 */
(function(root){
'use strict';
const World=()=>root.KiWorld;
// x, y at the world's 1x layout (spread by KiWorld.K like every landmark)
const VILLAGES=[
 {id:'capsule-town',name:'Capsule Town',x:2350,y:1700,style:'capsule',seed:11},
 {id:'paozu-hamlet',name:'Paozu Hamlet',x:6150,y:850,style:'farm',seed:23},
 {id:'martial-grounds',name:'Martial Arts Grounds',x:4700,y:3500,style:'dojo',seed:37},
 {id:'oasis-bazaar',name:'Oasis Bazaar',x:7200,y:4650,style:'bazaar',seed:41},
 {id:'west-city',name:'West City',x:-800,y:1250,style:'capsule',seed:53},
 {id:'cedar-fields',name:'Cedar Fields',x:1150,y:2050,style:'farm',seed:67},
];
// building kinds per style: [kind, world width, solid depth]; 'b:' = KiToonBuildings, else scenery atlas
const STYLE={
 capsule:{houses:[['b:dome-home',96,30],['b:market-dome',92,30],['b:clinic-dome',88,28],['b:lab-dome',96,30],['b:garage-dome',84,28],['b:village-house',90,30],['b:dome-hut',72,26],['b:teleport-dome',74,26],['b:greenhouse',90,30],['b:capsule-corp',110,34]],
  centre:'well',stalls:['stall'],clutter:['barrel','crate','crates','pot','vase','sack','planter','flowerbox','barrel-c','crate-c'],decor:['stone-lantern','hang-sign','banner-blue','hedge','bush-white','bush-pink','flower-plant'],
  fence:['fence-a','fence-b','fence-wood','fence-gold'],trees:['tree-big','tree-c','cherry-big','palm-a','tree-small','autumn-big'],r:150},
 farm:{houses:[['thatch-house',0,30],['b:village-house',90,30],['thatch-house',0,30],['b:dome-hut',72,26],['gazebo',0,22],['thatch-house',0,30]],
  centre:'well-b',stalls:['cart'],clutter:['barrel','crate','sack','log-end','pot','crates','planter'],decor:['hedge-long','sign-post','bush-berry','sunflowers','flowers','fence-rope'],
  fence:['fence-rope','fence-rope-b','fence-wood','fence-short'],trees:['tree-big','autumn-big','tree-c','spruce','tree-young','bamboo'],r:140},
 dojo:{houses:[['pagoda',0,32],['b:turtle-house',96,30],['gazebo',0,22],['b:dojo',110,32],['tower-dome',0,18]],
  centre:'ring',stalls:['dummy','punch-bag','target'],clutter:['barrel-c','crate-c','pot-b','stone-lantern'],decor:['banner-red','banner-yellow','banner-blue','stone-lantern','hedge','bamboo-b'],
  fence:['wall-stone','wall-stone-b','fence-gold'],trees:['cherry-big','bamboo','tree-c','tree-big','autumn-big'],r:165},
 bazaar:{houses:[['saucer-house',0,24],['b:market-dome',92,30],['stall',0,18],['b:dome-hut',80,26],['silo',0,14],['b:garage-dome',84,28]],
  centre:'well',stalls:['stall','stall','cart'],clutter:['sack','pot','pot-b','vase','crates','barrel','crate'],decor:['banner-yellow','hang-sign-b','palm-b','shrub','sandstone'],
  fence:['fence-b','fence-short'],trees:['palm-a','palm-b','palm','cactus'],r:150},
};
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let placed=false;
const items=[];        // {x,y,kind,scale,flip,solid:[hw,depth]|null,village}
function dry(x,y){const b=World().sample(x,y).biome;return b!=='deep'&&b!=='sea'&&b!=='shallow'}
function findSpot(x,y,r){
 const W=World(),ok=(px,py)=>!W.inValley(px,py)&&[0,1,2,3,4,5,6,7].every(a=>dry(px+Math.cos(a*Math.PI/4)*r,py+Math.sin(a*Math.PI/4)*r*.8));
 for(let d=0;d<1400;d+=60)for(let a=0;a<12;a++){const px=x+Math.cos(a*Math.PI/6)*d,py=y+Math.sin(a*Math.PI/6)*d;if(ok(px,py))return [px,py]}
 return [x,y];
}
function width(kind){
 if(kind.startsWith('b:'))return 0;
 const m=World().sprite(kind);return m?m.world[0]:20;
}
function add(v,kind,x,y,opt={}){
 const isB=kind.startsWith('b:');
 const w=isB?opt.w:width(kind)*(opt.scale||1);
 items.push({village:v.id,kind,x,y,scale:opt.scale||1,flip:!!opt.flip,w,
  solid:opt.depth?[w*(opt.wide??.42),opt.depth]:opt.r?[opt.r,opt.r*.6]:null});
}
function build(v){
 const K=World().K||1,S=STYLE[v.style],rnd=rng(v.seed);
 [v.x,v.y]=findSpot(v.x*K,v.y*K,S.r+90);
 const W=World();W.plaza(v.x,v.y,S.r*.48,v.style==='bazaar'?'desert':v.style==='farm'?'meadow':'grass');W.reserve(v.x,v.y,S.r+70);
 const pick=list=>list[Math.floor(rnd()*list.length)];
 // centre piece and stalls on the plaza
 if(S.centre==='ring')add(v,'ring',v.x,v.y+10,{scale:2.4,depth:16,wide:.45});
 else add(v,S.centre,v.x,v.y+4,{r:12});
 const stalls=S.stalls.length;
 S.stalls.forEach((k,i)=>{const a=Math.PI*(.15+.7*i/Math.max(1,stalls-1)),r=S.r*.34;add(v,k,v.x+Math.cos(a)*r*1.5,v.y+Math.sin(a)*r+8,{depth:k==='stall'?14:0,r:k==='stall'?0:5,flip:i%2===1})});
 // houses: a ring above and beside the plaza, doors facing it; the south stays open
 const n=S.houses.length;
 for(let i=0;i<n;i++){
  const a=Math.PI*(1.08+.84*i/Math.max(1,n-1))+(rnd()-.5)*.12,r=S.r*(.98+rnd()*.12);
  const x=v.x+Math.cos(a)*r*1.18,y=v.y+Math.sin(a)*r*.82;
  const [kind,w,depth]=S.houses[i];
  if(kind.startsWith('b:'))add(v,kind,x,y,{w,depth});
  else add(v,kind,x,y,{depth});
  // a little yard: clutter by the door, a fence run beside the house
  const hw=(kind.startsWith('b:')?w:width(kind))/2;
  for(let c=0;c<2+Math.floor(rnd()*3);c++)add(v,pick(S.clutter),x+(rnd()<.5?-1:1)*(hw*.55+rnd()*hw*.4),y+4+rnd()*10,{r:4,flip:rnd()<.5});
  if(rnd()<.75){const f=pick(S.fence),side=rnd()<.5?-1:1,fw=width(f)||30;for(let k=0;k<2;k++)add(v,f,x+side*(hw+6+fw*(k+.5)),y+6,{})}
 }
 // decor around the plaza rim
 for(let i=0;i<10;i++){const a=Math.PI*2*i/10+rnd()*.3,r=S.r*.55;add(v,pick(S.decor),v.x+Math.cos(a)*r*1.25,v.y+Math.sin(a)*r*.85+6,{r:3,flip:rnd()<.5})}
 // gardens: a fenced plot of plants south-west and south-east
 for(const side of [-1,1]){
  const gx=v.x+side*S.r*.95,gy=v.y+S.r*.62,f=pick(S.fence),fw=width(f)||30;
  for(let k=-1;k<=1;k++)add(v,f,gx+k*fw,gy-18,{});
  for(let k=-1;k<=1;k++)add(v,f,gx+k*fw,gy+16,{});
  for(let k=0;k<5;k++)add(v,pick(['planter','bush-berry','flower-plant','sunflowers','bush-s']),gx+(rnd()-.5)*fw*2.4,gy-8+rnd()*20,{});
 }
 // trees in clumps around the edge
 for(let i=0;i<16;i++){const a=Math.PI*2*rnd(),r=S.r*(1.45+rnd()*.5);add(v,pick(S.trees),v.x+Math.cos(a)*r*1.2,v.y+Math.sin(a)*r*.9,{r:5,flip:rnd()<.5})}
}
function place(){
 if(placed||!World()?.drawKind||!root.KiToonBuildings)return;
 placed=true;
 for(const v of VILLAGES)build(v);
 items.sort((a,b)=>a.y-b.y);
}
function draw(c,o){
 if(o.kind.startsWith('b:'))root.KiToonBuildings.draw(c,o.kind.slice(2),o.x,o.y,o.w);
 else World().drawKind(c,o.kind,o.x,o.y,o.scale,o.flip);
}
function objects(vx,vy,w,h){
 place();
 const out=[],m=160;
 for(const o of items)if(o.x>vx-m&&o.x<vx+w+m&&o.y>vy-40&&o.y<vy+h+m)out.push({x:o.x,y:o.y,storyDraw:c=>draw(c,o)});
 // village name over the plaza
 for(const v of VILLAGES)if(Math.abs(v.x-(vx+w/2))<w&&Math.abs(v.y-(vy+h/2))<h)out.push({x:v.x,y:v.y-200,storyDraw:c=>sign(c,v)});
 return out;
}
function sign(c,v){
 const p=root.KiGame?.player;if(!p||Math.hypot(p.x-v.x,p.y-v.y)>STYLE[v.style].r*1.4)return;
 c.save();c.font='bold 7px Verdana,system-ui';c.textAlign='center';c.lineWidth=2.4;c.lineJoin='round';
 c.strokeStyle='#34221e';c.fillStyle='#ffe9a8';c.strokeText(v.name,v.x,v.y-STYLE[v.style].r*.55);c.fillText(v.name,v.x,v.y-STYLE[v.style].r*.55);c.restore();
}
function solid(x,y){
 if(!placed)return false;
 for(const v of VILLAGES)if(Math.abs(x-v.x)<420&&Math.abs(y-v.y)<380){
  for(const o of items){
   if(!o.solid||o.village!==v.id)continue;
   const [hw,d]=o.solid;
   if(Math.abs(x-o.x)<hw&&y>o.y-d&&y<o.y+2)return true;
  }
 }
 return false;
}
root.KiVillages={objects,solid,list:()=>(place(),VILLAGES.map(v=>({id:v.id,name:v.name,x:v.x,y:v.y})))};
})(typeof window!=='undefined'?window:globalThis);
