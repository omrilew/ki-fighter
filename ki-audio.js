/* Ki Fighter audio: music and sound effects.
 *
 *   KiAudio.music('coast' | 'ravine' | 'ridge' | 'village' | 'battle' | null)
 *   KiAudio.sfx('blip' | 'select' | 'confirm' | 'denied' | 'quest' | 'pickup' |
 *               'portal' | 'door' | 'punch' | 'kick' | 'hit' | 'dash' | 'kiBlast' |
 *               'charge' | 'beam' | 'hurt' | 'levelUp' | 'transform')
 *   KiAudio.chargeLoop(on, intensity, {voice})  held ki charge ({voice:false}: no scream): call every frame while
 *                                       charging (intensity 0..1); it fades out
 *                                       on its own when the calls stop
 *   KiAudio.voice(name, opts)          the hero's voice: 'attack' ({finisher:true}
 *                                       for the heavy combo shout), 'kiBlast', 'dash',
 *                                       'hurt', 'ko', 'kaioken' ({level}), 'transform',
 *                                       'kamehameha' ({charge: seconds} chants
 *                                       "Ka-me-ha-me" over the charge, {release:true}
 *                                       shouts "HAAAA!"). Barks are gated by chance,
 *                                       cooldown and priority (ko > kamehameha =
 *                                       transform > kaioken > hurt > charge > attack).
 *                                       chargeLoop() adds a "hnnn... HAAAA!" scream.
 *   KiAudio.voiceStop(name)             cut a running voice (cancelled beam charge)
 *   KiAudio.beamLoop(on)                held beam: call every frame while the beam is
 *                                       out; the recorded roar loops and fades out on
 *                                       its own when the calls stop
 *   KiAudio.ready()                     decode every listed sound file now (a promise)
 *   KiAudio.status()                    {loaded, pending, failed} sound file paths
 *   KiAudio.setEnabled(bool), KiAudio.enabled, KiAudio.onChange(fn)
 *   KiAudio.setVolume('music'|'sfx', 0..1), KiAudio.volume(kind)   ('sfx' also scales the voice)
 *
 * Everything is synthesised with the Web Audio API, no recordings: layered
 * effects (transient + body + tail), filtered and modulated noise, FM and
 * detuned-unison energy tones, a sub layer for weight, a generated stereo
 * convolution reverb, and a master chain (high-pass, glue compression,
 * limiter, soft ceiling). Each play is slightly randomised. Music is a warm
 * synth arrangement: chorused pads, a soft bass, FM keys with an echo, and
 * light swung drums in battle, scheduled ahead with reused sample buffers.
 *
 * Recorded sounds: the game ships CC0 recordings (assets/audio/CREDITS.md),
 * listed in assets/audio/audio.json. Every sound below is also synthesised; the
 * synthesised version plays only when its file is missing or fails to load.
 *
 * Your own sound files: list them in assets/audio/audio.json, e.g.
 *   {"sfx": {"kiBlast": "sfx/ki-blast.mp3", "beam": "sfx/beam.ogg"},
 *    "music": {"coast": "music/coast.mp3"}}
 * Paths are relative to assets/audio/. A listed file replaces the synthesised
 * sound or track; anything not listed keeps the built-in one. A list picks a
 * random file per play (never the same one twice in a row). "chargeLoop" may
 * name a seamless loop for the held charge (it swells with intensity) and
 * "beamLoop" one for the held beam. A "voice" section replaces
 * synthesised voice lines, e.g. {"voice": {"attack": ["voice/hah1.mp3",
 * "voice/hyah.mp3"], "kamehameha": "voice/kamehameha.mp3"}} (arrays: random pick).
 *
 * Audio starts on the first user gesture (browser autoplay rules). The on/off
 * choice is stored in localStorage and shared by every page of the game.
 */
(function(root){
'use strict';
const KEY='ki-fighter-audio-v1';
const MUSIC_LEVEL=.19,SFX_LEVEL=.82,VOICE_LEVEL=.95;
const MUSIC_FILE_GAIN=2.0,VOICE_FILE_GAIN=1.2;   // recorded music is mastered to -20 LUFS and voice to -14: music sits well under the effects, the voice a few dB over them
let enabled=true;
const vol={master:1,music:1,sfx:1,voice:1};  // player volume sliders, stored with the on/off choice
// Voice settings from the stored object. The default hero voice is 'voicebosch'. Saves without the
// voiceDefaultV:3 marker (older defaults, including 'off' from the v2 migration) move to it once
// (migrate: true, so the marker gets written); a later explicit choice then sticks.
function resolveVoiceSettings(saved){
 if(!saved)return {voiceSet:'voicebosch',migrate:true};
 const stored=typeof saved.voiceSet==='string'&&/^[\w-]{1,40}$/.test(saved.voiceSet)?saved.voiceSet:null;
 if(saved.voiceDefaultV!==3)return {voiceSet:'voicebosch',migrate:true};
 return {voiceSet:stored??'voicebosch',migrate:false};   // an unknown or removed set falls back to 'off' in applyVoiceSet
}
let voiceSet='voicebosch';            // default 'voicebosch'; 'off', 'default' (audio.json), or a set from assets/audio/candidates/candidates.json
let voiceMigrate=false;
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&typeof saved.enabled==='boolean')enabled=saved.enabled;for(const k in vol)if(Number.isFinite(saved?.[k]))vol[k]=Math.min(1,Math.max(0,saved[k]));const vs=resolveVoiceSettings(saved);voiceSet=vs.voiceSet;voiceMigrate=vs.migrate}catch{}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({enabled,...vol,voiceSet,voiceDefaultV:3}))}catch{}};
if(voiceMigrate)persist();
let A=null;                       // the audio graph (live, or an offline one while rendering)
let live=null;                    // the live graph
let preloadQueued=false;
let rig=null,wanted=null,fileMusic=null,charge=null,chargePing=0;
const listeners=new Set();

// ---------------------------------------------------------------- user files
const files={sfx:{},music:{},voice:{},ambience:{}},buffers=new Map(),failed=new Set(),loopPoints=new WeakMap(),musicLoops={};
const listPaths=o=>Object.values(o).flat().filter(p=>typeof p==='string');
const voicePaths=()=>listPaths(files.voice);
const effectPaths=()=>listPaths(files.sfx);
let manifestLoaded=false,defaultVoice={},voiceSets=null;
function loadManifest(){
 if(manifestLoaded||typeof fetch!=='function')return;
 manifestLoaded=true;
 fetch('assets/audio/audio.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{
  if(!m)return;
  Object.assign(files.sfx,m.sfx||{});Object.assign(files.ambience,m.ambience||{});Object.assign(files.music,m.music||{});Object.assign(musicLoops,m.musicLoops||{});defaultVoice=m.voice||{};Object.assign(files.voice,defaultVoice);
  if(voiceSet!=='default')applyVoiceSet(voiceSet);
  if(live){for(const p of [...effectPaths(),...voicePaths()])decode(p);preloadQueued=false;preloadMusic()}
  if(rig&&files.music[rig.name]){const t=rig.name;stopMusic();startMusic(t)}
 }).catch(()=>{});
}
function decode(path){
 if(buffers.has(path))return buffers.get(path);
 if(!live||failed.has(path))return Promise.resolve(null);
 const c=live.ctx;
 const job=fetch('assets/audio/'+path).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()})
  .then(b=>new Promise((ok,no)=>c.decodeAudioData(b,ok,no)))
  .then(buf=>{buffers.set(path,buf);return buf})
  .catch(()=>{buffers.delete(path);failed.add(path);return null});   // the synthesised sound stands in
 buffers.set(path,job);
 return job;
}
// loop points that skip the codec's padding (MP3 adds a little silence at both
// ends), so a crossfaded loop file loops without a gap
function loopRange(buf){
 let r=loopPoints.get(buf);if(r)return r;
 const n=buf.length,span=Math.min(n>>2,8192),ch=[...Array(buf.numberOfChannels)].map((_,i)=>buf.getChannelData(i));
 const loud=i=>ch.some(d=>Math.abs(d[i])>2e-4);
 let a=0,b=n;while(a<span&&!loud(a))a++;while(b>n-span&&!loud(b-1))b--;
 r=[a/buf.sampleRate,b/buf.sampleRate];loopPoints.set(buf,r);return r;
}
// Music logic (pure, no Web Audio): a small LRU of decoded tracks and equal-power fade curves.
function createLru(max=3){
 const order=[];
 return {
  order,
  // mark a key most recently used; returns the keys evicted (never one in `keep`)
  touch(key,keep=[]){
   const i=order.indexOf(key);if(i>=0)order.splice(i,1);order.push(key);
   const out=[];
   for(let j=0;order.length>max&&j<order.length;){if(order[j]===key||keep.includes(order[j])){j++;continue}out.push(order.splice(j,1)[0])}
   return out;
  },
  has:key=>order.includes(key),
  remove(key){const i=order.indexOf(key);if(i>=0)order.splice(i,1)}
 };
}
// [time offset, value] points for a fade from -> to over dur seconds, equal-power:
// rising uses sin, falling uses cos, so out^2+in^2 stays 1 when both start at full scale.
function fadePoints(from,to,dur,steps=24){
 const pts=[];
 for(let i=0;i<=steps;i++){const x=i/steps,k=to>=from?Math.sin(x*Math.PI/2):1-Math.cos(x*Math.PI/2);pts.push([dur*x,from+(to-from)*k])}
 return pts;
}
// decide how a track change is played: crossfade, wait for the decode, or start fresh
function planMusicSwitch({playing,target,decoded,fadeSecs=2}){
 if(!target)return {action:playing?'stop':'none',fade:.8};
 if(playing===target)return {action:'none'};
 if(!decoded)return {action:'wait',keep:playing||null};
 return {action:playing?'crossfade':'start',fade:fadeSecs};
}
const MUSIC_FADE=2,MUSIC_STOP_FADE=.8,MUSIC_CACHE=3;
const musicLru=createLru(MUSIC_CACHE);
function rampTo(g,t,from,to,dur){
 g.cancelScheduledValues(t);g.setValueAtTime(from,t);
 for(const [dt,v] of fadePoints(from,to,dur))if(dt>0)g.linearRampToValueAtTime(v,t+dt);
}
// SFX voice manager (pure logic, no Web Audio): per-name cooldown, per-name and
// global polyphony caps with oldest-steal, and per-sound pitch/gain jitter.
const SFX_JITTER={rate:.06,db:1.5};
const JITTER_NAMES=['dash','land','blip','select','confirm','denied','pickup','punch','kick','hit','kiImpact','enemyHit'];
function createVoiceManager({cooldown=.045,maxPerName=3,maxTotal=16,fade=.015,rand=Math.random,jitterNames=JITTER_NAMES}={}){
 const active=[];let seq=0;const last=new Map();
 const jit=new Set(jitterNames);
 return {
  active,
  // null when the retrigger is too soon, else {steal:[entries], rate, gain, fade}
  request(name,t){
   const l=last.get(name);
   if(l!==undefined&&t>=l&&t-l<cooldown)return null;
   last.set(name,t);
   const steal=[];
   const same=active.filter(v=>v.name===name);
   while(same.length>=maxPerName)steal.push(same.shift());
   const rest=active.filter(v=>!steal.includes(v));
   while(rest.length+1>maxTotal)steal.push(rest.shift());
   let rate=1,gain=1;
   if(jit.has(name)){rate=1+(rand()*2-1)*SFX_JITTER.rate;gain=Math.pow(10,(rand()*2-1)*SFX_JITTER.db/20)}
   return {steal,rate,gain,fade};
  },
  add(name,handle){const e={name,handle,id:++seq};active.push(e);return e},
  remove(e){const i=active.indexOf(e);if(i>=0)active.splice(i,1)},
  drop(list){for(const e of list)this.remove(e)}
 };
}
const sfxVoices=createVoiceManager();
function playFile(path,bus,{loop=false,gain=1,rate=1,name=null,loopAt=null}={}){
 const buf=buffers.get(path);
 if(!(buf instanceof AudioBuffer)){decode(path);return null}
 const c=A.ctx;
 let req=null;
 if(name&&!loop){
  req=sfxVoices.request(name,c.currentTime);
  if(!req)return null;
  const t=c.currentTime;
  for(const e of req.steal){
   try{const g=e.handle.g.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+req.fade);e.handle.s.stop(t+req.fade+.005)}catch{}
  }
  sfxVoices.drop(req.steal);
  rate*=req.rate;gain*=req.gain;
 }
 const s=c.createBufferSource(),g=c.createGain();
 s.buffer=buf;s.playbackRate.value=rate;g.gain.value=gain;s.connect(g);g.connect(bus);
 if(loop){const [a,b]=loopAt||loopRange(buf);s.loop=true;s.loopStart=a;s.loopEnd=b;s.start(c.currentTime,a)}
 else s.start();
 const h={s,g};
 if(req){const e=sfxVoices.add(name,h);s.onended=()=>sfxVoices.remove(e)}
 return h;
}
// a listed file: an AudioBuffer when ready, 'pending' while loading, null when
// missing or failed (then the synthesised version plays)
function fileFor(kind,name,key){
 const v=files[kind][name];if(!v)return null;
 const path=Array.isArray(v)?pickVariant(key||kind+':'+name,v):v,buf=buffers.get(path);
 if(buf instanceof AudioBuffer)return {path,buf};
 if(failed.has(path))return null;
 if(!buffers.has(path))decode(path);
 return live?'pending':null;
}

// ---------------------------------------------------------------- helpers
const R=Math.random;
const rr=(a,b)=>a+R()*(b-a);
const vary=(x,amt)=>x*(1+(R()*2-1)*amt);
const pick=list=>list[Math.floor(R()*list.length)];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const midi=n=>440*Math.pow(2,(n-69)/12);
const now=()=>A.ctx.currentTime;

