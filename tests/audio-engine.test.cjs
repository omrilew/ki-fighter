// Audio engine: SFX voice manager (cooldown, caps, steal-oldest, jitter range)
// and the mobile resume path, with AudioContext stubbed.
const test=require('node:test');const assert=require('node:assert/strict');
require('../ki-audio.js');
const {createVoiceManager}=globalThis.KiAudio;

test('voice manager is exposed',()=>assert.equal(typeof createVoiceManager,'function'));

test('per-name cooldown rejects fast retriggers only',()=>{
 const m=createVoiceManager();
 assert.ok(m.request('punch',1));
 assert.equal(m.request('punch',1.02),null);
 assert.ok(m.request('punch',1.05));
 assert.ok(m.request('kick',1.051),'other names are independent');
});

test('max 3 per name, oldest stolen with a 15 ms fade',()=>{
 const m=createVoiceManager({cooldown:0});
 const ents=[];
 for(let i=0;i<3;i++){const r=m.request('hit',i);assert.deepEqual(r.steal,[]);ents.push(m.add('hit',{i}))}
 const r=m.request('hit',3);
 assert.deepEqual(r.steal,[ents[0]]);
 assert.equal(r.fade,.015);
 m.drop(r.steal);m.add('hit',{i:3});
 assert.equal(m.active.filter(v=>v.name==='hit').length,3);
});

test('max 16 total, oldest stolen across names',()=>{
 const m=createVoiceManager({cooldown:0});
 const all=[];
 for(let i=0;i<16;i++){const n='s'+i;const r=m.request(n,i);assert.deepEqual(r.steal,[]);all.push(m.add(n,{}))}
 const r=m.request('extra',99);
 assert.deepEqual(r.steal,[all[0]]);
 m.drop(r.steal);m.add('extra',{});
 assert.equal(m.active.length,16);
 assert.ok(!m.active.includes(all[0]));
});

test('jitter stays within +-6% rate and +-1.5 dB, none on unlisted names',()=>{
 for(const rv of [0,.5,1]){
  const m=createVoiceManager({cooldown:0,rand:()=>rv});
  for(const n of ['dash','land','blip','select','confirm','denied','pickup','punch','kick','hit','kiImpact','enemyHit']){
   const r=m.request(n,rv*10);
   assert.ok(r.rate>=.94-1e-9&&r.rate<=1.06+1e-9,n+' rate '+r.rate);
   const db=20*Math.log10(r.gain);
   assert.ok(Math.abs(db)<=1.5+1e-9,n+' gain '+db);
   m.drop(r.steal);
  }
 }
 const m=createVoiceManager({cooldown:0,rand:()=>1});
 const r=m.request('beam',0);
 assert.equal(r.rate,1);assert.equal(r.gain,1);
 // random sweep
 const s=createVoiceManager({cooldown:0});
 for(let i=0;i<500;i++){const q=s.request('punch',i);assert.ok(q.rate>=.94&&q.rate<=1.06);assert.ok(Math.abs(20*Math.log10(q.gain))<=1.5+1e-9)}
});

test('mobile unlock and resume listeners are registered',()=>{
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','ki-audio.js'),'utf8');
 for(const ev of ['pointerdown','touchstart','touchend','click','keydown','pageshow','visibilitychange','statechange'])assert.ok(src.includes("'"+ev+"'"),ev);
 assert.ok(/resume\(\)\.then/.test(src),'sfx resumes a suspended context then plays');
});

test('hero voice defaults to voicebosch and migrates old saves once',()=>{
 const r=globalThis.KiAudio.resolveVoiceSettings;
 assert.deepEqual(r(null),{voiceSet:'voicebosch',migrate:true});
 assert.deepEqual(r({enabled:true}),{voiceSet:'voicebosch',migrate:true});
 assert.deepEqual(r({enabled:true,voiceSet:'default'}),{voiceSet:'voicebosch',migrate:true});
 assert.deepEqual(r({enabled:true,voiceSet:'off',voiceDefaultV:2}),{voiceSet:'voicebosch',migrate:true});
 assert.deepEqual(r({voiceSet:'brandon-single'}),{voiceSet:'voicebosch',migrate:true});
 assert.deepEqual(r({voiceSet:'off',voiceDefaultV:3}),{voiceSet:'off',migrate:false});
 assert.deepEqual(r({voiceSet:'default',voiceDefaultV:3}),{voiceSet:'default',migrate:false});
 assert.deepEqual(r({voiceSet:'haeldb-single',voiceDefaultV:3}),{voiceSet:'haeldb-single',migrate:false});
 assert.deepEqual(r({voiceDefaultV:3}),{voiceSet:'voicebosch',migrate:false});
});

