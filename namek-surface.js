/* The brothers' first inland route. All positions use Namek world coordinates. */
(function(root){
'use strict';
const landing={x:700,y:522};
const radio={x:700,y:500};
const hideout={x:1127,y:441};
const bunker={x:1100,y:431,rx:33,ry:15};
// Chart coordinates are also the walkable coast. Inlets and spits therefore
// appear in exactly the same place on the shore, the minimap and the atlas.
const shorelines=[
 [[567,522],[584,498],[609,494],[637,465],[666,467],[687,482],[719,464],[752,461],[767,472],[773,490],[797,500],[815,522],[836,533],[820,551],[793,551],[779,566],[787,582],[763,597],[732,603],[713,616],[680,612],[656,596],[628,599],[615,581],[589,573],[579,550],[566,540]],
 [[864,572],[889,559],[908,561],[925,549],[946,556],[956,570],[970,579],[950,589],[935,591],[924,605],[898,609],[875,596]],
 [[950,501],[968,475],[971,450],[995,434],[1016,437],[1030,416],[1055,408],[1069,389],[1099,386],[1119,398],[1139,398],[1160,380],[1182,392],[1196,417],[1222,419],[1229,440],[1256,455],[1269,478],[1259,494],[1242,496],[1227,514],[1240,535],[1228,553],[1196,555],[1173,575],[1146,580],[1125,570],[1101,579],[1082,568],[1056,567],[1038,546],[1014,548],[997,534],[971,544],[958,532],[983,516],[984,504],[972,498]]
 ,[[986,280],[1009,257],[1030,257],[1044,233],[1077,229],[1106,241],[1140,224],[1176,241],[1191,264],[1214,281],[1196,301],[1202,321],[1180,342],[1152,346],[1138,362],[1100,357],[1071,349],[1047,359],[1023,342],[1017,318],[995,305]]
,[[1262,322],[1279,297],[1308,288],[1324,264],[1351,273],[1373,258],[1401,267],[1411,290],[1435,306],[1438,329],[1423,345],[1410,364],[1377,371],[1359,389],[1333,381],[1311,368],[1282,368],[1272,346]]
,[[1463,337],[1477,311],[1499,304],[1517,282],[1542,284],[1559,267],[1594,268],[1613,283],[1639,290],[1651,313],[1662,334],[1650,361],[1626,374],[1598,386],[1570,379],[1546,396],[1524,382],[1500,386],[1477,365]],
 [[1324,478],[1334,452],[1354,441],[1375,444],[1391,426],[1422,423],[1443,435],[1465,431],[1484,452],[1490,479],[1474,503],[1467,528],[1438,540],[1419,532],[1392,548],[1369,538],[1354,521],[1331,510]],
 [[1499,518],[1504,498],[1523,482],[1544,481],[1558,460],[1582,455],[1600,444],[1627,452],[1636,472],[1657,482],[1663,506],[1644,527],[1631,549],[1602,560],[1580,552],[1558,563],[1535,550],[1512,543]]
].map(roundCorners);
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
const landPath=new Path2D();
for(const shore of shores)landPath.addPath(shore);
const relief=[
 {path:trace([[594,511],[632,475],[662,476],[687,490],[715,480],[735,487],[704,507],[665,519],[647,542],[620,538]]),color:'#397d70'},
 {path:trace([[657,579],[690,565],[727,568],[749,553],[767,559],[764,587],[721,608],[685,606]]),color:'#84b47c'},
 {path:trace([[986,451],[1022,445],[1047,417],[1064,419],[1076,398],[1098,394],[1115,409],[1072,431],[1061,459],[1032,472],[1003,466]]),color:'#397d70'},
 {path:trace([[1155,400],[1182,400],[1195,426],[1211,432],[1232,454],[1220,470],[1193,462],[1178,437],[1145,434]]),color:'#397d70'},
 {path:trace([[1027,519],[1063,511],[1099,524],[1124,514],[1175,529],[1205,517],[1224,540],[1174,565],[1147,574],[1121,562],[1080,561],[1047,540]]),color:'#85b781'}
];
const patrol=[
 {id:'namek-shore-scout-west',variant:'frieza-blue-fin',x:1030,y:504,patrolRoute:[[1012,517],[1045,528],[1071,503],[1030,504]]},
 {id:'namek-shore-scout-east',variant:'frieza-appule',x:1183,y:493,patrolRoute:[[1212,479],[1211,518],[1173,527],[1183,493]]},
 {id:'namek-shore-scout-south',variant:'frieza-green-horn',x:1090,y:546,patrolRoute:[[1072,525],[1090,537],[1120,551],[1090,546]]}
];
// These patrols open after the briefing so the entire roster is encounterable
// without lengthening the story fight. Cleared enemies stay cleared on reload.
const reinforcementGroups=[
 {x:641,y:521,units:[['crimson-crest',614,519],['lavender-spike',661,496]]},
 {x:763,y:574,units:[['orange-cyclops',743,580],['gold-reptile',772,562]]},
 {x:1033,y:491,units:[['four-arm',1009,474],['pink-amphibian',1052,499]]},
 {x:1200,y:518,units:[['silver-scouter',1177,537],['tusked-heavy',1220,509]]}
].map(group=>({...group,units:group.units.map(([name,x,y])=>({
 id:'namek-reinforcement-'+name,variant:'frieza-'+name,x,y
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
];
const trails=[
 [[1125,443],[1111,464],[1087,492],[1056,508],[1032,519]],
 [[1081,335],[1099,320],[1106,299],[1123,285]],
 [[1101,318],[1126,324],[1158,329]],
 [[1326,350],[1343,343],[1356,331],[1372,317]],
 [[680,532],[709,545],[739,551],[765,562]]
];
const g=()=>root.KiGame;
const village=()=>root.KiNamekVillage;
const elder=()=>root.KiNamekElder;
const relay=()=>root.KiNamekRelay;
const relayOpen=()=>village().completed()&&elder().potentialUnlocked();
const inland=()=>relayOpen()?relay():village().completed()?elder():village();
const refugeContact={x:1370,y:319};
const routeContact=()=>relayOpen()?refugeContact:hideout;
const inside=(x,y,s)=>((x-s.x)/s.rx)**2+((y-s.y)/s.ry)**2<1;
function land(x,y){
 return shorelines.some(points=>{
  let within=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [ax,ay]=points[i], [bx,by]=points[j];
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)within=!within;
  }
  return within;
 });
}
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
 const centerX=shore?704:scan?1168:1110,centerY=shore?511:scan?510:443;
 const zoom=scan?1.34+t*.18:1.32+t*.12;
 const focusX=centerX+(1-t)*(scan?18:-12);
 const focusY=centerY+4-t*4;
 const horizon=h*(w<h?.39:.52);
 c.save();
 c.translate(w/2,horizon);c.scale(zoom,zoom);c.translate(-focusX,-focusY);
 background(c,focusX-w/(2*zoom),focusY-horizon/zoom,w/zoom,h/zoom,false);
 const cast=[];
 function actor(id,x,y,dir,walk=false){
  cast.push({y,draw:()=>root.KiCast.draw(c,id,x,y,{dir,walk,t:seconds,talk:speaker===id[0].toUpperCase()+id.slice(1)})});
 }
 if(scan){
  const distance=Math.min(seconds*21,22);
  const dx=22-distance;
  for(const [i,x,y] of [[0,1147+dx,513],[1,1177+dx,500],[2,1185+dx,526]]){
   cast.push({y,draw:()=>root.KiLibrarySprites.drawEnemy(c,{
    x,y,kind:'soldier',variant:patrol[i].variant,phase:i*.27,walking:distance<22,gait:distance*.30
   },'left',seconds)});
  }
  const sweep=-.65+Math.sin(seconds*2.1)*.33;
  c.save();c.translate(1146+dx,488);c.rotate(sweep);
  const light=c.createLinearGradient(0,0,-85,0);
  light.addColorStop(0,'#adffc4a0');light.addColorStop(1,'#adffc400');
  c.fillStyle=light;c.beginPath();c.moveTo(0,0);c.lineTo(-85,20);c.lineTo(-85,-20);c.closePath();c.fill();
  c.restore();
 }else if(shore){
  cast.push({y:505,draw:()=>root.KiNamekFlight.drawShip(c,700,505,64)});
  actor('goku',692-9*(1-t),530,'right',t<.85);
  actor('raditz',721,528,'left');
 }else{
  cast.push({y:bunker.y,draw:()=>visuals().building(c,'hall',bunker.x,bunker.y,84)});
  actor('goku',1108-10*(1-t),452,'right',t<.85);
  actor('bulma',1132,447,'left');
  actor('raditz',1083,459,'right');
 }
 for(const prop of props){
  const [src,x,y,size]=prop;
  cast.push({y,draw:()=>visuals().draw(c,src,x,y,size)});
 }
 for(const entry of cast.sort((a,b)=>a.y-b.y))entry.draw();
 c.restore();
 visuals().lens(c,w,h);
}
function flyMove(p,dx,dy){
 p.x=Math.max(539,Math.min(relayOpen()?1670:inland()===elder()?1456:1282,p.x+dx));
 p.y=Math.max(209,Math.min(646,p.y+dy));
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
 if(stage==='complete'&&!p.fly){
  for(const group of reinforcementGroups)if(close(p,group,46))spawnPatrol(group.units,66);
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
 village().load(data?.village);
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
 const grass=c.createLinearGradient(0,220,0,620);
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
const chart={left:210,top:55,width:1460,height:940};
const distantLand=[
 [[40,-650],[693,-650],[730,-170],[694,-38],[699,55],[711,111],[660,147],[620,145],[610,184],[558,210],[531,195],[493,213],[469,253],[425,266],[408,299],[365,320],[320,302],[285,344],[210,349],[40,438]],
 [[761,-650],[1508,-650],[1498,-214],[1447,-70],[1437,55],[1433,115],[1382,157],[1349,143],[1292,178],[1259,235],[1202,217],[1175,244],[1194,280],[1143,303],[1086,279],[1046,304],[1009,292],[991,253],[947,240],[925,197],[873,203],[846,165],[800,150],[778,55],[810,-190]],
 [[1840,71],[1670,193],[1630,228],[1605,272],[1559,283],[1533,327],[1482,319],[1461,347],[1425,358],[1431,396],[1471,414],[1437,440],[1451,479],[1496,504],[1502,553],[1541,581],[1586,567],[1612,611],[1670,611],[1840,692]],
 [[40,710],[210,653],[298,630],[336,662],[383,659],[426,710],[479,713],[529,741],[574,735],[615,771],[592,792],[615,814],[678,804],[715,838],[750,850],[779,893],[749,918],[763,995],[803,1122],[772,1260],[778,1650],[40,1650]],
 [[1840,1650],[899,1650],[933,1307],[910,1162],[905,995],[904,946],[943,913],[933,887],[964,854],[1012,851],[1038,816],[1083,797],[1113,817],[1156,797],[1164,755],[1220,723],[1253,738],[1289,707],[1348,721],[1370,689],[1402,706],[1437,677],[1479,696],[1515,680],[1561,726],[1595,713],[1670,741],[1840,781]],
 [[537,571],[513,587],[488,581],[474,557],[500,542],[532,548]],
 [[853,715],[884,698],[925,710],[939,736],[902,753],[877,742],[859,748]],
 [[1334,531],[1351,513],[1370,516],[1382,545],[1366,571],[1337,564]],
 [[774,341],[794,330],[812,341],[819,365],[802,380],[776,372]]
].map(points=>trace(roundCorners(points)));
const sites=[
 {name:'Landing Shore',x:700,y:522},{name:'Moori’s Village',x:1108,y:295},
 {name:'Bulma’s Hideout',x:bunker.x,y:bunker.y},{name:'Grand Elder’s Refuge',...elder().house},
 {name:'Frieza Force Relay',...relay().relay},
 {name:'Southern Basin',...relay().basin},
 {name:'Needle Ridge',...relay().ridge}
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
 for(const site of sites){
  if(site.name==='Frieza Force Relay'&&!relayOpen())continue;
  if(site.name==='Southern Basin'&&!relay().basinOpen())continue;
  if(site.name==='Needle Ridge'&&!relay().ridgeOpen())continue;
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
 const mapWidth=relayOpen()?1170:960;
 const scale=Math.min(width/mapWidth,height/455);
 c.fillStyle='#245e71';c.fillRect(0,0,width,height);
 c.save();c.translate((width-mapWidth*scale)/2,(height-455*scale)/2);c.scale(scale,scale);c.translate(-510,-204);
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
 return sites.filter(site=>!(site.name==='Frieza Force Relay'&&!relayOpen())&&!(site.name==='Southern Basin'&&!relay().basinOpen())&&!(site.name==='Needle Ridge'&&!relay().ridgeOpen()));
}
// Optional Frieza Force patrols roaming the shore after the briefing.
function sideTargets(){
 if(stage!=='complete'||village().active())return [];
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
  {y:501,storyDraw:c=>drawShip(c,700,505,64)},
  {y:bunker.y,storyDraw:c=>visuals().building(c,'hall',bunker.x,bunker.y,84)},
  {y:hideout.y,storyDraw:c=>root.KiCast?.draw(c,'bulma',hideout.x+24,hideout.y-2,{dir:'left'})},
  stage==='signal'||stage==='hideout'
   ?{y:525,storyDraw:c=>root.KiCast?.draw(c,'raditz',725,525,{dir:'right'})}
   :{y:456,storyDraw:c=>{if(!relayOpen())root.KiCast?.draw(c,'raditz',1080,456,{dir:'right'})}}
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
 mapBounds,minimapLayer,mapKey,mapSites,sideTargets,
 drawFlightWake:(c,p)=>visuals().flightWake(c,p,!land(p.x,p.y)),lastLand:()=>lastLand,objective:()=>stage==='complete'?(inland().objective()||objectiveText[stage]):objectiveText[stage],
 resume:()=>inland().resume(),canFly:()=>inland().canFly(),
 region:(x,y)=>y>444&&x>1497?'Needle Ridge':y>422&&x>1318&&x<1491?'Southern Basin':x>1458?'Frieza Force Relay':x>1255?'Grand Elder’s Refuge':y<372?'Moori’s Village':x>980?'Bulma’s Hideout':'Planet Namek · Shore',
 save:()=>({stage,cleared:[...cleared],village:village().save(),elder:elder().save(),relay:relay().save()})};
})(window);
