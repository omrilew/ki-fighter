/* Namek's restoration and the departure for Yardrat. */
(function(root){
'use strict';
const {at}=root.KiNamekGeo;
const hideout=at(1127,441),village=at(1108,323),dock=at(725,525);
const targets={friezaFinalBeyond:hideout,namekRestore:village,namekDeparture:dock};
const objectives={friezaFinalBeyond:'Collect Bulma’s Dragon Balls',namekRestore:'Bring the Dragon Balls to Dende',
 namekDeparture:'Meet the brothers at the ship',yardratBound:'Yardrat awaits'};
const beats={
 friezaFinalBeyond:[
  ['Bulma','The planet’s steady. We ran a full scan. Namek is going to live.'],
  ['Bulma','Krillin recovered three Dragon Balls on the shoal. Here are two more. Dende has the last pair in Moori’s village.'],
  ['Goku','Seven again. Let’s bring everyone home.']
 ],
 namekRestore:[
  ['Dende','All seven are here. Grand Elder, I hope you can hear me.'],
  ['Porunga','I hear you, child of Namek. Speak your wishes.'],
  ['Dende','Bring back everyone Frieza and his soldiers killed here, and all who died protecting Namek.'],
  ['Porunga','Their lives are restored. Speak your second wish.'],
  ['Dende','Restore the homes, fields, and springs the fighting destroyed.'],
  ['Porunga','The land is whole again. One wish remains.'],
  ['Dende','Bring the scattered survivors home, to the villages where they belong.'],
  ['Grand Elder Guru','Dende. You brought our people back. Now we can rebuild our lives.'],
  ['Piccolo','Look at that. Lights in the houses again.']
 ],
 namekDeparture:[
  ['Bulma','The Force marked a world called Yardrat for invasion. It’s in their navigation logs.'],
  ['Raditz','Then we’d better get there first and warn them.'],
  ['Vegeta','I saw you two fight together. I want to learn how you knew where the other would be.'],
  ['Goku','Come with us, then. We’ll find out what the Yardrats can teach all three of us.'],
  ['Bulma','Coordinates locked. Next stop, Yardrat.']
 ]
};
const cues={namekRestore:{1:[180,'portal'],3:[160,'levelUp'],4:[480,'quest'],6:[440,'pickup']},
 namekDeparture:{4:[320,'takeoff']}};
const holds={namekRestore:[0,1550,1000,1250,1100,1250,1150,1100],namekDeparture:[0,0,0,0,2350]};
const next={friezaFinalBeyond:'namekRestore',namekRestore:'namekDeparture',namekDeparture:'yardratBound'};
const active=stage=>Object.hasOwn(objectives,stage);
const restored=stage=>stage==='namekDeparture'||stage==='yardratBound';
const clamp=t=>Math.max(0,Math.min(1,t));
const litWindows=({x,y})=>[[x-14,y-21],[x+13,y-17]];
function home(c,hut,damaged,lit=false){
 const {x,y,hall}=hut;
 if(damaged&&!hall){
  c.save();
  c.fillStyle='#675745';c.beginPath();c.ellipse(x,y-3,23,10,0,0,Math.PI*2);c.fill();
  root.KiNamekVisuals.draw(c,'rocks',x-9,y,26);
  root.KiNamekVisuals.draw(c,'rocks',x+12,y-1,22);
  c.restore();
  return;
 }
 root.KiNamekVisuals.building(c,hall?'hall':'hut',x,y,hall?60:53);
 if(lit){
  for(const [wx,wy] of litWindows(hut)){
   const light=c.createRadialGradient(wx,wy,1,wx,wy,10);
   light.addColorStop(0,'#ffcf75b0');light.addColorStop(1,'#ffcf7500');
   c.fillStyle=light;c.fillRect(wx-10,wy-10,20,20);
  }
 }
}
function garden(c,x,y,t,living){
 c.save();
 c.translate(x,y);
 for(let row=0;row<3;row++){
  const offset=(row-1)*6;
  c.fillStyle=living?'#796047':'#5e5044';
  c.beginPath();c.ellipse(0,offset,17,2.6,-.14,0,Math.PI*2);c.fill();
  if(!living)continue;
  for(let col=0;col<6;col++){
   const px=-13+col*5,py=offset-px*.14;
   c.fillStyle=col%3===0?'#ffe29a':'#84bd62';
   c.beginPath();c.ellipse(px,py-1.5,1.8,2.5,.18*Math.sin(t*2+col),0,Math.PI*2);c.fill();
  }
 }
 c.translate(40,13);
 c.fillStyle='#857564';c.beginPath();c.ellipse(0,0,13,7,0,0,Math.PI*2);c.fill();
 if(living){
  c.fillStyle='#4caeb3';c.beginPath();c.ellipse(0,-1,10,5,0,0,Math.PI*2);c.fill();
  c.strokeStyle='#d3f2dcaa';c.beginPath();c.ellipse(0,-1,2+3*(.5+.5*Math.sin(t*3)),2,0,0,Math.PI);c.stroke();
 }
 c.restore();
}
function villagePeople(c,x,y,t,showGuru,speaker,travel=0,guruOffset=-24){
 root.KiNamekVillage.drawDende(c,{x:x+21+travel,y:y+10,row:2,travel:Math.abs(travel*3)},t,!!travel,speaker==='Dende');
 if(showGuru)root.KiNamekElder.drawGuru(c,x+guruOffset,y-14,t,speaker==='Grand Elder Guru');
}
function actors(stage){
 const t=performance.now()/1000;
 if(stage==='namekRestore'||restored(stage))return [
  {y:village.y-8,storyDraw:c=>garden(c,village.x-68,village.y-16,t,restored(stage))},
  {y:village.y+10,storyDraw:c=>villagePeople(c,village.x,village.y,t,restored(stage),null,0,-52)},
  ...(stage==='namekDeparture'?[{y:dock.y+10,storyDraw:c=>root.KiCast.draw(c,'raditz',dock.x+10,dock.y+10,{dir:'left',t})},
   {y:dock.y-6,storyDraw:c=>root.KiEncounterSprites.draw(c,{x:dock.x+21,y:dock.y-6,variant:'saiyan-vegeta'},Math.PI,t)}]:[])
 ];
 return [];
}
function pulse(c,x,y,t,strength){
 if(!strength)return;
 c.save();c.globalAlpha=strength;
 c.fillStyle='#ffe6a789';c.strokeStyle='#ffe3a3';c.lineWidth=1.4;
 const p=t%1,r=5+70*p;
 c.beginPath();c.ellipse(x,y,r,r*.35,0,0,Math.PI*2);c.stroke();
 for(let i=0;i<18;i++){
  const q=(p+i*.139)%1,a=i*2.399;
  c.fillRect(x+Math.cos(a)*(10+q*56),y-q*67+Math.sin(a)*20,2,2);
 }
 c.restore();
}
function paint(c,w,h,background,scene,stage,drawVegeta){
 const {shot,speaker,line,start,sceneStart}=scene;
 const now=performance.now(),t=(now-start)/1000,elapsed=(now-sceneStart)/1000;
 const wish=stage==='namekRestore',launch=stage==='namekDeparture',mobile=w<h;
 // Desktop liftoff pulls back while the ship climbs, so the ship and Bulma (who speaks) stay in frame.
 const departure=launch&&line===4?clamp(t/2):0,lift=departure**2*(mobile?140:80);
 // Frame the cast closely before Porunga rises and after he leaves.
 // The wide shot keeps Porunga's head (about 186 units above the cast) in frame; on desktop it is
 // height-bound and fills the space down to the story box.
 const close=wish&&(line===0||line===8);
 const k=close?(mobile?w/145:h/190):wish?(mobile?Math.min(w/192,h*.48/204):h*.6/219):
  launch?(mobile?.99-.13*departure:.85-.30*departure):mobile?1.10:h/190;
 const baseline=wish?(mobile||close?h*.48:h*.03+186*k):launch?h*(mobile?.47:.50-.015*departure):h*.39;
 const {x,y}=shot,cameraY=close?y+8:y-lift*(mobile?.53:.36);
 const cameraX=launch&&mobile?x-13:x;
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-cameraX,-cameraY);
 background(c,cameraX-w/(2*k),cameraY-baseline/k,w/k,h/k,false);
 const staged=[];
 const draw=(id,dx,dy,options={})=>{staged.push({id,x:x+dx,y:y+dy});
  return root.KiCast.draw(c,id,x+dx,y+dy,{t:elapsed,dir:dx>0?'left':'right',talk:speaker.toLowerCase()===id,...options})};
 if(wish){
  const rise=line===1?clamp(t/1.25):line>1&&line<7?1:line===7?1-clamp(t/.85):0;
  const flare=[2,4,6].includes(line)?Math.sin(clamp(t/1.05)*Math.PI):0;
  c.fillStyle='rgba(16,29,48,'+rise*.46+')';c.fillRect(cameraX-w/(2*k),cameraY-baseline/k,w/k,h/k);
  const rebuilt=line>4||line===4&&t>=.52;
  for(const hut of root.KiNamekVillage.houses)home(c,hut,!rebuilt,rebuilt);
  garden(c,x-68,y-16,elapsed,rebuilt);
  root.KiNamekWishes.summon(c,shot,elapsed,rise,flare,speaker==='Porunga');
  if(line<8)root.KiNamekWishes.balls(c,shot,elapsed,rise*.9);
  const guru=line>=3,travel=line===7&&t<.75?22*(1-t/.75):0;
  villagePeople(c,x,y,elapsed,guru,speaker,travel);
  staged.push({id:'dende',x:x+21+travel,y:y+10},...guru?[{id:'guru',x:x-24,y:y-14}]:[]);
  draw('piccolo',-56,33);   // clear of Guru's cushion when he returns
  draw('goku',45,22);
  pulse(c,x,y,t,flare);
 }else if(launch){
  const shipX=700+departure*29,shipY=505-lift;
  if(departure){
   const length=12+departure*21+Math.sin(t*39)*2;
   const exhaust=c.createLinearGradient(shipX,shipY,shipX,shipY+length);
   exhaust.addColorStop(0,'#f6fbff');exhaust.addColorStop(.48,'#9cdbffbe');exhaust.addColorStop(1,'#66d9ff00');
   c.fillStyle=exhaust;c.beginPath();c.moveTo(shipX-7,shipY-4);
   c.quadraticCurveTo(shipX-7,shipY+length*.72,shipX,shipY+length);
   c.quadraticCurveTo(shipX+8,shipY+length*.55,shipX+7,shipY-4);c.fill();
  }
  const shipW=68-departure*13;
  root.KiNamekFlight.drawShip(c,shipX,shipY,shipW);
  staged.push({id:'ship',x:shipX,y:shipY,size:[shipW,shipW*.96]});
  const walk=line===3?clamp(t/.85):0;
  if(!departure){
   draw('goku',-19-14*walk,22-15*walk,{walk:walk>0&&walk<1});
   draw('raditz',14-16*walk,27-15*walk,{walk:walk>0&&walk<1});
   drawVegeta(c,{x:x+39-14*walk,y:y-5-13*walk,angle:Math.PI,talk:speaker==='Vegeta'},elapsed,walk>0&&walk<1);
   staged.push({id:'vegeta',x:x+39-14*walk,y:y-5-13*walk});
  }
  draw('bulma',-84,12);   // beside the ship, not under its hull
  pulse(c,700,505,t,.75*Math.sin(departure*Math.PI));
 }else{
  draw('bulma',22,4);
  draw('krillin',-35,5);
  draw('goku',-3,26);
 }
 root.KiNamekVisuals.note(c,staged);
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
root.KiNamekHomecoming={targets,objectives,beats,cues,holds,next,active,restored,home,actors,paint};
})(window);
