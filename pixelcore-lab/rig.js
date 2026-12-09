import {createFigure} from './engine/anim/figure.js';
import {createWalk,walkAt} from './engine/anim/actors.js';
import {createBiped} from './engine/anim/body.js';

// Original sculpt, following characters.md sections 3, 4 and 19.
// Rest coordinates: u forward, v up, z across. One root, one union outline.
const H=46, INK=0x191322;
const SKIN=[0x68332b,0xa85336,0xe18b54,0xffba7c,0xffe0a6];
const GI=[0x792b20,0xb7471b,0xe9751b,0xffa735,0xffd16b];
const NAVY=[0x10152e,0x202e56,0x344b83,0x5474b0,0x859ed1];
const BLACK=[0x11101c,0x202337,0x343c54,0x4f5d75,0x78869b];
const GOLD=[0x805019,0xb7811c,0xe8b72b,0xffdf57,0xfff4a8];
const RED=[0x702a24,0xb34b30,0xe18a4a,0xffcb75];
export function cardinalYaw(dx,dy){
 // Three-quarter side views retain volume, instead of a paper-thin profile.
 return Math.abs(dx)>Math.abs(dy)?(dx>0?.36:Math.PI-.36):(dy<0?-Math.PI/2:Math.PI/2);
}
export function makeRig(ssj=false,enemy=false){
 if(enemy)return createBiped({H:42,head:.29,build:1.25,skin:SKIN,top:NAVY,legs:BLACK,shoes:NAVY,hair:BLACK,outline:INK,sleeve:'short',belt:true,face:true,shadow:false});
 const hair=ssj?GOLD:BLACK;
 const cloth=(dim=0)=>({ramp:GI,dim,base:2,pattern:(u,v)=>((v<17&&Math.abs(u-.23*v)<.65)||(v>23&&v<30&&Math.abs(u+.27*(v-23))<.65))?-1:0});
 const fig=createFigure({size:[100,94],root:[50,78],outline:INK,light:[-.65,-.8],parts:{
  armFar:{ramp:SKIN,dim:1},sleeveFar:{ramp:GI,dim:1},cuffFar:{ramp:NAVY,dim:1},handFar:{ramp:SKIN,dim:1},
  legFar:cloth(1),bootFar:{ramp:NAVY,dim:1},trimFar:{ramp:RED,dim:1},
  legNear:cloth(),bootNear:{ramp:NAVY},trimNear:{ramp:RED},
  torso:cloth(),undershirt:{ramp:NAVY},lapel:{ramp:GI,join:'torso',seam:false},sash:{ramp:NAVY},
  neck:{ramp:SKIN},head:{ramp:SKIN},ear:{ramp:SKIN,join:'head'},hair:{ramp:hair},locks:{ramp:hair,join:'hair',seam:false},
  sleeveNear:{ramp:GI},armNear:{ramp:SKIN},cuffNear:{ramp:NAVY},handNear:{ramp:SKIN}
 }});
 const P=fig.part,W=createWalk({stance:.62,halfStride:7.75,lift:2.8,bob:1});
 const pose={yaw:Math.PI/2,legs:'stand',stride:0,breath:0,bow:0,lean:0,crouch:0,bob:0,hands:new Float64Array(4).fill(NaN),feet:new Float64Array(4).fill(NaN)};
 const A=new Float64Array(2),marks=[];
 function poly(points,id){fig.poly(points.map(p=>p[0]),points.map(p=>p[1]),points.length,id)}
 function mark(u,v,z,w,h,color){fig.z(z);fig.at(u,v,A);marks.push([Math.round(A[0]),Math.round(A[1]),w,h,color]);}
 function build(){
  const p=pose,walking=p.legs==='walk';walkAt(W,p.stride||0);
  const b=Math.round((walking?W.body:0)+p.bob-p.crouch),hip=20+b,sh=34+b,head=40+b+Math.round(p.breath*.65),bend=p.bow*10;
  const yaw=Number.isFinite(p.yaw)?p.yaw:Math.PI/2;
  fig.begin({yaw,shear:p.lean||0,sy:1});marks.length=0;
  const near=Math.cos(yaw)<0?1:0,far=1-near;
  function leg(i,front){
   const sign=i===0?1:-1,z=sign*4.7;
   const u=Number.isFinite(p.feet[i*2])?p.feet[i*2]:(walking?W.u[i]:sign*2);
   const v=Number.isFinite(p.feet[i*2+1])?p.feet[i*2+1]:(walking?W.v[i]:0);
   fig.z(z);fig.limb(sign*1.4,hip,u,4+v,9.3,9.3,1,4.7,4.2,2.8,front?P.legNear:P.legFar);
   const x=fig.joint.eu,y=fig.joint.ev;
   fig.solid(1.1);
   fig.ellipse(x,y+1.1,2.8,3.8,front?P.bootNear:P.bootFar);
   fig.ellipse(x+1.8,y-2,3.9,1.8,front?P.bootNear:P.bootFar);
   fig.ellipse(x,y+3.4,2.7,.7,front?P.trimNear:P.trimFar);
   fig.solid(0);
  }
  function arm(i,front){
   const sign=i===0?1:-1,z=sign*8.6;
   const swing=walking?Math.sin(p.stride*Math.PI*2+i*Math.PI)*4.6:0;
   const u=Number.isFinite(p.hands[i*2])?p.hands[i*2]:bend+1.1+swing;
   const v=Number.isFinite(p.hands[i*2+1])?p.hands[i*2+1]:sh-12.8;
   fig.z(z);fig.limb(bend+sign*.9,sh,u,v,7.1,6.8,-1,2.9,2.6,2.2,front?P.armNear:P.armFar);
   const ju=fig.joint.ju,jv=fig.joint.jv,eu=fig.joint.eu,ev=fig.joint.ev;
   fig.capsule(bend+sign*.9,sh,ju*.65+(bend+sign*.9)*.35,jv*.65+sh*.35,3.4,3.0,front?P.sleeveNear:P.sleeveFar);
   const len=Math.hypot(eu-ju,ev-jv)||1,dx=(eu-ju)/len,dy=(ev-jv)/len;
   fig.capsule(eu-dx*2.8,ev-dy*2.8,eu-dx*1.1,ev-dy*1.1,2.55,2.45,front?P.cuffNear:P.cuffFar);
   fig.solid(1);fig.ellipse(eu+dx*.55,ev+dy*.55,2.5,2.55,front?P.handNear:P.handFar);fig.solid(0);
  }
  arm(far,false);leg(far,false);leg(near,true);
  fig.z(0);fig.solid(1.24);
  poly([[bend-7,sh],[bend+6,sh],[bend+7,sh-4],[3.8,hip+2],[5,hip-1],[-5.2,hip-1],[-3.9,hip+2],[bend-7.5,sh-4]],P.torso);
  if(fig.front>-.2){
   poly([[bend-4.1,sh+.2],[bend+4.4,sh+.2],[bend+.8,sh-8]],P.undershirt);
   fig.z(-2.5);fig.solid(.65);poly([[bend-4.6,sh],[bend-2.4,sh],[bend+1.2,sh-8],[bend-.7,sh-9]],P.lapel);
   fig.z(0);fig.solid(1.2);
  }
  fig.ellipse(0,hip+1.8,6.1,1.6,P.sash);
  fig.z(0);fig.solid(1);fig.ellipse(bend,sh+1.5,2.8,2.7,P.neck);
  // Angular jaw, broad temples, visible ears; not a circular stock head.
  const x=bend+1.1;
  poly([[x-5,head+4],[x+4.5,head+4],[x+5.6,head+1],[x+4.8,head-3],[x+1.8,head-6],[x-2.7,head-5.6],[x-5.3,head-2]],P.head);
  for(const z of [-4.9,4.9]){fig.z(z);fig.solid(.9);fig.ellipse(x-1.3,head-1.5,1.6,2.1,P.ear);}
  fig.z(0);fig.solid(1.05);
  if(fig.front<-.25)fig.ellipse(x-.7,head+.5,6,6,P.hair);
  else fig.ellipse(x-1.5,head+4.1,5.9,3.5,P.hair);
  // Sculpt each lock with a broad root and a tapered tip, in its own lateral plane.
  const locks=ssj?[
   [-4,-4,3,-7,11,-1,6],[-2,-3,5,-3,15,1,7],[0,-1,5,1,17,3,6],[3,0,4,6,13,5,5],[5,2,3,9,9,5,3]
  ]:[
   [-5,-4,2,-11,7,-3,6],[-3,-4,4,-10,12,0,7],[0,-2,5,-5,15,3,7],[3,0,4,3,13,5,5],[5,2,3,9,8,5,2]
  ];
  for(const [z,a,c,d,e,f,g] of locks){fig.z(z);fig.solid(.85);poly([[x+a,head+c],[x+d,head+e],[x+f,head+g]],P.locks);}
  if(fig.front>-.2){
   fig.z(2.1);fig.solid(.7);poly([[x+1,head+5],[x+5.5,head+5],[x+4,head+.5]],P.locks);
  }
  fig.z(0);fig.solid(0);arm(near,true);fig.z(0);fig.finish();
  // Facial accents use exact pixel clusters, placed on the projected face.
  if(fig.front>-.22){
   const eye=ssj?0x208c83:INK;
   const zs=fig.front>.55?[-2.35,2.35]:[near===0?2.35:-2.35];
   for(const z of zs){mark(x+3.2,head+.1,z,2,1,INK);mark(x+3.5,head-1.1,z,1,1,eye);}
   mark(x+3.1,head-3.6,0,2,1,0x8b4535);
  }
  fig.z(0);
 }
 function draw(r,x,y){
  const b=r.batch,rx=Math.round(x),ry=Math.round(y);b.style({z:.4,occ:0,emis:0,emisGI:null,outline:null,shade:'flat'});fig.draw(b,rx,ry);
  for(const [mx,my,w,h,c] of marks)b.rect(rx+mx,ry+my,w,h,c);
 }
 return {H,fig,pose,build,draw};
}
