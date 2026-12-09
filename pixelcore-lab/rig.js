import {createBiped} from './engine/anim/body.js';

// Art direction: compact GBA action-RPG silhouette, warm skin, orange gi,
// navy undershirt and boots, distinct swept base and upright SSJ hair.
const H=46;
const skin=[0x603026,0x9f5135,0xd9824e,0xffb878,0xffe0ac];
const orange=[0x70281b,0xaa4116,0xe36a18,0xffa32b,0xffce62];
const blue=[0x11192f,0x202e53,0x354d82,0x526fa9,0x869fd0];
const black=[0x11101b,0x1d2032,0x30384c,0x48536b,0x737f91];
const gold=[0x855019,0xbd8018,0xeab92b,0xffe15b,0xfff3a0];
const bootTrim=[0x742d20,0xb64b2b,0xe57d37,0xffc254];
export function cardinalYaw(dx,dy){
 return Math.abs(dx)>Math.abs(dy)?(dx>0?0:Math.PI):(dy<0?-Math.PI/2:Math.PI/2);
}
export function makeRig(ssj=false,enemy=false){
 const hair=ssj?gold:black;
 if(enemy)return createBiped({H:42,head:.29,build:1.25,skin,top:blue,legs:black,shoes:blue,hair,outline:0x211a24,sleeve:'short',belt:true,face:true,shadow:false});
 return createBiped({
  H,head:.255,build:1.12,hem:.35,skin,top:orange,legs:orange,shoes:blue,hair,
  outline:0x211728,sleeve:'short',belt:false,folds:4,
  face:{eye:ssj?0x168b86:0x191626,white:0xffefce,mouth:0x8e4937},brow:hair[0],shadow:false,
  parts:{
   undershirt:{ramp:blue,layer:'body',seam:false},
   sash:{ramp:blue,layer:'body',seam:false},
   spikes:{ramp:hair,layer:'head',join:'hair',seam:false},
   fringe:{ramp:hair,layer:'head',join:'hair',seam:false},
   cuff:{ramp:blue,layer:'front',seam:false},
   trim:{ramp:bootTrim,layer:'front',seam:false}
  },
  add(fig,J,layer){
   const P=fig.part;
   if(layer==='body'){
    const u=J.chestU,v=J.chestV;
    fig.z(0);fig.solid(1.1);
    if(fig.front>-.25){
     // V-neck of the navy undershirt, tapering towards the centre.
     fig.poly([u-4.6,u+5.5,u+1.2],[v+3.2,v+3.2,v-4.5],3,P.undershirt);
    }
    fig.ellipse(J.hipU,J.hipV+3.3,6.9,1.7,P.sash);
    fig.solid(0);
   }
   if(layer==='head'){
    const u=J.headU,v=J.headV,r=J.headR;
    // Separate lateral placements maintain the silhouette in front/back views.
    const tuft=(z,a,b,c,d,e,f)=>{
     fig.z(z*r);fig.solid(.7);
     fig.poly([u+a*r,u+c*r,u+e*r],[v+b*r,v+d*r,v+f*r],3,P.spikes);
    };
    if(ssj){
     tuft(-.75,-.75,.4,-.3,.65,-1.0,1.95);
     tuft(.75,-.55,.4,.05,.65,-.55,2.3);
     tuft(-.35,-.35,.55,.35,.65,-.2,2.7);
     tuft(.35,.05,.55,.72,.65,.55,2.15);
     tuft(0,.35,.25,.95,.55,1.2,1.55);
    }else{
     tuft(-.75,-.45,.2,.12,.55,-1.6,1.25);
     tuft(.72,-.6,.25,.12,.8,-1.75,1.65);
     tuft(-.28,-.2,.65,.5,.65,-.65,2.05);
     tuft(.3,.18,.6,.85,.65,.15,1.95);
     tuft(0,.5,.25,.95,.6,1.25,1.3);
    }
    if(fig.front>-.2){
     fig.z(.35*r);fig.solid(.7);
     fig.poly([u+.25*r,u+.85*r,u+.72*r],[v+.7*r,v+.75*r,v+.1*r],3,P.fringe);
    }
    fig.z(0);fig.solid(0);
   }
   if(layer==='front'){
    // Only put the near cuff over the completed near arm; never cover the fist.
    const i=0,du=J.handU[i]-J.elU[i],dv=J.handV[i]-J.elV[i],len=Math.hypot(du,dv)||1;
    const u=J.handU[i]-du/len*2.1,v=J.handV[i]-dv/len*2.1;
    fig.z(J.sz);fig.solid(1);
    fig.ellipse(u,v,2.15,1.25,P.cuff,Math.atan2(dv,du));
    fig.z(0);fig.solid(0);
   }
  }
 });
}
