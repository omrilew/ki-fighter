/* Ki Fighter audio: music and sound effects.
 *
 *   KiAudio.music('coast' | 'ravine' | 'ridge' | 'village' | 'battle' | null)
 *   KiAudio.sfx('blip' | 'select' | 'confirm' | 'denied' | 'quest' | 'pickup' |
 *               'portal' | 'door' | 'punch' | 'kick' | 'hit' | 'dash' | 'kiBlast' |
 *               'charge' | 'beam' | 'hurt' | 'levelUp' | 'transform')
 *   KiAudio.chargeLoop(on, intensity)   held ki charge: call every frame while
 *                                       charging (intensity 0..1); it fades out
 *                                       on its own when the calls stop
 *   KiAudio.setEnabled(bool), KiAudio.enabled, KiAudio.onChange(fn)
 *
 * Everything is synthesised with the Web Audio API, no recordings: layered
 * effects (transient + body + tail), filtered and modulated noise, FM and
 * detuned-unison energy tones, a sub layer for weight, a generated stereo
 * convolution reverb, and a master chain (high-pass, glue compression,
 * limiter, soft ceiling). Each play is slightly randomised. Music is a warm
 * synth arrangement: chorused pads, a soft bass, FM keys with an echo, and
 * light swung drums in battle, scheduled ahead with reused sample buffers.
 *
 * Your own sound files: list them in assets/audio/audio.json, e.g.
 *   {"sfx": {"kiBlast": "sfx/ki-blast.mp3", "beam": "sfx/beam.ogg"},
 *    "music": {"coast": "music/coast.mp3"}}
 * Paths are relative to assets/audio/. A listed file replaces the synthesised
 * sound or track; anything not listed keeps the built-in one. "chargeLoop"
 * may name a seamless loop for the held charge.
 *
 * Audio starts on the first user gesture (browser autoplay rules). The on/off
 * choice is stored in localStorage and shared by every page of the game.
 */
(function(root){
'use strict';
const KEY='ki-fighter-audio-v1';
const MUSIC_LEVEL=.19,SFX_LEVEL=.82;
let enabled=true;
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&typeof saved.enabled==='boolean')enabled=saved.enabled}catch{}
let A=null;                       // the audio graph (live, or an offline one while rendering)
let live=null;                    // the live graph
let rig=null,wanted=null,fileMusic=null,charge=null,chargePing=0;
const listeners=new Set();

// ---------------------------------------------------------------- user files
const files={sfx:{},music:{}},buffers=new Map();
let manifestLoaded=false;
function loadManifest(){
 if(manifestLoaded||typeof fetch!=='function')return;
 manifestLoaded=true;
 fetch('assets/audio/audio.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{
  if(!m)return;
  Object.assign(files.sfx,m.sfx||{});Object.assign(files.music,m.music||{});
  if(live)for(const p of Object.values(files.sfx))decode(p);
  if(rig&&files.music[rig.name]){const t=rig.name;stopMusic();startMusic(t)}
 }).catch(()=>{});
}
function decode(path){
 if(buffers.has(path))return buffers.get(path);
 const c=live.ctx;
 const job=fetch('assets/audio/'+path).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>c.decodeAudioData(b,ok,no)))
  .then(buf=>{buffers.set(path,buf);return buf}).catch(()=>{buffers.delete(path);return null});
 buffers.set(path,job);
 return job;
}
function playFile(path,bus,{loop=false,gain=1}={}){
 const buf=buffers.get(path);
 if(!(buf instanceof AudioBuffer)){decode(path);return null}
 const c=A.ctx,s=c.createBufferSource(),g=c.createGain();
 s.buffer=buf;s.loop=loop;g.gain.value=gain;s.connect(g);g.connect(bus);s.start();
 return {s,g};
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
 g.out=c.createGain();g.out.gain.value=offline||enabled?1:0;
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
 g.music=c.createGain();g.music.gain.value=MUSIC_LEVEL;
 g.duck=c.createGain();
 const shelf=c.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=6500;shelf.gain.value=-3;
 g.music.connect(g.duck);g.duck.connect(shelf);shelf.connect(g.sum);
 const mSend=c.createGain();mSend.gain.value=.32;g.music.connect(mSend);mSend.connect(g.hall);
 // effects
 g.sfx=c.createGain();g.sfx.gain.value=SFX_LEVEL;g.sfx.connect(g.sum);
 g.sfxHall=c.createGain();g.sfxHall.gain.value=SFX_LEVEL;g.sfxHall.connect(g.hall);
 g.sfxRoom=c.createGain();g.sfxRoom.gain.value=SFX_LEVEL;g.sfxRoom.connect(g.room);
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
 for(const p of Object.values(files.sfx))decode(p);
 return live.ctx;
}
function unlock(){
 if(!ensure())return;
 if(live.ctx.state==='suspended')live.ctx.resume();
 if(wanted&&!rig&&!fileMusic)startMusic(wanted);
}
for(const type of ['pointerdown','keydown','touchstart'])root.addEventListener?.(type,unlock,{passive:true});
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
 if(fileMusic){const {s,g}=fileMusic;fileMusic=null;g.gain.setTargetAtTime(0,c.currentTime,.4);s.stop(c.currentTime+2)}
}
function startMusic(name){
 A=live;
 const path=files.music[name];
 if(path){
  const play=()=>{if(wanted!==name||fileMusic||rig)return;fileMusic=playFile(path,A.music,{loop:true,gain:1.4});if(fileMusic)fileMusic.name=name};
  const buf=buffers.get(path);
  if(buf instanceof AudioBuffer)play();else decode(path).then(play);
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
 stopMusic();
 if(wanted)startMusic(wanted);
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
 }
};
function sfx(name){
 if(!enabled)return;
 if(!ensure()||live.ctx.state!=='running')return;
 A=live;
 const path=files.sfx[name];
 if(path&&playFile(path,A.sfx))return;
 fx[name]?.();
}

