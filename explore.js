/* Exploration across the open world (overworld.js): landmarks to
 * investigate, seven Dragon Balls hidden around the planet, and regional
 * enemy camps whose level rises the farther you travel from Cedar Valley.
 *
 * Hooks the engine through window.KiGame like story-mode.js does, and
 * exposes window.KiExplore {objects, nearby, interact, update, onDefeat,
 * solid, region, sites, save, load}.
 * Buildings reuse assets/campaign-buildings.png (frames per
 * assets/campaign-buildings.json); Dragon Balls are small effect sprites.
 * Original text written for this game.
 */
(function(root){
'use strict';
const World=()=>root.KiWorld;
const G=()=>root.KiGame;
const img=src=>{const i=new Image();i.src=src;return i};
const buildingsArt=img('assets/campaign-buildings.png?v=3');
const ready=i=>i.complete&&i.naturalWidth>0;
const BUILDING={
 'dome-home':{frame:0,w:105,h:97,solidW:106,solidH:34},
 'dome-hut':{frame:1,w:81,h:78,solidW:82,solidH:29},
 'sea-house':{frame:2,w:113,h:108,solidW:113,solidH:36},
 'round-tower':{frame:3,w:62,h:111,solidW:48,solidH:22},
 'crag':{frame:4,w:96,h:88,solidW:94,solidH:31},
 'pod':{frame:5,w:64,h:62,solidW:58,solidH:19},
};

// ------------------------------------------------------------ landmarks
// x, y: rough spot; placed on the nearest clear dry land when the module starts.
const SITES=[
 {id:'kame-house',name:'Kame House',x:2150,y:5235,radius:240,
  build:[['sea-house',0,0]],spot:[0,26],reward:{xp:140,item:'turtle_shell',items:['turtle_school_pants']},lines:[
  'A pink-roofed house on a tiny island, with a palm tree and a hammock strung by the door.',
  'A note is pinned to the door: “Gone fishing. Help yourself to the training shell by the steps. — The Master.”',
  'You find a heavy turtle shell pack. Wearing it will slow you down, but every fight will teach you more.',
  'Folded under the shell is a pair of baggy orange training pants with the Turtle School cut.']},
 {id:'capsule-village',name:'Capsule Village',x:2700,y:1480,radius:300,
  build:[['dome-home',0,0],['dome-hut',-120,40],['dome-hut',115,55]],spot:[0,30],reward:{xp:90,senzu:2},lines:[
  'Capsule homes stand in a ring around a well. A traveler can pop one open anywhere and live in it.',
  'A posted notice reads: “Raiders seen on the east road. Travelers, stick together past the red cliffs.”',
  'Someone left a basket of fresh peaches by the well for passing fighters. You take one and feel your strength return.'],heal:true},
 {id:'lake-dock',name:'Crystal Lake Hut',x:3650,y:2420,radius:220,
  build:[['dome-hut',0,0]],spot:[0,24],reward:{xp:80,item:'kung_fu_shoes'},lines:[
  'A fisherman’s hut on the shore of Crystal Lake. The water is so clear you can see the stones on the bottom.',
  'Scratched into the doorframe: “Something orange glows in the hills west of here at night. Not a firefly.”',
  'A pair of soft cloth kung-fu shoes sits by the door with a note: “Too small for my feet now. Take them.”']},
 {id:'red-ruins',name:'Red Cliff Ruins',x:5350,y:1650,radius:280,
  build:[['crag',-70,0],['crag',85,30]],pillars:[[-20,-30],[20,-34],[-40,40],[40,44]],spot:[0,8],reward:{xp:160,item:'weighted_training_pants'},lines:[
  'Broken pillars stand among the red rock. The carvings show warriors fighting in the sky, trailing light.',
  'One carving shows a single fighter holding back a huge shape with both hands. The stone is scorched around it.',
  'You trace the carving and feel your own ki stir in answer. Whoever made this knew how to fight.',
  'Behind a pillar lies a pair of old training pants, lead thread sewn into every seam.']},
 {id:'peak-tower',name:'Summit Watchtower',x:7350,y:1650,radius:240,
  build:[['round-tower',0,0]],spot:[0,22],reward:{xp:200,item:'summit_band'},lines:[
  'An old watchtower above the snow line. The stairs inside are worn smooth by centuries of climbers.',
  'At the top, the air is thin and sharp. Below you, the whole continent spreads out to the sea.',
  'A headband hangs on a nail by the window, stiff with frost. Breathing up here feels like training on its own.']},
 {id:'oasis',name:'Mirage Oasis',x:7550,y:4350,radius:260,
  pool:true,spot:[0,46],reward:{xp:150,item:'spirit_wristbands'},heal:true,lines:[
  'A real pool of water in the middle of the Sunscar Desert, ringed with palms.',
  'Desert raiders have scratched marks into the trees, counting days. They wait here for travelers.',
  'You drink and rest in the shade. Your strength comes back.',
  'Half buried in the sand by the water: two blue wristbands that hum faintly when you gather ki.']},
 {id:'strange-crater',name:'Strange Crater',x:4350,y:5580,radius:220,
  build:[['pod',0,0]],crater:true,spot:[0,30],reward:{xp:180,item:'saiyan_battle_pants'},lines:[
  'Another round pod, half buried at the bottom of a crater. It’s the same make as the one in the ravine.',
  'This one is old. Moss grows over the hatch, and the glass is cracked from the inside.',
  'Whoever came in this pod left the island a long time ago. How many of them have come to this planet?',
  'Inside the hatch, a pair of stretchy armored leggings. They stretch to fit you and refuse to tear.']},
 {id:'western-shrine',name:'Western Isle Shrine',x:850,y:4330,radius:220,
  shrine:true,spot:[0,18],reward:{xp:120,item:'sage_beads'},lines:[
  'A stone shrine on a windy hill, its roof patched with driftwood.',
  'A string of prayer beads lies on the altar with a note: “For a fighter who rows this far.”']},
];

// ------------------------------------------------------------ Dragon Balls
const earthDragonBallsActive=()=>!root.KiSaiyanArrival?.piccoloFell();
const BALLS=[[3350,900],[1100,3150],[5900,1000],[8550,2500],[6750,5150],[3200,3900],[2480,5480]];

// ------------------------------------------------------------ enemy camps
// [x, y, members [kind, variant], level]
const CAMPS=[
 [3150,1050,[['bandit','dune-raider'],['thug','rock-brute']],4],
 [1450,2450,[['ninja','wood-shade'],['ninja','wood-shade'],['bandit',null]],5],
 [2150,3350,[['ninja','wood-shade'],['thug','rock-brute']],6],
 [4500,1250,[['brute','waste-ogre'],['bandit','dune-raider']],7],
 [5800,2650,[['bandit','dune-raider'],['ninja','ravine-stalker'],['thug','rock-brute']],8],
 [6950,2000,[['soldier','frost-guard'],['soldier','frost-guard']],9],
 [8100,1050,[['soldier','frost-guard'],['brute','waste-ogre']],11],
 [6900,4000,[['bandit','sand-reaver'],['bandit','sand-reaver'],['soldier','ridge-sentry']],10],
 [8300,5000,[['bandit','sand-reaver'],['brute','waste-ogre']],12],
 [900,4150,[['thug','reef-pirate'],['thug','reef-pirate']],7],
 [6000,5900,[['thug','reef-pirate'],['ninja','ravine-stalker'],['thug','reef-pirate']],9],
 [3800,3250,[['soldier','ridge-sentry'],['ninja','wood-shade']],6],
 [1710,2760,[['ninja','wood-shade'],['thug','rock-brute']],5],
 [5380,2390,[['bandit','dune-raider'],['soldier','ridge-sentry']],8],
 [7620,1540,[['soldier','frost-guard'],['ninja','ravine-stalker']],10],
 [7470,4460,[['bandit','sand-reaver'],['brute','waste-ogre']],11],
 [1260,2650,[['bandit','blue-wolf'],['bandit','blue-wolf']],5,'pack'],
 [3100,1330,[['bandit','wild-boar'],['bandit','hooded-raider']],3,'roaming'],
 [1920,2980,[['bandit','blue-wolf'],['bandit','wild-boar']],5,'roaming'],
 [5820,2820,[['bandit','hooded-raider'],['thug','mohawk-brawler']],7,'roaming'],
];

const state={seen:new Set(),balls:new Set(),wish:false,bosses:new Set()};
const CITY_QUESTS=[
 {city:'west-city',id:'city-west-signal',title:'The Missing Signal',contact:'Mira',sprite:'girl',
  briefing:'Our clinic’s relay went dark during the last test. Check the service panel behind the lab. The cargo yard crews have been reporting thefts all week.',
  clue:'Inspect the service panel',clueAt:[-124,14],clueArt:'sack',
  discovery:'The power cell was cut out, and two sets of bootprints lead toward the yards. The clinic can get its relay back if you clear the crews out.',
  camps:[
   {name:'Lab-yard looters',at:[308,181],members:[['bandit','hooded-raider'],['thug','mohawk-brawler']],level:4},
   {name:'Service-road lookouts',at:[-307,208],members:[['ninja','wood-shade'],['soldier','ridge-sentry']],level:4},
  ],
  turnIn:'You traced it to both crews. We got the power cell back, and the clinic is taking calls again. There’s a pair of light shoes in the workshop for you.',
  xp:155,item:'kung_fu_shoes'
 },
 {city:'northgate',id:'city-north-pass',title:'Marks in the Snow',contact:'Tovan',sprite:'grandpa',
  briefing:'The north pass is closed. The watch bell should ring every hour, but we’ve heard nothing since the snow started. Check the trail marker by the eastern yard.',
  clue:'Read the snow trail marker',clueAt:[111,12],clueArt:'sign-post',
  discovery:'A watch patrol was driven back by armored raiders. A wolf pack is using the unguarded track. Clear both sides so the watch can reopen the pass.',
  camps:[
   {name:'Pass raiders',at:[306,-150],members:[['soldier','frost-guard'],['soldier','frost-guard']],level:8},
   {name:'Snowtrack wolf pack',at:[-311,206],members:[['bandit','blue-wolf'],['bandit','blue-wolf'],['bandit','blue-wolf']],level:7},
  ],
  turnIn:'The watch bell is ringing again. Our travelers can use the pass. The watch captain sent this headband down for you.',
  xp:290,item:'summit_band'
 },
 {city:'sunport',id:'city-sunport-freight',title:'Missing Freight',contact:'Maren',sprite:'chef',
  briefing:'The harbor repair gang is waiting on a shipment. Someone dumped the cargo cart in the market alley. Look for its manifest so we know which route to follow.',
  clue:'Check the cargo manifest',clueAt:[112,11],clueArt:'crate',
  discovery:'The cart marks split at the trade road. The tracks point to two pirate crews, each hauling part of the shipment. Clear the camps so the repair gang can collect the freight.',
  camps:[
   {name:'Shore-road pirates',at:[-295,192],members:[['thug','reef-pirate'],['bandit','sand-reaver']],level:8},
   {name:'Freight yard smugglers',at:[317,188],members:[['thug','reef-pirate'],['ninja','ravine-stalker'],['bandit','sand-reaver']],level:8},
  ],
  turnIn:'Both shipment teams are home. We can finish the harbor repairs before the next tide. Take this compass, and thanks for looking out for us.',
  xp:275,item:'pirate_compass'
 }
];
const cityResidents={
 'west-city':[
  {id:'west-courier',name:'Ivo · Courier',sprite:'kid',route:[[-80,-77],[105,-77]],line:'The clinic relay stopped calling in. Check the cargo yard after you talk to Mira.',done:'The clinic radio is back. I can hear dispatch from the market again.'},
  {id:'west-mechanic',name:'Tess · Mechanic',sprite:'farmer',route:[[218,96]],line:'The relay is missing its power cell. I’m keeping the bench clear until Mira gets it back.',done:'I’m checking the repaired relay on the bench. It should hold through another storm.'}
 ],
 northgate:[
  {id:'north-watch',name:'Runa · Watch Patrol',sprite:'masked',route:[[-65,-109],[67,-109]],line:'Stay on the marked trail. We lost sight of the last patrol in the snow.',done:'We can patrol the whole pass again. The watch bell tells me when to turn back.'},
  {id:'north-runner',name:'Pell · Supply Runner',sprite:'girl',route:[[108,79]],line:'I have supplies for the watch, but Tovan says the pass is closed.',done:'I’m taking the next load through the pass. The watch is expecting me.'}
 ],
 sunport:[
  {id:'sunport-dockhand',name:'Neri · Dockworker',sprite:'farmer',route:[[-94,125],[101,130]],line:'The exchange logged the missing freight. Maren can tell you which cart to look for.',done:'The freight is here. I’m taking the first load down to the waterfront.'},
  {id:'sunport-loader',name:'Sela · Dockworker',sprite:'granny',route:[[-190,67]],line:'I’m moving these crates under cover. Everything we need for the repairs was on that cart.',done:'The repair gang has its shipment. We can reopen the loading ramp before high tide.'}
 ]
};
const residentRoutes=new Map();
function residentPosition(quest,resident){
 let route=residentRoutes.get(resident.id);
 if(!route){
  const city=root.KiVillages.list().find(v=>v.id===quest.city);
  route=resident.route.map(([x,y])=>({x:x+city.x,y:y+city.y}));
  const [a,b]=route;
  if(b&&Array.from({length:21},(_,i)=>i/20).some(t=>root.KiVillages.solid(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)))route=[a];
  if(root.KiVillages.solid(a.x,a.y)){
   const clear=Array.from({length:16},(_,i)=>{
    const angle=i*Math.PI/8;
    return {x:a.x+Math.cos(angle)*28,y:a.y+Math.sin(angle)*28};
   }).find(p=>!root.KiVillages.solid(p.x,p.y)&&!World().water(p.x,p.y));
   route=[clear||quest.point];
  }
  residentRoutes.set(resident.id,route);
 }
 const [a,b]=route;
 if(!b)return {...a,dir:'down',walking:false};
 const distance=Math.hypot(b.x-a.x,b.y-a.y);
 const travel=distance/15,leg=travel+1.4;
 const outward=clock%(leg*2)<leg;
 const progress=Math.min(1,(clock%leg)/travel);
 const from=outward?a:b,to=outward?b:a;
 return {x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress,
  dir:root.KiCast.dirTo(from.x,from.y,to.x,to.y),walking:progress<1};
}
const cityProgress={};
const cityPlacements=new Map();
const citySteps=['offered','investigate','encounter','turn-in','done'];
function getCity(quest){
 if(cityPlacements.has(quest.id))return cityPlacements.get(quest.id);
 const city=root.KiVillages?.list().find(v=>v.id===quest.city&&v.contact);
 if(!city)return null;
 const offset=([dx,dy])=>({x:city.x+dx,y:city.y+dy});
 const cluePoint=offset(quest.clueAt);
 const camps=quest.camps.map((camp,index)=>{
  const at=offset(camp.at);
  const [x,y]=findLand(at.x,at.y,25);
  const id=quest.id+'-group-'+index;
  return {...camp,id,x,y,members:camp.members.map(([kind,variant],i)=>({id:id+'-'+i,kind,variant,
   x:x+(i-(camp.members.length-1)/2)*29,y:y+(i%2)*16,level:camp.level,radius:95,cityQuest:quest.id}))};
 });
 const result={...quest,point:city.contact,cluePoint,camps};
 cityPlacements.set(quest.id,result);
 return result;
}
function cityStep(quest){return cityProgress[quest.id]?.stage||'offered'}
function cityStage(quest,stage,defeated=[]){cityProgress[quest.id]={stage,defeated}}
function cityTarget(quest,includeOffered){
 const stage=cityStep(quest);
 if(stage==='done'||stage==='offered'&&!includeOffered)return [];
 if(stage==='offered'||stage==='turn-in')return [{...quest.point,id:quest.id,questId:quest.id,name:quest.title,state:stage}];
 if(stage==='investigate')return [{...quest.cluePoint,id:quest.id,questId:quest.id,name:quest.clue,state:stage}];
 return quest.camps.filter(camp=>camp.members.some(enemy=>!cityProgress[quest.id].defeated.includes(enemy.id)))
  .map(({x,y,id,name})=>({x,y,id,questId:quest.id,name,state:stage}));
}
function cityTargets(){
 return CITY_QUESTS.map(getCity).filter(Boolean).flatMap(quest=>cityTarget(quest,true));
}
function cityJournal(){
 return CITY_QUESTS.map(getCity).filter(q=>q&&cityStep(q)!=='offered').map(q=>{
  const stage=citySteps.indexOf(cityStep(q));
  return {id:q.id,title:q.title,contact:q.contact,steps:[q.clue,...q.camps.map(c=>c.name),'Report to '+q.contact].map((label,i)=>({
   label,state:i===0?(stage>1?'done':'current'):i===3?(stage===4?'done':stage===3?'current':'pending'):
    (q.camps[i-1].members.every(e=>cityProgress[q.id].defeated.includes(e.id))?'done':stage===2?'current':'pending')
  }))};
 });
}
function drawCityTargets(c,quest){
 const stage=cityStep(quest);
 const {x,y}=quest.point;
 const p=G().player;
 root.KiCast?.draw(c,quest.sprite,x,y,{dir:root.KiCast.dirTo(x,y,p.x,p.y),talk:isReading(quest.contact)});
 if(stage==='offered'||stage==='turn-in')mark(c,x,y-32);
}
function cityNearby(){
 for(const template of CITY_QUESTS){
  const quest=getCity(template);
  if(!quest)continue;
  const stage=cityStep(quest);
  if((stage==='offered'||stage==='turn-in')&&near(quest.point.x,quest.point.y,30))return quest;
  if(stage==='investigate'&&near(quest.cluePoint.x,quest.cluePoint.y,26))return quest;
 }
 return null;
}
function cityInteract(quest){
 const g=G(),stage=cityStep(quest);
 if(stage==='offered'){
  read(quest.contact,[quest.briefing],()=>{
   if(cityStep(quest)!=='offered')return;
   cityStage(quest,'investigate');g.notice('ACCEPTED · '+quest.title.toUpperCase());g.save();
  },quest.sprite);
 }else if(stage==='investigate'){
  read(quest.clue,[quest.discovery],()=>{
   if(cityStep(quest)!=='investigate')return;
   cityStage(quest,'encounter');g.notice('CLEAR BOTH ENCOUNTER GROUPS');g.save();
  });
 }else{
  read(quest.contact,[quest.turnIn],()=>{
   if(cityStep(quest)!=='turn-in')return;
   cityStage(quest,'done',cityProgress[quest.id].defeated);
   g.grantExperience(quest.xp);g.collectItem(quest.item);root.KiAudio?.sfx('quest');
   g.notice('COMPLETED · '+quest.title.toUpperCase());g.save();
  },quest.sprite);
 }
 return true;
}
function updateCityEncounters(g,p,live){
 for(const template of CITY_QUESTS){
  if(cityStep(template)!=='encounter')continue;
  const quest=getCity(template);
  if(!quest)continue;
  const {defeated}=cityProgress[quest.id];
  for(const camp of quest.camps){
   const distance=Math.hypot(p.x-camp.x,p.y-camp.y);
   for(const enemy of camp.members){
    if(defeated.includes(enemy.id))continue;
    const exists=live.some(e=>e.id===enemy.id);
    if(exists&&distance>850)g.removeEnemy(enemy.id);
    else if(!exists&&distance<245)g.spawnEnemy(enemy);
   }
  }
 }
}
function recordCityDefeat(e){
 const template=CITY_QUESTS.find(quest=>quest.id===e.cityQuest);
 if(!template||cityStep(template)!=='encounter')return;
 const quest=getCity(template),progress=cityProgress[template.id];
 if(progress.defeated.includes(e.id)||!quest?.camps.some(camp=>camp.members.some(enemy=>enemy.id===e.id)))return;
 progress.defeated.push(e.id);
 if(quest.camps.every(camp=>camp.members.every(enemy=>progress.defeated.includes(enemy.id)))){
  progress.stage='turn-in';
  G().notice('GROUPS CLEARED · REPORT TO '+quest.contact.toUpperCase());
 }
 G().save();
}
function loadCityProgress(data){
 for(const template of CITY_QUESTS){
  delete cityProgress[template.id];
  const saved=data?.[template.id];
  if(!citySteps.includes(saved?.stage)||saved.stage==='offered')continue;
  const valid=template.camps.flatMap((camp,i)=>camp.members.map((_,j)=>template.id+'-group-'+i+'-'+j));
  const defeated=Array.isArray(saved.defeated)?valid.filter(id=>saved.defeated.includes(id)):[];
  let stage=saved.stage;
  if((stage==='turn-in'||stage==='done')&&defeated.length!==valid.length)stage='encounter';
  if(stage==='encounter'&&defeated.length===valid.length)stage='turn-in';
  cityStage(template,stage,stage==='investigate'?[]:defeated);
 }
}

// Region bosses guard four landmarks: big, tough, one-time fights with a unique reward.
const BOSSES=[
 {id:'boss-ember-raptor',name:'Ember Raptor',kind:'brute',variant:'ember-raptor',at:[7850,4680],level:10,hpScale:.72,xp:300},
 {id:'boss-warlord',name:'Red Cliff Warlord',site:'red-ruins',kind:'brute',variant:'waste-ogre',level:9,hpScale:1.4,xp:420,item:'warlord_band',dy:110},
 {id:'boss-frost',name:'Frost Titan',site:'peak-tower',kind:'soldier',variant:'frost-guard',level:11,hpScale:4.5,xp:520,item:'frost_core',dy:95},
 {id:'boss-sand',name:'Sand King',site:'oasis',kind:'bandit',variant:'sand-reaver',level:12,hpScale:5.5,xp:600,item:'sand_crown',dy:-90},
 {id:'boss-pirate',name:'Captain Barnacle',site:'reef',kind:'thug',variant:'reef-pirate',level:10,hpScale:2.8,xp:480,item:'pirate_compass',at:[6000,5950]},
];
// Layout above is at 1x; the overworld spreads everything by KiWorld.K.
{const K=root.KiWorld?.K||1;
 for(const st of SITES){st.x*=K;st.y*=K}
 const kame=SITES.find(st=>st.id==='kame-house'),k=root.KiWorld?.kame;if(kame&&k){kame.x=k[0];kame.y=k[1]-15}
 BALLS.forEach((b,i)=>BALLS[i]=[b[0]*K,b[1]*K]);
 CAMPS.forEach(c=>{c[0]*=K;c[1]*=K});
 for(const b of BOSSES)if(b.at)b.at=[b.at[0]*K,b.at[1]*K];
}
const camps=[];
let clock=0,placed=false;

// Move a spot onto dry, clear land (spiral search) so nothing stands in the sea.
function findLand(x,y,clearR){
 const K=World();
 const dry=(px,py)=>{const b=K.sample(px,py).biome;return !['deep','sea','shallow','road'].includes(b)};
 const ok=(px,py)=>{
  if(K.inValley(px,py))return false;
  for(let a=0;a<8;a++)if(!dry(px+Math.cos(a*Math.PI/4)*clearR,py+Math.sin(a*Math.PI/4)*clearR*.7))return false;
  return dry(px,py);
 };
 if(ok(x,y))return [x,y];
 for(let r=30;r<900;r+=30)for(let a=0;a<24;a++){
  const px=x+Math.cos(a*Math.PI/12)*r,py=y+Math.sin(a*Math.PI/12)*r;
  if(ok(px,py))return [Math.round(px),Math.round(py)];
 }
 return [x,y];
}
function place(){
 if(placed||!World())return;
 placed=true;
 const K=World();
 for(const s of SITES){
  [s.x,s.y]=findLand(s.x,s.y,s.pool?110:s.build?.length>1?150:80);
  K.reserve?.(s.x,s.y+10,s.pool?150:s.build?.length>1?190:110);
 }
 BALLS.forEach((b,i)=>{const [x,y]=findLand(b[0],b[1],20);BALLS[i]=[x,y];K.reserve?.(x,y,26)});
 for(const [x0,y0,members,level,type] of CAMPS){
  const [x,y]=findLand(x0,y0,60);
  camps.push({id:`wild-${Math.round(x0)}-${Math.round(y0)}`,x,y,members,level,type,respawnAt:0});
 }
}

// ------------------------------------------------------------ drawing
function shadow(c,w,k){c.fillStyle='#0d160f55';c.beginPath();c.ellipse(0,0,w*.48,w*k,0,0,Math.PI*2);c.fill()}
function drawBuilding(c,kind,x,y){
 const b=BUILDING[kind];
 if(root.KiToonBuildings?.draw(c,kind,x,y+(kind==='pod'?8:0),b.w*1.2))return;   // cartoon art when available
 if(!ready(buildingsArt))return;
 c.save();c.translate(x,y);c.imageSmoothingEnabled=false;shadow(c,b.w,.09);
 const h=b.h*224/200;
 c.drawImage(buildingsArt,b.frame*224,0,224,224,-b.w/2,-h+4+(kind==='pod'?8:0),b.w,h);
 c.restore();
}
function label(c,text,x,y){
 if(root.KiCutscene?.hideLabels())return;
 c.save();c.font='bold 5.2px Verdana,system-ui';c.textAlign='center';c.lineWidth=1.7;c.lineJoin='round';
 c.strokeStyle='#1c271f';c.fillStyle='#ffe5a7';c.strokeText(text,x,y);c.fillText(text,x,y);c.restore();
}
function mark(c,x,y){
 if(root.KiCutscene?.hideLabels())return;
 const bob=Math.sin(clock*5.5)*1.5;
 c.save();c.textAlign='center';c.font='bold 11px system-ui';c.lineWidth=3;c.strokeStyle='#1c271f';c.fillStyle='#ffd36b';
 c.strokeText('?',x,y+bob);c.fillText('?',x,y+bob);c.restore();
}
function drawPillar(c,x,y,h,broken){
 c.save();c.translate(x,y);
 c.fillStyle='#0d160f44';c.beginPath();c.ellipse(0,0,8,3,0,0,Math.PI*2);c.fill();
 c.fillStyle='#6e3f2c';c.fillRect(-6,-3,12,3);
 c.fillStyle='#b8775a';c.fillRect(-4,-h,8,h-2);
 c.fillStyle='#d79a78';c.fillRect(-4,-h,2,h-2);
 c.fillStyle='#7d4a36';c.fillRect(2,-h,2,h-2);
 for(let k=-h+6;k<-4;k+=7){c.fillStyle='#7d4a3688';c.fillRect(-4,k,8,1)}
 if(broken){c.fillStyle='#b8775a';c.beginPath();c.moveTo(-4,-h);c.lineTo(-1,-h-4);c.lineTo(2,-h+1);c.lineTo(4,-h-2);c.lineTo(4,-h);c.fill()}
 else{c.fillStyle='#d79a78';c.fillRect(-6,-h-3,12,3);c.fillStyle='#6e3f2c';c.fillRect(-6,-h,12,1)}
 c.restore();
}
function drawPool(c,x,y){
 c.save();c.translate(x,y);
 c.fillStyle='#c9a66a';c.beginPath();c.ellipse(0,0,62,26,0,0,Math.PI*2);c.fill();
 c.fillStyle='#6f9a5a';c.beginPath();c.ellipse(0,0,56,22,0,0,Math.PI*2);c.fill();
 c.fillStyle='#2f7f8f';c.beginPath();c.ellipse(0,1,48,18,0,0,Math.PI*2);c.fill();
 c.fillStyle='#4fb0b8';c.beginPath();c.ellipse(-4,-1,40,13,0,0,Math.PI*2);c.fill();
 c.fillStyle='#d8f4ee';for(let i=0;i<5;i++){const t=clock*.6+i*1.3;c.fillRect(-30+((i*23+t*6)%56),-6+i*3,6,1)}
 c.restore();
}
// palms use the shared cartoon scenery atlas (KiWorld.scenery(), scripts/build-world-art.py)
function drawPalm(c,x,y,flip){
 const atlas=root.KiWorld?.scenery?.(),m=atlas?.sprites['palm-a']||atlas?.sprites.palm,px=atlas?.px||4,sceneryArt=atlas?.img;
 if(m&&sceneryArt){
  const [sx,sy,sw,sh]=m.rect,w=sw/px,h=sh/px;
  c.save();c.translate(x,y);c.imageSmoothingEnabled=true;
  c.fillStyle='#0d160f44';c.beginPath();c.ellipse(0,0,10,3,0,0,Math.PI*2);c.fill();
  const wind=root.KiWorld?.windAt?root.KiWorld.windAt(x,y)*1.2:0;c.transform(1,0,wind,1,0,0);
  if(flip)c.scale(-1,1);
  c.drawImage(sceneryArt,sx,sy,sw,sh,-m.foot[0]/px,-h+1,w,h);
  c.restore();return;
 }
 drawPalmFallback(c,x,y,flip);
}
function drawPalmFallback(c,x,y,flip){
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);
 c.fillStyle='#0d160f44';c.beginPath();c.ellipse(0,0,10,3,0,0,Math.PI*2);c.fill();
 c.fillStyle='#7a5532';for(let k=0;k<9;k++)c.fillRect(-2+Math.round(k*k*.06),-4-k*4,4,4);
 c.fillStyle='#9a6e42';for(let k=0;k<9;k+=2)c.fillRect(-2+Math.round(k*k*.06),-4-k*4,4,1);
 const tx=5,ty=-40;
 const leaf=(dx,dy,col)=>{c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+dx*.5,ty+dy-8,tx+dx,ty+dy);c.stroke()};
 leaf(-18,8,'#2f6b34');leaf(18,9,'#2f6b34');leaf(-12,-4,'#3e8a3e');leaf(14,-3,'#3e8a3e');leaf(0,-9,'#57a548');leaf(-20,14,'#24552b');
 c.fillStyle='#5a3a1e';c.fillRect(tx-2,ty,3,3);c.fillRect(tx+1,ty+1,3,3);
 c.restore();
}
function drawShrine(c,x,y){
 if(root.KiToonBuildings?.draw(c,'shrine',x,y+4,70))return;
 c.save();c.translate(x,y);
 c.fillStyle='#0d160f55';c.beginPath();c.ellipse(0,0,30,8,0,0,Math.PI*2);c.fill();
 c.fillStyle='#8c8a80';c.fillRect(-26,-6,52,6);c.fillStyle='#b5b2a6';c.fillRect(-26,-6,52,2);
 c.fillStyle='#6f4a30';c.fillRect(-20,-34,4,28);c.fillRect(16,-34,4,28);
 c.fillStyle='#a7362c';c.fillRect(-28,-40,56,6);c.fillStyle='#d4553f';c.fillRect(-28,-40,56,2);
 c.fillStyle='#7b2a22';c.fillRect(-22,-30,44,3);
 c.fillStyle='#9d9a8c';c.fillRect(-6,-16,12,10);c.fillStyle='#c4c0b0';c.fillRect(-6,-16,12,2);
 c.restore();
}
function drawCrater(c,x,y){
 c.save();c.translate(x,y);
 const g=c.createRadialGradient(0,-4,4,0,-4,60);
 g.addColorStop(0,'#26190f');g.addColorStop(.5,'#47301f');g.addColorStop(.82,'#6f5a3a');g.addColorStop(1,'#6f5a3a00');
 c.fillStyle=g;c.beginPath();c.ellipse(0,-4,62,30,0,0,Math.PI*2);c.fill();
 c.fillStyle='#4d7a3c';for(let i=0;i<14;i++){const a=i*2.4;c.fillRect(Math.cos(a)*44,Math.sin(a)*20-4,3,2)}
 c.restore();
}
function drawBall(c,x,y,stars){
 const glow=.55+.45*Math.sin(clock*3+x);
 c.save();c.translate(x,y);
 c.fillStyle='#0d160f55';c.beginPath();c.ellipse(0,0,5,2,0,0,Math.PI*2);c.fill();
 const hy=-6+Math.sin(clock*2.4+y)*1.2;
 c.globalAlpha=.35*glow;c.fillStyle='#ffb347';c.beginPath();c.arc(0,hy,10,0,Math.PI*2);c.fill();c.globalAlpha=1;
 c.fillStyle='#a8480c';c.beginPath();c.arc(0,hy,4.6,0,Math.PI*2);c.fill();
 c.fillStyle='#f08a1c';c.beginPath();c.arc(-.4,hy-.4,3.9,0,Math.PI*2);c.fill();
 c.fillStyle='#ffd27a';c.fillRect(-2.6,hy-3,2,1.4);
 c.fillStyle='#c4160e';
 const pts=[[0,0],[-1.6,-1],[1.6,1],[-1.6,1],[1.6,-1],[0,-1.8],[0,1.8]].slice(0,stars);
 for(const [sx,sy] of pts)c.fillRect(sx-.5,hy+sy-.5,1,1);
 if(glow>.9){c.fillStyle='#fff6d0';c.fillRect(3,hy-7,1,3);c.fillRect(2,hy-6,3,1)}
 c.restore();
}
function drawSite(c,s){
 if(s.crater)drawCrater(c,s.x,s.y);
 if(s.pool){drawPool(c,s.x,s.y);drawPalm(c,s.x-70,s.y-6,false);drawPalm(c,s.x+72,s.y+4,true);drawPalm(c,s.x+40,s.y-30,true)}
}
function objects(vx,vy,w,h){
 place();
 if(!G()?.player)return [];
 const out=[],inView=(x,y,m=140)=>x>vx-m&&x<vx+w+m&&y>vy-m&&y<vy+h+m;
 for(const s of SITES){
  if(!inView(s.x,s.y,260))continue;
  if(s.crater||s.pool)out.push({x:s.x,y:s.y-40,storyDraw:c=>drawSite(c,s)});
  for(const [kind,dx,dy] of s.build||[])out.push({x:s.x+dx,y:s.y+dy,storyDraw:c=>drawBuilding(c,kind,s.x+dx,s.y+dy)});
  for(const [dx,dy] of s.pillars||[])out.push({x:s.x+dx,y:s.y+dy,storyDraw:c=>drawPillar(c,s.x+dx,s.y+dy,dy<0?30:22,dx>0)});
  if(s.shrine)out.push({x:s.x,y:s.y,storyDraw:c=>drawShrine(c,s.x,s.y)});
  const sx=s.x+s.spot[0],sy=s.y+s.spot[1];
  out.push({x:sx,y:sy+200,storyDraw:c=>{
   const p=G().player,d=Math.hypot(p.x-sx,p.y-sy);
   if(d<160)label(c,s.name,sx,sy-((BUILDING[s.build?.[0]?.[0]]?.h||40)+14));
   if(!state.seen.has(s.id))mark(c,sx,sy-8);
  }});
 }
 if(earthDragonBallsActive())BALLS.forEach(([x,y],i)=>{if(!state.balls.has(i)&&inView(x,y))out.push({x,y,storyDraw:c=>drawBall(c,x,y,i+1)})});
 for(const template of CITY_QUESTS){
  const quest=getCity(template);
  if(!quest)continue;
  const {point,cluePoint}=quest;
  if(inView(point.x,point.y,40))out.push({...point,conversation:true,storyDraw:c=>drawCityTargets(c,quest)});
  for(const resident of cityResidents[quest.city]||[]){
   const p=residentPosition(quest,resident);
   if(inView(p.x,p.y,40))out.push({...p,id:resident.id,conversation:true,storyDraw:c=>{
    const talk=isReading(resident.name);
    const player=G().player;
    const dir=talk?root.KiCast.dirTo(p.x,p.y,player.x,player.y):p.dir;
    root.KiCast?.draw(c,resident.sprite,p.x,p.y,{dir,talk,walk:p.walking,t:talk?undefined:clock});
   }});
  }
  if(cityStep(quest)==='investigate'&&inView(cluePoint.x,cluePoint.y,30))out.push({...cluePoint,storyDraw:c=>{
   World().drawKind(c,quest.clueArt,cluePoint.x,cluePoint.y);
   mark(c,cluePoint.x,cluePoint.y-17);
  }});
 }
 for(const s of slams)if(inView(s.x,s.y))out.push({x:s.x,y:s.y-s.r,storyDraw:c=>drawSlam(c,s)});
 return out;
}

