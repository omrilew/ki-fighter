// Sound batch 3: footstep cadence, low-HP hysteresis, ambience selection, manifest wiring.
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
require('../ki-audio.js');
const {createStepper,lowHpOn,ambienceFor}=globalThis.KiAudio;
const dir=path.join(__dirname,'..','assets','audio');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'audio.json'),'utf8'));

test('stepper: first step comes quickly, then one step per half gait cycle',()=>{
 const s=createStepper(Math.PI);
 let steps=0,first=-1;
 for(let i=1;i<=400;i++){const n=s.advance(.1);steps+=n;if(n&&first<0)first=i}
 assert.ok(first>0&&first<=16,'first step within half a period: '+first);
 assert.equal(steps,Math.floor((40-Math.PI*.5)/Math.PI)+1);   // 40 rad of gait
 assert.equal(s.advance(0),0);assert.equal(s.advance(-1),0);
});

test('stepper: rate scales with speed and reset restores the quick first step',()=>{
 const count=d=>{const s=createStepper();let n=0;for(let i=0;i<100;i++)n+=s.advance(d);return n};
 assert.ok(count(.2)>=count(.1)*1.9);
 const s=createStepper();s.advance(1);s.reset();
 assert.equal(s.advance(Math.PI*.5),1);
});

test('low HP: on under 25%, hysteresis until 30%, off at 0',()=>{
 assert.equal(lowHpOn(false,30,100),false);
 assert.equal(lowHpOn(false,24,100),true);
 assert.equal(lowHpOn(true,28,100),true,'stays on inside the band');
 assert.equal(lowHpOn(true,31,100),false);
 assert.equal(lowHpOn(true,0,100),false,'dead: stops');
 assert.equal(lowHpOn(true,10,0),false);
});

test('ambience selection by place',()=>{
 assert.equal(ambienceFor({biome:'grass',music:'village'}),'countryside');
 assert.equal(ambienceFor({biome:'sea'}),'coast');
 assert.equal(ambienceFor({biome:'grass',music:'coast'}),'coast');
 assert.equal(ambienceFor({biome:'snow'}),'mountain');
 assert.equal(ambienceFor({music:'ridge'}),'mountain');
 assert.equal(ambienceFor({namek:true,biome:'sea'}),'namek');
 assert.equal(ambienceFor({city:true,biome:'grass'}),'city');
 assert.equal(ambienceFor({paused:true,biome:'grass'}),null);
 assert.equal(ambienceFor({indoor:true}),null);
 assert.equal(ambienceFor({otherworld:true}),null);
 assert.equal(ambienceFor(null),null);
});

test('every name ambienceFor can return has a file, and the world sounds are listed',()=>{
 for(const n of ['countryside','coast','mountain','namek','city'])assert.ok(manifest.ambience[n],'ambience '+n);
 for(const n of ['stepDirt','stepStone','flightLoop','heartbeatLoop','takeoff','land'])assert.ok(manifest.sfx[n],'sfx '+n);
 assert.ok(manifest.sfx.stepDirt.length>=2&&manifest.sfx.stepStone.length>=2,'steps alternate between samples');
});

test('without a running context the world calls are safe no-ops',()=>{
 const K=globalThis.KiAudio;
 assert.equal(K.footsteps(1,'dirt'),false);
 K.flight(true);K.flight(false);K.lowHp(true,.1);K.lowHp(false);K.ambience('coast');K.ambience(null);
 assert.deepEqual(K.activeBeds(),[]);
});