// ---------------------------------------------------------------- held ki charge
// A sustained, evolving energy loop: a detuned drone through a resonant
// filter, an FM hum, a stereo air rush, crackle and a sub. It swells in,
// slowly rises while held, surges now and then, and fades on release.
function makeCharge(intensity){
 const c=A.ctx,t0=c.currentTime,cr={sources:[],intensity,nextSurge:t0+rr(.8,1.4),stopped:false};
 const keep=s=>{cr.sources.push(s);s.start(t0);return s};
 const lfo=(rate,depth,target,type)=>{const l=c.createOscillator(),g=c.createGain();l.frequency.value=rate;if(type)l.type=type;g.gain.value=depth;l.connect(g);g.connect(target);keep(l)};
 cr.out=c.createGain();cr.out.gain.setValueAtTime(0,t0);cr.out.gain.setTargetAtTime(1,t0,.3);
 cr.level=c.createGain();cr.level.gain.value=.3+.16*intensity;
 cr.surge=c.createGain();
 cr.surge.connect(cr.out);cr.out.connect(cr.level);cr.level.connect(A.sfx);
 const send=c.createGain();send.gain.value=.25;cr.level.connect(send);send.connect(A.sfxHall);
 const fileLoop=files.sfx.chargeLoop&&buffers.get(files.sfx.chargeLoop);
 if(fileLoop instanceof AudioBuffer){const s=c.createBufferSource();s.buffer=fileLoop;s.loop=true;s.connect(cr.surge);keep(s);return cr}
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
function releaseCharge(cr,at){
 if(cr.stopped)return;cr.stopped=true;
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
function chargeLoop(on,intensity=1){
 if(!on||!enabled){stopCharge();return}
 if(!live||live.ctx.state!=='running')return;
 chargePing=Date.now();
 intensity=clamp(+intensity||0,0,1);
 if(charge){
  if(Math.abs(charge.intensity-intensity)>.05){charge.intensity=intensity;charge.level.gain.setTargetAtTime(.3+.16*intensity,live.ctx.currentTime,.3)}
  return;
 }
 A=live;
 const cr=makeCharge(intensity);charge=cr;
 // the game calls every frame while charging; when the calls stop (release,
 // pause, menu, hidden tab) the loop fades out by itself
 cr.timer=setInterval(()=>{
  if(charge!==cr)return;
  if(Date.now()-chargePing>220||!enabled||live.ctx.state!=='running'){stopCharge();return}
  A=live;chargeSurges(cr,live.ctx.currentTime+.4);
 },90);
}

// ---------------------------------------------------------------- offline rendering (checks, previews)
// KiAudio.render('sfx','beam',3) / render('music','village',15) /
// render('charge',null,3,{hold:2.2}) -> {sampleRate, channels:[Float32Array, ...]}
async function render(kind,name,seconds,opts={}){
 const OAC=root.OfflineAudioContext||root.webkitOfflineAudioContext;
 const sr=opts.sampleRate||48000,off=new OAC(2,Math.ceil(seconds*sr),sr);
 const saved=A;
 try{
  A=buildGraph(off,true);
  if(kind==='sfx')fx[name]();
  else if(kind==='music'){const r=makeRig(name);schedule(r,seconds)}
  else if(kind==='charge'){const hold=opts.hold??seconds*.75,cr=makeCharge(opts.intensity??1);chargeSurges(cr,hold);releaseCharge(cr,hold)}
 }finally{A=saved}
 const buf=await off.startRendering();
 return {sampleRate:sr,channels:Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i))};
}

function setEnabled(on){
 enabled=!!on;
 try{localStorage.setItem(KEY,JSON.stringify({enabled}))}catch{}
 if(!enabled)stopCharge();
 if(live){
  const t=live.ctx.currentTime;
  live.out.gain.cancelScheduledValues(t);
  live.out.gain.setTargetAtTime(enabled?1:0,t,.05);
 }
 for(const fn of listeners)fn(enabled);
}
root.KiAudio={music,sfx,chargeLoop,setEnabled,render,get enabled(){return enabled},onChange(fn){listeners.add(fn);return()=>listeners.delete(fn)},tracks:Object.keys(tracks),effects:Object.keys(fx)};
})(typeof window!=='undefined'?window:globalThis);