// ------------------------------------------------------------ collision
function solid(x,y){
 for(const s of SITES){
  if(Math.abs(x-s.x)>200||Math.abs(y-s.y)>140)continue;
  for(const [kind,dx,dy] of s.build||[]){
   const b=BUILDING[kind],bx=s.x+dx,by=s.y+dy;
   if(Math.abs(x-bx)<b.solidW/2&&y>by-b.solidH&&y<by+2)return true;
  }
  for(const [dx,dy] of s.pillars||[])if(Math.abs(x-s.x-dx)<6&&Math.abs(y-s.y-dy+1)<3)return true;
  if(s.pool&&((x-s.x)/50)**2+((y-s.y)/20)**2<1)return true;
  if(s.shrine&&Math.abs(x-s.x)<26&&y>s.y-7&&y<s.y+1)return true;
 }
 return false;
}

// ------------------------------------------------------------ interaction
const near=(x,y,r)=>{const p=G().player;return Math.hypot(p.x-x,p.y-y)<r};
function nearby(){
 if(!G()?.player)return null;
 const city=cityNearby();if(city)return {city};
 for(const template of CITY_QUESTS){
  const quest=getCity(template);
  if(!quest||!near(quest.point.x,quest.point.y,350))continue;
  for(const resident of cityResidents[quest.city]||[]){
   const p=residentPosition(quest,resident);
   if(near(p.x,p.y,24))return {resident,quest};
  }
  if(near(quest.point.x,quest.point.y,26))return {contact:quest};
 }
 for(const s of SITES)if(near(s.x+s.spot[0],s.y+s.spot[1],30))return {site:s};
 if(earthDragonBallsActive())for(let i=0;i<BALLS.length;i++)if(!state.balls.has(i)&&near(BALLS[i][0],BALLS[i][1],22))return {ball:i};
 return null;
}
let reader=null;
function isReading(name){
 return reader?.name===name&&reader.button?.isConnected&&reader.button.closest('dialog')?.open;
}
function read(name,lines,done,speaker){
 let i=0;
 const show=()=>{const last=i===lines.length-1;
  const button=G().dialog(name,lines[i],[{label:last?'Done':'Next',primary:true,run:()=>{if(last){G().closeDialog();done?.()}else{i++;show()}}}],speaker);
  reader={name,button};
 };
 show();
}
function interact(){
 const t=nearby();if(!t)return false;
 const g=G();
 if(t.city)return cityInteract(t.city);
 if(t.resident){read(t.resident.name,[cityStep(t.quest)==='done'?t.resident.done:t.resident.line],null,t.resident.sprite);return true}
 if(t.contact){
  const q=t.contact,stage=cityStep(q);
  read(q.contact,[stage==='done'?q.turnIn:stage==='investigate'?q.clue+'. Let me know what you find.':'Clear both groups before you head back.'],null,q.sprite);
  return true;
 }
 if(t.site){
  const s=t.site,first=!state.seen.has(s.id);
  read(s.name,first?s.lines:[s.lines[0]],()=>{
   if(s.heal){const p=g.player;p.hp=p.max??p.hp;p.ki=p.mki??p.ki}
   if(!first){if(s.heal)g.notice('RESTED · HEALTH AND KI RESTORED');return}
   state.seen.add(s.id);root.KiAudio?.sfx('quest');
   g.grantExperience(s.reward.xp);if(s.reward.item)g.collectItem(s.reward.item);for(const id of s.reward.items||[])g.collectItem(id);if(s.reward.senzu)g.addConsumable?.('senzu',s.reward.senzu);
   g.notice(`DISCOVERED · ${s.name.toUpperCase()} · +${s.reward.xp} XP`);
   g.save();
  });
  return true;
 }
 if(t.ball!=null){
  state.balls.add(t.ball);root.KiAudio?.sfx('quest');
  const n=state.balls.size;
  if(n<7){g.notice(`DRAGON BALL · ${t.ball+1}-STAR · ${n}/7`);g.grantExperience(40);g.save();return true}
  g.save();
  g.dialog('The Eternal Dragon','The sky goes dark. All seven Dragon Balls blaze with light, and a voice like thunder speaks: “You have gathered the Dragon Balls. Name your wish.”',[
   {label:'Make me stronger',primary:true,run:()=>wish('power')},
   {label:'Give me training gear',run:()=>wish('gear')}]);
  return true;
 }
 return false;
}
function wish(kind){
 const g=G();if(!earthDragonBallsActive())return;
 state.wish=true;g.closeDialog();g.addConsumable?.('senzu',3);
 if(kind==='power'){g.grantExperience(700);g.notice('WISH GRANTED · +700 XP')}
 else{g.collectItem('dragon_gi');g.grantExperience(200);g.notice('WISH GRANTED · DRAGON GI')}
 g.shake?.(.3);root.KiAudio?.sfx('quest');
 // the balls scatter across the world again for another hunt
 setTimeout(()=>{state.balls.clear();g.notice('THE DRAGON BALLS SCATTER ACROSS THE WORLD');g.save()},2200);
}

