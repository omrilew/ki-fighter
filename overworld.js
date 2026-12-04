/* Ki Fighter overworld: the planet around the Cedar valley.
 *
 * The valley (0..2760 x 0..560) keeps its hand-painted map; everything else
 * is generated from deterministic noise and painted in 256 px chunks on
 * demand, so the world can be large without large memory or slow frames.
 *
 *   KiWorld.W, KiWorld.H            world size in world px
 *   KiWorld.sample(x,y)             {biome, e} at a point
 *   KiWorld.drawGround(c,vx,vy,w,h) paint the visible ground (screen space)
 *   KiWorld.objects(vx,vy,w,h)      y-sorted drawables (trees, rocks, mesas)
 *   KiWorld.solid(x,y)              water and scenery collision outside the valley
 *   KiWorld.water(x,y)              open water (fly over it)
 *   KiWorld.region(x,y)             place name for the HUD
 *   KiWorld.music(x,y)              music track for the place
 *   KiWorld.mapImage()              low-res picture of the whole world for maps
 */
(function(root){
'use strict';
// The open world is laid out at 1x below and spread by K: everything outside
// the hand-painted valley is K times further apart, so journeys take time.
const K=2.5;
const W=9600*K,H=6400*K;             // world extends to x<W, y<H ...
const X0=-2000*K,Y0=-1800*K;         // ... from x>=X0, y>=Y0: land wraps the valley on every side
const VW=2760,VH=560;                // hand-painted Cedar valley at 0..VW x 0..VH
const CHUNK=256,SCALE=2;             // chunk size (world px) and paint scale: 1 canvas px = 1 ground texel
const inValley=(x,y)=>x>=0&&y>=0&&x<VW&&y<VH;

// ------------------------------------------------------------ noise
function mulberry(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PERM=new Uint8Array(512);
{const r=mulberry(4711),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
const grad=(ix,iy)=>PERM[(PERM[ix&255]+iy)&255]/255;
function vnoise(x,y){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=grad(ix,iy),b=grad(ix+1,iy),c=grad(ix,iy+1),d=grad(ix+1,iy+1);
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function fbm(x,y,oct=4){let s=0,amp=.5,f=1;for(let i=0;i<oct;i++){s+=amp*vnoise(x*f,y*f);f*=2.03;amp*=.5}return s/(1-Math.pow(.5,oct))}

// ------------------------------------------------------------ world shape
// Land is a union of soft blobs minus carved bays and lakes, roughened by noise.
// Kame Island: a small round islet out in the southern sea (x, y, radius)
const KAME=[2150*K,5250*K,330];
const LAND=[
 [3300,2300,3500,2350],   // main continent (holds the Cedar valley in its north-west)
 [7500,1700,2300,1900],   // eastern highlands
 [7450,4250,1800,1500],   // desert peninsula
 [2150,5250,170/K*1.15,150/K*1.15], // Kame island (stays small)
 [4350,5600,330,260],     // southern isle
 [850,4350,460,380],      // western isle
 [6000,5950,260,200],     // reef isle
 [9000,3300,300,500],     // far-east cape
 [1300,-650,2700,1150],   // Misty Pines: forested uplands north of the valley
 [-950,700,1250,1750],    // Blossom Hills: rolling meadows west of the valley
 [3400,-900,900,600],     // northern headland
];
const CARVE0=[
 [-300,-1100,520,340],    // Mirror Lake in the north-west
 [2300,-1250,260,180],    // Pine Tarn
 [1720,1000,300,620],     // Kame Bay: opens below Kame Coast
 [4300,2650,420,300],     // Crystal Lake
 [6350,3950,260,520],     // Serpent Strait between highlands and desert
];
for(const b of LAND)for(let i=0;i<4;i++)b[i]*=K;
// Kame Bay stays where the valley's coast opens: a long inlet running south; the south road rounds its tip
const CARVE=CARVE0.map((b,i)=>i===2?[1720,4800,600,4400]:b.map(v=>v*K));
function elevation(x,y,f,land=LAND,carve=CARVE){
 let e=-1;
 // (sqrt instead of Math.hypot: this runs for every ground pixel)
 for(const [cx,cy,rx,ry] of land){const u=(x-cx)/rx,v=(y-cy)/ry,d=Math.sqrt(u*u+v*v);if(1-d>e)e=1-d}
 for(const [cx,cy,rx,ry] of carve){const u=(x-cx)/rx,v=(y-cy)/ry,d=Math.sqrt(u*u+v*v);if(d<1)e=Math.min(e,(d-1)*.9)}
 e+=((f?f[0]:fbm(x/900,y/900,4))-.5)*.32;
 // keep the valley and its neighbourhood solid ground, except the coast's sea
 const bay=x>1490&&x<1950;
 if(x>-160&&y>-160&&x<VW+120&&y<VH+120&&!bay)e=Math.max(e,.25);
 if(bay&&y<VH+260)e=Math.min(e,-.12-.1*Math.min(1,(y-VH+40)/200));   // Kame Coast's sea opens into Kame Bay
 return e;
}
// Roads link the valley to every region (drawn into the ground, no scenery on them).
const ROADS=[
 [[2740,270],[3150,420],[3700,760],[4350,1120],[5150,1480],[5950,1720],[6700,2100],[7400,2350]],   // east road: wasteland, peaks
 [[352,560],[420,1050],[700,1650],[1150,2250],[1700,2850],[2150,3350],[2400,3900],[2550,4400]],     // south road: Deepwood to the southern shore
 [[2150,3350],[2900,3150],[3650,3000],[4000,3000],[4700,3150],[5400,3350],[5900,3650],[6500,4050],[7150,4400],[7700,4700]],   // lake road to the desert
 [[3700,760],[3900,1500],[4050,2250]],   // north shore of Crystal Lake
];
for(const road of ROADS)for(let i=0;i<road.length;i++)if(!(i===0&&(road[0][1]===270||road[0][1]===560)))road[i]=[road[i][0]*K,road[i][1]*K];
ROADS[1]=[[352,560],[700,2600],[820,5200],[880,8000],[1500,9800],[2500,10000],[3800,9300],[5375,8375],[6000,9750],[6375,11000]];
const SEGS=[];
for(const road of ROADS)for(let i=1;i<road.length;i++)SEGS.push([...road[i-1],...road[i]]);
// Rivers (world coordinates): highlands to the sea, meandering more than roads.
const RIVERS=[
 {w:30,pts:[[12600,1700],[11300,2500],[10200,3300],[8900,3700],[7700,4200],[6500,5000],[5200,5600],[3900,6100],[2700,6500],[2150,6800]]},   // Long River into Kame Bay
 {w:24,pts:[[10750,7150],[10350,8100],[10900,9200],[10300,10300],[10700,11300],[10500,12100]]},                                              // Crystal Lake to the southern sea
 {w:20,pts:[[5750,-2900],[6500,-3500],[6100,-4300],[6600,-5000]]},                                                                            // Pine Tarn to the north sea
 {w:22,pts:[[16800,3800],[16000,4700],[15200,5300],[14100,5700],[13300,6600],[12600,7400],[11600,7800],[10900,7000]]},                       // Peaks river into Crystal Lake
];
const RSEGS=[];
for(const r of RIVERS)for(let i=1;i<r.pts.length;i++)RSEGS.push([...r.pts[i-1],...r.pts[i],r.w]);
function nearRiver(x,y,segs=RSEGS){
 if(!segs.length)return 1e9;
 // meanders: warp the query point with smooth noise, so bends stay continuous across segments
 const wx=x+(vnoise(x/260,y/260)-.5)*150,wy=y+(vnoise(x/260+50,y/260+9)-.5)*150;
 let best=1e9;
 for(const [ax,ay,bx,by,rw] of segs){
  if(wx<Math.min(ax,bx)-60||wx>Math.max(ax,bx)+60||wy<Math.min(ay,by)-60||wy>Math.max(ay,by)+60)continue;
  const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((wx-ax)*dx+(wy-ay)*dy)/(dx*dx+dy*dy)));
  const qx=wx-ax-t*dx,qy=wy-ay-t*dy,d=Math.sqrt(qx*qx+qy*qy)-rw;
  if(d<best)best=d;
 }
 return best;      // < 0 inside the river
}
function nearRoad(x,y,segs=SEGS){
 let best=1e9;
 for(const [ax,ay,bx,by] of segs){
  if(x<Math.min(ax,bx)-40||x>Math.max(ax,bx)+40||y<Math.min(ay,by)-40||y>Math.max(ay,by)+40)continue;
  const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  // gentle meander so roads don't look ruler-straight
  const m=Math.sin((ax+t*dx)/140)*6+Math.sin((ay+t*dy)/97)*4;
  const L=Math.sqrt(dx*dx+dy*dy),qx=x-(ax+t*dx)-m*dy/L,qy=y-(ay+t*dy)+m*dx/L;
  best=Math.min(best,Math.sqrt(qx*qx+qy*qy));
 }
 return best;
}
// Bridges: where a road crosses a river running east-west, the side-on bridge
// art (assets/terrain/bridge-*.png, scripts/build-terrain-art.py) spans it,
// sheared to the road's slope. Its deck is road (walkable); the rest of its
// span stays river, so the rails are the river's edge. Wood in the
// countryside by Crystal Lake, stone on the east trunk road to Northgate.
// [road, segment, water from x, to x, kind]; deck is the art row on the road's centre line
// at the bridge's ends, rail the front rail's top (middle, ends) in art px. The deck
// humps with the rail: bridgeLift raises whoever stands on it by the same curve.
const BRIDGE_ART={wood:{w:188,h:118,deck:68,rail:[45,64]},stone:{w:156,h:120,deck:50,rail:[47,63]}};
// BRIDGE_LAND: the landing (plank boards for wood) past each end, in world px
const BRIDGE_SCALE=.7,DECK=9,BRIDGE_LAND=10;
const BRIDGES=[[0,6,15821,15878,'stone'],[2,4,10514,10622,'wood'],[2,4,11563,11673,'wood']].map(([r,s,a,b,kind])=>{
 const A=BRIDGE_ART[kind],w=A.w*BRIDGE_SCALE,cx=(a+b)/2,x0=cx-w/2,x1=cx+w/2;
 const [ax,ay]=ROADS[r][s-1],[bx,by]=ROADS[r][s],dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy);
 // the road's meandering centre line (as nearRoad draws it) at the two ends
 const roadY=x=>{const t=(x-ax)/dx,m=Math.sin((ax+t*dx)/140)*6+Math.sin((ay+t*dy)/97)*4;return ay+t*dy-m*dx/L};
 const y0=roadY(x0),y1=roadY(x1);
 return {kind,art:A,x0,x1,cx,cy:(y0+y1)/2,k:(y1-y0)/(x1-x0)};
});
// {b, deck} when (x,y) is within a bridge's span (deck: on the walkable deck)
function bridgeAt(x,y,pad=0){
 for(const b of BRIDGES){
  if(x<b.x0-BRIDGE_LAND-2-pad||x>b.x1+BRIDGE_LAND+2+pad)continue;
  const dy=y-(b.cy+b.k*(x-b.cx));
  if(Math.abs(dy)<60)return {b,deck:Math.abs(dy)<DECK&&x>=b.x0-BRIDGE_LAND-2&&x<=b.x1+BRIDGE_LAND+2};
 }
 return null;
}
// how far the humped deck lifts a figure standing on it (world px, drawing only)
function bridgeLift(x,y){
 const r=bridgeAt(x,y);if(!r?.deck)return 0;
 const {b}=r,A=b.art,u=Math.max(0,Math.min(1,(x-b.x0)/(b.x1-b.x0)));
 return (A.rail[1]-A.rail[0])*(1-(2*u-1)**2)*BRIDGE_SCALE;
}
const BIOMES={
 road:{base:[164,140,105],alt:[128,105,81]},
 deep:{base:[23,61,92],alt:[28,70,104]},
 sea:{base:[34,96,122],alt:[44,112,134]},
 shallow:{base:[63,143,149],alt:[78,158,160]},
 beach:{base:[217,192,138],alt:[196,172,120]},
 grass:{base:[79,106,56],alt:[58,88,52]},
 forest:{base:[44,74,46],alt:[36,62,42]},
 pinewood:{base:[40,66,52],alt:[33,56,47]},
 meadow:{base:[96,124,60],alt:[78,108,52]},
 blossom:{base:[102,122,66],alt:[86,110,60]},
 waste:{base:[156,104,66],alt:[126,82,54]},
 desert:{base:[216,182,120],alt:[198,160,100]},
 rock:{base:[112,108,98],alt:[90,88,82]},
 snow:{base:[226,234,238],alt:[200,212,222]},
};
// The smooth noise fields behind elevation and region borders. Chunk painting
// evaluates them on a coarse grid and interpolates (fields(x,y) is the exact form).
function fields(x,y){return [fbm(x/900,y/900,4),fbm(x/700+40,y/700+40,3),fbm(x/1300+11,y/1300+3,3),fbm(x/1300+71,y/1300+29,3)]}
function sample(x,y,f,near){
 const e=near?elevation(x,y,f,near.land,near.carve):elevation(x,y,f);
 if(e<-.18)return {biome:'deep',e};
 if(e<-.03)return {biome:'sea',e};
 if(e<0)return {biome:'shallow',e};
 if(e<.024)return {biome:'beach',e};
 let n=f?f[1]:fbm(x/700+40,y/700+40,3);
 const br=bridgeAt(x,y);
 if(br?.deck)return {biome:'road',e,bridge:true};
 // beside a bridge the river wins over the road; on land the road runs on to the deck
 const rd=nearRiver(x,y,near?near.rsegs:RSEGS);
 if(nearRoad(x,y,near?near.segs:SEGS)<9&&!(br&&rd<4))return {biome:'road',e};
 if(rd<0)return {biome:rd<-10?'sea':'shallow',e:-.01+rd*.002,river:true};if(rd<4)return {biome:'beach',e:.01};
 // village plazas: cobbled rounds with a slightly wobbly edge
 for(let k=0;k<PLAZAS.length;k++){
  const [px,py,pr,ground]=PLAZAS[k],dx=x-px,dy=(y-py)*1.25,d2=dx*dx+dy*dy;
  if(d2>pr*pr*14)continue;
  const wob=1+Math.sin(Math.atan2(dy,dx)*5+px)*.07;
  if(d2<pr*pr*wob*wob)return {biome:'road',e};
  // the village's own ground (lawn or sand) around the plaza, fading into the region
  if(ground&&d2<pr*pr*(3.4*wob)**2)return {biome:ground,e};
 }
 // Kame Island: a sandy islet with a little grass around the house
 {const dx=x-KAME[0],dy=y-KAME[1];if(dx*dx+dy*dy<KAME[2]*KAME[2]){const r=150+vnoise(x/38,y/38)*60;return {biome:dx*dx+(dy+20)*(dy+20)<r*r?'grass':'beach',e}}}
 // regions, with domain-warped borders so they meet in natural curves
 // plus a fine wobble, so borders become a patchy transition zone instead of one smooth line
 const jx=(vnoise(x/70+3,y/70+11)-.5)*300+(vnoise(x/26,y/26)-.5)*280,jy=(vnoise(x/70+41,y/70+5)-.5)*300+(vnoise(x/26+9,y/26+4)-.5)*280;
 const wx=(x+jx+((f?f[2]:fbm(x/1300+11,y/1300+3,3))-.5)*2400)/K,wy=(y+jy+((f?f[3]:fbm(x/1300+71,y/1300+29,3))-.5)*2400)/K;
 // patchy edges between the sub-types too (pine/grass, forest/meadow)
 n+=(vnoise(x/34+5,y/34+17)-.5)*.16;
 if(wx>6400&&wy<3100&&e>.16)return {biome:e>.4&&n>.45?'snow':'rock',e};
 if(wx>6100&&wy>3300)return {biome:'desert',e};
 if(wy<-150&&wx<5200)return {biome:n>.4?'pinewood':'grass',e};
 if(wx<-120&&wy<3200)return {biome:n>.66?'forest':n>.5?'blossom':'meadow',e};
 if(wx>4500&&wx<6700&&wy>600&&wy<3700)return {biome:'waste',e};
 return {biome:n>.56?'forest':'grass',e};
}
const isWater=b=>b==='deep'||b==='sea'||b==='shallow';
const isRoad=b=>b==='road';

// ------------------------------------------------------------ relief
// A heightfield gives every region hills (hillshading) and, where the land is
// rugged, terraced cliffs. The same functions drive drawing and physics, so a
// cliff you can see is a cliff you cannot walk up; gaps in it are ramps.
const LEVELS=5;
const FACE=18;                                   // cliff face height in 2 px cells (36 world px)
// rock colours per region: foot shadow, dark, mid, light, sunlit rim
const ROCK={
 grass:[[58,54,50],[86,80,72],[112,104,92],[140,130,114],[176,166,146]],
 rock:[[54,52,52],[82,80,80],[108,106,104],[136,134,130],[176,174,168]],
 snow:[[70,80,96],[104,116,134],[140,152,170],[178,190,206],[226,234,242]],
 waste:[[74,36,24],[110,56,36],[142,78,50],[176,104,68],[214,140,96]],
 desert:[[96,62,36],[140,94,56],[176,126,78],[206,158,104],[236,198,140]],
};
ROCK.pinewood=ROCK.grass;ROCK.forest=ROCK.grass;ROCK.meadow=ROCK.grass;ROCK.blossom=ROCK.grass;
function heightAt(x,y){
 const base=fbm(x/820+300,y/820+300,3);                            // 3 octaves: long, clean terrace edges
 const ridge=1-Math.abs(fbm(x/1500+90,y/1500+40,3)*2-1);          // long ridgelines
 return base*.75+ridge*.25;
}
// ---- plateaus: raised mesas with a cliff wall on their south side, like a
// hand-built map. Placed on a coarse grid (one candidate per cell), kept off
// roads, rivers, villages and landmarks; a staircase cuts the south wall.
const PCELL=720;
const PLATEAU_CHANCE={rock:.7,snow:.55,waste:.6,pinewood:.55,forest:.45,meadow:.4,grass:.42,blossom:.3,desert:.35};
const plateauCache=new Map();
function plateauCell(gx,gy){
 const k=gx+','+gy;let p=plateauCache.get(k);
 if(p!==undefined)return p;
 p=null;
 const h=(a,b)=>{let v=Math.imul(gx*73856093^gy*19349663^a,2654435761)^b;v=Math.imul(v^v>>>15,2246822519);return ((v^v>>>13)>>>0)/4294967296};
 const cx=(gx+.2+h(1,7)*.6)*PCELL,cy=(gy+.2+h(2,9)*.6)*PCELL,rx=150+h(3,5)*190,ry=rx*(.62+h(4,3)*.25);
 const s=sample(cx,cy),chance=PLATEAU_CHANCE[s.biome]||0;
 const clear=r=>nearRoad(cx,cy)>r+60&&nearRiver(cx,cy)>r+70&&!RESERVED.some(([qx,qy,qr])=>Math.hypot(cx-qx,cy-qy)<qr+r+40)
  &&!(cx>-500&&cy>-500&&cx<VW+500&&cy<VH+500)&&sample(cx,cy+ry+20).biome!=='road';
 if(h(5,1)<chance&&s.e>.06&&clear(Math.max(rx,ry))){
  p={cx,cy,rx,ry,tier:h(6,2)<.3?{cx:cx+(h(7,4)-.5)*rx*.5,cy:cy-ry*.15,rx:rx*.45,ry:ry*.42}:null,seed:h(8,8)*100};
 }
 plateauCache.set(k,p);return p;
}
// river sources: a small spring plateau the river pours off as a waterfall
const SPRINGS=RIVERS.map(r=>{const [ax,ay]=r.pts[0],[bx,by]=r.pts[1],L=Math.hypot(bx-ax,by-ay);
 return by-ay>Math.abs(bx-ax)*.4?{cx:ax-(bx-ax)/L*30,cy:ay-(by-ay)/L*30,rx:170,ry:120,tier:null,seed:ax%97,spring:true}:null}).filter(Boolean);
function inBlob(p,x,y,scale=1){
 const dx=(x-p.cx)/(p.rx*scale),dy=(y-p.cy)/(p.ry*scale),a=Math.atan2(dy,dx);
 const wob=1+.12*Math.sin(a*3+p.seed)+.07*Math.sin(a*5+p.seed*1.7)+.05*(vnoise(x/40,y/40)-.5);
 return dx*dx+dy*dy<wob*wob;
}
function plateauAt(x,y){
 const gx=Math.floor(x/PCELL),gy=Math.floor(y/PCELL);
 for(let j=gy-1;j<=gy+1;j++)for(let i=gx-1;i<=gx+1;i++){
  const p=plateauCell(i,j);
  if(p&&Math.abs(x-p.cx)<p.rx*1.3&&Math.abs(y-p.cy)<p.ry*1.3&&inBlob(p,x,y))return p;
 }
 for(const p of SPRINGS)if(Math.abs(x-p.cx)<p.rx*1.3&&Math.abs(y-p.cy)<p.ry*1.3&&inBlob(p,x,y))return p;
 return null;
}
function levelAt(x,y){
 if(inValley(x,y))return 0;
 const p=plateauAt(x,y);if(!p)return 0;
 return p.tier&&inBlob(p.tier,x,y)?2:1;
}
// the staircase: a gap in the south wall, centred below the plateau
function stairAt(x,y){
 const p=plateauAt(x,y-FACE*2)||plateauAt(x,y);
 return !!p&&!p.spring&&Math.abs(x-p.cx)<14&&y>p.cy;
}
function cliffy(x,y,biome){
 return !stairAt(x,y);
}
// Moving from (x0,y0) to (x1,y1) climbs a cliff?
function climbBlocked(x0,y0,x1,y1){
 if(inValley(x1,y1))return false;
 const a=levelAt(x0,y0),b=levelAt(x1,y1);
 if(b<=a)return false;                                                    // level ground or dropping down
 return cliffy(x1,y1,sample(x1,y1).biome);
}
// Speed factor on slopes: uphill slower, downhill a little faster.
function slopeFactor(x,y,dx,dy){
 if(inValley(x,y))return 1;
 const len=Math.hypot(dx,dy);if(!len)return 1;
 const h0=heightAt(x,y),h1=heightAt(x+dx/len*12,y+dy/len*12);
 return Math.max(.68,Math.min(1.12,1-(h1-h0)*9));
}

// ------------------------------------------------------------ places
const PLACES0=[
 {name:'Kame Bay',x:1720,y:1000,r:650,music:'coast'},
 {name:'Kame Island',x:2150,y:5250,r:260,music:'coast'},
 {name:'Crystal Lake',x:4300,y:2650,r:520,music:'coast'},
 {name:'Southern Isle',x:4350,y:5600,r:420,music:'coast'},
 {name:'Western Isle',x:850,y:4350,r:560,music:'coast'},
 {name:'Reef Isle',x:6000,y:5950,r:320,music:'coast'},
 {name:'Serpent Strait',x:6350,y:3950,r:600,music:'coast'},
 {name:'Mirror Lake',x:-300,y:-1100,r:600,music:'coast'},
 {name:'Pine Tarn',x:2300,y:-1250,r:320,music:'coast'},
];
const PLACES=PLACES0.map(p=>p.name==='Kame Bay'?{...p,x:1720,y:4800,r:1300}:{...p,x:p.x*K,y:p.y*K,r:p.r*K});
function region(x,y){
 if(inValley(x,y))return null;
 for(const p of PLACES)if(Math.hypot(x-p.x,y-p.y)<p.r)return p.name;
 let {biome}=sample(x,y);
 if(isRoad(biome))biome=sample(x+24,y+24).biome==='road'?sample(x-30,y+30).biome:sample(x+24,y+24).biome;
 if(isRoad(biome))return 'Highway';
 if(isWater(biome))return y>4700*K?'Southern Sea':y<-200?'Northern Sea':x<900*K?'Western Sea':'Open Sea';
 if(biome==='pinewood')return 'Misty Pines';
 if(biome==='meadow'||biome==='blossom')return 'Blossom Hills';
 if(biome==='snow'||biome==='rock'&&x>6400*K)return 'Northern Peaks';
 if(biome==='desert')return 'Sunscar Desert';
 if(biome==='waste'||biome==='rock')return 'Red Wasteland';
 if(biome==='forest')return 'Deepwood';
 if(biome==='beach')return 'Coastline';
 return y<-150?'Misty Pines':x<-120?'Blossom Hills':y<1800*K?'Cedar Plains':'Southern Plains';
}
function music(x,y){
 if(inValley(x,y))return null;
 for(const p of PLACES)if(Math.hypot(x-p.x,y-p.y)<p.r)return p.music;
 const {biome}=sample(x,y);
 if(isWater(biome)||biome==='beach')return 'coast';
 if(biome==='desert'||biome==='waste')return 'ravine';
 if(biome==='rock'||biome==='snow')return 'ridge';
 return 'village';
}

// ------------------------------------------------------------ chunk painting
// Spots kept free of trees and rocks (landmarks, Dragon Balls); see explore.js.
const RESERVED=[],PLAZAS=[];
function plaza(x,y,r,ground){PLAZAS.push([x,y,r,ground||null]);chunks.clear()}
function addRoad(points){
 for(let i=1;i<points.length;i++)SEGS.push([...points[i-1],...points[i]]);
 plateauCache.clear();chunks.clear();mapCanvas=null;
}
function reserve(x,y,r){RESERVED.push([x,y,r]);plateauCache.clear();chunks.clear()}
const chunks=new Map();     // key -> {canvas, objects, solids}
const queue=[];
const MAX_CHUNKS=64;
const key=(cx,cy)=>cx+','+cy;
// What grows where: [kind, chance] lists, rolled in order (the rest stays open ground).
const SCENERY_MIX={   // per-chunk try weights (probabilities per try; 90 tries per chunk)
 grass:[['oak',.04],['tree-big',.03],['tree-c',.025],['maple2',.02],['tree-small',.02],['autumn-big',.012],['tree-young',.015],['birch',.012],
  ['bush-round',.04],['bush-berry',.025],['bush-white',.02],['bush-pink',.015],['bush-orange',.012],['bush-double',.02],['bush-leafy',.02],['bush-s',.03],
  ['grass-a',.05],['grass-b',.03],['grass-c',.04],['grass-d',.04],['grass-e',.03],['flowers',.03],['flower-plant',.015],['leafy',.012],
  ['rock-m',.012],['rock-s',.018],['rock-xs',.02],['pebbles',.015],['rocks-moss',.006],['stump-b',.008],['shrooms',.01]],
 forest:[['oak',.08],['tree-big',.08],['tree-c',.07],['maple2',.05],['spruce',.05],['fir',.04],['tree-small',.04],['autumn-big',.02],
  ['bush-round',.05],['bush-leafy',.04],['bush-b',.03],['fern',.04],['fern-b',.03],['leafy-b',.03],['grass-a',.03],['shrooms',.03],
  ['mushrooms',.02],['stump-b',.02],['rocks-moss',.012],['log-end',.008],['rock-s',.015]],
 pinewood:[['spruce',.14],['fir',.12],['pine',.06],['tree-c',.03],['bamboo',.02],['fern',.06],['fern-b',.04],['grass-c',.04],['bush-b',.03],
  ['rocks-moss',.02],['rocks-moss-b',.01],['menhir',.006],['stump-b',.02],['shrooms',.03],['stone-lantern',.002]],
 meadow:[['cherry-big',.02],['tree-young',.03],['tree-small',.02],['birch',.015],['flowers',.08],['flower-plant',.05],['sunflowers',.03],['bush-white',.04],
  ['bush-pink',.04],['bush-orange',.03],['grass-a',.06],['grass-d',.05],['grass-e',.04],['rock-xs',.02],['pebbles',.015],['menhir',.004]],
 blossom:[['cherry-big',.08],['cherry',.05],['cherry2',.04],['willow',.02],['bush-pink',.06],['bush-white',.04],['flowers',.06],['flower-plant',.04],
  ['grass-a',.04],['grass-d',.03],['stone-lantern',.005],['rocks-moss',.008],['pond',.002]],
 waste:[['rocks-big',.008],['rocks-pile',.01],['rocks-c',.008],['rock-m',.015],['rock-s',.02],['rock-xs',.02],['deadtree',.012],['deadtree2',.01],['grass-c',.02],
  ['shrub',.04],['pebbles',.04],['cliff-a',.004],['cliff-c',.004],['ruins',.003],['pillar',.004],['log',.02]],
 rock:[['rocks-big',.04],['rocks-pile',.04],['rocks-c',.03],['rocks-flat',.03],['rock-m',.05],['rock-s',.05],['fir',.05],['spruce',.03],
  ['pebbles',.04],['grass-c',.03],['menhir',.012],['crystal',.008],['cliff-b',.003],['cliff-d',.003]],
 snow:[['snowfir',.3],['icerock',.08],['rocks-pile',.03],['rock-s',.04],['crystal',.015]],
 desert:[['cactus',.07],['hoodoo',.015],['sandstone',.06],['shrub',.06],['rocks-c',.012],['rock-s',.03],['pebbles',.03],['deadtree2',.01],['palm-b',.008],['pillar',.003],['ruins',.002]],
 beach:[['palm-a',.025],['palm-b',.02],['palm',.015],['rocks-c',.015],['rock-s',.03],['rock-xs',.03],['pebbles',.03],['grass-c',.015]],
};
// Cliff faces, pixel-crisp at 1 world px: horizontal rock strata that wave a
// little, darker toward the foot, a sunlit rim at the top with the grass edge
// hanging over it, and the odd short crack. Reads as a ledge, not columns.
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
const MOSSY=new Set(['grass','forest','pinewood','meadow','blossom']);
// ---- pixel-art ground textures (scripts/build-ground-textures.py)
// Each canvas pixel is one ground texel (2 per world px). The cell colour (region colour,
// hillshade, roads, foam) is multiplied by the tile's detail (texel / tile mean), and
// borders between ground types are dithered pixel by pixel instead of blurred.
const groundArt=new Image();groundArt.src='assets/ground-textures.png?v=toon-5';
let groundData=null;
groundArt.onload=()=>{chunks.clear();queue.length=0};          // repaint with textures once loaded
// cliff art (scripts/build-terrain-art.py): seamless rock wall and grassy lip strips
const cliffWall=new Image(),cliffLip=new Image();cliffWall.src='assets/terrain/cliff-wall.png?v=1';cliffLip.src='assets/terrain/cliff-lip.png?v=1';
let cliffData=null;
cliffWall.onload=()=>{cliffData=null;chunks.clear();queue.length=0};
function cliffPixels(){
 if(cliffData)return cliffData;
 if(!ready(cliffWall)||typeof document==='undefined')return null;
 const cv=document.createElement('canvas');cv.width=cliffWall.naturalWidth;cv.height=cliffWall.naturalHeight;
 const g=cv.getContext('2d');g.drawImage(cliffWall,0,0);
 try{return cliffData={px:g.getImageData(0,0,cv.width,cv.height).data,w:cv.width,h:cv.height}}catch{return null}
}
function groundTextures(){
 if(groundData)return groundData;
 const meta=root.KiGroundTextures;if(!meta||!ready(groundArt)||typeof document==='undefined')return null;
 const T=meta.size,cv=document.createElement('canvas');cv.width=T*meta.order.length;cv.height=T;
 const g=cv.getContext('2d');g.drawImage(groundArt,0,0);
 let px;try{px=g.getImageData(0,0,cv.width,cv.height).data}catch{return null}
 const index={},mean=[];
 meta.order.forEach((name,k)=>{
  index[name]=k;let r=0,gg=0,b=0;
  for(let y=0;y<T;y++)for(let x=0;x<T;x++){const o=(y*cv.width+k*T+x)*4;r+=px[o];gg+=px[o+1];b+=px[o+2]}
  const n=T*T;mean.push([r/n,gg/n,b/n]);
  // cartoon tiles carry their own colour: use it as the region colour
  if(meta.style==='toon'&&BIOMES[name]){const m=mean[k];BIOMES[name].base=m.slice();BIOMES[name].alt=m.map(v=>v*.93)}
 });
 const jitter=new Int8Array(4096);for(let i=0;i<4096;i++){const h=Math.sin(i*12.9898)*43758.5453,f=h-Math.floor(h);jitter[i]=f<.18?-1:f>.82?1:0}
 return groundData={px,W:cv.width,T,index,mean,jitter,toon:meta.style==='toon'};
}
function paintTextured(g,cell,biomeGrid,N,x0,y0,tex,faceD){
 if(tex.toon)return paintSmooth(g,cell,biomeGrid,N,x0,y0,tex,faceD);
 const S=CHUNK*SCALE,out=g.createImageData(S,S),o8=out.data,{px,W,T,index,mean,jitter}=tex;
 const tid=new Int16Array(N*N);
 for(let k=0;k<N*N;k++){const b=biomeGrid[k];tid[k]=index[b]??index.grass}
 const ox=((x0*2)%T+T)%T,oy=((y0*2)%T+T)%T;
 for(let Y=0;Y<S;Y++){
  const cj0=Y>>2,v=(oy+Y)%T,row=v*W;
  for(let X=0;X<S;X++){
   // dither borders: some pixels take a neighbouring cell, so edges become ragged pixel lines
   const h=(X*7+Y*13+((X*Y)>>3))&4095,dx=jitter[h],dy=jitter[(h*31+7)&4095];
   let ci=(X>>2)+dx,cj=cj0+dy;if(ci<0)ci=0;else if(ci>=N)ci=N-1;if(cj<0)cj=0;else if(cj>=N)cj=N-1;
   const c=cj*N+ci,c4=c*4,t=tid[c],m=mean[t],u=(ox+X)%T,to=(row+t*T+u)*4,o=(Y*S+X)*4;
   o8[o]=cell[c4]*px[to]/m[0];o8[o+1]=cell[c4+1]*px[to+1]/m[1];o8[o+2]=cell[c4+2]*px[to+2]/m[2];o8[o+3]=255;
  }
 }
 g.putImageData(out,0,0);
}
// Cartoon ground: each pixel blends the four nearest 2 px cells (colour and
// tile), so borders between ground types are smooth curves, not pixel steps.
function paintSmooth(g,cell,biomeGrid,N,x0,y0,tex,faceD){
 const S=CHUNK*SCALE,out=g.createImageData(S,S),o8=out.data,{px,W,T,index,mean}=tex;
 const tid=new Int16Array(N*N),inv=new Float32Array(N*N*3);
 for(let k=0;k<N*N;k++){const t=index[biomeGrid[k]]??index.grass,m=mean[t];tid[k]=t;inv[k*3]=cell[k*4]/m[0];inv[k*3+1]=cell[k*4+1]/m[1];inv[k*3+2]=cell[k*4+2]/m[2]}
 const ox=((x0*2)%T+T)%T,oy=((y0*2)%T+T)%T;
 // per-column cell indices and weights (4 canvas px per cell)
 const I0=new Int16Array(S),I1=new Int16Array(S),WX=new Float32Array(S),U=new Int32Array(S);
 for(let X=0;X<S;X++){const fx=(X+.5)/4-.5,i0=Math.max(0,Math.min(N-1,Math.floor(fx)));I0[X]=i0;I1[X]=Math.min(N-1,i0+1);WX[X]=Math.max(0,Math.min(1,fx-i0));U[X]=(ox+X)%T}
 for(let Y=0;Y<S;Y++){
  const fy=(Y+.5)/4-.5,j0=Math.max(0,Math.min(N-1,Math.floor(fy))),j1=Math.min(N-1,j0+1),wy=Math.max(0,Math.min(1,fy-j0));
  const row=((oy+Y)%T)*W,A=j0*N,B=j1*N;
  for(let X=0;X<S;X++){
   const wx=WX[X],c00=A+I0[X],c10=A+I1[X],c01=B+I0[X],c11=B+I1[X],o=(Y*S+X)*4;
   const w00=(1-wx)*(1-wy),w10=wx*(1-wy),w01=(1-wx)*wy,w11=wx*wy,t=tid[c00];
   if(t===tid[c10]&&t===tid[c01]&&t===tid[c11]){
    // one ground type: blend the colour factors, sample the tile once
    const to=(row+t*T+U[X])*4;
    o8[o]=(inv[c00*3]*w00+inv[c10*3]*w10+inv[c01*3]*w01+inv[c11*3]*w11)*px[to];
    o8[o+1]=(inv[c00*3+1]*w00+inv[c10*3+1]*w10+inv[c01*3+1]*w01+inv[c11*3+1]*w11)*px[to+1];
    o8[o+2]=(inv[c00*3+2]*w00+inv[c10*3+2]*w10+inv[c01*3+2]*w01+inv[c11*3+2]*w11)*px[to+2];
   }else{
    // border between ground types: blend each cell with its own tile
    let r=0,gg=0,b=0;
    for(const [c,w] of [[c00,w00],[c10,w10],[c01,w01],[c11,w11]]){
     if(w<=0)continue;const to=(row+tid[c]*T+U[X])*4;
     r+=w*inv[c*3]*px[to];gg+=w*inv[c*3+1]*px[to+1];b+=w*inv[c*3+2]*px[to+2];
    }
    o8[o]=r;o8[o+1]=gg;o8[o+2]=b;
   }
   o8[o+3]=255;
  }
 }
 // cliff faces: the rock wall texture, mapped from the lip (top) to the foot
 const wall=faceD&&cliffPixels();
 if(wall){
  for(let Y=0;Y<S;Y++){
   const j=Y>>2,fy=(Y&3)/4;
   for(let X=0;X<S;X++){
    const d=faceD[j*N+(X>>2)];if(!d)continue;
    const v=Math.min(wall.h-1,Math.floor((FACE-d+fy)/FACE*wall.h)),u=((x0*2+X)%wall.w+wall.w)%wall.w;
    const t=(v*wall.w+u)*4,a=wall.px[t+3]/255,o=(Y*S+X)*4;
    o8[o]=o8[o]*(1-a)+wall.px[t]*a;o8[o+1]=o8[o+1]*(1-a)+wall.px[t+1]*a;o8[o+2]=o8[o+2]*(1-a)+wall.px[t+2]*a;
   }
  }
 }
 g.putImageData(out,0,0);
}
// Cartoon cliffs: smooth outlined rock ribbons (ink outline, sunlit lip, mid
// face, darker foot) drawn as overlapping discs so slopes have no pixel steps.
function drawLips(g,faces,x0,sides){
 // plateau rims: a dark grassy outline on the north and side edges
 if(sides){g.fillStyle='rgba(255,255,230,.10)';for(let k=0;k<sides.length;k+=4)g.fillRect(sides[k]*2,sides[k+1]*2,2,2)}   // faint sunlit rim
 // grassy overhang along the cliff top, and a soft shadow on the ground at the foot
 const lw=cliffLip.naturalWidth;
 for(let k=0;k<faces.length;k+=4){
  const i=faces[k],j=faces[k+1],d=faces[k+2];
  if(d===FACE){const u=((x0+i*2)*2%lw+lw)%lw;g.drawImage(cliffLip,u,0,Math.min(4,lw-u),cliffLip.naturalHeight,i*2,j*2-3.5,2,6)}
  else if(d===1){g.fillStyle='rgba(20,14,10,.2)';g.fillRect(i*2,j*2+2,2,3)}
 }
}
function drawFacesToon(g,faces,x0,sides){
 if(cliffPixels()&&ready(cliffLip))return drawLips(g,faces,x0,sides);
 const tone=(pal,d)=>{const t=d===FACE?4:d<=1?1:d<=3?2:3;const c=pal[t];return `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`};
 g.fillStyle='#34221e';
 for(let k=0;k<faces.length;k+=4){const i=faces[k],j=faces[k+1],d=faces[k+2];if(d===FACE||d<=1){g.beginPath();g.arc(i*2+1,j*2+(d===FACE?.4:1.6),1.75,0,Math.PI*2);g.fill()}}
 for(let k=0;k<faces.length;k+=4){
  const i=faces[k],j=faces[k+1],d=faces[k+2],bio=faces[k+3],pal=ROCK[bio]||ROCK.grass;
  g.fillStyle=tone(pal,d);g.beginPath();g.arc(i*2+1,j*2+1,1.45,0,Math.PI*2);g.fill();
 }
 // soft contact shadow below the foot
 g.fillStyle='rgba(20,14,10,.18)';
 for(let k=0;k<faces.length;k+=4){const i=faces[k],j=faces[k+1],d=faces[k+2];if(d===1){g.beginPath();g.arc(i*2+1,j*2+3.4,1.8,0,Math.PI*2);g.fill()}}
}
function drawFaces(g,faces,sides,x0,y0,lv){
 const col=c=>`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
 const moss=['#2a4a26','#3b6430','#557f3c'];
 for(let k=0;k<faces.length;k+=4){
  const i=faces[k],j=faces[k+1],d=faces[k+2],bio=faces[k+3],pal=ROCK[bio]||ROCK.grass;
  for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++){
   const lx=i*2+sx,ly=j*2+sy,wx=x0+lx,wy=y0+ly;
   const foot=d*2-sy,up=Math.min(1,foot/(FACE*2));        // 0 at the foot, 1 at the lip
   // mottled natural rock: two scales of noise, lighter toward the sunlit top
   const n=vnoise(wx/3.1,wy/2.4)*.6+vnoise(wx/8.5+20,wy/6+9)*.4;
   let t=foot<=2?0:Math.max(1,Math.min(3,Math.round(.7+up*1.7+(n-.5)*2.2)));
   if(d===FACE&&sy===0&&vnoise(wx/4.5,y0)>.3)t=4;          // broken sunlit rim
   if(foot>3&&hash(wx,Math.floor(wy/5))<.035)t=Math.max(0,t-2);   // short vertical cracks
   let color=col(pal[t]);
   if(MOSSY.has(bio)&&up>.5&&foot>3&&vnoise(wx/5.5+3,wy/4+7)>.6)color=moss[Math.min(2,Math.max(0,t-1))];
   g.fillStyle=color;g.fillRect(lx,ly,1,1);
  }
  // soft shadow on the ground just below the foot
  if(d===1){g.fillStyle='#0c140c55';g.fillRect(i*2,j*2+2,2,2);g.fillStyle='#0c140c2a';g.fillRect(i*2,j*2+4,2,2)}
  // the terrace's grass edge: one continuous line, with irregular tufts and roots hanging over
  if(d===FACE){
   g.fillStyle=MOSSY.has(bio)?'#1f3a24':`rgb(${pal[0].join(',')})`;g.fillRect(i*2,j*2-1,2,1);
   for(let sx=0;sx<2;sx++){
    const wx=x0+i*2+sx,h=hash(wx,7);
    if(MOSSY.has(bio)&&h<.22){g.fillStyle=h<.08?'#4a7a3a':'#2c5232';g.fillRect(i*2+sx,j*2,1,1+Math.floor(h*14))}
   }
  }
 }
}
function drawSides(g,sides,lv){
 // terrace sides: a soft continuous shadow on the lower side, no hard posts
 for(let k=0;k<sides.length;k+=4){
  const i=sides[k],j=sides[k+1],dir=sides[k+2];
  g.fillStyle='rgba(28,22,16,.26)';g.fillRect(i*2+(dir>0?1:-1),j*2,2,2);
  g.fillStyle='rgba(28,22,16,.12)';g.fillRect(i*2+(dir>0?3:-3),j*2,2,2);
 }
}
function pick(list,roll){if(!list)return null;let acc=0;for(const [k,p] of list){acc+=p;if(roll<acc)return k}return null}
function paintChunk(cx,cy){
 const x0=cx*CHUNK,y0=cy*CHUNK,N=CHUNK/2;               // sample every 2 world px
 const small=document.createElement('canvas');small.width=small.height=N;
 const sctx=small.getContext('2d');
 const img=sctx.createImageData(N,N);
 const biomeGrid=new Array(N*N),riverGrid=new Uint8Array(N*N);
 const faces=[];                                   // cliff cells: i, j, cells to the foot, biome
 const sides=[],stairs=[];                                   // terrace side edges: i, j, which side drops, biome
 // heights on the same 2 px grid, with a margin, so relief lookups are array reads
 const M=16,NN=N+2*M,HG=new Float32Array(NN*NN);
 for(let j=0;j<NN;j++)for(let i=0;i<NN;i++)HG[j*NN+i]=heightAt(x0+(i-M)*2+1,y0+(j-M)*2+1);
 const LG=new Int8Array(NN*NN);for(let j=0;j<NN;j++)for(let i=0;i<NN;i++)LG[j*NN+i]=levelAt(x0+(i-M)*2+1,y0+(j-M)*2+1);
 const hAt=(i,j)=>HG[(j+M)*NN+i+M],lv=(i,j)=>LG[(j+M)*NN+i+M];
 // coarse 16 px grid of the smooth fields, bilinearly interpolated per pixel
 // only the roads and land shapes that can reach this chunk
 const pad=120,near={
  segs:SEGS.filter(([ax,ay,bx,by])=>Math.max(ax,bx)>x0-pad&&Math.min(ax,bx)<x0+CHUNK+pad&&Math.max(ay,by)>y0-pad&&Math.min(ay,by)<y0+CHUNK+pad),
  rsegs:RSEGS.filter(([ax,ay,bx,by])=>Math.max(ax,bx)>x0-pad-140&&Math.min(ax,bx)<x0+CHUNK+pad+140&&Math.max(ay,by)>y0-pad-140&&Math.min(ay,by)<y0+CHUNK+pad+140),
  land:LAND.filter(([cx,cy,rx,ry])=>{const u=Math.max(0,Math.abs(cx-(x0+CHUNK/2))-CHUNK/2)/rx,v=Math.max(0,Math.abs(cy-(y0+CHUNK/2))-CHUNK/2)/ry;return u*u+v*v<2.6}),
  carve:CARVE.filter(([cx,cy,rx,ry])=>{const u=Math.max(0,Math.abs(cx-(x0+CHUNK/2))-CHUNK/2)/rx,v=Math.max(0,Math.abs(cy-(y0+CHUNK/2))-CHUNK/2)/ry;return u*u+v*v<1.2}),
 };
 const G=16,GN=CHUNK/G+1,FG=[];
 for(let j=0;j<GN;j++)for(let i=0;i<GN;i++)FG.push(fields(x0+i*G,y0+j*G));
 const fOut=[0,0,0,0];
 const fAt=(x,y)=>{
  const u=(x-x0)/G,v=(y-y0)/G,i=Math.min(GN-2,Math.floor(u)),j=Math.min(GN-2,Math.floor(v)),a=u-i,b=v-j;
  const p=FG[j*GN+i],q=FG[j*GN+i+1],r=FG[(j+1)*GN+i],t=FG[(j+1)*GN+i+1],out=fOut;
  for(let k=0;k<4;k++)out[k]=p[k]*(1-a)*(1-b)+q[k]*a*(1-b)+r[k]*(1-a)*b+t[k]*a*b;
  return out;
 };
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=x0+i*2+1,y=y0+j*2+1;
  const s=sample(x,y,fAt(x,y),near),b=BIOMES[s.biome];
  biomeGrid[j*N+i]=s.biome;if(s.river)riverGrid[j*N+i]=1;
  const broad=fbm(x/90,y/90,2),fine=vnoise(x/9,y/9);
  const dry=s.biome==='waste'||s.biome==='desert'||s.biome==='rock';
  const k=Math.min(1,Math.max(0,(broad-.3)*(dry?2.2:1.6)+(fine-.5)*(dry?.5:.25)));
  let r=b.base[0]+(b.alt[0]-b.base[0])*k,g=b.base[1]+(b.alt[1]-b.base[1])*k,bl=b.base[2]+(b.alt[2]-b.base[2])*k;
  if(s.biome==='shallow'){const f=1-Math.min(1,-s.e/.03);r+=f*22;g+=f*26;bl+=f*18}           // a little lighter near the shore
  if(s.biome==='beach'&&s.e<.0025){r=246;g=250;bl=244}                                         // thin foam line
  if(s.biome==='road'){const d=nearRoad(x,y,near.segs);if(d>6){r*=.72;g*=.7;bl*=.68}else if(fine>.7){r+=18;g+=16;bl+=12}}
  if(!isWater(s.biome)){
   // hillshading from the heightfield, lit from the north-west
   const h=hAt(i,j),hx=hAt(i+3,j)-h,hy=hAt(i,j+3)-h;
   const lit=Math.max(-.08,Math.min(.1,(-hx*.6-hy*.8)*14));   // gentle hillshade (cartoon look)
   r*=1+lit;g*=1+lit;bl*=1+lit*.8;
   // terraced cliffs: the south face of a higher terrace is a low rock wall (3/4 view).
   // Here only a base colour goes in; the face itself is drawn crisp below.
   const L=lv(i,j);
   // a face only where the edge runs roughly east-west; steep north-south edges are terrace sides
   if(L>0&&!isWater(s.biome))r*=1.035,g*=1.04,bl*=1.02;                    // plateau tops catch a little more light
   if(L>lv(i,j+FACE)&&!isWater(s.biome)&&!cliffy(x,y,s.biome))stairs.push(i,j);
   if(L>lv(i,j+FACE)&&!isWater(s.biome)&&cliffy(x,y,s.biome)){
    let d=1;while(d<FACE&&lv(i,j+d)>=L)d++;                                  // cells down to the cliff foot
    const pal=ROCK[s.biome]||ROCK.grass;
    r=pal[2][0];g=pal[2][1];bl=pal[2][2];
    faces.push(i,j,d,s.biome);
   }else if(L>0&&(L>lv(i,j-1)||L>lv(i+1,j)||L>lv(i-1,j)))sides.push(i,j,0,s.biome);   // plateau rim (outlined)
  }
  const o=(j*N+i)*4;img.data[o]=r;img.data[o+1]=g;img.data[o+2]=bl;img.data[o+3]=255;
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=CHUNK*SCALE;
 const g=canvas.getContext('2d');
 const textured=groundTextures();
 let faceD=null;
 if(faces.length){faceD=new Int8Array(N*N);for(let k=0;k<faces.length;k+=4)faceD[faces[k+1]*N+faces[k]]=faces[k+2]}
 if(textured)paintTextured(g,img.data,biomeGrid,N,x0,y0,textured,faceD);
 else{sctx.putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(small,0,0,canvas.width,canvas.height)}
 g.scale(SCALE,SCALE);
 if(textured?.toon)drawFacesToon(g,faces,x0,sides);else{drawFaces(g,faces,sides,x0,y0,lv);drawSides(g,sides,lv)}
 const rnd=mulberry(cx*7919+cy*104729+17);
 // grass blades and specks on land, wave glints on water (fallback look; textures carry this detail)
 for(let n=0;n<(textured?0:420);n++){
  const i=Math.floor(rnd()*N),j=Math.floor(rnd()*N),bio=biomeGrid[j*N+i];
  const x=i*2+rnd()*2,y=j*2+rnd()*2;
  if(isWater(bio)){
   if(n%3)continue;
   g.fillStyle=n%2?'#cfeef055':'#ffffff40';g.fillRect(x,y,2+rnd()*5,.6);
  }else if(bio==='grass'||bio==='forest'){
   const h=1+rnd()*3;g.strokeStyle=n%3?'#142f2d4d':'#b9bf7855';g.lineWidth=.22+rnd()*.4;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.2,y-h*.7,x+(rnd()-.5)*3,y-h);g.stroke();
  }else if(bio==='waste'||bio==='rock'){
   // dry cracks and pebbles
   g.strokeStyle='#3a24164d';g.lineWidth=.35;g.beginPath();g.moveTo(x,y);
   let cx=x,cy=y;for(let q=0;q<3;q++){cx+=(rnd()-.5)*5;cy+=(rnd()-.3)*3;g.lineTo(cx,cy)}g.stroke();
   g.fillStyle=n%2?'#e8c49a40':'#2a1a1240';g.fillRect(x+2,y+1,.8,.6);
  }else{
   g.fillStyle=n%3?'#3a281a30':'#fff2d040';g.fillRect(x,y,.6+rnd()*1.6,.5+rnd());
  }
 }
 // scenery for this chunk
 const objects=[];
 const tries=bioDensity=>bioDensity;
 for(let n=0;n<90;n++){
  const x=x0+rnd()*CHUNK,y=y0+rnd()*CHUNK;
  if(inValley(x,y))continue;
  const s=sample(x,y),bio=s.biome;
  const roll=rnd();
  let kind=pick(SCENERY_MIX[bio],roll);
  // shore plants: reeds by lakes and the sea, palms on warm beaches
  if(s.e<.03&&(bio==='grass'||bio==='forest'||bio==='meadow'||bio==='pinewood')&&roll<.18)kind='reeds';
  if(bio==='beach'&&y>1400&&roll<.12)kind=roll<.05?'palm-a':roll<.09?'palm-b':'palm';
  if(bio==='beach'&&Math.hypot(x-KAME[0],y-KAME[1])<KAME[2]&&roll<.3)kind=roll<.12?'palm-a':roll<.22?'palm-b':'rocks-c';
  if(!kind)continue;
  if(kind==='mesa'&&s.e<.12)continue;
  if(RESERVED.some(([rx,ry,rr])=>Math.hypot(x-rx,y-ry)<rr))continue;
  if(bridgeAt(x,y,40))continue;
  if(levelAt(x,y)>levelAt(x,y+FACE*2+6)&&cliffy(x,y,bio))continue;
  objects.push({x,y,kind,scale:.85+rnd()*.4,layout:Math.floor(rnd()*5),flip:rnd()<.5,snow:bio==='snow'});
 }
 // animated water: every 6 px cell of water, flagged when it touches the shore
 const waves=[];
 for(let j=1;j<N-1;j+=3)for(let i=1;i<N-1;i+=3){
  const b=biomeGrid[j*N+i];if(!isWater(b))continue;
  let shore=false;
  for(const [di,dj] of [[3,0],[-3,0],[0,3],[0,-3]]){const ii=i+di,jj=j+dj;if(ii>=0&&jj>=0&&ii<N&&jj<N&&!isWater(biomeGrid[jj*N+ii])){shore=true;break}}
  const jx=shore?(rnd()-.5)*2:(rnd()-.5)*6,jy=shore?(rnd()-.5)*2:(rnd()-.5)*6;   // scattered, never on a grid
  if(!shore&&rnd()<.45)continue;                                                // open water: sparser
  waves.push(i*2+1+jx,j*2+1+jy,shore?2:b==='shallow'?1:0,rnd()*6.283);
 }
  // waterfalls: river cells on the lip of a terrace drop, grouped into falls that span the river
 const lips=[];
 for(let j=0;j<N-1;j++)for(let i=0;i<N;i++)if(riverGrid[j*N+i]&&riverGrid[Math.min(N-1,j+2)*N+i]&&lv(i,j)>lv(i,j+1))lips.push([i,j]);
 const falls=[],used=new Uint8Array(lips.length);
 for(let k=0;k<lips.length;k++){
  if(used[k])continue;
  const group=[k];used[k]=1;
  for(let g=0;g<group.length;g++){const [gi,gj]=lips[group[g]];for(let m=0;m<lips.length;m++)if(!used[m]&&Math.abs(lips[m][0]-gi)<=5&&Math.abs(lips[m][1]-gj)<=5){used[m]=1;group.push(m)}}
  if(group.length<4)continue;
  let i0=1e9,i1=-1e9,j0=1e9;for(const m of group){i0=Math.min(i0,lips[m][0]);i1=Math.max(i1,lips[m][0]);j0=Math.min(j0,lips[m][1])}
  const cx=x0+(i0+i1+1),cy=y0+j0*2;
  // only where the banks beside it are cliffs (reads as a gorge), never on open ramps
  let walls=0;
  if(faceD)for(let jj=Math.max(0,j0-2);jj<Math.min(N,j0+FACE);jj++)for(let ii=Math.max(0,i0-10);ii<Math.min(N,i1+11);ii++)if(faceD[jj*N+ii])walls++;
  if(walls<6)continue;
  // clip to the river's own water over the drop, so the fall follows the channel
  const runs=[];let a0=1e9,a1=-1e9;
  for(let jj=j0;jj<Math.min(N,j0+FACE);jj++){
   let r=-1;
   for(let ii=Math.max(0,i0-12);ii<=Math.min(N,i1+13);ii++){
    const w=ii<N&&riverGrid[jj*N+ii];
    if(w&&r<0)r=ii;
    if(!w&&r>=0){runs.push([x0+r*2,y0+jj*2,(ii-r)*2]);a0=Math.min(a0,x0+r*2);a1=Math.max(a1,x0+ii*2);r=-1}
   }
  }
  if(!runs.length)continue;
  falls.push({x:cx,y:cy,x0:a0,x1:a1,runs});
 }
 // staircase object where the south wall has its gap
 if(stairs.length){let i0=1e9,i1=-1e9,j1=-1e9;for(let k=0;k<stairs.length;k+=2){i0=Math.min(i0,stairs[k]);i1=Math.max(i1,stairs[k]);j1=Math.max(j1,stairs[k+1])}
  objects.push({x:x0+(i0+i1+1),y:y0+j1*2+2,kind:'stairs',w:(i1-i0+1)*2+6})}
 return {canvas,objects,waves,falls};
}
function getChunk(cx,cy,force){
 const k=key(cx,cy);
 let ch=chunks.get(k);
 if(ch){chunks.delete(k);chunks.set(k,ch);return ch}
 if(!force){if(!queue.includes(k))queue.push(k);return null}
 ch=paintChunk(cx,cy);
 chunks.set(k,ch);
 while(chunks.size>MAX_CHUNKS){const first=chunks.keys().next().value;chunks.delete(first)}
 return ch;
}
// Paint at most one queued chunk per frame (prefetch ring around the view).
function pump(){
 const k=queue.shift();
 if(!k||chunks.has(k))return;
 const [cx,cy]=k.split(',').map(Number);
 getChunk(cx,cy,true);
}
function visibleChunks(vx,vy,w,h,margin){
 const out=[];
 const c0=Math.floor((vx-margin)/CHUNK),c1=Math.floor((vx+w+margin)/CHUNK);
 const r0=Math.floor((vy-margin)/CHUNK),r1=Math.floor((vy+h+margin)/CHUNK);
 for(let cy=Math.max(Math.floor(Y0/CHUNK),r0);cy<=Math.min(Math.ceil(H/CHUNK)-1,r1);cy++)
  for(let cx=Math.max(Math.floor(X0/CHUNK),c0);cx<=Math.min(Math.ceil(W/CHUNK)-1,c1);cx++)out.push([cx,cy]);
 return out;
}
// chunks fully covered by the painted valley (its outer row and column are faded, so they still need ground)
function allValley(cx,cy){return cx>=1&&cy>=1&&(cx+1)*CHUNK<=VW&&(cy+1)*CHUNK<=VH}
function drawGround(c,vx,vy,w,h){
 // the ring just outside the view is painted ahead of time, one chunk per frame
 for(const [cx,cy] of visibleChunks(vx,vy,w,h,CHUNK))if(!allValley(cx,cy)&&!chunks.has(key(cx,cy))){
  const inside=cx*CHUNK<vx+w&&(cx+1)*CHUNK>vx&&cy*CHUNK<vy+h&&(cy+1)*CHUNK>vy;
  if(!inside&&!queue.includes(key(cx,cy)))queue.push(key(cx,cy));
 }
 pump();
 c.save();c.imageSmoothingEnabled=!groundData;   // textured ground: crisp texels
 for(const [cx,cy] of visibleChunks(vx,vy,w,h,0)){
  if(allValley(cx,cy))continue;
  const ch=getChunk(cx,cy,true);
  c.drawImage(ch.canvas,cx*CHUNK-vx,cy*CHUNK-vy,CHUNK,CHUNK);
  if(ch.waves?.length)drawWaves(c,ch.waves,cx*CHUNK-vx,cy*CHUNK-vy,vx,vy,w,h);
 }
 c.restore();
}
// Living water: glints twinkle on open sea, slow crests roll across it, and
// foam breathes along every shoreline.
function drawWaves(c,waves,ox,oy,vx,vy,w,h){
 const t=performance.now()/1000;
 c.save();c.imageSmoothingEnabled=false;
 for(let k=0;k<waves.length;k+=4){
  const x=ox+waves[k],y=oy+waves[k+1];
  if(x<-6||y<-6||x>w+6||y>h+6)continue;
  const kind=waves[k+2],ph=waves[k+3],wx=vx+x,wy=vy+y;
  if(kind===2){
   // shore foam: a soft band that swells and recedes
   const a=.25+.3*Math.max(0,Math.sin(t*1.1+ph*.4+wx*.02));
   c.fillStyle=`rgba(236,246,242,${a.toFixed(2)})`;c.fillRect(x-2,y-.5,4+Math.sin(t*1.7+ph)*1.2,1);
   if(a>.45){c.fillStyle=`rgba(255,255,255,${(a-.3).toFixed(2)})`;c.fillRect(x-1,y-1.5,1.5,.8)}
  }else{
   // rolling crest: a light dash that drifts with the swell
   const swell=Math.sin(t*.8+wx*.045+wy*.02+ph*.6);
   if(swell>.78){c.fillStyle=`rgba(160,208,222,${((swell-.78)*.9).toFixed(2)})`;c.fillRect(x-1+swell,y,1.5+ph*.15,.5)}
   // sun glint: brief sparkle
   const g=Math.sin(t*2.3+ph*3.7);
   if(g>.975){c.fillStyle=`rgba(255,255,255,${((g-.975)*28).toFixed(2)})`;c.fillRect(x,y-.5,.5,1);c.fillRect(x-.75,y-.25,2,.5)}
  }
 }
 c.restore();
}

// ------------------------------------------------------------ scenery art
const forest=new Image();forest.src='assets/forest-detail.webp';
// Generated pixel-art scenery (scripts/build-scenery-atlas.py)
const sceneryArt=new Image();sceneryArt.src='assets/scenery-atlas.webp?v=toon-3';
const SCN=root.KiSceneryAtlas?.sprites||{},SCN_PX=root.KiSceneryAtlas?.px||4,SCN_TOON=root.KiSceneryAtlas?.style==='toon';
const ready=i=>i.complete&&i.naturalWidth>0;
const CELL={oak:[0,224,224,42,46],pine:[226,224,224,33,53],bush:[452,100,80,20,16],rock:[554,75,55,15,11],
 tuft:[631,50,45,10,9],flowers:[745,50,40,10,8],log:[797,100,50,20,10]};
const ROCKS=[[[-7,0,1.5,0],[6,1,1.15,1],[0,3,.8,0]],[[-4,0,1.7,1],[9,2,.9,0]],
 [[-8,1,1.1,0],[3,-1,1.55,1],[11,3,.7,0],[-1,4,.65,1]],[[0,0,1.6,0],[-9,3,.75,1]],[[-5,0,1.3,1],[7,0,1.3,0],[1,4,.8,0]]];
function shadow(c,w){c.fillStyle='#14282155';c.beginPath();c.ellipse(w*.05,1,w*.38,Math.max(1.5,w*.1),0,0,Math.PI*2);c.fill()}
function sprite(c,name,flip=false){
 const [sx,sw,sh,w,h]=CELL[name];
 c.save();if(flip)c.scale(-1,1);c.drawImage(forest,sx,0,sw,sh,-w/2,-h+2,w,h);c.restore();
}
// Fade tall scenery that would cover a conversation actor or nearby fighter.
// During a directed cutscene any prop (bushes too) in front of the cast drops to a faint ghost.
function sceneryOpacity(o,w,h,conversations=[]){
 const directed=!!root.KiCutscene?.active();
 if(h<28&&!directed)return 1;
 if(conversations.some(f=>f.y<o.y&&o.y-f.y<h*o.scale*.85&&Math.abs(f.x-o.x)<w*o.scale*.42))return directed?.1:.26;
 const g=root.KiGame,list=g?.player?[g.player,...(g.enemies?.()||[])]:[];
 for(const f of list){
  if(f.hp<=0||f.y>=o.y||o.y-f.y>h*o.scale*.85||Math.abs(f.x-o.x)>w*o.scale*.42)continue;
  if(f===g.player||Math.hypot(f.x-g.player.x,f.y-g.player.y)<110)return directed?.1:.45;
 }
 return 1;
}
function drawScenery(c,o,conversations){
 const m=SCN[o.kind];if(!m||!ready(sceneryArt))return;
 const [sx,sy,sw,sh]=m.rect,w=sw/SCN_PX,h=sh/SCN_PX;
 c.save();
 c.globalAlpha*=sceneryOpacity(o,w,h,conversations);c.translate(Math.round(o.x),Math.round(o.y));c.scale(o.scale,o.scale);c.imageSmoothingEnabled=SCN_TOON;
 if(m.solid||w>14)shadow(c,Math.min(w,m.solid*4+16));
 const sway=SWAY[o.kind];
 if(sway)c.transform(1,0,windAt(o.x,o.y)*sway,1,0,0);
 if(o.flip)c.scale(-1,1);
 c.drawImage(sceneryArt,sx,sy,sw,sh,-m.foot[0]/SCN_PX,-h+1,w,h);
 c.restore();
}
// wind: a slow gust field moving across the world; tall, leafy things bend most
const SWAY={birch:1,birch2:1,cherry:.8,cherry2:.8,maple:.7,maple2:.7,poplar:1.1,willow:1.3,palm:1.2,fir:.45,snowfir:.4,spruce:.45,reeds:2.2,sunflowers:1.6,fern:1.4,oak:.6,pine:.45,bush:.9,tuft:1.6,flowers:1.8};
function windAt(x,y){
 if(root.KiQuality?.low)return 0;   // automatic quality: no sway on slow devices
 const t=performance.now()/1000;
 const gust=.5+.5*Math.sin(t*.35+x*.0016-y*.0011);                    // gusts sweep across the land
 return (Math.sin(t*1.6+x*.031+y*.017)*.6+Math.sin(t*2.7+x*.07)*.25)*.035*(.35+gust);
}
const stairsArt=new Image();stairsArt.src='assets/terrain/stairs.png?v=1';
function drawObject(c,o,conversations){
 if(o.kind==='stairs'){if(ready(stairsArt)){const h=FACE*2+3;c.save();c.imageSmoothingEnabled=true;c.drawImage(stairsArt,o.x-o.w/2,o.y-h,o.w,h);c.restore()}return}
 if(SCN[o.kind])return drawScenery(c,o,conversations);
 if(!ready(forest))return;
 c.save();c.translate(Math.round(o.x),Math.round(o.y));c.scale(o.scale,o.scale);c.imageSmoothingEnabled=false;
 if(o.kind==='rocks'||o.kind==='mesa'){
  const big=o.kind==='mesa';
  shadow(c,big?64:30);
  // mesas: stacked boulders rising into a tall rock pillar
  const layers=big?[[0,0,2.6],[-2,-14,2.2],[2,-27,1.9],[0,-38,1.5]]:[[0,0,1]];
  for(const [lx,ly,k] of layers){
   c.save();c.translate(lx,ly);c.scale(k,k);
   for(const [ox,oy,s,f] of [...ROCKS[o.layout]].sort((a,b)=>a[1]-b[1])){
    c.save();c.translate(ox,oy);c.scale(f?-s:s,s);sprite(c,'rock');c.restore();
   }
   c.restore();
  }
 }else{
  if(o.kind==='oak'||o.kind==='pine'){shadow(c,CELL[o.kind][3]);c.globalAlpha*=sceneryOpacity(o,CELL[o.kind][3],CELL[o.kind][4],conversations)}
  if(SWAY[o.kind])c.transform(1,0,windAt(o.x,o.y)*SWAY[o.kind],1,0,0);
  sprite(c,o.kind,o.flip);
 }
 c.restore();
}
const fallArt=new Image();fallArt.src='assets/terrain/waterfall.png?v=2';
// Animated waterfall: the falling-water art scrolled down over the cliff drop, foam at the foot.
function drawFall(c,f){
 const h=FACE*2,t=performance.now()/1000,w=f.x1-f.x0;
 c.save();
 c.beginPath();for(const [rx,ry,rw] of f.runs)c.rect(rx,ry,rw,2.05);c.clip();
 if(ready(fallArt)){
  const iw=fallArt.naturalWidth,ih=fallArt.naturalHeight,tileW=Math.max(20,h*iw/ih),off=(t*1.4%1)*h;
  c.imageSmoothingEnabled=true;
  for(let x=f.x0;x<f.x1;x+=tileW)for(let y=f.y-off;y<f.y+h;y+=h)c.drawImage(fallArt,0,0,iw,ih,x,y,tileW,h);
 }else{c.fillStyle='#7fd0f0';c.fillRect(f.x0,f.y,w,h)}
 c.restore();
 // foam where the water lands
 const foot=f.runs.filter(r=>r[1]>=f.y+h-4);
 c.save();c.fillStyle='rgba(255,255,255,.85)';
 for(const [rx,ry,rw] of foot)for(let k=0;k<rw/3;k++){const px=rx+((k*7.3+t*9)%rw),py=ry+1+Math.sin(t*6+k)*1,r=1.2+Math.abs(Math.sin(t*4+k*1.7))*1.3;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill()}
 c.restore();
}
// Bridges draw in slices along their length: each slice's back (far rail,
// walkway) sorts just behind the deck and its front rail and arch just in
// front, so anyone on the deck walks between the rails. Slices beside an
// actor on the deck sort around that actor's feet. Below the ground line the
// front face shows only over the river: on the banks it sinks into the ground.
const bridgeArt={wood:new Image(),stone:new Image()};
bridgeArt.wood.src='assets/terrain/bridge-wood.png?v=3';bridgeArt.stone.src='assets/terrain/bridge-stone.png?v=3';
const BRIDGE_SLICES=8;
const bridgeY=(b,x,row)=>b.cy+b.k*(x-b.cx)+(row-b.art.deck)*BRIDGE_SCALE;   // world y of an art row at world x
const bridgeRail=(b,x)=>{const A=b.art,u=(x-b.x0)/(b.x1-b.x0);return A.rail[0]+(A.rail[1]-A.rail[0])*(2*u-1)**2};
// world-space runs of river under the bridge face, found once per bridge
// (and b.land: the columns whose foot stands on the bank)
function bridgeWater(b){
 if(b.water)return b.water;
 const runs=[],ground=b.art.deck+DECK/BRIDGE_SCALE;b.land=[];
 for(let x=Math.floor(b.x0);x<=b.x1;x++){
  const y0=bridgeY(b,x,ground),y1=bridgeY(b,x,b.art.h);
  if(!water(x+.5,y0+1))b.land.push(x);
  for(let sx=x;sx<x+1;sx+=.25){
   let r=null;
   for(let y=y0;y<=y1+1;y+=.5){const w=y<=y1&&water(sx+.12,y);if(w&&r===null)r=y;if(!w&&r!==null){runs.push([sx,r,y-r,y<=y1]);r=null}}
  }
 }
 return b.water=runs;
}
// where a river run under the face ends on the bank and the art there is solid: the line the face sinks in at
const artAlpha={};
function bridgeInk(b){
 if(b.ink)return b.ink;
 const img=bridgeArt[b.kind],A=b.art;
 if(!artAlpha[b.kind]){const cv=document.createElement('canvas');cv.width=A.w;cv.height=A.h;const g=cv.getContext('2d');g.drawImage(img,0,0);artAlpha[b.kind]=g.getImageData(0,0,A.w,A.h).data}
 const a=artAlpha[b.kind];
 return b.ink=bridgeWater(b).filter(([x,y,h,bank])=>{
  if(!bank)return false;
  const ax=Math.floor((x-b.x0)/BRIDGE_SCALE),ay=Math.floor(A.deck+(y+h-1-(b.cy+b.k*(x-b.cx)))/BRIDGE_SCALE);
  return ax>=0&&ay>=0&&ax<A.w&&ay<A.h&&a[(ay*A.w+ax)*4+3]>128;
 }).map(([x,y,h])=>[x,y+h]).concat(b.land.flatMap(x=>[0,.25,.5,.75].map(f=>x+f)).filter(x=>{
  const y=bridgeY(b,x,A.deck+DECK/BRIDGE_SCALE+1.5/BRIDGE_SCALE),ax=Math.floor((x-b.x0)/BRIDGE_SCALE),ay=Math.floor(A.deck+(y-1-(b.cy+b.k*(x-b.cx)))/BRIDGE_SCALE);
  return ax>=0&&ay>=0&&ax<A.w&&ay<A.h&&a[(ay*A.w+ax)*4+3]>128;
 }).map(x=>[x,bridgeY(b,x,A.deck+DECK/BRIDGE_SCALE+1.5/BRIDGE_SCALE)]));
}
function drawBridge(c,b,i,front){
 const img=bridgeArt[b.kind],A=b.art;if(!ready(img))return;
 const n=BRIDGE_SLICES,pad=.4,xa=b.x0+(b.x1-b.x0)*i/n-(i?pad:0),xb=b.x0+(b.x1-b.x0)*(i+1)/n+(i<n-1?pad:0);
 const ground=A.deck+DECK/BRIDGE_SCALE,clip=new Path2D();
 // back: everything above the front rail; front: the rail down to the ground line, plus the face over the river
 const foot=ground+1.5/BRIDGE_SCALE;   // a little past the ground line, so the river runs join without a seam
 clip.moveTo(xa,bridgeY(b,xa,front?foot:-2));
 for(let s=0;s<=8;s++){const x=xa+(xb-xa)*s/8;clip.lineTo(x,bridgeY(b,x,bridgeRail(b,x)))}
 clip.lineTo(xb,bridgeY(b,xb,front?foot:-2));clip.closePath();
 c.save();
 if(front){
  for(const [x,y,h] of bridgeWater(b))if(x+.25>=xa&&x<=xb)clip.rect(x,y,.3,h);
  // soft contact shadow where the bridge meets the bank
  c.fillStyle='rgba(24,30,20,.28)';
  for(const x of b.land)if(x+1>=xa&&x<=xb)c.fillRect(x,bridgeY(b,x+.5,foot)-.5,1.05,2.6);
 }
 c.clip(clip);
 c.translate(b.cx,b.cy);c.transform(1,b.k,0,1,0,0);c.scale(BRIDGE_SCALE,BRIDGE_SCALE);c.translate(-A.w/2,-A.deck);
 c.imageSmoothingEnabled=true;c.drawImage(img,0,0);
 c.restore();
 // ink line where the face disappears into the bank below the river
 if(front){c.save();c.clip(clip);c.fillStyle='rgba(52,36,30,.9)';for(const [x,y] of bridgeInk(b))if(x+.25>=xa&&x<=xb)c.fillRect(x,y-1.3,.3,1.3);c.restore()}
}
// Wood: a short boardwalk on the ground, planks laid along the way with
// staggered ends, runs from the road in between the end posts (stone: the
// walkway itself opens onto the road). It is ground, like the road it
// continues, so it has no outline of its own.
function drawLanding(c,b,side){
 const A=b.art,S=BRIDGE_SCALE,L=BRIDGE_LAND/S,d=DECK/S,y0=A.deck-d,y1=A.deck+d,n=5,ph=(y1-y0)/n;
 const x0=side<0?-L:A.w-8,x1=side<0?8:A.w+L;
 c.save();
 c.translate(b.cx,b.cy);c.transform(1,b.k,0,1,0,0);c.scale(S,S);c.translate(-A.w/2,-A.deck);
 for(let k=0;k<n;k++){
  const off=[0,3,1.5,4,.5][k],a=side<0?x0+off:x0,z=side<0?x1:x1-off,py=y0+k*ph;
  c.fillStyle='rgba(24,30,20,.2)';c.fillRect(side<0?a-1.2:a,py+1,z-a+1.2,ph);       // shadow at the board ends
  c.fillStyle=['#d99950','#cf8d48','#dca159','#d3914a','#d89a52'][k];c.fillRect(a,py,z-a,ph-.6);
  c.fillStyle='rgba(255,226,160,.6)';c.fillRect(a,py,z-a,1);                          // lit edge
  c.fillStyle='rgba(122,67,32,.75)';c.fillRect(a,py+ph-.9,z-a,.9);                    // seam
  c.fillRect(side<0?a:z-.9,py,.9,ph-.6);                                             // board end
  c.fillStyle='rgba(122,67,32,.4)';c.fillRect((a+z)/2+(k%2?3:-3),py+ph/2-.5,.9,.9);   // nail
 }
 c.restore();
}
function bridgeObjects(out,vx,vy,w,h){
 const g=root.KiGame,actors=g?.player?[g.player,...(g.enemies?.()||[])]:[];
 for(const b of BRIDGES){
  if(b.x1<vx-64||b.x0>vx+w+64||Math.abs(b.cy-(vy+h/2))>h/2+200)continue;
  const on=actors.filter(a=>{const r=bridgeAt(a.x,a.y);return r?.deck&&r.b===b});
  if(b.kind==='wood')for(const side of [-1,1]){const x=side<0?b.x0-BRIDGE_LAND/2:b.x1+BRIDGE_LAND/2;out.push({x,y:b.cy+b.k*(x-b.cx)-DECK-3,storyDraw:c=>drawLanding(c,b,side)})}
  for(let i=0;i<BRIDGE_SLICES;i++){
   const xa=b.x0+(b.x1-b.x0)*i/BRIDGE_SLICES,xb=b.x0+(b.x1-b.x0)*(i+1)/BRIDGE_SLICES,xm=(xa+xb)/2,ym=b.cy+b.k*(xm-b.cx);
   let back=ym-DECK-1,front=ym+DECK+1;
   for(const a of on)if(a.x>xa-28&&a.x<xb+28){back=Math.min(back,a.y-.02);front=Math.max(front,a.y+.02)}
   out.push({x:xm,y:back,storyDraw:c=>drawBridge(c,b,i,false)},{x:xm,y:front,storyDraw:c=>drawBridge(c,b,i,true)});
  }
 }
}
function objects(vx,vy,w,h,conversations){
 const out=[];
 for(const [cx,cy] of visibleChunks(vx,vy,w,h,64)){
  if(allValley(cx,cy))continue;
  const ch=chunks.get(key(cx,cy));if(!ch)continue;
  for(const o of ch.objects)out.push({x:o.x,y:o.y,storyDraw:c=>drawObject(c,o,conversations)});
  for(const f of ch.falls||[])out.push({x:f.x,y:f.y+FACE*2,storyDraw:c=>drawFall(c,f)});
 }
 bridgeObjects(out,vx,vy,w,h);
 return out;
}

// ------------------------------------------------------------ collision
function water(x,y){return !inValley(x,y)&&isWater(sample(x,y).biome)}
function solid(x,y){
 if(inValley(x,y))return false;
 if(water(x,y))return true;
 // Every object blocks with an ellipse that matches its visible base (trunk or
 // stone footprint), seen in 3/4 view, checked across neighbouring chunks too.
 const cx0=Math.floor(x/CHUNK),cy0=Math.floor(y/CHUNK);
 for(let cy=cy0-1;cy<=cy0+1;cy++)for(let cx=cx0-1;cx<=cx0+1;cx++){
  const ch=chunks.get(key(cx,cy));if(!ch)continue;
  for(const o of ch.objects){
   const r=footprint(o.kind)*o.scale;if(!r)continue;
   const dx=(x-o.x)/r,dy=(y-o.y+r*.12)/(r*.48);
   if(dx*dx+dy*dy<1)return true;
  }
 }
 return false;
}
function footprint(kind){
 if(SCN[kind])return SCN[kind].solid;
 return kind==='mesa'?22:kind==='rocks'?10:kind==='oak'?5.5:kind==='pine'?4.5:kind==='log'?7:0;
}

// ------------------------------------------------------------ world map image
let mapCanvas=null;
function mapImage(valley,vw,vh){
 if(mapCanvas)return mapCanvas;
 const MW=720,k=(W-X0)/MW,MH=Math.round((H-Y0)/k);
 mapCanvas=document.createElement('canvas');mapCanvas.width=MW;mapCanvas.height=MH;
 const g=mapCanvas.getContext('2d');
 const img=g.createImageData(MW,MH);
 for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){
  const b=BIOMES[sample(X0+(i+.5)*k,Y0+(j+.5)*k).biome].base,o=(j*MW+i)*4;
  img.data[o]=b[0];img.data[o+1]=b[1];img.data[o+2]=b[2];img.data[o+3]=255;
 }
 g.putImageData(img,0,0);
 if(valley)g.drawImage(valley,0,0,vw||valley.width,vh||valley.height,-X0/k,-Y0/k,VW/k,VH/k);
 return mapCanvas;
}

root.KiWorld={K,kame:KAME,plateauAt,plaza,addRoad,drawKind:(c,kind,x,y,scale=1,flip=false,conversations)=>drawScenery(c,{x,y,kind,scale,flip},conversations),sprite:kind=>SCN[kind]||null,scenery:()=>ready(sceneryArt)?{img:sceneryArt,sprites:SCN,px:SCN_PX}:null,windAt,climbBlocked,slopeFactor,heightAt,levelAt,reserve,places:PLACES,W,H,X0,Y0,VW,VH,CHUNK,sample,drawGround,objects,solid,water,region,music,mapImage,inValley,
 bridgeLift,bridges:()=>BRIDGES.map(({kind,x0,x1,cx,cy,k})=>({kind,x0,x1,cx,cy,k})),
 stats:()=>({chunks:chunks.size,queued:queue.length})};
})(typeof window!=='undefined'?window:globalThis);
