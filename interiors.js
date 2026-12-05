/* Walkable building interiors beyond the Cedar dojo hall (KiInteriors).
 *
 * Each room is a separate space kept in an unused patch of open sea in the far
 * north of the world map, like the dojo hall. index.html owns the one interior
 * registry (door walking, fade, camera, save/resume, minimap, render order);
 * this file only supplies the rooms:
 *
 *   KiInteriors.rooms[i] = {
 *     id, area,            area is the save key written to journey.location
 *     world,               'namek' for rooms entered from the Namek surface (Earth when absent)
 *     canEnter()           optional gate checked at the door (story, fights, cutscenes)
 *     name, region,        notice on entry / HUD region label
 *     rect:{x,y,w,h},      world rect of the room (the art covers it exactly)
 *     exit:{x,y},          inside, at the bottom doorway (walk down to leave)
 *     door()               outside door point {x,y} (the building's front step)
 *     solid(x,y)           walls and furniture, world coordinates
 *     draw(c)              backdrop: floor, walls and everything on the back wall
 *     objects()            free-standing furniture, depth sorted by feet y
 *     image()              the backdrop image (minimap)
 *   }
 *
 * Art: assets/interiors (scripts/build-interiors.py, window.KiInteriorArt).
 * Layout below is room-local world units; keep it in step with that script.
 */