// ------------------------------------------------------------ camps
function update(dt){
 place();clock+=dt;
 const g=G(),p=g?.player;if(!p||!g.isPlaying())return;
 const live=g.enemies();
 updateCityEncounters(g,p,live);
 updateSlams(dt);
 for(const b of BOSSES){
  if(state.bosses.has(b.id))continue;
  if(!b.pos){const s=SITES.find(o=>o.id===b.site);const at=b.at||(s?[s.x,s.y+(b.dy||100)]:null);if(!at)continue;b.pos=findLand(at[0],at[1],30)}
  const [bx,by]=b.pos,d=Math.hypot(p.x-bx,p.y-by),here=live.some(e=>e.id===b.id&&e.hp>0);
  if(here&&b.variant!=='ember-raptor')bossSlam(b,live.find(e=>e.id===b.id),p,dt);
  if(!here&&d<520&&d>140)g.spawnEnemy({id:b.id,kind:b.kind,variant:b.variant,level:b.level,hpScale:b.hpScale,x:bx,y:by,radius:150,boss:true,bossName:b.name,regionBoss:true});
  else if(here&&d>1400)g.removeEnemy(b.id);
 }
 for(const camp of camps){
  const d=Math.hypot(p.x-camp.x,p.y-camp.y);
  const roaming=camp.type==='roaming';
  const ids=(roaming?camp.members.slice(0,1):camp.members).map((_,i)=>camp.id+'-'+i);
  const alive=ids.filter(id=>live.some(e=>e.id===id&&e.hp>0));
  if(d>1500&&alive.length){ids.forEach(id=>g.removeEnemy(id));camp.spawned=false;continue}
  if(camp.spawned&&!alive.length){camp.spawned=false;camp.respawnAt=clock+60}
  if(!camp.spawned&&d<750&&d>260&&clock>=camp.respawnAt){
   camp.spawned=true;
   const members=roaming?[camp.members[Math.floor(Math.random()*camp.members.length)]]:camp.members;
   members.forEach(([kind,variant],i)=>g.spawnEnemy({id:ids[i],kind,variant:variant||undefined,level:camp.level,
    x:camp.x+(i-1)*24,y:camp.y+(i%2)*16,radius:camp.type==='pack'?76:roaming?62:110,
    pack:camp.type==='pack'?camp.id:undefined,roaming,wild:true}));
  }
 }
}
function onDefeat(e){
 if(e.cityQuest){recordCityDefeat(e);return}
 if(e.regionBoss){
  const b=BOSSES.find(o=>o.id===e.id);if(!b||state.bosses.has(b.id))return;
  state.bosses.add(b.id);const g=G();
  g.grantExperience(b.xp);if(b.item)g.collectItem(b.item);root.KiAudio?.sfx('levelUp');g.shake?.(.25);
  g.notice(`${b.name.toUpperCase()} DEFEATED · +${b.xp} XP`);g.save();
  return;
 }
 if(!e.wild||e.roaming)return;
 const camp=camps.find(c=>e.id.startsWith(c.id+'-'));
 if(camp&&!G().enemies().some(o=>o.id!==e.id&&o.id.startsWith(camp.id+'-')&&o.hp>0))
  G().notice(`CAMP CLEARED · LV ${camp.level}`);
}

