import {createBiped} from './engine/anim/body.js';

const H=46, skin=[0x542d26,0x99563e,0xd58b59,0xffbc82,0xffe0ad], orange=[0x632819,0xa84415,0xe36d17,0xffa42e,0xffce59], blue=[0x111d3b,0x243c72,0x345a9b,0x668ccb], black=[0x10101d,0x22243b,0x383e59,0x646a83], gold=[0x8a4812,0xc58a14,0xffcf27,0xffed74,0xfff9bb];
// Engine yaw is clockwise from right, matching the campaign's world axes.
export function cardinalYaw(dx,dy){
 return Math.abs(dx)>Math.abs(dy)?(dx>0?0:Math.PI):(dy<0?-Math.PI/2:Math.PI/2);
}

export function makeRig(ssj=false,enemy=false){
 const hair=ssj?gold:black;
 return createBiped({H:enemy?42:H,head:.29,build:1.25,skin,top:enemy?blue:orange,legs:enemy?black:orange,shoes:blue,hair,outline:0x211a24,sleeve:'short',belt:true,face:{eye:ssj?0x168b86:0x171622},brow:hair[0],shadow:false,parts:{spikes:{ramp:hair,layer:'head'},sash:{ramp:blue,layer:'body'}},add(fig,J,layer){
 if(layer==='head'&&!enemy){const u=J.headU,v=J.headV,r=J.headR;fig.z(0);fig.solid(1);for(let i=0;i<5;i++){const a=(i-2)*r*.48;fig.poly([u+a-r*.44,u+a+r*.55,u+a+(ssj?.12:-.5)*r],[v+r*.25,v+r*.42,v+r*(ssj?2.1:1.55)-Math.abs(i-2)*r*.22],3,fig.part.spikes)}}
 if(layer==='body'&&!enemy){fig.z(0);fig.solid(1);fig.ellipse(J.hipU,J.hipV+4,8,2,fig.part.sash)}
 }});
}
