/* The brothers' first inland route. All positions use Namek world coordinates. */
(function(root){
'use strict';
const {X,Y,at,pt,place,prop}=root.KiNamekGeo;
const landing=at(700,522);
// the radio stands beside the ship, so it keeps its offset from the landing site
const radio={x:landing.x,y:landing.y-22};
const hideout=at(1127,441);
const bunker=place({x:1100,y:431,rx:33,ry:15});
// Chart coordinates are also the walkable coast. Inlets and spits therefore
// appear in exactly the same place on the shore, the minimap and the atlas.
const westernCoast=[[839,607],[856,583],[882,577],[896,558],[921,553],[943,567],[963,573],
 [975,591],[997,592],[1014,608],[1020,630],[1003,649],[978,655],[961,676],[930,681],
 [908,669],[878,671],[858,655],[852,634]];
const shorelines=[
 [[545,522],[565,492],[594,488],[627,452],[660,454],[685,473],[718,451],[749,447],[763,461],[768,483],[791,495],[807,522],[827,535],[812,556],[787,556],[774,574],[781,593],[759,611],[730,618],[712,633],[677,628],[649,609],[616,613],[601,592],[571,582],[559,555],[544,543]],
 westernCoast,
 [[966,508],[982,476],[984,451],[1005,436],[1023,439],[1035,420],[1057,412],[1069,394],[1098,392],[1118,403],[1137,403],[1157,386],[1179,397],[1192,421],[1217,422],[1224,442],[1250,456],[1263,480],[1253,499],[1237,502],[1222,524],[1235,549],[1223,571],[1192,574],[1170,598],[1144,604],[1123,592],[1100,603],[1082,589],[1058,588],[1042,563],[1021,565],[1007,548],[984,560],[973,546],[995,526],[995,511],[985,504]],
 [[968,277],[994,248],[1018,248],[1035,218],[1072,213],[1106,228],[1142,207],[1179,228],[1190,257],[1211,278],[1194,300],[1201,319],[1183,338],[1154,342],[1139,357],[1099,352],[1066,345],[1038,354],[1010,338],[1004,316],[978,304]],
 [[1266,319],[1282,289],[1310,278],[1326,248],[1352,259],[1373,241],[1399,252],[1409,280],[1431,300],[1434,328],[1420,344],[1408,362],[1377,368],[1359,385],[1334,378],[1313,366],[1285,366],[1276,345]],
 [[1469,337],[1482,305],[1503,297],[1520,270],[1543,272],[1559,251],[1602,252],[1625,271],[1657,279],[1672,308],[1685,334],[1670,361],[1641,375],[1607,387],[1572,380],[1547,397],[1526,383],[1504,387],[1482,365]],
 [[1325,478],[1335,455],[1353,445],[1372,448],[1390,432],[1420,429],[1439,440],[1460,436],[1477,455],[1483,479],[1468,512],[1462,547],[1435,563],[1417,552],[1391,574],[1370,560],[1359,537],[1334,522]],
 [[1506,524],[1510,498],[1527,483],[1545,482],[1560,462],[1589,457],[1611,447],[1644,455],[1655,474],[1681,483],[1688,508],[1665,536],[1649,566],[1614,581],[1587,570],[1560,585],[1537,567],[1517,558]]
].map(points=>roundCorners(points.map(pt)));
function roundCorners(points){
 return points.flatMap(([x,y],i)=>{
  const [nextX,nextY]=points[(i+1)%points.length];
  return [[x+(nextX-x)*.18,y+(nextY-y)*.18],[nextX+(x-nextX)*.18,nextY+(y-nextY)*.18]];
 });
}
function trace(points){
 const path=new Path2D();
 path.moveTo(...points[0]);
 for(const point of points.slice(1))path.lineTo(...point);
 path.closePath();
 return path;
}
const shores=shorelines.map(trace);
const traceAt=points=>trace(points.map(pt));
const landPath=new Path2D();
for(const shore of shores)landPath.addPath(shore);
const relief=[
 {path:traceAt([[594,511],[632,475],[662,476],[687,490],[715,480],[735,487],[704,507],[665,519],[647,542],[620,538]]),color:'#397d70'},
 {path:traceAt([[657,579],[690,565],[727,568],[749,553],[767,559],[764,587],[721,608],[685,606]]),color:'#84b47c'},
 {path:traceAt([[864,606],[889,593],[914,587],[902,608],[878,628],[864,624]]),color:'#397d70'},
 {path:traceAt([[904,651],[933,635],[963,639],[983,631],[988,643],[955,659],[929,670]]),color:'#84b47c'},
 {path:traceAt([[986,451],[1022,445],[1047,417],[1064,419],[1076,398],[1098,394],[1115,409],[1072,431],[1061,459],[1032,472],[1003,466]]),color:'#397d70'},
 {path:traceAt([[1155,400],[1182,400],[1195,426],[1211,432],[1232,454],[1220,470],[1193,462],[1178,437],[1145,434]]),color:'#397d70'},
 {path:traceAt([[1027,519],[1063,511],[1099,524],[1124,514],[1175,529],[1205,517],[1224,540],[1174,565],[1147,574],[1121,562],[1080,561],[1047,540]]),color:'#85b781'}
];
const patrol=[
 {id:'namek-shore-scout-west',variant:'frieza-blue-fin',x:1030,y:504,patrolRoute:[[1012,517],[1045,528],[1071,503],[1030,504]]},
 {id:'namek-shore-scout-east',variant:'frieza-appule',x:1183,y:493,patrolRoute:[[1212,479],[1211,518],[1173,527],[1183,493]]},
 {id:'namek-shore-scout-south',variant:'frieza-green-horn',x:1090,y:546,patrolRoute:[[1072,525],[1090,537],[1120,551],[1090,546]]}
].map(scout=>({...place(scout),patrolRoute:scout.patrolRoute.map(pt)}));
// These patrols open after the briefing so the entire roster is encounterable
// without lengthening the story fight. Cleared enemies stay cleared on reload.
const reinforcementGroups=[
 {x:641,y:521,units:[['crimson-crest',614,519],['lavender-spike',661,496]]},
 {x:763,y:574,units:[['orange-cyclops',743,580],['gold-reptile',772,562]]},
 {x:1033,y:491,units:[['four-arm',1009,474],['pink-amphibian',1052,499]]},
 {x:1200,y:518,units:[['silver-scouter',1177,537],['tusked-heavy',1220,509]]}
].map(group=>({...place(group),units:group.units.map(([name,x,y])=>({
 id:'namek-reinforcement-'+name,variant:'frieza-'+name,...at(x,y)
}))}));
const enemiesById=new Set([...patrol,...reinforcementGroups.flatMap(group=>group.units)].map(enemy=>enemy.id));
const objectiveText={
 signal:'Answer Bulma’s signal',
 hideout:'Reach Bulma’s hideout',
 patrol:'Defeat the shoreline patrol',
 report:'Report to Bulma',
 complete:'Explore the Namek shore'
};
const visuals=()=>root.KiNamekVisuals;
const scenery=()=>root.KiNamekScenery;
const props=[
 ['tree',632,521,28],['tree',650,508,20],['rocks',759,484,21],
 ['tree',783,551,23],['shrubs',702,578,25],['rocks',746,592,19],['shrubs',921,580,18],
 ['tree',1006,463,26],['tree',1204,447,30],['rocks',1168,412,17],
 ['tree',1143,552,25],['shrubs',1199,527,22],['rocks',1044,524,19],['shrubs',1161,443,17],
 ['tree',1025,305,22],['tree',1035,322,16],['rocks',1163,320,18],['shrubs',1092,337,21],
 ['tree',1290,333,24],['tree',1318,305,20],['rocks',1409,315,18],
 ['tree',1409,352,25],['shrubs',1357,365,22],['rocks',1344,374,20]
].map(prop);
const trails=[
 [[1125,443],[1111,464],[1087,492],[1056,508],[1032,519]],
 [[1081,335],[1099,320],[1106,299],[1123,285]],
 [[1101,318],[1126,324],[1158,329]],
 [[1326,350],[1343,343],[1356,331],[1372,317]],
 [[680,532],[709,545],[739,551],[765,562]]
].map(path=>path.map(pt));
const g=()=>root.KiGame;
const village=()=>root.KiNamekVillage;
const elder=()=>root.KiNamekElder;
const relay=()=>root.KiNamekRelay;
const relayOpen=()=>village().completed()&&elder().potentialUnlocked();
const inland=()=>relayOpen()?relay():village().completed()?elder():village();
const refugeContact=at(1370,319);
const routeContact=()=>relayOpen()?refugeContact:hideout;
const inside=(x,y,s)=>((x-s.x)/s.rx)**2+((y-s.y)/s.ry)**2<1;
function insideCoast(x,y,points){
 let within=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[i], [bx,by]=points[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)within=!within;
 }
 return within;
}
const westernShoreline=shorelines[1];
const land=(x,y)=>shorelines.some(points=>insideCoast(x,y,points));
const close=(p,at,r)=>Math.hypot(p.x-at.x,p.y-at.y)<r;
let stage='signal',cleared=new Set(),lastLand=landing;
function target(){
 if(stage==='signal')return radio;
 if(stage==='hideout'||stage==='report')return hideout;
 if(stage==='patrol'){
  const scout=patrol.find(e=>!cleared.has(e.id));
  return g().enemies().find(e=>e.id===scout?.id)||scout;
 }
 return stage==='complete'?inland().target(routeContact()):null;
}
function nearby(){if(stage==='complete')return inland().nearby(routeContact());return ['signal','hideout','report'].includes(stage)&&close(g().player,target(),25)&&!g().player.fly}
const scenes={
 signal:[
  ['shore','Raditz','That armor pattern belongs to Frieza’s troops. Keep your Ki down until we know who’s listening.'],
  ['shore','Bulma','I’m across the channel. Follow the signal to my shelter and land out of sight.']
 ],
 hideout:[
  ['shelter','Bulma','Gohan and Krillin spotted Frieza’s soldiers heading toward a village. They’re after the Dragon Balls.'],
  ['scan','Frieza Force Scout','Two trails. One leads inland. Sweep the shelter before we report back.'],
  ['shelter','Goku','Raditz, stay with Bulma. I’ll stop them here.']
 ],
 report:[
  ['shelter','Raditz','Their orders match what Bulma heard. Frieza’s spreading his troops out to search more villages.'],
  ['shelter','Bulma','I’ve marked the village Gohan saw. We should hear what happened before we head inland.']
 ]
};
let scene=null;
function interact(){
 if(!nearby())return false;
 if(stage==='complete')return inland().interact(routeContact(),()=>{
  const game=g();
  for(const e of game.enemies())if(enemiesById.has(e.id))game.removeEnemy(e.id);
  game.clearCombatEffects();
 });
 const next={signal:'hideout',hideout:'patrol',report:'complete'}[stage];
 const beats=scenes[stage];
 function show(i){
  const [shot,speaker,line]=beats[i];
  const last=i===beats.length-1;
  const action=g().dialog(speaker,line,[{label:last?'Continue':'Next',primary:true,run:()=>{
   if(!last){show(i+1);return}
   scene=null;
   g().closeDialog();
   stage=next;
   g().save();
  }}]);
  scene={shot,speaker,action,started:performance.now()};
 }
 show(0);
 return true;
}
function cutscene(){return relay().cutscene()||elder().cutscene()||village().cutscene()||(scene?.action?.closest('dialog')?.open?'surface':null)}
function paint(c,w,h,shotId){
 if(shotId==='relay'){relay().paint(c,w,h,background);return}
 if(shotId==='elder'){elder().paint(c,w,h,background,hideout);return}
 if(shotId==='village'){village().paint(c,w,h,background,hideout);return}
 const {shot,speaker,started}=scene;
 const seconds=(performance.now()-started)/1000;
 const t=1-Math.exp(-seconds*2.8);
 const shore=shot==='shore',scan=shot==='scan';
 // the shore shot frames the cast beside the ship, not in front of its hull
 const centerX=shore?756:X(scan?1168:1110),centerY=Y(shore?511:scan?510:443);
 const zoom=scan?1.34+t*.18:1.32+t*.12;
 const focusX=centerX+(1-t)*(scan?18:-12);
 const focusY=centerY+4-t*4;
 const horizon=h*(w<h?.39:.52);
 c.save();
 c.translate(w/2,horizon);c.scale(zoom,zoom);c.translate(-focusX,-focusY);
 background(c,focusX-w/(2*zoom),focusY-horizon/zoom,w/zoom,h/zoom,false);
 const cast=[];
 function actor(id,x,y,dir,walk=false){
  cast.push({id,x,y,draw:()=>root.KiCast.draw(c,id,x,y,{dir,walk,t:seconds,talk:speaker===id[0].toUpperCase()+id.slice(1)})});
 }
 if(scan){
  const distance=Math.min(seconds*21,22);
  const dx=22-distance;
  // a loose wedge: each scout keeps his own lane so no two bodies cross
  for(const [i,x,y] of [[0,centerX-30+dx,centerY+3],[1,centerX+dx,centerY-4],[2,centerX+30+dx,centerY+7]]){
   cast.push({id:'scout-'+i,body:'scout',x,y,draw:()=>root.KiLibrarySprites.drawEnemy(c,{
    x,y,kind:'soldier',variant:patrol[i].variant,phase:i*.27,walking:distance<22,gait:distance*.30
   },'left',seconds)});
  }
  const sweep=-.65+Math.sin(seconds*2.1)*.33;
  c.save();c.translate(centerX-31+dx,centerY-22);c.rotate(sweep);
  const light=c.createLinearGradient(0,0,-85,0);
  light.addColorStop(0,'#adffc4a0');light.addColorStop(1,'#adffc400');
  c.fillStyle=light;c.beginPath();c.moveTo(0,0);c.lineTo(-85,20);c.lineTo(-85,-20);c.closePath();c.fill();
  c.restore();
 }else if(shore){
  cast.push({y:505,draw:()=>root.KiNamekFlight.drawShip(c,700,505,64)});
  // Goku's walk starts and ends clear of the hull box (ship x 700, 64 wide: right edge 732)
  cast.push({id:'hull',x:700,y:505,draw:()=>{}});
  actor('goku',752-8*(1-t),514,'right',t<.85);
  actor('raditz',778,512,'left');
 }else{
  cast.push({y:bunker.y,draw:()=>visuals().building(c,'hall',bunker.x,bunker.y,84)});
  actor('goku',centerX-1-6*(1-t),centerY+7,'right',t<.85);
  actor('bulma',centerX+26,centerY+4,'left');
  actor('raditz',centerX-33,centerY+9,'right');
 }
 for(const prop of props){
  const [src,x,y,size]=prop;
  cast.push({y,draw:()=>visuals().draw(c,src,x,y,size)});
 }
 visuals().stage(c,cast);
 c.restore();
 visuals().lens(c,w,h);
}
function flyMove(p,dx,dy){
 p.x=Math.max(X(522),Math.min(X(relayOpen()?1705:inland()===elder()?1456:1282),p.x+dx));
 p.y=Math.max(Y(190),Math.min(Y(685),p.y+dy));
}
function update(dt){
 const p=g().player;
 if(!p.fly){
  if(!solid(p.x,p.y))lastLand={x:p.x,y:p.y};
  else{
   Object.assign(p,lastLand,{vx:0,vy:0});
   g().notice('OUT OF KI · BACK TO SHORE');
  }
 }
 if(stage==='patrol')spawnPatrol(patrol,142);
 if(stage==='complete'&&village().active()){village().update(dt);return}
 if(stage==='complete'&&village().completed())inland().update(dt);
 if(stage==='complete'&&relay().peace()){
  for(const enemy of g().enemies())if(enemiesById.has(enemy.id))g().removeEnemy(enemy.id);
  return;
 }
 if(stage==='complete'&&!p.fly){
  const atHideout=close(p,hideout,hideoutSafeRadius);
  if(!atHideout)for(const group of reinforcementGroups)if(close(p,group,46))spawnPatrol(group.units,66);
  keepPatrolsAway(dt,atHideout);
 }
}
// Optional patrols stay on their own ground: they never follow the hero into the
// hideout, wander far from their home, or pile onto the partner they patrol with.
const hideoutSafeRadius=90,patrolLeash=150*root.KiNamekGeo.S;
function keepPatrolsAway(dt,atHideout){
 const live=g().enemies().filter(e=>e.id?.startsWith('namek-reinforcement-')&&e.hp>0);
 for(const e of live){
  const away=Math.hypot(e.x-e.homeX,e.y-e.homeY)>patrolLeash||atHideout||close(e,hideout,hideoutSafeRadius*.6);
  if(e.engaged&&away){e.engaged=false;e.returning=true;e.attack=null}
 }
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
  const a=live[i],b=live[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(d>=26)continue;
  const nx=d>.5?dx/d:1,ny=d>.5?dy/d:0,push=(26-d)*Math.min(1,dt*6)/2;
  for(const [e,k] of [[a,-1],[b,1]]){
   const x=e.x+nx*push*k,y=e.y+ny*push*k;
   if(!solid(x,y)){e.x=x;e.y=y}
  }
 }
}
function spawnPatrol(units,radius){
 const game=g();
 for(const scout of units){
  if(cleared.has(scout.id)||game.enemies().some(enemy=>enemy.id===scout.id))continue;
  game.spawnEnemy({...scout,kind:'soldier',name:'Frieza Force Fighter',level:8,radius,powerScale:.75,
   attackReach:29,attackWindup:.46,attackLunge:58,attackRecovery:.34,commitWindup:true,roaming:!scout.patrolRoute});
 }
}
function onDefeat(e){
 if(village().defeat(e)||elder().defeat(e)||relay().defeat(e))return true;
 if(!enemiesById.has(e.id))return false;
 cleared.add(e.id);
 if(stage==='patrol'&&patrol.every(scout=>cleared.has(scout.id))){
  stage='report';
  g().notice('PATROL CLEARED · REPORT TO BULMA');
 }
 g().save();
 return true;
}
function retry(){
 if(village().retry()||elder().retry()||relay().retry())return true;
 const game=g();
 const live=game.enemies().filter(enemy=>enemiesById.has(enemy.id));
 if(stage!=='patrol'&&!live.length)return false;
 for(const enemy of live)game.removeEnemy(enemy.id);
 game.clearCombatEffects();
 const p=game.player;
 Object.assign(p,hideout,{vx:0,vy:0,fly:false,hp:p.max,ki:p.mki,hurt:0,inv:1});
 game.notice('BULMA PATCHED YOU UP · TRY AGAIN');
 game.save();
 return true;
}
function solid(x,y){return !land(x,y)||!!scenery()?.blocked(x,y)||inside(x,y,bunker)||inside(x,y,{...elder().house,rx:29,ry:10})||inside(x,y,{...relay().relay,rx:23,ry:9})||(relay().basinOpen()&&inside(x,y,relay().pod))||village().houses.some(hut=>inside(x,y,{...hut,rx:14,ry:7}))}
function load(data){
 // older saves hold Dende's escort position in the pre-scale units
 const legacy=data&&data.coords!==root.KiNamekGeo.COORDS&&data.village?.dende;
 village().load(legacy?{...data.village,dende:root.KiNamekGeo.migrate(data.village.dende)}:data?.village);
 elder().load(data?.elder);
 relay().load(data?.relay);
 scene=null;
 stage=Object.hasOwn(objectiveText,data?.stage)?data.stage:'signal';
 const ids=Array.isArray(data?.cleared)?data.cleared:[];
 cleared=new Set(ids.filter(id=>enemiesById.has(id)));
 if(stage==='patrol'&&patrol.every(scout=>cleared.has(scout.id)))stage='report';
 lastLand=landing;
}
function ellipse(c,s,color,extra=0){
 c.fillStyle=color;c.beginPath();c.ellipse(s.x,s.y,s.rx+extra,s.ry+extra,0,0,Math.PI*2);c.fill();
}
function terrain(c,clock){
 c.save();
 c.lineJoin='round';
 c.strokeStyle='#235675';c.lineWidth=24;c.stroke(landPath);
 c.strokeStyle='#369da2';c.lineWidth=19;c.stroke(landPath);
 c.strokeStyle='#68bdae';c.lineWidth=9;c.stroke(landPath);
 if(clock!==undefined)visuals().shoreline(c,landPath,clock);
 const grass=c.createLinearGradient(0,Y(220),0,Y(620));
 grass.addColorStop(0,'#83baa7');grass.addColorStop(.42,'#609a94');grass.addColorStop(1,'#528e93');
 c.fillStyle=grass;c.fill(landPath);
 c.save();c.clip(landPath);
 c.save();
 if(clock!==undefined)c.globalAlpha=.65;
 for(const patch of relief){c.fillStyle=patch.color;c.fill(patch.path)}
 c.restore();
 c.strokeStyle='#d1cc9d';c.lineWidth=7;c.stroke(landPath);
 c.strokeStyle='#ecda9f85';c.lineWidth=2;c.stroke(landPath);
 if(clock!==undefined)for(const path of trails)visuals().trail(c,path);

 c.restore();
 c.restore();
}
function background(c,x,y,w,h,showTarget=true){
 const fx=visuals(),t=fx.clock();
 if(scenery()){
  scenery().ground(c,x,y,w,h);
  // cutscenes sort their own cast: only scenery standing behind them is drawn here
  if(!showTarget)scenery().backdrop(c,x,y,w,h);
 }else{
  fx.water(c,x,y,w,h,t);
  terrain(c,t);
  fx.floorDetail(c,x,y,w,h,landPath);
 }
 const at=showTarget?target():null;
 if(at)fx.beacon(c,at,t);
}
// Continental chart. The wider coasts give the playable region geographic
// context, while the shore detail layer carries the actual surface geometry.
const chart={left:X(210),top:Y(55),width:1530*root.KiNamekGeo.S,height:940*root.KiNamekGeo.S};
const distantLand=[
 [[40,-650],[693,-650],[730,-170],[694,-38],[699,55],[711,111],[660,147],[620,145],[610,184],[558,210],[531,195],[493,213],[469,253],[425,266],[408,299],[365,320],[320,302],[285,344],[210,349],[40,438]],
 [[761,-650],[1508,-650],[1498,-214],[1447,-70],[1437,55],[1433,115],[1382,157],[1349,143],[1292,178],[1259,212],[1202,186],[1175,180],[1143,174],[1086,177],[1046,185],[1009,193],[991,216],[947,240],[925,197],[873,203],[846,165],[800,150],[778,55],[810,-190]],
 [[1900,71],[1780,182],[1762,228],[1734,264],[1738,297],[1722,327],[1741,360],[1725,399],[1748,429],[1724,474],[1735,517],[1723,549],[1741,579],[1749,620],[1782,629],[1900,692]],
 [[40,710],[210,653],[298,630],[336,662],[383,659],[426,710],[479,713],[529,741],[574,735],[615,771],[592,792],[615,814],[678,804],[715,838],[750,850],[779,893],[749,918],[763,995],[803,1122],[772,1260],[778,1650],[40,1650]],
 [[1840,1650],[899,1650],[933,1307],[910,1162],[905,995],[904,946],[943,913],[933,887],[964,854],[1012,851],[1038,816],[1083,797],[1113,817],[1156,797],[1164,755],[1220,723],[1253,738],[1289,707],[1348,721],[1370,689],[1402,706],[1437,677],[1479,696],[1515,680],[1561,726],[1595,713],[1670,741],[1840,781]],
 [[537,571],[513,587],[488,581],[474,557],[500,542],[532,548]],
 [[853,715],[884,698],[925,710],[939,736],[902,753],[877,742],[859,748]],
 [[774,341],[794,330],[812,341],[819,365],[802,380],[776,372]]
].map(points=>trace(roundCorners(points.map(pt))));
const sites=[
 {name:'Landing Shore',...landing},{name:'Moori’s Village',...at(1108,295)},
 {name:'Bulma’s Hideout',x:bunker.x,y:bunker.y},{name:'Grand Elder’s Refuge',...elder().house},
 {name:'Frieza Force Relay',...relay().relay},
 {name:'Southern Basin',...relay().basin},
 {name:'Needle Ridge',...relay().ridge},{name:'Western Shoal',...relay().westernShoal}
];
function worldMap(c,view){
 const {width,height}=c.canvas;
 const p=g().player;
 const {left,top,width:chartWidth,height:chartHeight}=chart;
 const fit=Math.min(width/chartWidth,height/chartHeight);
 const scale=fit*view.zoom;
 const windowX=Math.min(chartWidth,width/scale);
 const windowY=Math.min(chartHeight,height/scale);
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 view.x=clamp(view.x,left+windowX/2,left+chartWidth-windowX/2);
 view.y=clamp(view.y,top+windowY/2,top+chartHeight-windowY/2);
 view.scale=scale;
 const screen=(x,y)=>[(x-view.x)*scale+width/2,(y-view.y)*scale+height/2];
 const [ox,oy]=screen(left,top);
 c.fillStyle='#173943';c.fillRect(0,0,width,height);
 c.save();
 c.translate(ox,oy);c.scale(scale,scale);c.translate(-left,-top);
 const visibleLeft=view.x-width/(2*scale),visibleTop=view.y-height/(2*scale);
 const visibleWidth=width/scale,visibleHeight=height/scale;
 const ocean=c.createLinearGradient(left,top,left+chartWidth,top+chartHeight);
 ocean.addColorStop(0,'#387887');ocean.addColorStop(1,'#24586b');
 c.fillStyle=ocean;c.fillRect(visibleLeft,visibleTop,visibleWidth,visibleHeight);
 c.strokeStyle='#bed7c914';c.lineWidth=1.5;
 for(let x=Math.ceil(visibleLeft/120)*120;x<visibleLeft+visibleWidth;x+=120){
  c.beginPath();c.moveTo(x,visibleTop);c.lineTo(x,visibleTop+visibleHeight);c.stroke();
 }
 for(let y=Math.ceil(visibleTop/120)*120;y<visibleTop+visibleHeight;y+=120){
  c.beginPath();c.moveTo(visibleLeft,y);c.lineTo(visibleLeft+visibleWidth,y);c.stroke();
 }
 c.lineJoin='round';
 for(const coast of distantLand){
  c.strokeStyle='#4a9291';c.lineWidth=14;c.stroke(coast);
  c.fillStyle='#4a7464';c.fill(coast);
  c.strokeStyle='#74977a';c.lineWidth=2.5;c.stroke(coast);
  c.save();c.clip(coast);c.translate(-16,13);
  c.strokeStyle='#8ca37b24';c.lineWidth=24;c.stroke(coast);
  c.restore();
 }
 terrain(c);
 c.restore();
 const unit=Math.min(2,width/(c.canvas.clientWidth||width));
 function caption(text,sx,sy){
  c.font='700 '+11*unit+'px system-ui';c.textAlign='center';
  if(sx-c.measureText(text).width/2<4||sx+c.measureText(text).width/2>width-4||sy<15||sy>height-7)return;
  c.strokeStyle='#112836';c.lineWidth=3*unit;c.lineJoin='round';
  c.strokeText(text,sx,sy);c.fillStyle='#fff4d4';c.fillText(text,sx,sy);
 }
 c.save();
 for(const site of mapSites()){
  const [sx,sy]=screen(site.x,site.y);
  c.fillStyle='#ede5cf';c.fillRect(sx-2*unit,sy-2*unit,4*unit,4*unit);
  caption(site.name,sx,sy+16*unit);
 }
 const [px,py]=screen(p.x,p.y),at=target();
 if(at){
  const [tx,ty]=screen(at.x,at.y);
  c.save();c.translate(tx,ty);c.rotate(Math.PI/4);
  c.fillStyle='#ffcc65';c.strokeStyle='#46301d';c.lineWidth=1.5*unit;
  c.fillRect(-3.5*unit,-3.5*unit,7*unit,7*unit);c.strokeRect(-3.5*unit,-3.5*unit,7*unit,7*unit);
  c.restore();
 }
 ellipse(c,{x:px,y:py,rx:4*unit,ry:4*unit},'#183b43');
 ellipse(c,{x:px,y:py,rx:2.7*unit,ry:2.7*unit},'#ffffff');
 caption('PLANET NAMEK',width/2,20*unit);
 c.restore();
}
function map(c,view){
 if(view){worldMap(c,view);return}
 const {width,height}=c.canvas;
 const mapWidth=(relayOpen()?1210:980)*root.KiNamekGeo.S,mapHeight=515*root.KiNamekGeo.S;
 const scale=Math.min(width/mapWidth,height/mapHeight);
 c.fillStyle='#245e71';c.fillRect(0,0,width,height);
 c.save();c.translate((width-mapWidth*scale)/2,(height-mapHeight*scale)/2);c.scale(scale,scale);c.translate(-X(500),-Y(183));
 terrain(c);
 const p=g().player,at=target();
 c.fillStyle='#e1e5cc';c.fillRect(bunker.x-16,bunker.y-9,32,18);
 c.fillRect(elder().house.x-14,elder().house.y-7,28,14);
 if(relayOpen())c.fillRect(relay().relay.x-12,relay().relay.y-6,24,12);
 if(relay().basinOpen()){
  const {x,y}=relay().pod;
  c.fillRect(x-6,y-4,12,8);
 }
 for(const hut of village().houses)c.fillRect(hut.x-9,hut.y-5,18,10);
 if(at){
  c.save();c.translate(at.x,at.y);c.rotate(Math.PI/4);
  c.fillStyle='#ffd26a';c.fillRect(-2.5/scale,-2.5/scale,5/scale,5/scale);
  c.restore();
 }
 ellipse(c,{x:p.x,y:p.y,rx:2/scale,ry:2/scale},'#ffffff');
 c.restore();
}
// Minimap layer in world coordinates: static, so the caller caches it.
const mapBounds={x:chart.left,y:chart.top,w:chart.width,h:chart.height};
function minimapLayer(c){
 c.fillStyle='#2f7487';c.fillRect(chart.left-400,chart.top-400,chart.width+800,chart.height+800);
 c.lineJoin='round';
 for(const coast of distantLand){
  c.fillStyle='#4f7d69';c.fill(coast);
  c.strokeStyle='#7fa585';c.lineWidth=3;c.stroke(coast);
 }
 terrain(c);
 const roof=(x,y,w,h,color='#efd6a5')=>{
  c.fillStyle=color;c.strokeStyle='#34221e';c.lineWidth=2.5;
  c.beginPath();c.roundRect?c.roundRect(x-w/2,y-h/2,w,h,h/2.4):c.rect(x-w/2,y-h/2,w,h);c.fill();c.stroke();
 };
 roof(bunker.x,bunker.y,34,18,'#acced0');
 roof(elder().house.x,elder().house.y,30,15);
 if(relayOpen())roof(relay().relay.x,relay().relay.y,26,13,'#d9a0e0');
 if(relay().basinOpen())roof(relay().pod.x,relay().pod.y,13,9,'#e1e5cc');
 for(const hut of village().houses)roof(hut.x,hut.y,19,11);
}
const mapKey=()=>[relayOpen(),relay().basinOpen()].join();
function mapSites(){
 return sites.filter(site=>!(site.name==='Frieza Force Relay'&&!relayOpen())&&!(site.name==='Southern Basin'&&!relay().basinOpen())&&!(site.name==='Needle Ridge'&&!relay().ridgeOpen())&&!(site.name==='Western Shoal'&&!relay().westernOpen()));
}
// Optional Frieza Force patrols roaming the shore after the briefing.
function sideTargets(){
 if(stage!=='complete'||village().active()||relay().peace())return [];
 return reinforcementGroups.filter(group=>group.units.some(unit=>!cleared.has(unit.id)))
  .map(group=>({x:group.x,y:group.y,id:'namek-patrols',label:'Frieza patrol'}));
}
function actors(drawShip){
 const p=g().player;
 return [
  ...(scenery()&&p?scenery().props({x:p.x-190,y:p.y-270,w:380,h:480}):[]),
  ...village().actors(),
  ...(stage==='complete'&&village().completed()?elder().actors(hideout):[]),
  ...(stage==='complete'&&relayOpen()?relay().actors(refugeContact):[]),
  ...props.map(([src,x,y,size])=>({y,storyDraw:c=>visuals().draw(c,src,x,y,size)})),
  {y:501,storyDraw:c=>{if(!relay().departed())drawShip(c,700,505,64)}},
  {y:bunker.y,storyDraw:c=>visuals().building(c,'hall',bunker.x,bunker.y,84)},
  {y:hideout.y,storyDraw:c=>root.KiCast?.draw(c,'bulma',hideout.x+24,hideout.y-2,{dir:'left'})},
  stage==='signal'||stage==='hideout'
   ?{y:525,storyDraw:c=>root.KiCast?.draw(c,'raditz',725,525,{dir:'right'})}
   :{y:hideout.y+15,storyDraw:c=>{if(!relayOpen())root.KiCast?.draw(c,'raditz',hideout.x-47,hideout.y+15,{dir:'right'})}}
 ];
}
function journal(){
 if(stage==='complete')return inland().journal();
 const order=['signal','hideout','patrol','report'];
 return {title:'Frieza’s Shadow',steps:order.map((step,i)=>({
  label:objectiveText[step],state:stage===step?'current':stage==='complete'||i<order.indexOf(stage)?'done':'pending'
 }))};
}
scenery()?.setup({shorelines,landPath,legacy:[
 ...props.map(([kind,x,y,size])=>({kind,x,y,size})),
 ...(relay().scenery?.()||[])
]});
root.KiNamekSurface={water:(x,y)=>!land(x,y),overlay:(c,x,y,w,h)=>scenery()?.overlay(c,x,y,w,h),target,nearby,interact,flyMove,update,onDefeat,retry,solid,load,background,map,actors,journal,cutscene,paint,
 mapBounds,mapSpan:900,minimapLayer,mapKey,mapSites,sideTargets,
 drawFlightWake:(c,p)=>visuals().flightWake(c,p,!land(p.x,p.y)),lastLand:()=>lastLand,objective:()=>stage==='complete'?(inland().objective()||objectiveText[stage]):objectiveText[stage],
 resume:()=>inland().resume(),canFly:()=>inland().canFly(),
 region:(x,y)=>relay().westernOpen()&&insideCoast(x,y,westernShoreline)?'Western Shoal':y>Y(444)&&x>X(1497)?'Needle Ridge':y>Y(422)&&x>X(1318)&&x<X(1491)?'Southern Basin':x>X(1458)?'Frieza Force Relay':x>X(1255)?'Grand Elder’s Refuge':y<Y(372)?'Moori’s Village':x>X(980)?'Bulma’s Hideout':'Planet Namek · Shore',
 save:()=>({stage,coords:root.KiNamekGeo.COORDS,cleared:[...cleared],village:village().save(),elder:elder().save(),relay:relay().save()})};
})(window);
