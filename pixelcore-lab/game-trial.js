import {cardinalYaw,makeRig} from './rig.js';

// The lab's biped can draw through a Canvas2D batch. The campaign supplies
// heading, travelled distance and the existing world-space foot position.
const rig=makeRig();
const colors=new Map();
let context;
const batch={
 style(){},
 rect(x,y,width,height,color){
  if(!colors.has(color))colors.set(color,'#'+(color>>>0).toString(16).padStart(6,'0').slice(-6));
  context.fillStyle=colors.get(color);
  context.fillRect(Math.round(x),Math.round(y),width,height);
 }
};

export function drawLocomotion(c,fighter,state,time){
 const pose=rig.pose;
 const {fx,fy}=fighter;
 pose.yaw=cardinalYaw(fx,fy);
 pose.legs=state==='walk'?'walk':'stand';
 pose.stride=(fighter.walkDistance||0)/25;
 pose.breath=Math.sin(time*4);
 pose.bow=state==='walk'?.08:0;
 rig.build();
 c.save();
 try{
  const x=Math.round(fighter.x),y=Math.round(fighter.y);
  c.fillStyle='#16291f90';
  c.beginPath();
  c.ellipse(x,y+3,8,3,0,0,Math.PI*2);
  c.fill();
  context=c;
  rig.draw({batch,time},x,y+3);
 }finally{
  context=null;
  c.restore();
 }
}