// ---------------------------------------------------------------- procedural buffers
function noiseBuffer(c,kind,seconds=3){
 const n=Math.floor(c.sampleRate*seconds),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);
 let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,br=0;
 for(let i=0;i<n;i++){
  const w=R()*2-1;
  if(kind==='white')d[i]=w*.7;
  else if(kind==='pink'){             // Paul Kellet's pink filter
   b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;
   b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926;
  }else{br=(br+.02*w)/1.02;d[i]=br*3.2}   // brown
 }
 // crossfade the loop point so a looped buffer never clicks
 const x=Math.floor(c.sampleRate*.05);
 for(let i=0;i<x;i++){const k=i/x;d[n-x+i]=d[n-x+i]*(1-k)+d[i]*k}
 return buf;
}
// sparse electric crackle: short decaying bursts at random times
function crackleBuffer(c,seconds=2.5,density=420){
 const sr=c.sampleRate,n=Math.floor(sr*seconds),buf=c.createBuffer(1,n,sr),d=buf.getChannelData(0);
 for(let i=0;i<n;i++){
  if(R()<density/sr){
   const amp=rr(.25,1)*(R()<.5?-1:1),len=Math.floor(rr(4,40)*sr/48000),ring=rr(.2,.6);
   let v=amp;for(let k=0;k<len&&i+k<n;k++){d[i+k]+=v*(R()*.6+.4);v*=-ring*1.6;v=clamp(v,-1,1)*.82}
  }
 }
 return buf;
}
// stereo hall impulse: pre-delay, discrete early reflections, then a smooth,
// decorrelated tail that darkens as it decays
function impulseBuffer(c,{seconds=2.8,rt=2.4,pre=.014,early=14,damp=1.6,bright=.9}={}){
 const sr=c.sampleRate,n=Math.floor(sr*seconds),buf=c.createBuffer(2,n,sr);
 const p=Math.floor(pre*sr);
 for(let ch=0;ch<2;ch++){
  const d=buf.getChannelData(ch);
  let lp=0,amp=1;const fall=Math.pow(10,-3/(rt*sr));
  for(let i=p;i<n;i++){
   const tt=(i-p)/sr,k=Math.min(.95,bright*Math.exp(-tt*damp)+.05);
   lp+=k*((R()*2-1)-lp);
   const fade=Math.min(1,tt/.035),norm=1/Math.sqrt(k/(2-k));
   d[i]=lp*norm*amp*fade*.5;amp*=fall;
   if(i>n-sr*.1)d[i]*=(n-i)/(sr*.1);
  }
  for(let e=0;e<early;e++){
   const at=p+Math.floor(rr(.002,.085)*sr),g=rr(.25,.75)*(1-(at-p)/(sr*.1))*(R()<.5?-1:1);
   for(let k=0;k<3;k++)if(at+k<n)d[at+k]+=g*[1,.5,.2][k];
  }
 }
 return buf;
}
// drum one-shots for the battle track, rendered once into buffers
function drumBuffers(c){
 const sr=c.sampleRate;
 const make=(seconds,fn)=>{const n=Math.floor(sr*seconds),b=c.createBuffer(1,n,sr),d=b.getChannelData(0);let peak=0;fn(d,n);for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(d[i]));for(let i=0;i<n;i++)d[i]*=.9/peak;return b};
 const kick=make(.5,(d,n)=>{let ph=0,lp=0;for(let i=0;i<n;i++){const t=i/sr,f=46+95*Math.exp(-t*30);ph+=2*Math.PI*f/sr;lp+=.3*((R()*2-1)-lp);d[i]=Math.tanh(1.4*Math.sin(ph)*Math.exp(-t*6.5))+lp*Math.exp(-t*320)*.5}});
 const snare=make(.32,(d,n)=>{let ph1=0,ph2=0,hp=0,prev=0,bp=0;for(let i=0;i<n;i++){const t=i/sr;ph1+=2*Math.PI*190/sr;ph2+=2*Math.PI*330/sr;const w=R()*2-1;hp=.85*(hp+w-prev);prev=w;bp+=.45*(hp-bp);d[i]=Math.sin(ph1)*Math.exp(-t*24)*.55+Math.sin(ph2)*Math.exp(-t*30)*.25+bp*Math.exp(-t*15)*.8}});
 const hat=make(.09,(d,n)=>{let prev=0,hp=0;for(let i=0;i<n;i++){const t=i/sr,w=R()*2-1;hp=.6*(hp+w-prev);prev=w;d[i]=hp*Math.exp(-t*60)}});
 const open=make(.35,(d,n)=>{let prev=0,hp=0;for(let i=0;i<n;i++){const t=i/sr,w=R()*2-1;hp=.6*(hp+w-prev);prev=w;d[i]=hp*Math.exp(-t*11)}});
 return {kick,snare,hat,open};
}
// softened waveforms: harmonics roll off faster than a raw saw, so pads and
// basses are warm rather than buzzy
function waves(c){
 const wave=(fn,count)=>{const re=new Float32Array(count+1),im=new Float32Array(count+1);for(let h=1;h<=count;h++)im[h]=fn(h);return c.createPeriodicWave(re,im)};
 return {
  soft:wave(h=>1/Math.pow(h,1.55),28),
  warm:wave(h=>[0,1,.42,.16,.08,.035,.015][h]||0,6),
  reed:wave(h=>(h%2?1:.35)/Math.pow(h,1.3),18)
 };
}

// ---------------------------------------------------------------- graph
function buildGraph(c,offline){
 const g={ctx:c};
 // master: sum -> high-pass -> mud dip -> glue -> limiter -> soft ceiling -> out
 g.sum=c.createGain();
 const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=32;hp.Q.value=.7;
 const mud=c.createBiquadFilter();mud.type='peaking';mud.frequency.value=300;mud.Q.value=.9;mud.gain.value=-2.5;
 const glue=c.createDynamicsCompressor();
 glue.threshold.value=-20;glue.knee.value=12;glue.ratio.value=2.2;glue.attack.value=.025;glue.release.value=.25;
 const trim=c.createGain();trim.gain.value=1.3;
 const lim=c.createDynamicsCompressor();
 lim.threshold.value=-5;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.12;
 const ceiling=c.createWaveShaper();
 const curve=new Float32Array(4097);
 for(let i=0;i<curve.length;i++){const x=i/2048-1,a=Math.abs(x);curve[i]=Math.sign(x)*(a<.7?a:.7+.24*Math.tanh((a-.7)/.24))}
 ceiling.curve=curve;ceiling.oversample='none';   // hard guarantee: output never exceeds ~0.93
 g.out=c.createGain();g.out.gain.value=offline?1:enabled?vol.master:0;
 g.sum.connect(hp);hp.connect(mud);mud.connect(glue);glue.connect(trim);trim.connect(lim);lim.connect(ceiling);ceiling.connect(g.out);g.out.connect(c.destination);
 // reverbs: a hall for music and big effects, a tight room for melee
 const verb=(opts,ret,cut)=>{
  const inp=c.createGain(),f=c.createBiquadFilter(),cv=c.createConvolver(),r=c.createGain();
  f.type='highpass';f.frequency.value=cut;cv.buffer=impulseBuffer(c,opts);r.gain.value=ret;
  inp.connect(f);f.connect(cv);cv.connect(r);r.connect(g.sum);return inp;
 };
 g.hall=verb({seconds:3,rt:2.6,pre:.018,early:16,damp:1.4,bright:.85},.9,200);
 g.room=verb({seconds:.9,rt:.55,pre:.006,early:10,damp:4,bright:.95},.8,140);
 // music: level -> duck (effects push it down) -> gentle top roll-off
 g.music=c.createGain();g.music.gain.value=MUSIC_LEVEL*(offline?1:vol.music);
 g.duck=c.createGain();g.vduck=c.createGain();   // duck: under effects; vduck: under the voice
 const shelf=c.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=6500;shelf.gain.value=-3;
 g.music.connect(g.duck);g.duck.connect(g.vduck);g.vduck.connect(shelf);shelf.connect(g.sum);
 const mSend=c.createGain();mSend.gain.value=.32;g.music.connect(mSend);mSend.connect(g.hall);
 // effects
 g.sfx=c.createGain();g.sfx.gain.value=SFX_LEVEL*(offline?1:vol.sfx);
 g.sfxDuck=c.createGain();g.sfx.connect(g.sfxDuck);g.sfxDuck.connect(g.sum);   // effects dip slightly under the voice
 g.amb=c.createGain();g.amb.gain.value=dialogOn?.5:1;g.amb.connect(g.sfx);   // region ambience: follows the effects slider and ducking, dips further under dialogue
 g.sfxHall=c.createGain();g.sfxHall.gain.value=SFX_LEVEL*(offline?1:vol.sfx);g.sfxHall.connect(g.hall);
 g.sfxRoom=c.createGain();g.sfxRoom.gain.value=SFX_LEVEL*(offline?1:vol.sfx);g.sfxRoom.connect(g.room);
 // hero voice: rumble cut -> light presence lift -> level compression -> out.
// One dry voice: no doubles or room (they made the grunts sound cheap); only
// screams send a little to the hall (voiceHall).
 g.voice=c.createGain();g.voice.gain.value=VOICE_LEVEL*(offline?1:vol.voice);
 const vhp=c.createBiquadFilter();vhp.type='highpass';vhp.frequency.value=90;vhp.Q.value=.7;
 const vpres=c.createBiquadFilter();vpres.type='peaking';vpres.frequency.value=2800;vpres.Q.value=.8;vpres.gain.value=2;
 const vcomp=c.createDynamicsCompressor();vcomp.threshold.value=-14;vcomp.knee.value=8;vcomp.ratio.value=2.5;vcomp.attack.value=.003;vcomp.release.value=.15;
 const vout=c.createGain();vout.gain.value=.75;   // the compressor adds make-up gain; the voice sits above the effects
 g.voice.connect(vhp);vhp.connect(vpres);vpres.connect(vcomp);vcomp.connect(vout);vout.connect(g.sum);
 g.voiceHall=c.createGain();g.voiceHall.gain.value=VOICE_LEVEL*(offline?1:vol.voice)*.5;g.voiceHall.connect(g.hall);
 g.noise={white:noiseBuffer(c,'white'),pink:noiseBuffer(c,'pink'),brown:noiseBuffer(c,'brown')};
 g.noise.crackle=crackleBuffer(c);
 g.drums=drumBuffers(c);
 g.wave=waves(c);
 return g;
}
function ensure(){
 if(live)return live.ctx;
 const AC=root.AudioContext||root.webkitAudioContext;
 if(!AC)return null;
 live=A=buildGraph(new AC({latencyHint:'interactive'}),false);
 loadManifest();
 live.ctx.addEventListener?.('statechange',()=>{const st=live.ctx.state;if(st==='suspended'||st==='interrupted')wake();else if(st==='running'&&wanted&&!rig&&!fileMusic)startMusic(wanted)});
 for(const p of [...effectPaths(),...voicePaths()])decode(p);   // decoded up front: no delay on the first hit
 for(const [k,o] of [['attack',{}],['heavy',{}],['hurt',{}],['kiBlast',{}],['dash',{}],['kamehameha',{charge:.55}],['kamehamehaFire',{}],['charge',{n:0,intensity:.65}],['charge',{n:1,intensity:.65}],['transform',{}],['kaioken',{}],['ko',{}]])if(!files.voice[k])voicePrefill(voiceCacheKey(k,o),k,o);
 return live.ctx;
}
function unlock(){
 if(!ensure())return;
 if(live.ctx.state!=='running')try{live.ctx.resume().catch(()=>{})}catch{}
 if(wanted&&!rig&&!fileMusic)startMusic(wanted);
 preloadMusic();
}
const pageHidden=()=>typeof document!=='undefined'&&document.visibilityState==='hidden';
function wake(){
 if(!live||pageHidden())return;
 const st=live.ctx.state;
 if(st==='suspended'||st==='interrupted'){try{live.ctx.resume().catch(()=>{})}catch{}}
}
// iOS only unlocks on a user-activation event (touchend/click/keydown); the
// listeners stay for the whole session so a context the OS suspended again
// is resumed by the next tap.
for(const type of ['pointerdown','touchstart','touchend','click','keydown'])root.addEventListener?.(type,unlock,{passive:true,capture:true});
root.addEventListener?.('pageshow',()=>{unlock();wake()});
root.addEventListener?.('pagehide',()=>{try{live?.ctx.suspend()}catch{}});
if(typeof document!=='undefined')document.addEventListener?.('visibilitychange',()=>{
 if(!live)return;
 if(pageHidden()){try{live.ctx.suspend()}catch{}}   // mute when the player switches away
 else wake();
});
loadManifest();

