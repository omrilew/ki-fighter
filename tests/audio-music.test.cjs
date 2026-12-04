// Music manager logic: 3-track LRU, equal-power cross-fade points, switch planning.
const test=require('node:test');const assert=require('node:assert/strict');
require('../ki-audio.js');
const {createLru,fadePoints,planMusicSwitch}=globalThis.KiAudio;

test('LRU keeps 3, evicts least recently used, never the pinned track',()=>{
 const l=createLru(3);
 assert.deepEqual(l.touch('a'),[]);l.touch('b');l.touch('c');
 assert.deepEqual(l.touch('d'),['a']);
 l.touch('b');
 assert.deepEqual(l.touch('e'),['c']);
 assert.deepEqual(l.order,['d','b','e']);
 assert.deepEqual(l.touch('f',['d']),['b'],'pinned d survives');
});

test('cross-fade is equal-power with no gap: out^2+in^2 = 1 at every step',()=>{
 const out=fadePoints(2,0,2),inn=fadePoints(0,2,2);
 assert.equal(out.length,inn.length);
 assert.equal(out[0][1],2);assert.ok(Math.abs(out.at(-1)[1])<1e-9);
 assert.ok(Math.abs(out.at(-1)[0]-2)<1e-9,'2 s long');
 for(let i=0;i<out.length;i++){
  const p=(out[i][1]/2)**2+(inn[i][1]/2)**2;
  assert.ok(Math.abs(p-1)<1e-9,'power constant at step '+i);
 }
});

test('fade out of 0.8 s ends at 0 and is monotonic',()=>{
 const f=fadePoints(1,0,.8);
 assert.equal(f.at(-1)[0],.8);
 for(let i=1;i<f.length;i++)assert.ok(f[i][1]<=f[i-1][1]);
});

test('switch plan: crossfade, wait for decode while old keeps playing, start, stop',()=>{
 assert.deepEqual(planMusicSwitch({playing:'a',target:'b',decoded:true}),{action:'crossfade',fade:2});
 assert.deepEqual(planMusicSwitch({playing:'a',target:'b',decoded:false}),{action:'wait',keep:'a'});
 assert.equal(planMusicSwitch({playing:null,target:'b',decoded:true}).action,'start');
 assert.deepEqual(planMusicSwitch({playing:'a',target:null,decoded:true}),{action:'stop',fade:.8});
 assert.equal(planMusicSwitch({playing:'a',target:'a',decoded:true}).action,'none');
});
