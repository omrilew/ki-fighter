/* Cartoon building art (assets/buildings-toon, scripts/build-toon-buildings.py).
 *   KiToonBuildings.draw(c, kind, x, y, w)  draws the building standing on (x, y),
 *   w world px wide; returns false when the kind has no cartoon art (or is loading),
 *   so callers can fall back. Drawn smoothed, with a soft ground shadow. */
(function(root){
'use strict';
const meta=root.KiToonBuildingArt||{},images={};
function image(kind){
 const m=meta[kind];if(!m)return null;
 if(!images[kind]){const im=new Image();im.src=m.src+'?v=1';images[kind]=im}
 const im=images[kind];return im.complete&&im.naturalWidth?im:null;
}
for(const kind of Object.keys(meta))image(kind);
function draw(c,kind,x,y,w){
 const im=image(kind);if(!im)return false;
 const m=meta[kind],h=w*m.aspect,foot=h*m.base;
 c.save();c.translate(Math.round(x),Math.round(y));
 c.fillStyle='rgba(20,30,20,.22)';c.beginPath();c.ellipse(0,1,w*.46,Math.max(2,w*.1),0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(im,-w/2,-h+foot,w,h);
 c.restore();return true;
}
root.KiToonBuildings={draw,has:kind=>!!meta[kind]};
})(typeof window!=='undefined'?window:globalThis);