// ---------------------------------------------------------------- voices
// An output group: gain -> stereo panner -> bus, with reverb sends.
function grp({pan=0,gain=1,hall=0,room=0,bus=null}={}){
 const c=A.ctx,g=c.createGain(),p=c.createStereoPanner();
 g.gain.value=gain;p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(bus||A.sfx);
 if(hall){const s=c.createGain();s.gain.value=hall;p.connect(s);s.connect(bus?A.hall:A.sfxHall)}
 if(room){const s=c.createGain();s.gain.value=room;p.connect(s);s.connect(bus?A.room:A.sfxRoom)}
 g.panner=p;
 return g;
}
// envelope: attack (linear or exponential), hold, then a smooth exponential release
function env(p,t,peak,a,h,r,curve){
 if(curve==='exp'){p.setValueAtTime(.0001,t);p.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a)}
 else{p.setValueAtTime(0,t);p.linearRampToValueAtTime(peak,t+a)}
 p.setValueAtTime(peak,t+a+h);p.setTargetAtTime(0,t+a+h,r/4.5);
}
// a parameter given as a number, or as points [[dt,value],...] ramped exponentially
function automate(p,v,t,lin){
 if(typeof v==='number'){p.setValueAtTime(v,t);return}
 p.setValueAtTime(v[0][1],t+v[0][0]);
 for(let i=1;i<v.length;i++){if(lin)p.linearRampToValueAtTime(v[i][1],t+v[i][0]);else p.exponentialRampToValueAtTime(Math.max(1e-4,v[i][1]),t+v[i][0])}
}
function filters(n,o,t){
 const c=A.ctx;
 for(const type of ['highpass','bandpass','lowpass','peaking']){
  const key={highpass:'hp',bandpass:'bp',lowpass:'lp',peaking:'pk'}[type];
  if(o[key]==null)continue;
  const f=c.createBiquadFilter();f.type=type;automate(f.frequency,o[key],t);
  f.Q.value=o[key+'Q']??(type==='bandpass'?1:type==='peaking'?1:.707);
  if(type==='peaking')f.gain.value=o.pkGain??6;
  n.connect(f);n=f;
 }
 return n;
}
function tone(dest,o){
 const c=A.ctx,t=o.t??now(),a=o.a??.005,h=o.h??0,r=o.r??.1,end=t+a+h+r*1.3+.03;
 const s=c.createOscillator();
 if(o.wave)s.setPeriodicWave(A.wave[o.wave]);else s.type=o.type||'sine';
 automate(s.frequency,o.to?[[0,o.f],[o.glide??(a+h+r*.5),o.to]]:o.f,t);
 if(o.det)s.detune.setValueAtTime(o.det,t);
 if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vibRate||6;lg.gain.value=o.vib;l.connect(lg);lg.connect(s.detune);l.start(t);l.stop(end)}
 if(o.fm){
  const m=c.createOscillator(),mg=c.createGain(),ratio=o.fm.ratio;
  automate(m.frequency,o.to?[[0,o.f*ratio],[o.glide??(a+h+r*.5),o.to*ratio]]:o.f*ratio,t);
  if(o.det)m.detune.setValueAtTime(o.det,t);
  mg.gain.setValueAtTime(o.fm.index*o.f,t);
  mg.gain.setTargetAtTime((o.fm.end??o.fm.index*.15)*(o.to||o.f),t+.001,o.fm.tau??Math.max(.01,(a+h+r)*.3));
  m.connect(mg);mg.connect(s.frequency);m.start(t);m.stop(end);
 }
 const n=filters(s,o,t);
 const g=c.createGain();env(g.gain,t,o.gain??.2,a,h,r,o.curve);
 n.connect(g);g.connect(dest);s.start(t);s.stop(end);
 return s;
}
function noise(dest,o){
 const c=A.ctx,t=o.t??now(),a=o.a??.002,h=o.h??0,r=o.r??.1,end=t+a+h+r*1.3+.03;
 const s=c.createBufferSource(),buf=A.noise[o.kind||'white'];
 s.buffer=buf;s.loop=true;s.playbackRate.value=o.rate||1;
 let n=filters(s,o,t);
 if(o.am){   // amplitude flutter (cloth flap, beam roar)
  const am=c.createGain(),l=c.createOscillator(),lg=c.createGain();
  am.gain.value=1-o.am.depth;l.type=o.am.type||'sine';l.frequency.value=o.am.rate;lg.gain.value=o.am.depth;
  l.connect(lg);lg.connect(am.gain);n.connect(am);n=am;l.start(t);l.stop(end);
 }
 const g=c.createGain();env(g.gain,t,o.gain??.2,a,h,r,o.curve);
 n.connect(g);g.connect(dest);s.start(t,R()*(buf.duration-.6));s.stop(end);
 return s;
}
// unison stack: several detuned voices spread across the stereo field
function unison(o){
 const voices=o.voices||5;
 for(let i=0;i<voices;i++){
  const k=voices>1?i/(voices-1)*2-1:0;
  const G=grp({pan:k*(o.width??.7),gain:1,hall:o.hall||0,bus:o.bus});
  tone(G,{...o,det:k*(o.spread??14)+rr(-3,3),gain:(o.gain??.1)/Math.sqrt(voices)});
 }
}
// soft mallet / bell (FM): UI chimes and music keys
function bell(dest,t,f,{gain=.1,r=.5,ratio=3.5,index=1.6,tau=.08,lp=7000}={}){
 tone(dest,{t,f,a:.002,r,gain,fm:{ratio,index,end:.05,tau},lp});
}
function duck(depth=.5,hold=.2,release=.6){
 if(!A.duck)return;
 const p=A.duck.gain,t=now();
 p.cancelScheduledValues(t);p.setTargetAtTime(depth,t,.03);p.setTargetAtTime(1,t+hold,release/3);
}

// ---------------------------------------------------------------- music
// Calm, slow pieces: a chorused pad swells through each chord, a warm bass
// breathes under it, and FM keys wander the scale through a soft echo
// (seeded per bar, so it varies without repeating mechanically). The battle
// track adds a plucked arpeggio and light, swung drums. All original.
const tracks={
 village:{bpm:66,chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]],scale:[0,2,4,7,9],key:60,density:.42,cut:1300,lead:{ratio:1,index:1.3,r:1.6},arp:.22},
 coast:{bpm:60,chords:[[57,61,64,69],[54,57,61,64],[50,54,57,62],[52,56,59,64]],scale:[0,2,4,7,9],key:57,density:.36,cut:1100,lead:{ratio:1,index:.9,r:2},arp:.12,waves:true},
 ravine:{bpm:58,chords:[[52,55,59,62],[48,52,55,59],[50,53,57,60],[47,50,54,57]],scale:[0,3,5,7,10],key:52,density:.3,cut:900,lead:{ratio:3.5,index:1.1,r:2.2},arp:.1,wind:true},
 ridge:{bpm:64,chords:[[50,53,57,60],[46,50,53,57],[48,52,55,58],[45,49,52,57]],scale:[0,2,3,7,8],key:50,density:.38,cut:1000,lead:{ratio:2,index:1.1,r:1.8},arp:.15,wind:true},
 battle:{bpm:92,chords:[[52,55,59,62],[48,52,55,59],[50,53,57,60],[47,51,54,59]],scale:[0,3,5,7,10],key:52,density:.5,cut:1700,lead:{ratio:1,index:1.7,r:.9},drums:true,swing:.12}
};
function makeRig(name){
 const c=A.ctx,T=tracks[name],t0=c.currentTime,beat=60/T.bpm;
 const r={name,T,step:0,next:t0+.12,deg:2,seed:1,sources:[],nodes:[],timer:0};
 const keep=s=>{r.sources.push(s);s.start(t0);return s};
 const lfo=(rate,depth,target)=>{const l=c.createOscillator(),g=c.createGain();l.frequency.value=rate;g.gain.value=depth;l.connect(g);g.connect(target);keep(l)};
 r.out=c.createGain();r.out.gain.setValueAtTime(0,t0);r.out.gain.setTargetAtTime(1,t0,.8);r.out.connect(A.music);
 // pad: filtered (slow LFO on the cutoff), then a stereo chorus
 r.pad=c.createGain();
 const pf=c.createBiquadFilter();pf.type='lowpass';pf.frequency.value=T.cut;pf.Q.value=.6;lfo(.05,T.cut*.35,pf.frequency);
 r.pad.connect(pf);
 const dry=c.createGain();dry.gain.value=.7;pf.connect(dry);dry.connect(r.out);
 for(const [d,rate,pan] of [[.012,.21,-.75],[.018,.29,.75]]){
  const dl=c.createDelay(.05),w=c.createGain(),p=c.createStereoPanner();
  dl.delayTime.value=d;lfo(rate,.0028,dl.delayTime);w.gain.value=.55;p.pan.value=pan;
  pf.connect(dl);dl.connect(w);w.connect(p);p.connect(r.out);
 }
 // keys: dry plus a filtered echo
 r.lead=c.createGain();r.lead.connect(r.out);
 const echo=c.createDelay(2),fb=c.createGain(),eLP=c.createBiquadFilter(),eW=c.createGain(),eP=c.createStereoPanner();
 echo.delayTime.value=beat*.75;fb.gain.value=.32;eLP.type='lowpass';eLP.frequency.value=2200;eW.gain.value=.3;eP.pan.value=.35;
 r.lead.connect(echo);echo.connect(eLP);eLP.connect(fb);fb.connect(echo);eLP.connect(eW);eW.connect(eP);eP.connect(r.out);
 // bass
 r.bass=c.createGain();const bf=c.createBiquadFilter();bf.type='lowpass';bf.frequency.value=T.drums?900:600;bf.Q.value=.5;r.bass.connect(bf);bf.connect(r.out);
 r.drums=c.createGain();r.drums.gain.value=.5;r.drums.connect(r.out);
 // ambience: sea swell or high wind, from a looped noise buffer
 if(T.waves||T.wind){
  const s=c.createBufferSource();s.buffer=A.noise[T.waves?'pink':'brown'];s.loop=true;
  const f=c.createBiquadFilter(),g=c.createGain();
  if(T.waves){f.type='lowpass';f.frequency.value=650;g.gain.value=.05;lfo(.09,.04,g.gain);lfo(.05,250,f.frequency)}
  else{f.type='bandpass';f.frequency.value=500;f.Q.value=2.5;g.gain.value=.05;lfo(.07,.03,g.gain);lfo(.11,260,f.frequency)}
  s.connect(f);f.connect(g);g.connect(r.out);keep(s);
 }
 return r;
}
function seeded(r){r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;return r.seed/4294967296}
function drum(r,kind,t,vel,pan=0){
 const c=A.ctx,s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();
 s.buffer=A.drums[kind];s.playbackRate.value=kind==='kick'?1:vary(1,.03);
 g.gain.value=vel;p.pan.value=pan;s.connect(g);g.connect(p);p.connect(r.drums);s.start(t);
}
function schedule(r,horizon){
 const T=r.T,beat=60/T.bpm,barLen=beat*4;
 while(r.next<horizon){
  const t=r.next,s=r.step%8,barIndex=Math.floor(r.step/8),chord=T.chords[barIndex%T.chords.length];
  const swung=t+(s%2?beat*(T.swing||0):0),rnd=()=>seeded(r);
  if(s===0){
   r.seed=(barIndex*2654435761+r.name.length*97)>>>0;
   // pad: two detuned soft voices per chord note, slow swell, overlapping bars
   for(const n of chord)for(const det of [-8,7])tone(r.pad,{t,f:midi(n),wave:'soft',det:det+rr(-2,2),a:barLen*.4,h:barLen*.25,r:barLen*.75,gain:.05});
   tone(r.pad,{t,f:midi(chord[0]+12),a:barLen*.5,h:barLen*.2,r:barLen*.6,gain:.018});   // airy top
   if(!T.drums){
    tone(r.bass,{t,f:midi(chord[0]-12),wave:'warm',a:.35,h:barLen*.45,r:barLen*.5,gain:.13});
    tone(r.bass,{t:t+barLen*.5,f:midi(chord[0]-12+(rnd()<.5?7:-5)),wave:'warm',a:.3,h:barLen*.2,r:barLen*.4,gain:.08});
   }
  }
  if(T.drums){
   // bass pluck pattern and a soft arpeggio
   const pat=[1,0,.6,.8,0,.6,.9,0];
   if(pat[s])tone(r.bass,{t:swung,f:midi(chord[0]-12+(s===6?12:0)),wave:'warm',a:.006,h:.04,r:beat*.6,gain:.15*pat[s],lp:[[0,1100],[.15,260]]});
   const n=chord[[0,1,2,3,2,1,2,3][s]]+12;
   tone(r.lead,{t:swung,f:midi(n),type:'triangle',a:.004,r:beat*.5,gain:.03,lp:[[0,3200],[.12,700]]});
   const kick=[.8,0,0,.45,.7,0,0,.25][s],snare=[0,0,.75,0,0,0,.75,0][s];
   if(kick)drum(r,'kick',swung,kick*vary(.9,.06));
   if(snare)drum(r,'snare',swung,snare*vary(.55,.08),-.08);
   if(s===7&&barIndex%4===3)drum(r,'open',swung,.18,.3);
   else drum(r,'hat',swung,(s%2?.2:.3)*vary(1,.15),.3);
   if(barIndex%4===3&&s===7&&rnd()<.7)drum(r,'snare',swung+beat*.25,.25,-.08);
  }else if(T.arp&&s%2===1&&rnd()<T.arp){
   // kalimba-like plucks drifting over the pad
   const n=chord[Math.floor(rnd()*chord.length)]+24;
   bell(r.lead,swung,midi(n),{gain:.022,r:1.1,ratio:3,index:.8,tau:.03,lp:4500});
  }
  // melody: a gentle random walk on the scale, resting often
  if(s%2===0&&rnd()<T.density){
   r.deg=Math.max(0,Math.min(9,r.deg+[-2,-1,-1,0,1,1,2][Math.floor(rnd()*7)]));
   const oct=Math.floor(r.deg/T.scale.length),note=T.key+12+T.scale[r.deg%T.scale.length]+12*oct;
   const at=t+(rnd()<.25?beat*.25:0),L=T.lead;
   tone(r.lead,{t:at,f:midi(note),a:.004,r:L.r*(rnd()<.35?1.5:1),gain:.07,fm:{ratio:L.ratio,index:L.index,end:.15,tau:.18},lp:3800});
   tone(r.lead,{t:at,f:midi(note),det:9,a:.01,r:L.r*.8,gain:.025,type:'triangle',lp:1800});   // warm double
  }
  r.next+=beat/2;r.step++;
 }
}
function stopMusic(){
 const c=live?.ctx;
 if(rig){
  const r=rig;rig=null;clearInterval(r.timer);
  if(c){const t=c.currentTime;r.out.gain.cancelScheduledValues(t);r.out.gain.setTargetAtTime(0,t,.5);
   setTimeout(()=>{for(const s of r.sources)try{s.stop()}catch{}r.out.disconnect()},4000)}
 }
 if(fileMusic){const h=fileMusic;fileMusic=null;fadeOutFile(h,MUSIC_STOP_FADE)}
}
function fadeOutFile(h,dur){
 const c=live.ctx,t=c.currentTime;
 rampTo(h.g.gain,t,h.g.gain.value,0,dur);
 try{h.s.stop(t+dur+.05)}catch{}
}
function startMusic(name){
 A=live;
 const path=files.music[name];
 if(path&&!failed.has(path)){
  const play=()=>{
   if(wanted!==name||rig||(fileMusic&&fileMusic.name===name))return;
   A=live;
   const old=fileMusic,buf=buffers.get(path),lp=musicLoops[name],d=buf.duration;
   const loopAt=lp&&Number.isFinite(lp.loopStart)&&Number.isFinite(lp.loopEnd)&&lp.loopStart>=0&&lp.loopEnd>lp.loopStart&&lp.loopEnd<=d?[lp.loopStart,lp.loopEnd]:null;
   const h=playFile(path,A.music,{loop:true,gain:0,loopAt});
   if(!h)return;
   h.name=name;h.path=path;fileMusic=h;
   const t=A.ctx.currentTime;
   rampTo(h.g.gain,t,0,MUSIC_FILE_GAIN,old?MUSIC_FADE:.6);
   if(old){rampTo(old.g.gain,t,old.g.gain.value,0,MUSIC_FADE);try{old.s.stop(t+MUSIC_FADE+.05)}catch{}}
   // keep at most 3 decoded tracks; the playing one is never dropped
   for(const p of musicLru.touch(path,[path]))buffers.delete(p);
  };
  if(buffers.get(path) instanceof AudioBuffer)play();
  else decode(path).then(b=>{if(b)play();else if(wanted===name&&!rig&&!(fileMusic&&fileMusic.name===name)){failed.add(path);startMusic(name)}});   // failed: synthesised track
  return;
 }
 const r=makeRig(name);rig=r;
 const tick=()=>{if(rig!==r)return;A=live;schedule(r,live.ctx.currentTime+.7)};
 r.timer=setInterval(tick,100);tick();
}
function music(name){
 wanted=tracks[name]?name:null;
 if(!live||live.ctx.state!=='running'){stopMusic();return}
 if((rig&&rig.name===wanted)||(fileMusic&&fileMusic.name===wanted))return;
 const fileTarget=wanted&&files.music[wanted]&&!failed.has(files.music[wanted]);
 // file -> file: keep the old track playing and cross-fade (or wait for the decode)
 if(fileTarget&&fileMusic&&!rig){startMusic(wanted);return}
 stopMusic();
 if(wanted)startMusic(wanted);
}
// after the first gesture, decode the battle track at idle priority so the first fight cross-fades at once
function preloadMusic(){
 if(!live||preloadQueued)return;
 preloadQueued=true;
 const go=()=>{const p=files.music.battle;if(p&&!failed.has(p)&&!buffers.has(p))decode(p).then(b=>{if(b instanceof AudioBuffer){const keep=[fileMusic?.path,p].filter(Boolean);for(const x of musicLru.touch(p,keep))buffers.delete(x)}})};
 if(typeof requestIdleCallback==='function')requestIdleCallback(go,{timeout:4000});else setTimeout(go,1500);
}

