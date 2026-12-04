// Recorded audio: every file in assets/audio/audio.json exists, is a real MP3,
// stays within the size budget, and is credited with a free licence.
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const dir=path.join(__dirname,'..','assets','audio');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'audio.json'),'utf8'));
const listed=[...new Set(Object.values(manifest).flatMap(s=>Object.values(s).flat()))];
const credits=fs.readFileSync(path.join(dir,'CREDITS.md'),'utf8');

test('every listed sound file exists and is an MP3',()=>{
 const bad=[];
 for(const p of listed){
  const f=path.join(dir,p);
  if(!fs.existsSync(f)){bad.push(p+': missing');continue}
  const b=fs.readFileSync(f);
  const mp3=b.subarray(0,3).toString('latin1')==='ID3'||(b[0]===0xff&&(b[1]&0xe0)===0xe0);
  if(!mp3)bad.push(p+': not an MP3');
 }
 assert.deepEqual(bad,[]);
});

test('every sound file on disk is listed and credited with a free licence',()=>{
 const onDisk=[];
 for(const sub of ['sfx','voice','music','ambience'])for(const f of fs.readdirSync(path.join(dir,sub)))onDisk.push(sub+'/'+f);
 assert.deepEqual(onDisk.filter(p=>!listed.includes(p)),[],'unlisted files');
 const uncredited=[];
 for(const p of onDisk){
  const row=credits.split('\n').find(l=>l.includes('`'+p+'`'));
  if(!row||!/\|\s*CC0 1\.0\s*\|\s*$|\|\s*CC[- ]BY[^|]*\|\s*$/.test(row))uncredited.push(p);
 }
 assert.deepEqual(uncredited,[]);
});

test('audio stays within the size budget',()=>{
 let total=0;
 for(const p of listed){
  const n=fs.statSync(path.join(dir,p)).size;total+=n;
  assert(n<=(p.startsWith('music/')?3e6:4e5),p+' is too large ('+n+' bytes)');
 }
 assert(total<=15e6,'audio total '+total+' bytes');
});

test('the mixer knows every listed effect, voice line and track',()=>{
 const src=fs.readFileSync(path.join(__dirname,'..','ki-audio.js'),'utf8');
 for(const k of ['beamLoop','chargeLoop'])assert(src.includes("'"+k+"'")||src.includes('.'+k),k);
 for(const k of Object.keys(manifest.sfx))if(!['beamLoop','chargeLoop','stepDirt','stepStone','flightLoop','heartbeatLoop'].includes(k))assert(new RegExp('\\n '+k+'\\(\\)\\{').test(src),'no synthesised fallback for effect '+k);
 for(const k of Object.keys(manifest.voice))assert(new RegExp('\\b'+k+':\\[').test(src),'voice line without rules: '+k);
 for(const k of Object.keys(manifest.music))assert(new RegExp('\\b'+k+':\\{bpm').test(src),'no synthesised fallback for track '+k);
});