function region(x,y){
 const city=root.KiVillages?.cityAt(x,y);if(city)return city;
 for(const s of SITES)if(Math.hypot(x-s.x,y-s.y)<s.radius)return s.name;
 return null;
}
function save(){return {seen:[...state.seen],balls:[...state.balls],wish:state.wish,bosses:[...state.bosses],cities:Object.fromEntries(Object.entries(cityProgress).map(([id,progress])=>[id,{...progress,defeated:[...progress.defeated]}]))}}
function load(d){
 loadCityProgress(d?.cities);
 state.seen=new Set(Array.isArray(d?.seen)?d.seen.filter(id=>SITES.some(s=>s.id===id)):[]);
 state.balls=new Set(Array.isArray(d?.balls)?d.balls.filter(i=>Number.isInteger(i)&&i>=0&&i<7):[]);
 state.wish=!!d?.wish;
 state.bosses=new Set(Array.isArray(d?.bosses)?d.bosses.filter(id=>BOSSES.some(b=>b.id===id)):[]);
}
function sites(){place();return SITES.map(s=>({id:s.id,name:s.name,x:s.x,y:s.y,seen:state.seen.has(s.id)}))}
let mapFootprints;
function mapBuildings(){
 place();
 if(!placed)return [];
 return mapFootprints||(mapFootprints=SITES.flatMap(site=>(site.build||[]).map(([kind,dx,dy])=>({x:site.x+dx,y:site.y+dy,w:BUILDING[kind].solidW,h:BUILDING[kind].solidH,kind}))));
}
function balls(){if(!earthDragonBallsActive())return null;place();return {found:state.balls.size,left:BALLS.filter((_,i)=>!state.balls.has(i)).map(([x,y])=>({x,y}))}}