// ---------------------------------------------------------------- effect layers
// impact: sub thud + body knock + flesh smack + crisp snap
function impact(t,{weight=1,snap=1,pan=0,room=.3,hall=0,gain=1}={}){
 const G=grp({pan,room,hall,gain});
 tone(G,{t,f:vary(110,.08)+20*(1-weight),to:vary(50,.06),glide:.08,a:.0015,r:.12+.12*weight,gain:.5*weight});
 tone(G,{t,f:vary(240,.12),to:vary(100,.1),glide:.05,wave:'warm',a:.001,r:.08+.04*weight,gain:.55,lp:1800});
 noise(G,{t,kind:'pink',a:.001,r:.06+.05*weight,gain:1.5,bp:vary(1100,.25),bpQ:.7,lp:5000});
 noise(G,{t,kind:'white',a:.0005,r:.022*snap+.008,gain:.8*snap,hp:vary(3400,.2),pk:vary(6000,.15),pkGain:5});
}
// whoosh: band-passed noise sweeping up and down, panned across, cloth flutter
function whoosh(t,{dur=.12,from=600,peak=2600,to=900,gain=.3,pan0=-.2,pan1=.2,flap=0,low=.5}={}){
 const G=grp({pan:pan0,room:.12});
 G.panner.pan.setValueAtTime(clamp(pan0,-1,1),t);G.panner.pan.linearRampToValueAtTime(clamp(pan1,-1,1),t+dur);
 noise(G,{t,kind:'pink',a:dur*.6,r:dur*.55,curve:'exp',gain,bp:[[0,from],[dur*.6,peak],[dur*1.1,to]],bpQ:1.6,am:flap?{rate:vary(flap,.2),depth:.35}:null});
 noise(G,{t,kind:'brown',a:dur*.5,r:dur*.5,curve:'exp',gain:gain*low,lp:[[0,300],[dur*.6,900],[dur,350]]});
}
function sizzle(t,{dur=.4,gain=.1,hp=4000,pan=0,a=.01,rate=1}={}){
 noise(grp({pan,hall:.1}),{t,kind:'crackle',a,r:dur,gain,hp,rate});
}

// ---------------------------------------------------------------- effects
const fx={
 // UI: soft, rounded, short
 blip(){const G=grp({gain:.8,pan:rr(-.08,.08),room:.12}),f=vary(1250,.04);
  tone(G,{f,to:f*.94,glide:.04,a:.002,r:.07,gain:.3,lp:5000,fm:{ratio:2,index:.5,tau:.01}});tone(G,{f:f*2,a:.001,r:.03,gain:.05})},
 select(){const G=grp({gain:.9,room:.2}),t=now(),k=vary(1,.01);
  bell(G,t,784*k,{gain:.08,r:.28,ratio:4,index:1.1,tau:.02});bell(G,t+.055,1175*k,{gain:.065,r:.35,ratio:4,index:1,tau:.02})},
 confirm(){const G=grp({gain:.9,hall:.18}),t=now();
  [659,880,1319].forEach((f,i)=>bell(G,t+i*.05,f,{gain:.07,r:.6,ratio:2,index:.9,tau:.05}));
  tone(G,{t,f:330,a:.01,r:.3,gain:.05,lp:900})},
 denied(){const G=grp({gain:.9,room:.15}),t=now();
  tone(G,{t,f:vary(311,.02),a:.003,r:.14,gain:.11,wave:'warm',lp:900,fm:{ratio:1,index:.6,tau:.03}});
  tone(G,{t:t+.1,f:vary(233,.02),a:.003,r:.22,gain:.11,wave:'warm',lp:700,fm:{ratio:1,index:.6,tau:.03}})},
 quest(){const G=grp({gain:.9,hall:.35}),t=now();
  [659,784,988,1319].forEach((f,i)=>bell(G,t+i*.09,f,{gain:.075,r:1.1,ratio:3.5,index:1.3,tau:.12}));
  noise(G,{t:t+.15,kind:'white',a:.35,r:.6,curve:'exp',gain:.025,hp:7000});
  tone(G,{t,f:330,a:.08,h:.3,r:.6,gain:.05,wave:'soft',lp:1200})},
 pickup(){const G=grp({gain:.9,hall:.22,pan:rr(-.1,.1)}),t=now(),k=vary(1,.015);
  bell(G,t,1568*k,{gain:.07,r:.35,ratio:3,index:1});bell(G,t+.06,2093*k,{gain:.07,r:.6,ratio:3,index:1});
  for(let i=0;i<5;i++)bell(grp({pan:rr(-.6,.6),gain:.9}),t+.08+i*rr(.02,.05),rr(3000,5200),{gain:.015,r:.2,ratio:1.5,index:.5})},
 levelUp(){const G=grp({gain:.9,hall:.4}),t=now();
  [523,659,784,1047,1319].forEach((f,i)=>bell(G,t+i*.075,f,{gain:.07,r:1.2,ratio:2,index:1.2,tau:.1}));
  unison({t,f:262,wave:'soft',a:.25,h:.4,r:1,gain:.08,lp:1800,voices:4,spread:12,hall:.3});
  noise(G,{t:t+.2,kind:'white',a:.4,r:.8,curve:'exp',gain:.03,hp:[[0,3000],[.6,9000]]})},
 portal(){const G=grp({gain:.9,hall:.45}),t=now();
  noise(G,{t,kind:'pink',a:.3,h:.1,r:.5,curve:'exp',gain:.3,bp:[[0,300],[.55,2600],[.9,900]],bpQ:2,am:{rate:7,depth:.3}});
  unison({t,f:196,to:392,glide:.6,wave:'soft',a:.2,h:.2,r:.5,gain:.08,lp:2000,voices:3,spread:10,hall:.3,fm:{ratio:1.5,index:.8,end:.3,tau:.3}});
  bell(G,t+.45,1568,{gain:.04,r:.9,ratio:3.5,index:1})},
 door(){const G=grp({gain:.9,room:.35}),t=now();
  tone(G,{t,f:vary(150,.05),to:95,glide:.08,a:.002,r:.16,gain:.6,wave:'warm',lp:900});
  noise(G,{t,kind:'pink',a:.002,r:.08,gain:.5,bp:vary(650,.1),bpQ:2});
  noise(G,{t:t+.04,kind:'brown',a:.08,r:.25,curve:'exp',gain:.15,lp:[[0,700],[.3,250]]})},

 // melee: a cloth whoosh, then a meaty thud with a crisp snap; varied per hit
 punch(){
  const t=now()+rr(0,.008),pan=rr(-.15,.15);
  whoosh(t,{dur:vary(.06,.15),from:vary(800,.2),peak:vary(2800,.2),to:1200,gain:.3,pan0:pan-.2,pan1:pan+.1,flap:38});
  impact(t+vary(.045,.1),{weight:vary(.8,.12),snap:vary(1,.2),pan,gain:vary(.95,.08)});
 },
 kick(){
  const t=now()+rr(0,.008),pan=rr(-.2,.2);
  whoosh(t,{dur:vary(.11,.12),from:vary(500,.2),peak:vary(2200,.15),to:700,gain:.38,pan0:pan-.35,pan1:pan+.25,flap:30,low:.8});
  const hit=t+vary(.085,.08);
  impact(hit,{weight:vary(1.1,.1),snap:vary(1.2,.2),pan,gain:1,room:.35});
  noise(grp({pan,room:.2}),{t:hit+.01,kind:'pink',a:.005,r:.2,gain:.3,lp:[[0,2500],[.2,400]]});
  duck(.75,.05,.3);
 },
 // generic heavy hit (story beats): a big impact with debris rumble
 hit(){
  const t=now();
  impact(t,{weight:1.3,snap:1.4,room:.25,hall:.2,gain:1});
  const G=grp({hall:.3});
  noise(G,{t:t+.01,kind:'pink',a:.01,r:.6,gain:.4,lp:[[0,3000],[.5,300]]});
  tone(G,{t,f:65,to:36,glide:.4,a:.003,r:.5,gain:.3});
  sizzle(t+.02,{dur:.3,gain:.05,hp:5000});
  duck(.55,.15,.8);
 },
 // dash: fast airy whoosh across the stereo field with a low swish
 dash(){
  const t=now(),dir=R()<.5?-1:1;
  whoosh(t,{dur:vary(.28,.1),from:400,peak:vary(3200,.15),to:900,gain:1.3,pan0:-.7*dir,pan1:.7*dir,flap:0,low:.5});
  const G=grp({hall:.15});G.panner.pan.setValueAtTime(-.5*dir,t);G.panner.pan.linearRampToValueAtTime(.5*dir,t+.3);
  tone(G,{t,f:300,to:900,glide:.2,a:.06,r:.2,gain:.05,wave:'soft',lp:2200,vib:20,vibRate:30});
 },
 // ki blast: a short charged inhale, then an energy whoosh with sizzle and a soft thump
 kiBlast(){
  const t=now()+rr(0,.006),pan=rr(-.15,.15),k=vary(1,.06);
  const G=grp({pan,hall:.22,room:.1,gain:1.4});
  noise(G,{t,kind:'pink',a:.05,r:.03,curve:'exp',gain:.15,bp:[[0,900],[.06,4200]],bpQ:2});
  const f=t+.05;
  tone(G,{t:f,f:620*k,to:190*k,glide:.22,a:.003,r:.28,gain:.13,lp:[[0,6000],[.3,1500]],fm:{ratio:1.5,index:3,end:.4,tau:.06}});
  unison({t:f,f:880*k,to:240*k,glide:.25,type:'triangle',a:.004,r:.25,gain:.13,lp:3500,voices:3,spread:18,width:.4});
  whoosh(f,{dur:.3,from:5000,peak:3000,to:600,gain:.8,pan0:pan,pan1:pan+rr(-.4,.4),low:.6});
  tone(G,{t:f,f:120,to:55,glide:.1,a:.002,r:.13,gain:.25});
  sizzle(f+.02,{dur:.35,gain:.2,hp:vary(4500,.15),pan});
 },
 // beam charge: an energy swell that rises, with a growing rush and crackle
 charge(){
  const t=now(),d=1.6,k=vary(1,.03);
  unison({t,f:131*k,to:262*k,glide:d,wave:'soft',a:d*.8,h:d*.15,r:.35,curve:'exp',gain:.2,lp:[[0,300],[d,2600]],lpQ:4,voices:5,spread:16,vib:8,vibRate:7,hall:.2});
  const G=grp({hall:.25});
  tone(G,{t,f:392*k,to:784*k,glide:d,a:d*.85,r:.3,curve:'exp',gain:.08,fm:{ratio:2.01,index:.4,end:2.5,tau:d*.6},lp:4000,vib:15,vibRate:11});
  noise(G,{t,kind:'pink',a:d*.9,r:.3,curve:'exp',gain:.5,bp:[[0,500],[d,4500]],bpQ:1.2,am:{rate:9,depth:.25}});
  tone(G,{t,f:49,a:d*.7,h:d*.3,r:.3,gain:.12});
  sizzle(t+.3,{dur:d-.3,a:d*.6,gain:.14,hp:4500});
  duck(.7,d,.8);
 },
 // Kamehameha: a launch boom, then a huge roaring beam with rumble, plasma and sizzle
 beam(){
  const t=now(),d=1.9,k=vary(1,.04);
  // launch
  tone(grp({hall:.2}),{t,f:90,to:34,glide:.5,a:.003,r:.7,gain:.6});
  noise(grp({hall:.3}),{t,kind:'pink',a:.003,r:.35,gain:.7,lp:[[0,7000],[.3,900]]});
  noise(grp(),{t,kind:'white',a:.001,r:.04,gain:.35,hp:2500});
  // roar
  const W=grp({hall:.35});
  noise(W,{t:t+.02,kind:'brown',a:.08,h:d,r:.8,gain:.4,hp:120,lp:1000,lpQ:1.5,am:{rate:vary(7,.2),depth:.25}});
  noise(grp({pan:-.45,hall:.25}),{t:t+.03,kind:'pink',a:.1,h:d,r:.7,gain:.6,bp:[[0,2400],[d,1300]],bpQ:.8,am:{rate:13,depth:.3}});
  noise(grp({pan:.45,hall:.25}),{t:t+.03,kind:'pink',a:.1,h:d,r:.7,gain:.6,bp:[[0,2600],[d,1400]],bpQ:.8,am:{rate:11,depth:.3}});
  unison({t,f:55*k,wave:'soft',a:.05,h:d,r:.7,gain:.2,lp:500,voices:5,spread:20,vib:12,vibRate:17,hall:.1});
  unison({t,f:330*k,to:280*k,glide:d,wave:'reed',a:.15,h:d*.9,r:.6,gain:.1,lp:2800,voices:4,spread:25,vib:30,vibRate:9,hall:.3,fm:{ratio:1.5,index:1.5,end:1,tau:.5}});
  sizzle(t+.05,{dur:d,a:.1,gain:.24,hp:4000,pan:-.3});sizzle(t+.08,{dur:d,a:.1,gain:.24,hp:5000,pan:.3});
  duck(.35,d,1.2);
 },
 // hurt: a muffled body hit with a short low stagger
 hurt(){
  const t=now(),pan=rr(-.2,.2);
  impact(t,{weight:vary(.85,.1),snap:.55,pan,gain:.9,room:.25});
  const G=grp({pan,room:.2});
  noise(G,{t:t+.01,kind:'pink',a:.004,r:.18,gain:.3,lp:[[0,1800],[.18,400]]});
  tone(G,{t:t+.01,f:vary(180,.08),to:120,glide:.15,wave:'reed',a:.01,r:.16,gain:.06,bp:600,bpQ:2.5});
 },
 // transformation: a rising energy swell, a roar, then a boom and a shimmering tail
 transform(){
  const t=now(),d=1.5;
  unison({t,f:110,to:440,glide:d,wave:'soft',a:d*.85,h:d*.1,r:.15,curve:'exp',gain:.26,lp:[[0,350],[d,4200]],lpQ:5,voices:6,spread:22,vib:14,vibRate:6,hall:.25});
  const G=grp({hall:.3});
  noise(G,{t,kind:'pink',a:d*.9,r:.15,curve:'exp',gain:.55,bp:[[0,300],[d,6000]],bpQ:1,am:{rate:11,depth:.3}});
  tone(G,{t,f:49,a:d*.8,h:d*.2,r:.2,gain:.12});
  sizzle(t+.3,{dur:d-.2,a:d*.7,gain:.2,hp:4000,pan:-.4});sizzle(t+.35,{dur:d-.25,a:d*.7,gain:.2,hp:5000,pan:.4});
  // roar: growling filtered noise and a low formant voice
  noise(grp({hall:.3}),{t:t+d*.55,kind:'pink',a:.35,h:.25,r:.3,curve:'exp',gain:.55,bp:[[0,350],[.6,700]],bpQ:1.5,am:{rate:34,depth:.4,type:'triangle'}});
  unison({t:t+d*.55,f:110,to:150,glide:.6,wave:'reed',a:.3,h:.25,r:.25,gain:.07,bp:650,bpQ:3,voices:3,spread:30,vib:40,vibRate:28});
  // boom
  const b=t+d;
  tone(grp({hall:.25}),{t:b,f:80,to:32,glide:.6,a:.003,r:.9,gain:.6});
  noise(grp({hall:.45}),{t:b,kind:'pink',a:.003,r:.6,gain:.75,lp:[[0,8000],[.6,500]]});
  noise(grp(),{t:b,kind:'white',a:.001,r:.05,gain:.4,hp:2500});
  // shimmering tail: an airy chord of bells and a high glittering swell
  [880,1109,1319,1760,2217].forEach((f,i)=>bell(grp({pan:(i/4)*1.2-.6,hall:.5,gain:.9}),b+.04+i*.04,f,{gain:.07,r:2.2,ratio:3.5,index:1.2,tau:.3}));
  noise(grp({hall:.5}),{t:b+.05,kind:'white',a:.2,h:.2,r:1.4,curve:'exp',gain:.07,hp:7000,am:{rate:6,depth:.5}});
  duck(.3,d+.6,1.5);
 },
 // stand-ins for the recorded effects below (heard only if a file fails to load)
 enemyHit(){impact(now(),{weight:1,snap:.8,pan:rr(-.2,.2),room:.3})},
 kiImpact(){const t=now();impact(t,{weight:1.1,snap:1.2,hall:.2});noise(grp({hall:.3}),{t,kind:'pink',a:.003,r:.35,gain:.5,lp:[[0,6000],[.3,600]]});sizzle(t,{dur:.3,gain:.12})},
 fall(){const t=now();impact(t,{weight:1.4,snap:.3,room:.3});impact(t+.15,{weight:.9,snap:.2,room:.3,gain:.5})},
 land(){const t=now();impact(t,{weight:1.2,snap:.3,room:.25});noise(grp({room:.2}),{t,kind:'pink',a:.005,r:.25,gain:.25,lp:[[0,1500],[.25,300]]})},
 takeoff(){whoosh(now(),{dur:.35,from:300,peak:2400,to:700,gain:1.1,pan0:-.2,pan1:.2,low:.8})},
 surge(){const t=now();impact(t,{weight:1.3,snap:.4,hall:.3,gain:.7});noise(grp({hall:.35}),{t,kind:'pink',a:.01,r:.5,gain:.4,bp:[[0,3000],[.4,600]],bpQ:.8});sizzle(t,{dur:.4,gain:.12})}
};
// how far the music dips under big recorded effects: [depth, hold s, release s]
const FILE_DUCK={kick:[.75,.05,.3],hit:[.55,.15,.8],charge:[.7,1.2,.8],beam:[.35,.8,1.2],transform:[.3,2.4,1.5],surge:[.65,.3,.8],kiImpact:[.8,.08,.4],fall:[.8,.1,.5]};
function sfx(name){
 if(!enabled)return;
 if(!ensure())return;
 if(live.ctx.state!=='running'){
  // suspended (backgrounded, or not yet unlocked): resume, then play it once if still fresh
  if(pageHidden())return;
  const t0=Date.now();
  try{live.ctx.resume().then(()=>{if(live.ctx.state==='running'&&Date.now()-t0<600&&enabled)playSfx(name)},()=>{})}catch{}
  return;
 }
 playSfx(name);
}
function playSfx(name){
 A=live;
 const f=fileFor('sfx',name);
 if(f==='pending')return;   // still decoding (the first moments after the first tap): stay quiet, don't mix in the synth
 if(f){if(playFile(f.path,A.sfx,{name})){const d=FILE_DUCK[name];if(d)duck(...d)}return}   // null = held back by the voice manager
 fx[name]?.();
}

