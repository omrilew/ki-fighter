/* The two departures and the brothers' playable flight to Namek. */
(function(root){
'use strict';
const workshop={x:1660,y:258}, consoleAt={x:700,y:506}, center={x:700,y:550};
const landing={x:700,y:522};
const pads=[{x:655,y:549},{x:720,y:578},{x:753,y:542},{x:724,y:514},{x:657,y:521},{x:677,y:583}];
const focusPads=[center,{x:751,y:543},{x:664,y:570}];
const pulsePads=[{x:670,y:531},{x:723,y:565},{x:739,y:526},{x:650,y:560},{x:707,y:580}];
const FOCUS_SECONDS=4.5,PULSE_SECONDS=2.6;
const sparRounds=[
 {gravity:75,level:6,hpScale:.75,powerScale:.96},
 {gravity:100,level:8,hpScale:.82,powerScale:1.08}
];
const spar={id:'namek-raditz-spar',x:730,y:550};
const steps=['footwork','focus','pulse','spar-ready','spar','arrival-ready','landed'];
const labels={
 footwork:'Run the 20× footwork circuit',
 focus:'Hold Charge at three 50× stations',
 pulse:'Reach the safe ring before each gravity pulse',
 'spar-ready':'Speak to Raditz at the gravity console',
 spar:'Win the 75× and 100× spars',
 'arrival-ready':'Approach the console to land',
 landed:'Namek · Landing site'
};
const cabinMap={x:587,y:451,w:226,h:170};
const level={footwork:20,focus:50,pulse:60,'arrival-ready':1};
const game=()=>root.KiGame;
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const fresh=()=>({stage:null,pad:0,focusPad:0,pulse:0,round:0,position:null});
let state=fresh(),progress=0,pulseTime=PULSE_SECONDS,pulseFlash=0,shot=null,shotAt=0,shotSpeaker=null,action=null;
const art=new Map();
function image(name){
 if(!art.has(name)){
  const picture=new Image();
  picture.src='assets/namek-flight/'+name+'.webp';
  art.set(name,picture);
 }
 return art.get(name);
}
const active=()=>state.stage!==null;
const landed=()=>state.stage==='landed';
const surface=()=>root.KiNamekSurface;
const ready=()=>root.KiExpeditionPrep?.completed()&&!root.KiOtherWorld?.active;
const round=()=>sparRounds[state.round];
const gravity=()=>['spar-ready','spar'].includes(state.stage)?round().gravity:(level[state.stage]??1);
function objective(){
 if(!ready())return '';
 if(landed())return surface().objective();
 switch(state.stage){
 case 'footwork':return 'Footwork · '+state.pad+'/'+pads.length;
 case 'focus':return 'Charge Ki · station '+(state.focusPad+1)+'/'+focusPads.length;
 case 'pulse':return 'Reach the safe ring · '+state.pulse+'/'+pulsePads.length;
 case 'spar':return 'Spar with Raditz · '+gravity()+'×';
 default:return labels[state.stage]||'Meet Bulma to launch for Namek';
 }
}
function target(){
 if(!ready())return null;
 switch(state.stage){
 case 'footwork':return pads[state.pad];
 case 'focus':return focusPads[state.focusPad];
 case 'pulse':return pulsePads[state.pulse];
 case 'spar-ready':
 case 'arrival-ready':return consoleAt;
 case 'spar':return game()?.enemies().find(e=>e.id===spar.id)||spar;
 case 'landed':return surface().target();
 default:return workshop;
 }
}
function nearby(){
 if(landed())return surface().nearby();
 const p=game()?.player;
 return !!p&&ready()&&(!state.stage?near(p,workshop,27):
  ['spar-ready','arrival-ready'].includes(state.stage)&&near(p,consoleAt,24));
}
function sequence(beats,done){
 const g=game();
 let i=0;
 function next(){
  const [speaker,line,place]=beats[i];
  if(shot!==place){shot=place;shotAt=performance.now()}
  shotSpeaker=speaker;
  action=g.dialog(speaker,line,[{label:i===beats.length-1?'Continue':'Next',primary:true,run:()=>{
   if(++i<beats.length){next();return}
   shot=null;action=null;g.closeDialog();done(g);
  }}]);
 }
 next();
}
function warp(p,point){Object.assign(p,{x:point.x,y:point.y,vx:0,vy:0,fly:false})}
function enter(g){
 state.stage='footwork';state.pad=0;
 g.switchRealm(true);
 g.clearCombatEffects();
 warp(g.player,center);
 g.notice('DAY ONE · GRAVITY SET TO 20×');
 g.save();
}
function interact(){
 if(landed())return surface().interact();
 if(!nearby())return false;
 if(!state.stage){
  sequence([
   ['Bulma','We’ll take Kami’s ship. I want to reach Namek before anyone else finds those Dragon Balls.', 'departure'],
   ['Gohan','I’m going with you. Piccolo saved me. I want to bring him back.', 'departure'],
   ['Krillin','And I’ll get him there in one piece. We’ll send our position when we land.', 'launch'],
   ['Raditz','I promised to help Earth. If the fleet that ruled us is after those Dragon Balls, I can do more by going with you.', 'brothers'],
   ['Goku','Then come with me. Dr. Brief fitted my old ship with a gravity chamber. We’ll train the whole way there.', 'brothers']
  ],enter);
 }else if(state.stage==='spar-ready'){
  sequence([
   ['Raditz',state.round?'I know how you move at seventy-five. Let’s see what changes at a hundred.':'The pulse drill is done. Set it to seventy-five and try those moves against me.', 'cabin'],
   ['Goku',state.round?'One last round. Let’s see what we’ve got left when Namek comes into view.':'All right. Don’t hold back just because we’re on the same side.', 'cabin']
  ],g=>{
   state.stage='spar';warp(g.player,center);g.clearCombatEffects();
   g.notice('DAY '+(state.round?6:4)+' · SPAR AT '+gravity()+'× GRAVITY');g.save();
  });
 }else{
  image('namek-shore');
  sequence([
   ['Bulma','We’ve landed. The clouds are clearing. I’m sending you our coordinates before we move inland.', 'approach'],
   ['Raditz','Signal locked. Hold on, Kakarot. We’re coming down.', 'landing']
  ],g=>{
   state.stage='landed';warp(g.player,landing);g.clearCombatEffects();
   g.notice('PLANET NAMEK · LANDING SITE');g.save();
  });
 }
 return true;
}
function addSpar(g){
 g.spawnEnemy({...spar,kind:'raditz',...round(),radius:105,
  boss:true,bossName:'Raditz · '+gravity()+'× Spar',shipSpar:true,commitWindup:true});
}
function update(dt){
 if(!active())return;
 if(landed()){surface().update(dt);return}
 const g=game(),p=g.player;
 if(state.stage==='footwork'&&near(p,pads[state.pad],11)){
  if(++state.pad===pads.length){
   state.stage='focus';g.notice('DAY TWO · 50× GRAVITY · STEADY YOUR KI');
  }else g.notice('FOOTWORK · '+state.pad+' / '+pads.length);
  g.save();
 }else if(state.stage==='focus'){
  progress=near(p,focusPads[state.focusPad],13)&&g.charging()?progress+dt:0;
  if(progress>=FOCUS_SECONDS){
   progress=0;
   if(++state.focusPad===focusPads.length){
    state.stage='pulse';pulseTime=PULSE_SECONDS;
    g.notice('DAY THREE · 60× GRAVITY · REACH THE SAFE RING');
   }else g.notice('MOVE TO THE NEXT KI STATION');
   g.save();
  }
 }else if(state.stage==='pulse'){
  pulseTime-=dt;
  pulseFlash=Math.max(0,pulseFlash-dt);
  if(pulseTime<=0){
   const safe=near(p,pulsePads[state.pulse],15);
   pulseTime=PULSE_SECONDS;pulseFlash=.32;
   if(safe){
    if(++state.pulse===pulsePads.length){
     state.stage='spar-ready';
     g.notice('PULSES EVADED · TALK TO RADITZ');
    }else g.notice('PULSE EVADED · MOVE TO THE NEXT RING');
    g.save();
   }else{
    p.ki=Math.max(0,p.ki-p.mki*.12);p.kiDelay=Math.max(p.kiDelay,1.4);
    g.notice('PULSE HIT · KI LOST · TRY THIS RING AGAIN');
   }
  }
 }else if(state.stage==='spar'){
  if(!g.enemies().some(e=>e.id===spar.id))addSpar(g);
 }
}
function onDefeat(enemy){
 if(state.stage!=='spar'||enemy.id!==spar.id)return;
 const g=game();g.clearCombatEffects();
 if(state.round===0){
  state.round=1;state.stage='spar-ready';
  g.notice('FIRST SPAR WON · REPORT TO THE CONSOLE');
 }else{
  state.stage='arrival-ready';
  g.grantExperience(200);g.notice('GRAVITY TRAINING COMPLETE · NAMEK IN SIGHT');
 }
 g.save();
}
function retry(){
 if(landed())return surface().retry();
 if(state.stage!=='spar')return false;
 const g=game(),p=g.player;
 g.removeEnemy(spar.id);g.clearCombatEffects();warp(p,center);
 Object.assign(p,{hp:p.max,ki:p.mki,hurt:0,inv:1});
 state.stage='spar-ready';g.notice('REST, THEN TALK TO RADITZ TO TRY AGAIN');g.save();
 return true;
}
function solid(x,y){
 if(landed())return surface().solid(x,y);
 return ((x-700)/83)**2+((y-548)/48)**2>1;
}
function save(){
 const p=game()?.player;
 return {...state,surface:landed()?surface().save():null,position:active()&&p&&!solid(p.x,p.y)?{x:p.x,y:p.y}:landed()?surface().lastLand():state.position};
}
function load(data){
 surface().load(data?.surface);
 state=fresh();progress=0;shot=null;action=null;
 if(!root.KiExpeditionPrep?.completed()||!steps.includes(data?.stage))return;
 state.stage=data.stage;
 state.focusPad=clamp(Number.isInteger(data.focusPad)?data.focusPad:0,0,focusPads.length-(state.stage==='focus'?1:0));
 state.pulse=clamp(Number.isInteger(data.pulse)?data.pulse:0,0,pulsePads.length-(state.stage==='pulse'?1:0));
 state.round=data.round===1||(data.round===undefined&&['spar-ready','spar','arrival-ready','landed'].includes(data.stage))?1:0;
 pulseTime=PULSE_SECONDS;
 state.pad=clamp(Number.isInteger(data.pad)?data.pad:0,0,state.stage==='footwork'?pads.length-1:pads.length);
 const pos=state.stage==='landed'?root.KiNamekGeo.migrate(data.position,data.surface?.coords):data.position;
 if(Number.isFinite(pos?.x)&&Number.isFinite(pos?.y)&&!solid(pos.x,pos.y))state.position=pos;
}
function resume(){
 if(!active()||!ready())return false;
 const g=game();g.switchRealm(true);g.clearCombatEffects();
 warp(g.player,state.position||(state.stage==='landed'?landing:center));
 if(landed())surface().resume();
 return true;
}
function marker(c,at,color,fraction=1){
 c.save();c.strokeStyle=color;c.lineWidth=2;
 c.beginPath();c.ellipse(at.x,at.y,11,7,0,0,Math.PI*2*fraction);c.stroke();
 c.fillStyle=color;c.globalAlpha=.15;
 c.beginPath();c.ellipse(at.x,at.y,11,7,0,0,Math.PI*2);c.fill();
 c.restore();
}
function background(c,x,y,w,h){
 if(landed()){surface().background(c,x,y,w,h);return}
 const bg=image('gravity-chamber');
 c.fillStyle='#192637';c.fillRect(x,y,w,h);
 const view=cabinMap;
 if(bg.naturalWidth)c.drawImage(bg,view.x,view.y,view.w,view.h);
 const at=target();
 if(state.stage==='pulse'&&at){
  c.save();
  c.fillStyle='rgba(238,116,78,'+(.10+.27*(1-pulseTime/PULSE_SECONDS)+pulseFlash*.9)+')';
  c.beginPath();c.ellipse(center.x,548,83,48,0,0,Math.PI*2);
  c.moveTo(at.x+15,at.y);c.ellipse(at.x,at.y,15,12,0,0,Math.PI*2);
  c.fill('evenodd');c.restore();
 }
 if(at&&state.stage!=='spar'){
  marker(c,at,'#27b4da');
  if(state.stage==='focus'&&progress>0)marker(c,at,'#f69e50',progress/FOCUS_SECONDS);
  if(state.stage==='pulse')marker(c,at,'#f8ca74',pulseTime/PULSE_SECONDS);
 }
}
function map(c,viewport){
 const {width,height}=c.canvas;
 if(landed()){surface().map(c,viewport);return}
 const view=cabinMap;
 const scale=Math.min(width/view.w,height/view.h);
 const bg=image('gravity-chamber');
 c.clearRect(0,0,width,height);
 c.fillStyle='#142639';c.fillRect(0,0,width,height);
 c.save();c.translate((width-view.w*scale)/2,(height-view.h*scale)/2);c.scale(scale,scale);
 if(bg.naturalWidth)c.drawImage(bg,0,0,view.w,view.h);
 const next=target(),p=game().player,point=4/Math.max(scale,.05);
 if(next){
  c.fillStyle='#ffcd5f';
  c.fillRect(next.x-view.x-point/2,next.y-view.y-point/2,point,point);
 }
 c.fillStyle='#eafffd';c.strokeStyle='#183042';c.lineWidth=1.5/scale;
 c.beginPath();c.arc(p.x-view.x,p.y-view.y,point/2,0,Math.PI*2);c.fill();c.stroke();
 c.restore();
}
function actors(){
 if(landed())return surface().actors(drawShip);
 if(state.stage==='spar')return [];
 const p=state.stage==='spar-ready'||state.stage==='arrival-ready'?{x:718,y:510}:{x:742,y:533};
 return [{...p,storyDraw:c=>root.KiCast?.draw(c,'raditz',p.x,p.y,{dir:'left'})}];
}
function drawShip(c,x,y,width){
 const ship=image('capsule-ship');if(!ship.naturalWidth)return;
 const height=width*ship.naturalHeight/ship.naturalWidth;
 c.drawImage(ship,x-width/2,y-height,width,height);
}
function cutscene(){if(landed())return surface().cutscene();return action?.isConnected&&action.closest('dialog')?.open?shot:null}
function paint(c,w,h,place){
 if(place==='surface'||place==='village'||place==='elder'||place==='relay'){surface().paint(c,w,h,place);return}
 const elapsed=Math.max(0,(performance.now()-shotAt)/1000);
 const t=1-Math.exp(-elapsed*1.85),space=place==='launch'||place==='approach';
 const portraitOffset=w<h?h*.15:0;
 if(place==='landing'){paintLanding(c,w,h,elapsed);return}
 if(place==='cabin'||place==='brothers'){
  const bg=image('gravity-chamber');
  c.fillStyle='#182536';c.fillRect(0,0,w,h);
  if(bg.naturalWidth){
   const scale=Math.max(w/bg.naturalWidth,h/bg.naturalHeight);
   c.drawImage(bg,(w-bg.naturalWidth*scale)/2,0,bg.naturalWidth*scale,bg.naturalHeight*scale);
  }
  root.KiCast?.draw(c,'goku',w*.41,h*.58-portraitOffset,{dir:'right',talk:shotSpeaker==='Goku'});
  root.KiCast?.draw(c,'raditz',w*.59,h*.57-portraitOffset,{dir:'left',talk:shotSpeaker==='Raditz'});
  return;
 }
 const sky=c.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,space?'#0a1430':'#594970');sky.addColorStop(1,space?'#263b61':'#e3a583');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 if(space){
  c.fillStyle='#f0ede1';
  for(let i=0;i<48;i++){
   const x=((i*101+12)-elapsed*(i%5+2))%w;
   c.globalAlpha=.35+(i%7)*.095;c.fillRect(x<0?x+w:x,(i*79)%h,i%9===0?2:1,1);
  }
  c.globalAlpha=1;
  if(place==='approach'){
   paintPlanet(c,w,h,t,elapsed);
  }
  const shipX=w*(.30+.28*t),shipY=h*(.53-.15*t)-portraitOffset*.45;
  const width=Math.min(w*.44,h*.37)*(1-.45*t);
  c.save();c.translate(shipX,shipY);c.rotate(.23);
  const exhaust=width*(.36+.08*Math.sin(elapsed*26));
  const plume=c.createLinearGradient(0,-width*.10,0,exhaust);
  plume.addColorStop(0,'#fffdcb');plume.addColorStop(.38,'#6edafa');plume.addColorStop(1,'#428cff00');
  c.fillStyle=plume;
  c.beginPath();c.moveTo(-width*.13,-width*.08);c.quadraticCurveTo(-width*.08,exhaust*.76,0,exhaust);
  c.quadraticCurveTo(width*.08,exhaust*.76,width*.13,-width*.08);c.fill();
  drawShip(c,0,0,width);c.restore();
  return;
 }
 c.fillStyle='#68835b';c.beginPath();c.ellipse(w*.37,h*.68-portraitOffset,w*.81,h*.24,0,0,Math.PI*2);c.fill();
 drawShip(c,w*.71,h*.62-portraitOffset,Math.min(w*.52,h*.47));
 root.KiCast?.draw(c,'bulma',w*.25,h*.63-portraitOffset,{dir:'right',talk:shotSpeaker==='Bulma'});
 root.KiCast?.draw(c,'gohan',w*.40,h*.66-portraitOffset,{dir:'right',talk:shotSpeaker==='Gohan'});
 root.KiCast?.draw(c,'krillin',w*.50,h*.62-portraitOffset,{dir:'right'});
}
function paintPlanet(c,w,h,t,elapsed){
 const x=w*.74,y=h*.29,r=Math.min(w*.22,h*.31)*(.85+t*.15);
 const halo=c.createRadialGradient(x,y,r*.88,x,y,r*1.18);
 halo.addColorStop(0,'#aaffc6');halo.addColorStop(1,'#5fefd800');
 c.fillStyle=halo;c.beginPath();c.arc(x,y,r*1.18,0,Math.PI*2);c.fill();
 c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
 c.fillStyle='#4fbc9d';c.fillRect(x-r,y-r,r*2,r*2);
 const continentalEdges=[
  [[-.93,-.58],[-.69,-.75],[-.43,-.67],[-.33,-.54],[-.12,-.49],[-.18,-.32],[-.44,-.24],[-.54,-.10],[-.71,-.18],[-.83,-.30],[-1,-.34]],
  [[.16,-.50],[.40,-.61],[.48,-.44],[.78,-.34],[.92,-.13],[.73,-.08],[.62,.15],[.37,.20],[.18,.08],[.29,-.12],[.10,-.26]],
  [[-.28,.34],[-.02,.27],[.14,.40],[.45,.36],[.64,.53],[.46,.69],[.32,.77],[.03,.70],[-.09,.60],[-.41,.59]]
 ];
 for(const coast of continentalEdges){
  c.fillStyle='#a2d981';c.strokeStyle='#c6eda088';c.lineWidth=r*.025;
  c.beginPath();
  coast.forEach(([dx,dy],i)=>i?c.lineTo(x+r*dx,y+r*dy):c.moveTo(x+r*dx,y+r*dy));
  c.closePath();c.fill();c.stroke();
 }
 c.strokeStyle='#e5ffd491';c.lineWidth=Math.max(1,r*.06);c.lineCap='round';
 for(let i=0;i<3;i++){
  const drift=Math.sin(elapsed*.6+i)*r*.13,cy=y+r*(i*.48-.5);
  c.beginPath();c.moveTo(x-r*.87+drift,cy);
  c.quadraticCurveTo(x-r*.23+drift,cy+r*.12,x+r*.32+drift,cy-r*.13);c.stroke();
 }
 const shade=c.createLinearGradient(x-r,y-r,x+r,y+r);
 shade.addColorStop(0,'#f2ffba9b');shade.addColorStop(.52,'#253b5000');shade.addColorStop(1,'#12284cc9');
 c.fillStyle=shade;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function paintLanding(c,w,h,elapsed){
 const shore=image('namek-shore');
 c.fillStyle='#96ce63';c.fillRect(0,0,w,h);
 if(shore.naturalWidth){
  const scale=Math.max(w/shore.naturalWidth,h/shore.naturalHeight);
  const pan=(1-Math.exp(-elapsed*.85))*h*.025;
  const sh=shore.naturalHeight*scale;
  c.drawImage(shore,(w-shore.naturalWidth*scale)/2,Math.min(0,(h-sh)/2+pan),shore.naturalWidth*scale,sh);
 }
 const x=w*.53,y=h*(w<h?.50:.62),width=Math.min(w*.42,h*.40);
 const descent=clamp(elapsed/1.25,0,1);
 const shadowScale=.4+.6*descent;
 c.fillStyle='rgba(43,65,32,'+(.13+.17*descent)+')';
 c.beginPath();c.ellipse(x,y,width*.45*shadowScale,width*.10*shadowScale,0,0,Math.PI*2);c.fill();
 const dust=clamp((elapsed-1.04)/.68,0,1);
 if(dust>0&&dust<1){
  c.save();c.globalAlpha=.64*Math.sin(Math.PI*dust);c.fillStyle='#fff4ca';
  for(let i=0;i<7;i++){
   const angle=i*Math.PI*2/7;
   c.beginPath();c.ellipse(x+Math.cos(angle)*width*dust*.68,y+Math.sin(angle)*width*dust*.21,
    width*(.06+dust*.08),width*(.025+dust*.03),0,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 drawShip(c,x+(1-descent)*width*.15,y-(1-descent)**2*h*.35,width);
}
function journal(){
 if(!ready())return null;
 if(landed())return surface().journal();
 return {title:'The Road to Namek',steps:[{label:'Launch from Kame Coast',state:active()?'done':'current'},
 ...steps.slice(0,-1).map((step,i)=>({
  label:labels[step],state:state.stage===step?'current':steps.indexOf(state.stage)>i?'done':'pending'
 }))]};
}
root.KiNamekFlight={overlay:(c,x,y,w,h)=>{if(landed())surface().overlay?.(c,x,y,w,h)},active,objective,objectiveTarget:target,nearby,interact,cutscene,paint,drawShip,background,actors,solid,map,
 cabin:()=>({...cabinMap,image:image('gravity-chamber')}),
 landed,region:()=>landed()?surface().region(game().player.x,game().player.y):'Gravity Ship · '+gravity()+'×',
 trainingComplete:()=>['arrival-ready','landed'].includes(state.stage),
 speed:()=>({20:.78,50:.68,60:.67,75:.62,100:.56})[gravity()]??1,
 update,onDefeat,retry,save,load,resume,journal};
})(window);