// Boss signature move: a telegraphed ground slam. A red ring grows on the ground,
// then the boss slams it: shockwave, dust, and damage to anyone still inside.
const slams=[];
function bossSlam(b,e,p,dt){
 if(!e?.engaged||e.hp<=0||e.attack?.special)return;
 b.slamCd=(b.slamCd??3.5)-dt;
 const d=Math.hypot(p.x-e.x,p.y-e.y);
 if(b.slamCd<=0&&d<170){
  b.slamCd=4.2+Math.random()*1.5;
  slams.push({x:p.x,y:p.y,r:30+b.level,t:0,warn:.85,done:false,dmg:Math.round(7+b.level*1.1),boss:e});
 }
}
function updateSlams(dt){
 const g=G();
 for(const s of slams){
  s.t+=dt;
  if(!s.done&&s.t>=s.warn){
   s.done=true;g.shake?.(.22);g.dust?.(s.x,s.y,22);root.KiAudio?.sfx('kick');
   const p=g.player;
   if(s.boss.hp>0&&p&&!p.fly&&((p.x-s.x)/s.r)**2+((p.y-s.y)/(s.r*.5))**2<1)g.hurt(s.dmg,p.x-s.x,p.y-s.y);
  }
 }
 while(slams.length&&slams[0].t>s_life)slams.shift();
}
const s_life=1.25;
function drawSlam(c,s){
 c.save();c.translate(s.x,s.y);
 if(!s.done){
  const k=s.t/s.warn,pulse=.5+.5*Math.sin(s.t*24);
  c.fillStyle=`rgba(220,40,30,${(.10+.12*k).toFixed(3)})`;c.beginPath();c.ellipse(0,0,s.r,s.r*.5,0,0,Math.PI*2);c.fill();
  c.strokeStyle=`rgba(255,90,70,${(.5+.4*pulse).toFixed(3)})`;c.lineWidth=1.2;c.beginPath();c.ellipse(0,0,s.r,s.r*.5,0,0,Math.PI*2);c.stroke();
  c.fillStyle='rgba(255,120,90,.25)';c.beginPath();c.ellipse(0,0,s.r*k,s.r*.5*k,0,0,Math.PI*2);c.fill();
 }else{
  const k=Math.min(1,(s.t-s.warn)/(s_life-s.warn));
  c.globalAlpha=1-k;c.strokeStyle='#fff0c8';c.lineWidth=2.4*(1-k)+.4;
  c.beginPath();c.ellipse(0,0,s.r*(1+k*.6),s.r*.5*(1+k*.6),0,0,Math.PI*2);c.stroke();
  c.fillStyle='rgba(60,40,25,.35)';c.beginPath();c.ellipse(0,0,s.r*.7,s.r*.32,0,0,Math.PI*2);c.fill();
 }
 c.restore();
}
function placeBosses(){place();for(const b of BOSSES)if(!b.pos){const s=SITES.find(o=>o.id===b.site);const at=b.at||(s?[s.x,s.y+(b.dy||100)]:null);if(at)b.pos=findLand(at[0],at[1],30)}}
root.KiExplore={bosses:()=>(placeBosses(),BOSSES).map(b=>({id:b.id,name:b.name,pos:b.pos,defeated:state.bosses.has(b.id)})),objects,nearby,interact,update,onDefeat,solid,region,sites,balls,cityTargets,cityJournal,mapBuildings,save,load};
})(typeof window!=='undefined'?window:globalThis);