// ---------------------------------------------------------------- held beam
// The recorded roar loops while the beam is out (the 'beam' effect carries the
// launch), keeps the music down, and fades when the per-frame calls stop.
let beam=null,beamPing=0;
function stopBeam(){
 if(!beam)return;
 const b=beam;beam=null;clearInterval(b.timer);
 const t=live.ctx.currentTime;
 b.g.gain.cancelScheduledValues(t);b.g.gain.setValueAtTime(b.g.gain.value,t);b.g.gain.setTargetAtTime(0,t,.09);
 try{b.s.stop(t+.8)}catch{}
 duck(.5,.05,.9);
}
function beamLoop(on){
 if(!on||!enabled){stopBeam();return}
 if(!live||live.ctx.state!=='running')return;
 beamPing=Date.now();
 if(beam)return;
 const f=fileFor('sfx','beamLoop');
 if(!f||f==='pending')return;
 A=live;
 const p=playFile(f.path,A.sfx,{loop:true,gain:0});if(!p)return;
 const t=live.ctx.currentTime;
 p.g.gain.setValueAtTime(0,t);p.g.gain.setTargetAtTime(1,t+.35,.2);   // under the launch, then takes over
 const d=A.duck.gain;d.cancelScheduledValues(t);d.setTargetAtTime(.4,t,.05);
 beam={...p,timer:setInterval(()=>{
  if(!beam)return;
  if(Date.now()-beamPing>200||!enabled||live.ctx.state!=='running'){stopBeam();return}
  const dd=live.duck.gain,n=live.ctx.currentTime;dd.cancelScheduledValues(n);dd.setTargetAtTime(.4,n,.1);   // music stays down while the beam roars
 },90)};
}

// ---------------------------------------------------------------- world beds (footsteps, flight wind, low-HP pulse, region ambience)
// Pure logic first (unit-tested), then the loops. Every bed is "pinged": the game calls the
// function each frame while the state holds and the bed fades out by itself when the calls stop
// (menu, pause, hidden tab), like beamLoop.
function createStepper(period=Math.PI,first=.5){   // one step per gait half-cycle (the walk bob repeats every PI)
 let acc=period*first;
 return {advance(d){if(!(d>0))return 0;acc+=d;if(acc<period)return 0;acc%=period;return 1},reset(){acc=period*first}};
}
const LOW_HP={enter:.25,exit:.3};
function lowHpOn(prev,hp,max,o=LOW_HP){   // hysteresis so a heal tick at the edge does not flutter
 if(!(max>0)||!(hp>0))return false;
 const f=hp/max;return prev?f<o.exit:f<o.enter;
}
const AMB_WATER=['deep','sea','shallow','beach'],AMB_HIGH=['snow','rock','desert','waste'];
// s: {paused, indoor, otherworld, namek, city, biome, music} -> ambience name or null
function ambienceFor(s){
 if(!s||s.paused||s.indoor||s.otherworld)return null;
 if(s.namek)return 'namek';
 if(s.city)return 'city';
 if(s.music==='coast'||AMB_WATER.includes(s.biome))return 'coast';
 if(s.music==='ridge'||s.music==='ravine'||AMB_HIGH.includes(s.biome))return 'mountain';
 return 'countryside';
}
const STEP_SOUND={dirt:'stepDirt',stone:'stepStone'},STEP_GAIN=.6,STEP_GAP=.15;
const AMB_GAIN={coast:1,countryside:1,mountain:1,namek:.9,city:.9},AMB_FADE=2.5,BED_QUIET=.4;
const ambLru=createLru(3);
const beds={};   // key -> {name,h,ping}
let ambSeq=0,bedTimer=null,stepper=createStepper(),lastStep=-9,flying=false;
function bedBus(kind){return kind==='ambience'?A.amb:A.sfx}
function bedStart(key,kind,name,gain,fade){
 const f=fileFor(kind,name);
 if(!f||f==='pending')return null;
 A=live;
 const h=playFile(f.path,bedBus(kind),{loop:true,gain:0});if(!h)return null;
 rampTo(h.g.gain,A.ctx.currentTime,0,gain,fade);
 if(kind==='ambience')for(const p of ambLru.touch(f.path,[f.path,...Object.values(beds).map(b=>b.path)]))buffers.delete(p);
 beds[key]={name,h,path:f.path,ping:Date.now()};
 if(!bedTimer)bedTimer=setInterval(bedWatch,120);
 return beds[key];
}
function bedStop(key,fade=.6){
 const b=beds[key];if(!b)return;delete beds[key];
 if(!live)return;
 const t=live.ctx.currentTime;
 rampTo(b.h.g.gain,t,b.h.g.gain.value,0,fade);
 try{b.h.s.stop(t+fade+.05)}catch{}
 if(!Object.keys(beds).length&&bedTimer){clearInterval(bedTimer);bedTimer=null}
}
function bedWatch(){
 const dead=!enabled||!live||live.ctx.state!=='running';
 for(const k of Object.keys(beds))if(dead||Date.now()-beds[k].ping>BED_QUIET*1000)bedStop(k,k==='ambience'?1:.4);
 if(!Object.keys(beds).length&&bedTimer){clearInterval(bedTimer);bedTimer=null}
}
const bedsReady=()=>enabled&&live&&live.ctx.state==='running';
// Footsteps: call every frame with the gait advance (radians) while on foot, 0 otherwise.
// surface: 'dirt' | 'stone' or a function returning one (only asked when a step lands).
function footsteps(gaitDelta,surface='dirt'){
 if(!bedsReady()){stepper.reset();return false}
 if(!(gaitDelta>0)){stepper.reset();return false}
 if(!stepper.advance(gaitDelta))return false;
 const t=live.ctx.currentTime;if(t-lastStep<STEP_GAP)return false;
 const sf=typeof surface==='function'?surface():surface;
 const f=fileFor('sfx',STEP_SOUND[sf]||STEP_SOUND.dirt);
 if(!f||f==='pending')return false;
 A=live;lastStep=t;
 return !!playFile(f.path,A.sfx,{gain:STEP_GAIN*rr(.8,1),rate:rr(.94,1.08)});
}
// Flight: soft wind loop while flying, short take-off whoosh on the way up and a landing whoosh on the way down.
function flight(on){
 if(!bedsReady()){return}
 A=live;
 if(on){
  if(!flying){flying=true;playSfx('takeoff')}
  const b=beds.flight;if(b)b.ping=Date.now();else bedStart('flight','sfx','flightLoop',1.1,.9);
 }else if(flying){
  flying=false;bedStop('flight',.7);
  const f=fileFor('sfx','land');
  if(f&&f!=='pending')playFile(f.path,A.sfx,{gain:.55,rate:1.1});
 }
}
// Low HP: gentle heartbeat pulse; the caller decides when (see lowHpOn).
function lowHp(on,frac=.2){
 if(!bedsReady()||!on){if(beds.heart)bedStop('heart',.5);return}
 const b=beds.heart;
 if(b){b.ping=Date.now();const t=live.ctx.currentTime,g=b.h.g.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.7+.5*(1-Math.min(1,Math.max(0,frac/LOW_HP.enter))),t,.4);return}
 A=live;bedStart('heart','sfx','heartbeatLoop',.8,.9);
}
// Region ambience: name from ambienceFor(), null to fade out. Cross-fades when the name changes.
function ambience(name){
 if(!bedsReady()||!name||!files.ambience[name]){if(beds.ambience)bedStop('ambience',1.2);return}
 const b=beds.ambience;
 if(b&&b.name===name){b.ping=Date.now();return}
 A=live;
 if(b){const k='ambience~'+(++ambSeq);beds[k]=b;delete beds.ambience;bedStop(k,AMB_FADE)}   // old bed fades while the new one fades in
 bedStart('ambience','ambience',name,(AMB_GAIN[name]||1),AMB_FADE);
}