(function(root){
'use strict';
const ART=root.KiInteriorArt||{},images={};
function image(src){
 if(!images[src]){const im=new Image();im.src=src+'?v=1';images[src]=im}
 const im=images[src];return im.complete&&im.naturalWidth?im:null;
}

// box: [x0,y0,x1,y1] room-local, solid inside
const hit=(boxes,x,y)=>boxes.some(([x0,y0,x1,y1])=>x>x0&&x<x1&&y>y0&&y<y1);

const LAYOUT={
 'kame-house':{
  name:'KAME HOUSE',region:'Kame House',at:[15000,-3900],w:400,h:280,
  exit:[200,258],
  walls:(x,y)=>x<8||x>392||y<84||y>272,
  boxes:[[0,0,63,145],[62,0,114,96],[122,0,186,99],[275,0,400,104],
   [108,211,212,234],[136,168,184,181],[289,175,351,190],[374,238,390,247]],
  props:[['coffee-table',160,180],['dining-table',320,188],['sofa',160,233],['palm-pot',382,246]],
  door(){const s=root.KiExplore?.sites?.().find(s=>s.id==='kame-house');return s?{x:s.x+9,y:s.y+4}:null}
 },
 'capsule-corp':{
  name:'CAPSULE CORP LAB',region:'Capsule Corp · Lab',at:[15600,-3900],w:440,h:320,
  exit:[220,298],
  // the round floor (a little inside its rim)
  walls:(x,y)=>((x-220)/196)**2+((y-212)/96)**2>1,
  boxes:[[158,0,282,133],[40,0,132,158],[308,0,400,158],
   [84,214,154,245],[288,214,356,245],[127,164,153,178],[286,166,314,178]],
  props:[['test-pod',140,176],['robot-arm',300,176],['bench-tools',118,244],['bench-monitor',322,244]],
  door(){const b=root.KiVillages?.building?.('west-city','capsule-corp');return b?{x:b.x-1,y:b.y+4}:null}
 },
 // Namek: Guru's house and the village huts (art 'namek-hut' shared by all three).
 // The rooms sit in open sea far from the Namek islands; doors open only on
 // foot, outside cutscenes, story fights and escorts (namekDoorsOpen).
 'guru-house':{
  name:'GRAND ELDER’S HOUSE',region:'Grand Elder’s House',at:[16200,-3900],w:440,h:320,world:'namek',
  exit:[220,298],
  walls:(x,y)=>((x-220)/196)**2+((y-216)/94)**2>1||
   (Math.abs(x-220)<96&&(y<152||((x-220)/96)**2+((y-152)/18)**2<1)),   // the elder's raised seat
  boxes:[[36,0,92,162],[348,0,404,162],[104,178,120,190],[320,178,336,190],[60,224,80,236],[106,254,154,266],[286,254,334,266]],
  props:[['ajisa-pot',112,188],['ajisa-pot',328,188],['water-jug',70,234],['stone-bench',130,264],['stone-bench',310,264]],
  open:()=>root.KiNamekElder?.potentialUnlocked?.(),
  door(){const h=root.KiNamekElder?.house;return h?{x:h.x,y:h.y+12}:null}
 }
};
const HUT={w:360,h:260,world:'namek',art:'namek-hut',exit:[180,238],
 walls:(x,y)=>((x-180)/156)**2+((y-176)/72)**2>1,
 boxes:[[54,160,74,172],[110,192,150,204],[292,188,308,200]],
 props:[['water-jug',64,170],['low-table',130,202],['ajisa-pot',300,198]]};
// the three domes of Moori's village (the middle one is the larger hall, its door left of centre)
[16700,17100,17500].forEach((x,i)=>{LAYOUT['namek-hut-'+(i+1)]={...HUT,name:'NAMEKIAN HOUSE',region:'Moori’s Village · House',at:[x,-3900],
 // after Frieza's raid the small huts are rubble until the Dragon Balls restore them
 open:()=>{const hut=root.KiNamekVillage?.houses?.[i],relay=root.KiNamekRelay;return !!hut&&(hut.hall||!(relay?.peace?.()&&!relay.restored?.()))},
 door(){const h=root.KiNamekVillage?.houses?.[i];return h?{x:h.x+(h.hall?-8:0),y:h.y+8}:null}}});
// Namek doors stay shut during cutscenes, fights, escorts and the elder's story.
function namekDoorsOpen(){
 const F=root.KiNamekFlight,S=root.KiNamekSurface,g=root.KiGame,p=g?.player;
 if(!F?.landed?.()||F.cutscene?.()||!S?.canFly?.()||S.save?.().stage!=='complete'||!p)return false;
 return !(g.enemies?.()||[]).some(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<220);
}

const rooms=Object.entries(LAYOUT).map(([id,L])=>{
 const art=ART[L.art||id]||{},[rx,ry]=L.at,rect={x:rx,y:ry,w:L.w,h:L.h};
 let door=null;
 const props=L.props.map(([name,x,y])=>({name,x:rx+x,y:ry+y}));
 return {
  id,area:id,name:L.name,region:L.region,rect,world:L.world,
  canEnter:L.world==='namek'?()=>namekDoorsOpen()&&!!L.open():undefined,
  exit:{x:rx+L.exit[0],y:ry+L.exit[1]},
  door(){return door||(door=L.door())},
  solid(x,y){const lx=x-rx,ly=y-ry;return L.walls(lx,ly)||hit(L.boxes,lx,ly)},
  image(){return art.room?image(art.room.src):null},
  draw(c){
   c.save();c.fillStyle=L.world==='namek'?'#1b3f3a':'#120e12';c.fillRect(rx-24,ry-18,L.w+48,L.h+36);
   const im=art.room&&image(art.room.src);
   if(im){c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,rx,ry,L.w,L.h)}
   c.restore();
  },
  objects(){
   const sheet=art.props&&image(art.props.src);if(!sheet)return [];
   return props.map(o=>{const s=art.props.sprites[o.name];return s?{x:o.x,y:o.y,interior:id,storyDraw:c=>{
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(sheet,s.sx,s.sy,s.sw,s.sh,o.x+s.ox,o.y+s.oy,s.w,s.h);c.restore();
   }}:null}).filter(Boolean);
  }
 };
});
// warm the images so the first door transition already has art
for(const r of rooms){r.image();r.objects()}
root.KiInteriors={rooms,layout:LAYOUT};
})(typeof window!=='undefined'?window:globalThis);
