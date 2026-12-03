/* Namek surface scale. Story modules author their places in the original
 * chart units; this one transform enlarges the islands and the channels about
 * the landing site, so every shore, story point, prop spot and test fixture
 * moves together. Character, building and prop sizes are not scaled. */
(function(root){
'use strict';
// 1.5 linear gives every island 2.25 times its former walkable area.
const S=1.5,OX=700,OY=522,COORDS=2;
const X=x=>OX+(x-OX)*S,Y=y=>OY+(y-OY)*S;
const at=(x,y)=>({x:X(x),y:Y(y)});
const pt=([x,y,...rest])=>[X(x),Y(y),...rest];
const place=o=>({...o,x:X(o.x),y:Y(o.y)});
// prop rows are [kind,x,y,...]
const prop=([kind,x,y,...rest])=>[kind,X(x),Y(y),...rest];
// Saves written before the islands grew store positions in the old units.
const migrate=(pos,coords)=>pos&&coords!==COORDS&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)?{x:X(pos.x),y:Y(pos.y)}:pos;
root.KiNamekGeo={S,COORDS,X,Y,at,pt,place,prop,migrate};
})(window);