// ---------------------------------------------------------------- held ki charge
// A sustained, evolving energy loop: a detuned drone through a resonant
// filter, an FM hum, a stereo air rush, crackle and a sub. It swells in,
// slowly rises while held, surges now and then, and fades on release.
function makeCharge(intensity,voiced=true){
 const c=A.ctx,t0=c.currentTime,cr={sources:[],intensity,nextSurge:t0+rr(.8,1.4),stopped:false,voiced,voices:[],vNext:t0+.05,vCount:0};
 const keep=s=>{cr.sources.push(s);s.start(t0);return s};
 const lfo=(rate,depth,target,type)=>{const l=c.createOscillator(),g=c.createGain();l.frequency.value=rate;if(type)l.type=type;g.gain.value=depth;l.connect(g);g.connect(target);keep(l)};
 cr.out=c.createGain();cr.out.gain.setValueAtTime(0,t0);cr.out.gain.setTargetAtTime(1,t0,.3);
 cr.level=c.createGain();
 cr.surge=c.createGain();
 cr.surge.connect(cr.out);cr.out.connect(cr.level);cr.level.connect(A.sfx);
 const send=c.createGain();send.gain.value=.25;cr.level.connect(send);send.connect(A.sfxHall);
 const fileLoop=files.sfx.chargeLoop&&buffers.get(files.sfx.chargeLoop);
 if(fileLoop instanceof AudioBuffer){
  const s=c.createBufferSource(),f=c.createBiquadFilter(),[a,b]=loopRange(fileLoop);
  s.buffer=fileLoop;s.loop=true;s.loopStart=a;s.loopEnd=b;
  s.playbackRate.setValueAtTime(.93+.05*intensity,t0);s.playbackRate.setTargetAtTime(1+.05*intensity,t0,2.2);   // creeps up while held
  f.type='lowpass';f.Q.value=.8;f.frequency.setValueAtTime(600,t0);f.frequency.setTargetAtTime(chargeCutoff(intensity),t0,.9);   // opens: the swell
  cr.fileFilter=f;cr.fileRate=s.playbackRate;cr.level.gain.value=chargeLevel(cr,intensity);
  s.connect(f);f.connect(cr.surge);s.start(t0,a);cr.sources.push(s);
  return cr;
 }
 cr.level.gain.value=chargeLevel(cr,intensity);
 const base=110*(1+.12*intensity);
 // drone: detuned soft voices into a resonant low-pass that opens while held
 cr.filter=c.createBiquadFilter();cr.filter.type='lowpass';cr.filter.Q.value=4.5;
 cr.filter.frequency.setValueAtTime(260,t0);cr.filter.frequency.setTargetAtTime(900+700*intensity,t0,1.4);
 lfo(.31,180,cr.filter.frequency);
 const dg=c.createGain();dg.gain.value=.09;cr.filter.connect(dg);dg.connect(cr.surge);
 [-15,-6,0,7,16].forEach((det,i)=>{
  const o=c.createOscillator(),p=c.createStereoPanner();o.setPeriodicWave(A.wave.soft);o.frequency.value=base;
  o.detune.setValueAtTime(det,t0);o.detune.setTargetAtTime(det+180,t0,2.5);   // slow rise while held
  p.pan.value=(i/4)*1.3-.65;o.connect(p);p.connect(cr.filter);keep(o);
 });
 // FM hum with a slowly moving index
 const hum=c.createOscillator(),mod=c.createOscillator(),mg=c.createGain(),hg=c.createGain(),hf=c.createBiquadFilter();
 hum.frequency.value=base*2;mod.frequency.value=base*3.01;mg.gain.value=base*1.4;lfo(.19,base*1.1,mg.gain);
 hum.detune.setTargetAtTime(180,t0,2.5);mod.detune.setTargetAtTime(180,t0,2.5);
 mod.connect(mg);mg.connect(hum.frequency);hf.type='lowpass';hf.frequency.value=2600;hg.gain.value=.05;lfo(4.3,.015,hg.gain);
 hum.connect(hf);hf.connect(hg);hg.connect(cr.surge);keep(hum);keep(mod);
 // air rush: two decorrelated noise bands, swept slowly
 for(const [pan,rate] of [[-.6,.17],[.6,.13]]){
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner();
  s.buffer=A.noise.pink;s.loop=true;s.playbackRate.value=vary(1,.05);
  f.type='bandpass';f.Q.value=1.3;f.frequency.setValueAtTime(700,t0);f.frequency.setTargetAtTime(1500+800*intensity,t0,2);lfo(rate,450,f.frequency);
  g.gain.value=.45;p.pan.value=pan;s.connect(f);f.connect(g);g.connect(p);p.connect(cr.surge);
  s.start(t0,R()*2);cr.sources.push(s);
 }
 // crackle, growing with time held
 for(const pan of [-.5,.5]){
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner();
  s.buffer=A.noise.crackle;s.loop=true;s.playbackRate.value=vary(1,.1);
  f.type='highpass';f.frequency.value=4000;g.gain.setValueAtTime(0,t0);g.gain.setTargetAtTime(.12+.1*intensity,t0+.4,1.5);p.pan.value=pan;
  s.connect(f);f.connect(g);g.connect(p);p.connect(cr.surge);s.start(t0,R()*2);cr.sources.push(s);
 }
 // sub with a slow pulse
 const sub=c.createOscillator(),sg=c.createGain();sub.frequency.value=base/2;sg.gain.value=.07;lfo(.9,.025,sg.gain);
 sub.connect(sg);sg.connect(cr.surge);keep(sub);
 return cr;
}
// occasional surges: a swell in level and brightness, with a rush and crackle
function chargeSurges(cr,horizon){
 if(!cr.filter)return;
 while(cr.nextSurge<horizon){
  const t=cr.nextSurge,amt=rr(.6,1)*(.7+.3*cr.intensity);
  const p=cr.surge.gain;p.setTargetAtTime(1+.6*amt,t,.06);p.setTargetAtTime(1,t+.18,.25);
  cr.filter.detune.setTargetAtTime(700*amt,t,.06);cr.filter.detune.setTargetAtTime(0,t+.2,.3);
  const G=grp({pan:rr(-.4,.4),hall:.25,gain:.8*amt});
  noise(G,{t,kind:'pink',a:.12,r:.35,curve:'exp',gain:.22,bp:[[0,800],[.15,3800],[.5,1500]],bpQ:1.4});
  noise(G,{t:t+.05,kind:'crackle',a:.02,r:.3,gain:.18,hp:5000});
  cr.nextSurge=t+rr(1.2,2.8);
 }
}
function chargeLevel(cr,i){return cr.fileFilter?.6+.4*i:.3+.16*i}
function chargeCutoff(i){return 3000+6000*i}
function releaseCharge(cr,at){
 if(cr.stopped)return;cr.stopped=true;
 for(const v of cr.voices)if(v.end>at)cutVoice(v,at);
 const p=cr.out.gain;
 if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(at);else p.cancelScheduledValues(at);
 p.setTargetAtTime(0,at,.09);
 for(const s of cr.sources)try{s.stop(at+.9)}catch{}
}
function stopCharge(){
 if(!charge)return;
 const cr=charge;charge=null;clearInterval(cr.timer);
 if(live)releaseCharge(cr,live.ctx.currentTime);
 setTimeout(()=>{try{cr.level.disconnect()}catch{}},1500);
}
function chargeLoop(on,intensity=1,o={}){
 if(!on||!enabled){stopCharge();return}
 if(!live||live.ctx.state!=='running')return;
 chargePing=Date.now();
 intensity=clamp(+intensity||0,0,1);
 if(charge){
  if(Math.abs(charge.intensity-intensity)>.05){
   const t=live.ctx.currentTime;charge.intensity=intensity;charge.level.gain.setTargetAtTime(chargeLevel(charge,intensity),t,.3);
   if(charge.fileFilter){charge.fileFilter.frequency.setTargetAtTime(chargeCutoff(intensity),t,.4);charge.fileRate.setTargetAtTime(1+.05*intensity,t,.8)}
  }
  return;
 }
 A=live;
 const cr=makeCharge(intensity,o.voice!==false);charge=cr;
 chargeVoice(cr,live.ctx.currentTime+.4);
 // the game calls every frame while charging; when the calls stop (release,
 // pause, menu, hidden tab) the loop fades out by itself
 cr.timer=setInterval(()=>{
  if(charge!==cr)return;
  if(Date.now()-chargePing>220||!enabled||live.ctx.state!=='running'){stopCharge();return}
  A=live;chargeVoice(cr,live.ctx.currentTime+.4);chargeSurges(cr,live.ctx.currentTime+.4);
 },90);
}

// ---------------------------------------------------------------- hero voice: formant synthesis
// An original synthetic voice (no recordings): a source-filter model of a
// young adult male shouting. The source is a Rosenberg glottal pulse
// (differentiated, so lip radiation is included) with per-period jitter and
// shimmer, breath noise gated by the glottis, and for shouts a pressed,
// sharper closure, period-doubling (subharmonic rasp) and a low growl. It runs
// through a Klatt-style cascade of five formant resonators that glide between
// vowel targets; consonants add bursts (k, t, g, d), aspiration (h) and
// fricatives (s, sh), nasals (m, n) use a damped murmur. Each phrase is
// rendered to a buffer, softly saturated by effort and played through a voice
// bus with doubling and a short room.
const FORM={
 a:[730,1160,2500,3450,4300],A:[640,1200,2400,3400,4300],e:[500,1800,2500,3450,4300],
 i:[290,2250,3000,3600,4400],o:[550,880,2450,3400,4300],u:[330,900,2300,3300,4300],
 m:[270,1050,2250,3300,4300],n:[270,1450,2450,3300,4300]
};
const FBW={m:[110,420,700,950,1100],n:[110,350,650,950,1100],def:[80,95,140,220,300]};
const NASAL={m:.5,n:.55};
// expand stops into closure + burst (+ aspiration) and give every segment a formant target
function expandSegs(segs){
 const out=[];
 for(const s of segs){
  const P=s.p;
  if(P==='k'||P==='t'||P==='g'||P==='d'){
   const voiced=P==='g'||P==='d',velar=P==='k'||P==='g';
   out.push({p:'_',d:voiced?.018:.026,vbar:voiced?.1:0});
   out.push({p:'burst',d:voiced?.009:.013,velar,bf:4300,bw:velar?1100:2800,g:s.g??(voiced?.45:.8)});
   if(!voiced)out.push({p:'h',d:velar?.03:.022,g:.32});
  }else if(P==='?')out.push({...s,p:'_'});
  else out.push({...s});
 }
 for(let i=0;i<out.length;i++){
  const s=out[i];if(FORM[s.p]){s.v=s.p;continue}
  let j=i+1;while(j<out.length&&!FORM[out[j].p])j++;
  if(j<out.length)s.v=out[j].p;else{j=i-1;while(j>=0&&!FORM[out[j].p])j--;s.v=j>=0?out[j].p:'A'}
  if(s.velar)s.bf=FORM[s.v][1]*1.15+350;   // k/g burst sits near the next vowel's F2
 }
 return out;
}
const pair=(v,d)=>v==null?[d,d]:Array.isArray(v)?v:[v,v];
// render one phrase to samples. ph: {segs, k (pitch scale), fs (formant scale),
// effort, rasp, breath, vib, vibRate, drift, wander, peak, tail}
function synthVoice(sr,ph){
 const segs=expandSegs(ph.segs);
 let prevF=null;
 for(const s of segs)if(s.f!=null)s.f=pair(s.f);
 for(let i=0;i<segs.length;i++){
  const s=segs[i];
  if(!s.f){let nf=null;for(let j=i+1;j<segs.length&&nf==null;j++)if(segs[j].f)nf=segs[j].f[0];const v=prevF??nf??170;s.f=[v,v]}
  prevF=s.f[1];
  s.g=pair(s.g,1);s.e=pair(s.e,ph.effort??.5);s.r=s.r??ph.rasp??.3;
 }
 const total=segs.reduce((a,s)=>a+s.d,0)+(ph.tail??.07);
 const N=Math.ceil(total*sr),CR=32,K=Math.ceil(N/CR)+2;
 const F0=new Float32Array(K),AV=new Float32Array(K),AH=new Float32Array(K),AF=new Float32Array(K),FF=new Float32Array(K),FB=new Float32Array(K),EF=new Float32Array(K),RS=new Float32Array(K);
 const FM=[0,1,2,3,4].map(()=>new Float32Array(K)),BM=[0,1,2,3,4].map(()=>new Float32Array(K));
 const k0=ph.k??1,fs=ph.fs??1,breath=ph.breath??.05,vib=ph.vib??.004,vibRate=ph.vibRate??5.6,drift=ph.drift??.006,wander=ph.wander??.015;
 const sm=(tau)=>1-Math.exp(-CR/(sr*tau));
 const aF0=sm(.016),aAmp=sm(.005),aFr=sm(.002),aForm=sm(.013),aE=sm(.03);
 let si=0,start=0,cf=k0*segs[0].f[0],cav=0,cah=0,caf=0,cff=3000,cfb=1500,ce=segs[0].e[0],cr=segs[0].r;
 const cF=FORM[segs[0].v].map(x=>x*fs),cB=FBW.def.slice();
 let dr=0,drv=0;const wd=[0,0,0,0,0];
 for(let k=0;k<K;k++){
  const t=k*CR/sr;
  while(si<segs.length&&t>=start+segs[si].d){start+=segs[si].d;si++}
  const s=segs[Math.min(si,segs.length-1)],past=si>=segs.length,u=past?1:clamp((t-start)/s.d,0,1);
  const lerp=(p)=>p[0]+(p[1]-p[0])*u;
  const g=past?0:lerp(s.g),e=lerp(s.e),voiced=!!FORM[s.p];
  // pitch: contour, slow drift (random walk), vibrato/tremor
  drv+=(R()*2-1)*.02;drv*=.985;dr+=(drv-dr)*.02;
  const f=lerp(s.f)*k0*(1+dr*(drift+.012*e))*(1+vib*Math.sin(2*Math.PI*vibRate*t));
  const tav=voiced?g*(NASAL[s.p]??1):s.p==='_'?(s.vbar||0):0;
  const tah=s.p==='h'?g:voiced?(breath+.03*(1-e))*g:0;
  let taf=0,tff=cff,tfb=cfb;
  if(s.p==='burst'){taf=g;tff=s.bf;tfb=s.bw}else if(s.p==='sh'){taf=g*.55;tff=2700;tfb=1300}else if(s.p==='s'){taf=g*.5;tff=6200;tfb=2200}
  cf+=(f-cf)*aF0;cav+=(tav-cav)*aAmp;cah+=(tah-cah)*aAmp;caf+=(taf-caf)*aFr;cff+=(tff-cff)*.5;cfb+=(tfb-cfb)*.5;
  ce+=(e-ce)*aE;cr+=(s.r-cr)*aE;
  const tgt=FORM[s.v],bw=FBW[s.v]||FBW.def;
  for(let q=0;q<5;q++){
   wd[q]+=((R()*2-1)*wander-wd[q])*.01;
   let F=tgt[q]*fs*(1+wd[q]);
   if(q===0&&!NASAL[s.v]){F*=1+.14*ce;F=Math.max(F,cf*1.12)}   // shouts open the jaw: F1 rises and tracks a high pitch
   if(q===1&&!NASAL[s.v])F*=1+.04*ce;
   cF[q]+=(F-cF[q])*aForm;cB[q]+=(bw[q]*(1+breath*2)-cB[q])*aForm;
   FM[q][k]=cF[q];BM[q][k]=cB[q];
  }
  F0[k]=cf;AV[k]=cav;AH[k]=cah;AF[k]=caf;FF[k]=cff;FB[k]=cfb;EF[k]=ce;RS[k]=cr;
 }
 // sample loop: glottal source -> cascade formants (+ parallel frication)
 const out=new Float32Array(N),T=1/sr;
 const y1=new Float64Array(5),y2=new Float64Array(5),cA=new Float64Array(5),cBq=new Float64Array(5),cC=new Float64Array(5);
 let ph0=0,cyc=0,pAmp=1,pF=1,prevFlow=0,lpN=0,fy1=0,fy2=0,fA=0,fB=0,fC=0,hpx=0,hpy=0;
 for(let n=0;n<N;n++){
  const k=(n/CR)|0;
  if(n%CR===0){
   for(let q=0;q<5;q++){
    const r=Math.exp(-Math.PI*BM[q][k]*T);cC[q]=-r*r;cBq[q]=2*r*Math.cos(2*Math.PI*Math.min(FM[q][k],sr*.45)*T);cA[q]=1-cBq[q]-cC[q];
   }
   const r=Math.exp(-Math.PI*FB[k]*T);fC=-r*r;fB=2*r*Math.cos(2*Math.PI*FF[k]*T);fA=(1-r)*1.4;
  }
  const E=EF[k],rs=RS[k]*E,f=F0[k]*pF;
  ph0+=f*T;
  if(ph0>=1){
   ph0-=1;cyc++;
   const alt=cyc&1?1:-1;
   pAmp=(1+(R()*2-1)*(.05+.1*E))*(1+alt*.5*rs);                 // shimmer + period-doubling rasp
   pF=(1+(R()*2-1)*(.005+.014*E))*(1+alt*.045*rs);               // jitter
  }
  // Rosenberg pulse: pressed (short open phase, sharp closure) when shouting
  const OQ=.64-.26*E,Tp=OQ*.66,Tn=Math.max(.05,OQ*(.34-.16*E));
  const x=ph0;
  const flow=x<Tp?.5*(1-Math.cos(Math.PI*x/Tp)):x<Tp+Tn?Math.cos(Math.PI*(x-Tp)/(2*Tn)):0;
  let dflow=(flow-prevFlow)/(Math.PI/(2*Tn)*f*T);prevFlow=flow;
  lpN+=.012*((R()*2-1)-lpN);
  const growl=1+rs*5*lpN;
  const open=x<Tp+Tn?1:0;
  const asp=(R()*2-1)*AH[k]*(AV[k]>.05?(.45+.55*open):1);
  let v=dflow*AV[k]*pAmp*growl*.5+asp;
  for(let q=0;q<5;q++){const y=cA[q]*v+cBq[q]*y1[q]+cC[q]*y2[q];y2[q]=y1[q];y1[q]=y;v=y}
  if(AF[k]>1e-4){const w=(R()*2-1)*AF[k];const y=fA*w+fB*fy1+fC*fy2;fy2=fy1;fy1=y;v+=y}
  else{fy1*=.9;fy2*=.9}
  // DC / rumble block
  hpy=.995*(hpy+v-hpx);hpx=v;
  out[n]=hpy;
 }
 // effort saturation (scream edge), then normalise to the phrase peak
 let pk=0;for(let n=0;n<N;n++)pk=Math.max(pk,Math.abs(out[n]));
 if(pk<1e-9)return out;
 for(let n=0;n<N;n++){const E=EF[(n/CR)|0],dv=1+3.2*E*(ph.drive??1);out[n]=Math.tanh(out[n]/pk*dv)/Math.tanh(dv)}
 pk=0;for(let n=0;n<N;n++)pk=Math.max(pk,Math.abs(out[n]));
 const gain=(ph.peak??.75)/pk,fade=Math.floor(sr*.012);
 for(let n=0;n<N;n++)out[n]*=gain*(n>N-fade?(N-n)/fade:1);
 return out;
}

