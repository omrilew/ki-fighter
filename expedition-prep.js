/* Namek expedition preparations after Earth’s defense. */
(function(root){
'use strict';
const title='A Signal from Namek';
const start={x:2470,y:236};
const workshop={x:1660,y:258};
const parts=[
 {id:'pod-scanner',x:2170,y:226,label:'Read the pod’s navigation log',
  asset:'20_items_ui/item-scouter.png',width:19,
  text:'The damaged reader still works. Its last flight log identifies a route through this sector. Bulma can combine it with the coordinates from Kami’s lookout.'},
 {id:'reserve-kit',x:1904,y:246,label:'Recover the emergency kit',
  asset:'27_world/scenery/crate.png',width:23,
  text:'The spare batteries and medical supplies survived the fighting. The seals are intact.'}
];
const game=()=>root.KiGame;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fresh=()=>({briefed:false,parts:new Set(),complete:false,checkpoint:null});
let state=fresh();
const sprites=new Map();

function available(){
 return !!root.KiSaiyanArrival?.completed()&&!root.KiOtherWorld?.active;
}
const briefingSpeaker=()=>root.KiSaiyanArrival?.piccoloFell()?'Krillin':'Piccolo';
const briefingLabel=()=>`Speak to ${briefingSpeaker()} at Standoff Ridge`;
function remaining(){
 return parts.filter(part=>!state.parts.has(part.id));
}
function targets(){
 if(!available()||state.complete)return [];
 if(!state.briefed)return [start];
 const pending=remaining();
 return pending.length?pending:[workshop];
}
function objectiveTarget(){
 const spots=targets(),p=game()?.player;
 if(!p||spots.length<2)return spots[0]||null;
 return distance(p,spots[0])<=distance(p,spots[1])?spots[0]:spots[1];
}
function objective(){
 if(!available())return '';
 if(state.complete)return 'Namek expedition ready';
 if(!state.briefed)return briefingLabel();
 const pending=remaining();
 if(!pending.length)return 'Bring the route data and emergency kit to Bulma';
 return pending.length===2?'Recover the pod’s navigation log and the emergency kit':pending[0].label;
}
function nearby(){
 const p=game()?.player;
 return !!p&&targets().some(spot=>distance(p,spot)<26);
}
function journal(){
 if(!available())return null;
 const pending=remaining();
 return {title,steps:[
  {label:briefingLabel(),state:state.briefed?'done':'current'},
  ...parts.map(part=>({label:part.label,state:state.parts.has(part.id)?'done':state.briefed?'current':'pending'})),
  {label:'Bring the route data and emergency kit to Bulma',
   state:state.complete?'done':state.briefed&&!pending.length?'current':'pending'},
 ]};
}
function show(speaker,line,label,complete){
 const g=game();
 g.dialog(speaker,line,[{label,primary:true,run:()=>{
  g.closeDialog();
  complete(g);
 }}]);
}
function advance(g,message){
 root.KiAudio?.sfx('quest');
 g.notice(message);
 g.save();
}
function interact(){
 if(!nearby())return false;
 const g=game();
 if(!state.briefed){
  show(briefingSpeaker(),'Kami’s people came from Namek. If they made Dragon Balls here, they may have made another set there. Read the flight log from the pod in the ravine and take the emergency kit from the coast shelter. Bulma will need both before anyone leaves.','Start preparations',game=>{
   if(state.briefed)return;
   state.briefed=true;
   state.checkpoint='ridge';
   advance(game,'A SIGNAL FROM NAMEK · PREPARE THE EXPEDITION');
  });
 }else{
  const part=remaining().find(item=>distance(g.player,item)<26);
  if(part){
   show(part.label,part.text,'Collect',game=>{
    if(state.parts.has(part.id))return;
    state.parts.add(part.id);
    state.checkpoint=part.id;
    advance(game,remaining().length?'EXPEDITION COMPONENT RECOVERED':'PREPARATIONS COMPLETE · FIND BULMA AT KAME COAST');
   });
  }else{
   show('Bulma','The route checks out, and we have enough power and supplies to get there. I’ll finish calibrating the ship. We can make it to Namek and find out if there are Dragon Balls there.','Finish preparations',game=>{
    if(state.complete||remaining().length)return;
    state.complete=true;
    state.checkpoint=null;
    game.grantExperience(160);
    advance(game,'NAMEK EXPEDITION READY · +160 XP');
   });
  }
 }
 return true;
}
function drawPart(c,part){
 let image=sprites.get(part.id);
 if(!image){
  image=new Image();
  image.src='assets/ki-fighter-art-library/master-art-pack/'+part.asset;
  sprites.set(part.id,image);
 }
 if(!image.naturalWidth)return;
 const h=image.naturalHeight*part.width/image.naturalWidth;
 c.drawImage(image,part.x-part.width/2,part.y-h,part.width,h);
}
function objects(){
 if(!available()||state.complete)return [];
 if(!state.briefed)return root.KiSaiyanArrival?.piccoloFell()?[{...start,conversation:true,storyDraw:c=>root.KiCast?.draw(c,'krillin',start.x,start.y,{dir:'down'})}]:[];
 return remaining().map(part=>({x:part.x,y:part.y,storyDraw:c=>drawPart(c,part)}));
}
function save(){
 return {briefed:state.briefed,parts:[...state.parts],complete:state.complete,checkpoint:state.checkpoint};
}
function load(data){
 const briefed=data?.briefed===true;
 const recovered=Array.isArray(data?.parts)?data.parts:[];
 const found=new Set(briefed?parts.filter(part=>recovered.includes(part.id)).map(part=>part.id):[]);
 const complete=briefed&&data.complete===true&&found.size===parts.length;
 const checkpoint=briefed&&!complete&&(data.checkpoint==='ridge'||found.has(data.checkpoint))?data.checkpoint:null;
 state={briefed,parts:found,complete,checkpoint};
}

function resume(){
 if(!available()||state.complete||!state.checkpoint)return;
 const p=game()?.player;
 const at=state.checkpoint==='ridge'?start:parts.find(part=>part.id===state.checkpoint);
 if(p&&at)Object.assign(p,{x:at.x,y:at.y+12,vx:0,vy:0,fly:false});
}

root.KiExpeditionPrep={title,completed:()=>state.complete,objective,objectiveTarget,ownsKrillin:()=>available()&&!state.briefed&&briefingSpeaker()==='Krillin',nearby,interact,objects,journal,save,load,resume};
})(window);