// phrase library: S(phone, seconds, pitch Hz [from,to], gain [from,to], effort [from,to], rasp)
const S=(p,d,f,g,e,r)=>({p,d,f,g,e,r});
const VB={
 // light kiai
 hah:L=>[S('h',.045,null,.3),S('a',.05*L,[220,236],[.5,1],.55),S('a',.13*L,[236,185],[1,0],.5)],
 hyah:L=>[S('h',.04,null,.28),S('i',.045,[226,246],[.4,.9],.5),S('a',.06*L,[255,266],1,.62),S('a',.12*L,[266,196],[1,0],.55)],
 tah:L=>[S('t'),S('a',.05*L,[236,246],[.6,1],.58),S('a',.12*L,[246,190],[1,0],.5)],
 hut:L=>[S('h',.04,null,.3),S('A',.035,[205,222],[.5,1],.55),S('A',.07*L,[222,205],1,.55),S('?',.03)],
 sha:L=>[S('sh',.06,null,[.4,.7]),S('a',.04*L,[230,242],[.6,1],.56),S('a',.11*L,[242,190],[1,0],.5)],
 // heavy finisher
 HAAH:L=>[S('h',.05,null,.35),S('a',.07*L,[262,335],[.5,1],.85,.5),S('a',.24*L,[335,245],[1,0],[.9,.6],.55)],
 oryah:L=>[S('o',.08*L,[210,240],[.5,.9],.6),S('_',.016,null,0),S('i',.04,[262,292],.8,.7),S('a',.07*L,[302,334],1,.85,.5),S('a',.22*L,[334,240],[1,0],[.9,.6],.55)],
 dyah:L=>[S('d'),S('i',.04,[262,292],[.6,.9],.7),S('a',.06*L,[302,342],1,.9,.5),S('a',.24*L,[342,250],[1,0],[.9,.6],.55)],
 // ki blast
 ha:L=>[S('h',.035,null,.3),S('a',.03,[250,262],[.6,1],.62),S('a',.1*L,[262,200],[1,0],.6)],
 tsa:L=>[S('t'),S('s',.035,null,.5),S('a',.03,[244,255],[.6,1],.6),S('a',.1*L,[255,196],[1,0],.6)],
 dah:L=>[S('d'),S('a',.03,[250,265],[.6,1],.64),S('a',.1*L,[265,200],[1,0],.6)],
 // hurt
 ugh:L=>[S('A',.03,[176,182],[.3,1],.7,.6),S('A',.11*L,[182,136],[1,.4],.6,.6),S('?',.03)],
 guh:L=>[S('g'),S('A',.1*L,[192,150],[1,.3],.6,.5),S('h',.06,null,[.22,0])],
 ngh:L=>[S('n',.16*L,[205,172],[.7,.6],.85,.7),S('h',.06,null,[.28,0])],
 ah:L=>[S('a',.03,[300,322],[.4,1],.6,.4),S('a',.13*L,[322,215],[1,0],.5,.4)],
 oof:L=>[S('o',.04,[192,202],[.5,1],.5),S('u',.1*L,[198,150],[1,0],.4),S('h',.07,null,[.25,0])],
 // KO cry: a long falling "aaaahh..." that runs out of breath
 ko:L=>[S('a',.12,[300,372],[.5,1],.8,.6),S('a',.5*L,[372,250],[1,.75],[.85,.6],.6),S('o',.55*L,[250,140],[.75,0],[.5,.2],.4),S('h',.25,null,[.14,0])],
 // dash: a short exhale
 hff:L=>[S('h',.13*L,null,[.42,0])],
 hup:L=>[S('h',.05,null,.38),S('A',.06*L,[192,176],[.45,0],.3)],
 // "Kaio-KEN!"
 kaioken:L=>[S('k'),S('a',.09*L,[200,216],[.8,1],.62),S('i',.06*L,[222,228],.9,.62),S('o',.1*L,[228,216],[.9,.8],.6),S('k'),S('e',.07*L,[292,346],1,.9,.6),S('e',.12*L,[346,322],1,.9,.7),S('n',.1,[322,272],[.8,0],.6)],
 // the transformation scream: rises for 1.5 s to peak on the boom, holds, then breaks
 transform:()=>[S('h',.06,null,.3),S('a',.44,[170,232],[.4,.7],[.35,.55],.4),S('a',.5,[232,332],[.7,.92],[.55,.85],.7),S('a',.5,[332,472],[.92,1],[.85,1],.9),S('a',.5,[472,442],1,1,1),S('a',.45,[442,320],[1,0],[1,.6],.8)],
 // "HAAAAA!" when the Kamehameha fires
 kameFire:L=>[S('h',.035,null,.45),S('a',.08,[272,352],[.7,1],1,.85),S('a',.7*L,[352,402],1,1,.9),S('a',.6*L,[402,422],1,1,.95),S('a',.35,[412,320],[1,0],[1,.7],.8)]
};
// "Ka... me... ha... me..." fitted to the beam charge time
function kameChant(D){
 const s=Math.max(.11,D/4);
 return [S('k'),S('a',s-.069,[176,182],[.8,.9],.55,.2),S('m',.045,[182,186],.6,.55),S('e',s-.045,[186,190],[.85,.9],.6,.2),
  S('h',.035,null,.3),S('a',s-.035,[186,192],[.9,1],.65,.3),S('m',.045,[192,196],.6,.65),S('e',s-.045,[196,208],[.9,.8],.7,.35)];
}
// held ki charge: the first breath strains "hnnnn..." and breaks into "HAAAA!";
// later ones take a breath and scream again, a little higher each time
function chargePhrase(n){
 if(n===0){
  const hn=rr(.75,1),sus=rr(1.6,2.1);
  return {onset:.06+hn+.03,segs:[S('h',.06,null,.22),S('n',hn*.5,[150,166],[.5,.7],.7,.7),S('n',hn*.5,[166,190],[.7,.85],.85,.8),S('h',.03,null,.4),
   S('a',.09,[232,322],[.7,1],1,.8),S('a',sus*.5,[322,352],1,1,.85),S('a',sus*.5,[352,382],1,1,.9),S('a',.3,[382,330],[1,0],[1,.7],.8)]};
 }
 const sus=rr(1.6,2.3);
 return {onset:.32+.03,segs:[S('h',.3,null,[.05,.12]),S('_',.02),S('h',.03,null,.4),S('a',.09,[282,362],[.7,1],1,.85),S('a',sus,[362,404],1,1,.92),S('a',.3,[404,340],[1,0],[1,.7],.8)]};
}
const lastVariant={};
function pickVariant(key,list){
 let v;do v=pick(list);while(list.length>1&&v===lastVariant[key]);
 lastVariant[key]=v;return v;
}
// build a phrase for a bark name, with per-play variation of pitch, length and vowel colour
function voicePhrase(key,o={}){
 const L=vary(1,.12),k=vary(1,.055),fs=vary(1.04,.025);
 const ph={k,fs,effort:.55,rasp:.3,breath:.05,vib:.004,drift:.006,wander:.015,peak:.75,hall:.08};
 switch(key){
  case 'attack':ph.segs=VB[pickVariant(key,['hah','hyah','tah','hut','sha'])](L);ph.peak=vary(.72,.08);break;
  case 'heavy':ph.segs=VB[pickVariant(key,['HAAH','oryah','dyah'])](L);ph.peak=.88;ph.rasp=.5;ph.hall=.14;ph.vib=.008;break;
  case 'kiBlast':ph.segs=VB[pickVariant(key,['ha','tsa','dah','hah'])](L);ph.peak=vary(.66,.08);break;
  case 'hurt':ph.segs=VB[pickVariant(key,['ugh','guh','ngh','ah','oof'])](L);ph.peak=vary(.66,.1);ph.k=vary(.97,.06);ph.breath=.07;break;
  case 'ko':ph.segs=VB.ko(L);ph.peak=.82;ph.vib=.012;ph.vibRate=6.5;ph.drift=.012;ph.hall=.25;ph.breath=.08;break;
  case 'dash':ph.segs=VB[pickVariant(key,['hff','hup','hff'])](L);ph.peak=vary(.36,.1);ph.breath=.1;break;
  case 'kaioken':{const lv=clamp(o.level??0,0,4);ph.segs=VB.kaioken(L);ph.k*=1+.045*lv;ph.peak=.86;ph.rasp=.4+.1*lv;ph.hall=.18;break}
  case 'transform':ph.segs=VB.transform();ph.k=vary(1,.03);ph.peak=.92;ph.vib=.014;ph.vibRate=6.8;ph.drift=.016;ph.wander=.03;ph.hall=.3;break;
  case 'kamehameha':ph.segs=kameChant(o.charge??.55);ph.k=vary(1,.03);ph.peak=.62;ph.breath=.08;ph.hall=.12;break;
  case 'kamehamehaFire':ph.segs=VB.kameFire(vary(1,.08));ph.k=vary(1,.03);ph.peak=.94;ph.vib=.013;ph.vibRate=7;ph.drift=.016;ph.wander=.03;ph.hall=.3;break;
  case 'charge':{const c=chargePhrase(o.n||0);ph.segs=c.segs;ph.onset=c.onset;ph.k=vary(1,.03)*(.93+.1*(o.intensity??1))*(o.n?1.035:1);ph.peak=.84;ph.vib=.014;ph.vibRate=6.5;ph.drift=.018;ph.wander=.03;ph.hall=.25;break}
  default:return null;
 }
 return ph;
}
// Sparse by design: no voice on ordinary punches, kicks, dashes or ki shots
// (an attack bark is rare and rate-limited); charge, beam, transform, finisher,
// big hurt and KO keep theirs.
const VOICE_RULES={    // [priority, cooldown s, chance]
 attack:[1,2.5,.12],heavy:[1.5,1.2,1],kiBlast:[1,2.5,0],dash:[.5,2.5,0],hurt:[3,1.5,.25],ko:[6,0,1],
 kaioken:[4,.35,1],transform:[5,.8,1],kamehameha:[5,0,1],kamehamehaFire:[5,0,1],charge:[2,0,1]
};
let vActive=null,vLast={};
// Phrases are synthesised at 32 kHz (the voice has nothing above 16 kHz) and
// one fresh variant per kind is kept ready, refilled in idle time, so a bark
// costs no synthesis at the moment of the hit (a long scream is ~10 ms).
const VOICE_SR=32000,vCache=new Map(),vQueue=[];let vIdle=0;
function voiceCacheKey(key,o){
 if(key==='charge')return 'charge'+(o.n?1:0)+((o.intensity??1)>.8?'h':'l');
 if(key==='kaioken')return 'kaioken'+(o.level||0);
 if(key==='kamehameha')return 'kamehameha'+Math.round((o.charge??.55)*100);
 return key;
}
function voiceTake(key,o){
 const ck=voiceCacheKey(key,o),hit=live&&A===live?vCache.get(ck):null;
 if(hit)vCache.delete(ck);
 const ph=hit?null:voicePhrase(key,o);
 const r=hit||(ph&&{data:synthVoice(VOICE_SR,ph),onset:ph.onset,hall:ph.hall});
 if(live&&A===live)voicePrefill(ck,key,{...o});
 return r;
}
function voicePrefill(ck,key,o){
 if(vCache.has(ck)||vQueue.some(q=>q[0]===ck))return;
 vQueue.push([ck,key,o]);
 if(vIdle)return;
 const ric=root.requestIdleCallback?(f=>root.requestIdleCallback(f,{timeout:800})):(f=>setTimeout(f,60));
 const step=()=>{
  vIdle=0;const q=vQueue.shift();if(!q)return;
  const ph=voicePhrase(q[1],q[2]);if(ph)vCache.set(q[0],{data:synthVoice(VOICE_SR,ph),onset:ph.onset,hall:ph.hall});
  if(vQueue.length)vIdle=ric(step)||1;
 };
 vIdle=ric(step)||1;
}
function cutVoice(v,at){
 if(!v)return;
 try{v.g.gain.cancelScheduledValues(at);v.g.gain.setTargetAtTime(0,Math.max(at,v.start),.018);v.src.stop(Math.max(at,v.start)+.12)}catch{}
 v.end=Math.min(v.end,at);
}
// play a rendered or user-supplied voice buffer on the voice bus
function voiceBuffer(key,buf,t,{hall=.1,prio=1,rate=1,gain=1}={}){
 const c=A.ctx,src=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();
 src.buffer=buf;src.playbackRate.value=rate;g.gain.value=gain;p.pan.value=rr(-.06,.06);
 src.connect(g);g.connect(p);p.connect(A.voice);
 if(hall){const s=c.createGain();s.gain.value=hall;p.connect(s);s.connect(A.voiceHall)}
 src.start(t);
 const v={name:key,prio,start:t,end:t+buf.duration/rate,src,g};
 if(vActive&&vActive.end>t)cutVoice(vActive,t);
 vActive=v;
 // voice sits on top: effects dip slightly, music a little more
 const sd=A.sfxDuck.gain,md=A.vduck.gain,end=v.end,depth=key==='charge'?.82:.7;
 for(const [pp,d] of [[sd,depth],[md,.6]]){pp.cancelScheduledValues(t);pp.setTargetAtTime(d,t,.015);pp.setTargetAtTime(1,end,.12)}
 return v;
}
function speak(key,t,o={}){
 if(voiceSet==='off')return null;   // silent: no voice, no ducking
 const rule=VOICE_RULES[key];
 // user recordings first (arrays mean a random pick)
 let list=files.voice[key]??(key==='heavy'?files.voice.attack:null);
 if(!list&&voiceSet!=='default')return null;   // a candidate set stays silent for roles it lacks
 if(key==='kamehamehaFire'&&!list&&files.voice.kamehameha)return null;   // a recorded "Kamehameha!" already covers the release
 if(list){
  const path=Array.isArray(list)?pickVariant('voice:'+key,list):list,buf=buffers.get(path);
  if(buf instanceof AudioBuffer)return voiceBuffer(key,buf,t,{gain:VOICE_FILE_GAIN,prio:rule[0],hall:key==='transform'||key==='charge'||key==='kamehamehaFire'?.25:.1});
  if(live&&!failed.has(path)){decode(path);return null}   // still loading: skip this bark rather than switch to the synthesised voice
 }
 const r=voiceTake(key,o);if(!r)return null;
 const buf=A.ctx.createBuffer(1,r.data.length,VOICE_SR);buf.getChannelData(0).set(r.data);
 // later charge screams climb a little higher each breath
 const rate=key==='charge'&&o.n>1?(1+.035*Math.min(o.n,4))/1.035:1;
 const v=voiceBuffer(key,buf,t,{prio:rule[0],hall:r.hall,rate});
 if(r.onset!=null)v.onset=r.onset/rate;
 return v;
}
// KiAudio.voice(name, opts): a voice bark, gated by chance, cooldown and priority
function voice(name,o={}){
 if(!enabled||voiceSet==='off')return false;
 if(!ensure()||live.ctx.state!=='running')return false;
 A=live;
 let key=name;
 if(name==='attack'&&o.finisher)key='heavy';
 if(name==='kamehameha'&&o.release)key='kamehamehaFire';
 const rule=VOICE_RULES[key];if(!rule)return false;
 let [prio,cool,chance]=rule;const t=now();
 if(key==='hurt'&&o.big){chance=1;cool=.8}   // a big hit always gets its grunt
 if(!o.force){
  if(R()>=chance)return false;
  if(t<(vLast[key]??-9)+cool)return false;
  if(vActive&&vActive.end>t&&!(prio>vActive.prio||(prio===vActive.prio&&prio>=3)))return false;
 }
 vLast[key]=t;
 return !!speak(key,t+.005,o);
}
// stop a voice that is still running (e.g. the chant when a beam charge is cancelled)
function voiceStop(name){
 if(!live||!vActive||vActive.name!==name)return;
 cutVoice(vActive,live.ctx.currentTime);
}
// voice of the held charge: phrases chained while charging, each scream
// lining up with an energy surge of the charge loop
function chargeVoice(cr,horizon){
 if(!cr.voiced||cr.stopped)return;
 while(cr.vNext<horizon){
  const t=Math.max(cr.vNext,now());
  if(vActive&&vActive.end>t&&vActive.prio>2&&vActive.name!=='charge'){cr.vNext=vActive.end+.15;continue}
  if(files.voice.charge){speak('charge',t);cr.voiced=false;return}
  const v=speak('charge',t,{n:cr.vCount,intensity:cr.intensity});
  if(!v){cr.voiced=false;return}
  cr.voices.push(v);
  if(v.onset!=null&&cr.filter)cr.nextSurge=t+v.onset+.02;
  cr.vNext=v.end-.04;cr.vCount++;
 }
}

// ---------------------------------------------------------------- offline rendering (checks, previews)
// KiAudio.render('sfx','beam',3) / render('music','village',15) /
// render('charge',null,3,{hold:2.2,voice:true}) / render('voice','attack',1) /
// render('voice','kamehameha',3,{full:true,charge:.55}) / render('voice','transform',4,{sfx:'transform'})
// -> {sampleRate, channels:[Float32Array, ...]}
async function render(kind,name,seconds,opts={}){
 const OAC=root.OfflineAudioContext||root.webkitOfflineAudioContext;
 const sr=opts.sampleRate||48000,off=new OAC(2,Math.ceil(seconds*sr),sr);
 const saved=A,savedVoice=vActive;
 try{
  A=buildGraph(off,true);vActive=null;
  if(kind==='sfx'){const v=files.sfx[name],path=Array.isArray(v)?v[opts.variant||0]:v;if(!(path&&playFile(path,A.sfx)))fx[name]?.()}
  else if(kind==='file')playFile(name,{voice:A.voice,music:A.music}[opts.bus]||A.sfx,{gain:opts.gain??1});
  else if(kind==='music'){const r=makeRig(name);schedule(r,seconds)}
  else if(kind==='charge'){const hold=opts.hold??seconds*.75,cr=makeCharge(opts.intensity??1,!!opts.voice);chargeVoice(cr,hold);chargeSurges(cr,hold);releaseCharge(cr,hold)}
  else if(kind==='voice'){
   if(opts.sfx)fx[opts.sfx]();
   let key=name==='finisher'?'heavy':name;
   if(name==='attack'&&opts.finisher)key='heavy';
   if(name==='kamehameha'&&opts.full){const D=opts.charge??.55;speak('kamehameha',.02,{charge:D});speak('kamehamehaFire',.02+D)}
   else speak(key,.02,opts);
  }
 }finally{A=saved;vActive=savedVoice}
 const buf=await off.startRendering();
 return {sampleRate:sr,channels:Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i))};
}

// ---------------------------------------------------------------- voice sets
// 'default' = the voice files in audio.json, 'off' = no voice, anything else =
// a candidate set from assets/audio/candidates/candidates.json (set -> role -> files).
function loadVoiceSets(){
 if(voiceSets)return voiceSets;
 voiceSets=typeof fetch!=='function'?Promise.resolve({}):fetch('assets/audio/candidates/candidates.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>m&&m.sets||{}).catch(()=>({}));
 return voiceSets;
}
function applyVoiceSet(name){
 return loadVoiceSets().then(sets=>{
  if(name!==voiceSet)return;   // changed again while the list was loading
  for(const k of Object.keys(files.voice))delete files.voice[k];
  if(name==='default')Object.assign(files.voice,defaultVoice);
  else if(name==='off'){}
  else if(sets[name])Object.assign(files.voice,sets[name].roles);
  else{voiceSet='off'}   // unknown or removed set: silent, like the default
  if(live)for(const p of voicePaths())decode(p);
  return voiceSet;
 });
}
function setVoiceSet(name){
 name=String(name||'default');
 if(!/^[\w-]{1,40}$/.test(name))name='default';
 voiceSet=name;persist();
 if(name==='off'&&live)voiceStop(vActive?.name);
 return applyVoiceSet(name);
}
// names of the selectable sets: default, off and every candidate set
function listVoiceSets(){return loadVoiceSets().then(sets=>({sets:Object.assign({},sets),names:['default','off',...Object.keys(sets)]}))}

function setVolume(kind,v){
 if(!(kind in vol)||!Number.isFinite(+v))return;
 vol[kind]=Math.min(1,Math.max(0,+v));persist();
 if(!live)return;
 const t=live.ctx.currentTime,set=(node,level)=>{node.gain.cancelScheduledValues(t);node.gain.setTargetAtTime(level*vol[kind],t,.03)};
 if(kind==='master'){if(enabled)set(live.out,1)}
 else if(kind==='music')set(live.music,MUSIC_LEVEL);
 else if(kind==='voice'){set(live.voice,VOICE_LEVEL);set(live.voiceHall,VOICE_LEVEL*.5)}
 else for(const n of [live.sfx,live.sfxHall,live.sfxRoom])set(n,SFX_LEVEL)
}
function setEnabled(on){
 enabled=!!on;
 persist();
 if(!enabled)stopCharge();
 if(live){
  const t=live.ctx.currentTime;
  live.out.gain.cancelScheduledValues(t);
  live.out.gain.setTargetAtTime(enabled?vol.master:0,t,.05);
 }
 for(const fn of listeners)fn(enabled);
}
// decode every listed effect and voice line now; resolves with {loaded, pending, failed}
function ready(){
 ensure();
 return Promise.all([...effectPaths(),...voicePaths()].map(decode)).then(status);
}
function status(){
 const all=[...new Set([...effectPaths(),...voicePaths(),...Object.values(files.music)])];
 return {loaded:all.filter(p=>buffers.get(p) instanceof AudioBuffer),pending:all.filter(p=>buffers.has(p)&&!(buffers.get(p) instanceof AudioBuffer)),failed:all.filter(p=>failed.has(p))};
}
// Per-speaker dialogue voices: base Hz, waveform, low-pass, noise mix. Unknown names hash to a stable pitch.
const TALK_VOICES={
 gohan:{f:380,type:'triangle',lp:4200,n:0},bulma:{f:360,type:'sawtooth',lp:3800,n:0},
 goku:{f:250,type:'triangle',lp:2200,n:0},
 piccolo:{f:140,type:'sawtooth',lp:1500,n:.5},vegeta:{f:165,type:'square',lp:1900,n:.08},
 nappa:{f:120,type:'square',lp:1300,n:.15},raditz:{f:150,type:'sawtooth',lp:1700,n:.12},
 frieza:{f:430,type:'sine',lp:5200,n:.05},krillin:{f:300,type:'square',lp:3000,n:0},
 roshi:{f:175,type:'triangle',lp:1500,n:.1}
};
function talkVoice(who){
 if(typeof who==='number')return {f:240*who,type:'square',lp:2400,n:0};
 const k=String(who||'').toLowerCase();
 for(const id in TALK_VOICES)if(k.includes(id))return {...TALK_VOICES[id],id};
 let h=0;for(const ch of k)h=(h*31+ch.charCodeAt(0))%97;
 return {f:180+h/97*200,type:h%2?'triangle':'square',lp:1800+h*20,n:0,id:'hash'};
}
// Cutscene/dialogue voice blip (~40 ms): pass a speaker name, or a bare pitch multiplier.
function talkBlip(who=1){
 if(!enabled||!ensure()||live.ctx.state!=='running')return;
 A=live;
 const v=talkVoice(who);
 tone(A.sfx,{f:v.f*(.94+Math.random()*.12),type:v.type,a:.003,r:.03,gain:.045,lp:v.lp});
 if(v.n)noise(A.sfx,{a:.002,r:.025,gain:.05*v.n,lp:v.lp});
}
function musicHold(depth){
 if(!live||!A.duck)return;
 const p=A.duck.gain,t=now();
 p.cancelScheduledValues(t);p.setTargetAtTime(depth==null?1:Math.max(.05,Math.min(1,depth)),t,.25);
}
// Story/NPC dialogue open: music about -6 dB, effects slightly down; false restores both.
let dialogOn=false;
function dialogHold(on){
 dialogOn=!!on;
 if(live?.amb){const t=live.ctx.currentTime;live.amb.gain.cancelScheduledValues(t);live.amb.gain.setTargetAtTime(on?.5:1,t,.3)}
 if(!live||!A.duck)return;
 musicHold(on?.5:null);
 const p=A.sfxDuck.gain,t=now();p.cancelScheduledValues(t);p.setTargetAtTime(on?.8:1,t,.2);
}
root.KiAudio={createVoiceManager,createLru,fadePoints,planMusicSwitch,setVoiceSet,listVoiceSets,resolveVoiceSettings,get voiceSet(){return voiceSet},talkBlip,talkVoice,createStepper,lowHpOn,ambienceFor,footsteps,flight,lowHp,ambience,activeBeds:()=>Object.entries(beds).map(([k,b])=>k.startsWith('ambience')?b.name:k),duckLevels:()=>live&&A.duck?{music:A.duck.gain.value,sfx:A.sfxDuck.gain.value}:null,musicHold,dialogHold,get dialogHeld(){return dialogOn},music,sfx,voice,voiceStop,chargeLoop,beamLoop,setEnabled,setVolume,volume:kind=>vol[kind],render,ready,status,get files(){return JSON.parse(JSON.stringify(files))},voices:Object.keys(VOICE_RULES),get enabled(){return enabled},onChange(fn){listeners.add(fn);return()=>listeners.delete(fn)},tracks:Object.keys(tracks),effects:Object.keys(fx)};
})(typeof window!=='undefined'?window:globalThis);
