/* Ki Fighter cutscene director: one shared engine for directed cutscenes.
 *
 *   KiCutscene.play(beats, opts) -> Promise   run a scene; resolves after the camera is back on the player
 *   KiCutscene.active()                       true while a scene (including the exit ease) owns the screen
 *   KiCutscene.skip()                         jump to the end, running every call/music beat in order
 *   KiCutscene.camera(px,py)                  engine hook: {cx,cy,w} replaces the follow centre (cx,cy = screen centre), or null
 *   KiCutscene.state()                        {active, phase, who, line, shown, typing, bars, skipped, box, lift}
 *
 * Dialogue-safe framing: while a line is on screen the camera is lowered by `lift` world units, so the
 * point a beat frames sits in the middle of the free area between the top bar and the dialogue box
 * instead of the middle of the screen (which the box would cover). Needs KiGame.view ({w,h} logical view).
 *   KiCutscene.on(event, fn)                  'beat' | 'say' | 'sfx' | 'end' hooks (fn(payload))
 *
 * A scene is a list of beats, run in order. Fields are all optional and fire together when the beat starts:
 *   at: scene-time (s) to wait for     after: seconds to wait first (default 0)
 *   camera: {x,y,zoom,ease,dur,wait,keep,resetLift,barScale} | {follow:()=>({x,y}),zoom,dur,keep}   ease: linear|in|out|inout
 *           keep: [{x,y,h}] | ()=>[...] bodies (feet + height) a spoken line must not cover; see boxLiftTarget
 *   shake: {amp,dur}     fade: {to:'black'|'white'|null,dur}     flash: seconds | {dur,color}
 *   sfx: 'name'|[names]  music: {track}|{duck:0..1|false}|{stop:true}
 *   call: fn()           runs even when skipped (story state stays correct)
 *   say: {who,text,portrait?,auto?,pitch?}   blocks until the line is completed by a tap/key and advanced
 *   wait: seconds        blocks
 * Skipping runs call and music beats only; visuals, sfx and dialogue are dropped. */
(function(root){
'use strict';
const doc=root.document;
if(!doc)return;
const ease={linear:k=>k,in:k=>k*k,out:k=>1-(1-k)*(1-k),inout:k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2};
const lerp=(a,b,k)=>a+(b-a)*k;
const BAR_IN=.7,BAR_OUT=.6,RETURN=1.0,TYPE_CPS=38;
const hooks={};
const emit=(ev,p)=>{for(const f of hooks[ev]||[])try{f(p)}catch(e){console.error(e)}};

let ui=null,game=null,rafId=0,last=0,clock=0;
let running=false,phase='idle',skipping=false,wasSkipped=false;
let waiters=[],queue=Promise.resolve(),curDone=null;
let bars=0,barsTarget=0,fade=null,flash=null;
let cam=null,follow=null,fol=null;                 // cam: {cx,cy,z,from,to,t,dur,ease}
let ret=null,lastFollow={x:0,y:0};
let say=null,ducked=false,ownsCinematic=false;
let lift=0,liftHold=0,keep=null;                              // dialogue-safe camera offset (world units, +y = subjects move up)
const barH=()=>Math.max(30,Math.round((root.innerHeight||600)*.12));

const CSS=`
#kfg.kfcs-on .ui,#kfg.kfcs-on .controls{visibility:hidden!important}
.kfcs-bar{position:absolute;left:0;right:0;height:0;background:#000;z-index:38;pointer-events:none}
.kfcs-bar.t{top:0}.kfcs-bar.b{bottom:0}
.kfcs-fade{position:absolute;inset:0;z-index:37;opacity:0;pointer-events:none}
.kfcs-tap{position:absolute;inset:0;z-index:39;touch-action:manipulation;display:none}
.kfcs-tap.on{display:block}
#kfcs-box{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--kfcs-bar,40px) + 12px);width:min(760px,calc(100% - 32px));box-sizing:border-box;
 padding:26px 22px 18px;border:4px solid #34221E;border-radius:20px;background:linear-gradient(#fff6dc,#f6dfa8);box-shadow:inset 0 4px 0 #fff9,0 5px 0 #34221E;
 color:#34221E;font-family:"Trebuchet MS",Verdana,system-ui,sans-serif;cursor:pointer;display:none}
#kfcs-box.on{display:block}
#kfcs-box .kfcs-name{position:absolute;left:24px;top:-18px;padding:4px 20px 5px;transform:rotate(-1.5deg);border:3px solid #34221E;border-radius:12px;
 background:linear-gradient(#ffe48a,#f7b92b);box-shadow:inset 0 3px 0 #fff8,0 3px 0 #34221E;font-weight:900;font-size:18px;letter-spacing:.04em;line-height:1.1}
#kfcs-box .kfcs-name:empty{display:none}
#kfcs-box img{position:absolute;right:14px;top:-34px;width:56px;height:56px;border:3px solid #34221E;border-radius:50%;background:#fff1cf}
#kfcs-box p{margin:0;font-size:20px;font-weight:800;line-height:1.35;min-height:54px}
#kfcs-box .rest{visibility:hidden}
#kfcs-box .kfcs-more{position:absolute;right:18px;bottom:6px;font-size:16px;animation:kfcs-blink .8s steps(2) infinite}
@keyframes kfcs-blink{50%{opacity:0}}
#kfcs-skip{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(var(--kfcs-bar,40px) + 8px);z-index:41;display:none;min-height:40px;padding:6px 16px;
 border:3px solid #34221E;border-radius:14px;background:linear-gradient(#f6e3b0,#e9d4a0);box-shadow:inset 0 3px 0 #fff8,0 4px 0 #34221E;font:900 15px "Trebuchet MS",Verdana,system-ui,sans-serif;color:#34221E;cursor:pointer;touch-action:manipulation}
#kfcs-skip.on{display:block}
@media (max-width:600px){#kfcs-box p{font-size:16px;min-height:44px}#kfcs-box{padding:22px 14px 14px}#kfcs-box .kfcs-name{font-size:15px}}
`;

function build(){
 if(ui)return ui;
 const host=doc.getElementById('kfg')||doc.body;
 const st=doc.createElement('style');st.textContent=CSS;doc.head.appendChild(st);
 const mk=(tag,cls,parent=host)=>{const e=doc.createElement(tag);if(cls)e.className=cls;parent.appendChild(e);return e};
 ui={host,cv:host.querySelector('canvas'),
  fade:mk('div','kfcs-fade'),top:mk('div','kfcs-bar t'),bot:mk('div','kfcs-bar b'),tap:mk('div','kfcs-tap')};
 ui.box=mk('div','',ui.tap);ui.box.id='kfcs-box';ui.box.setAttribute('role','dialog');
 ui.name=mk('div','kfcs-name',ui.box);ui.img=mk('img','',ui.box);ui.img.hidden=true;ui.img.alt='';
 ui.text=mk('p','',ui.box);ui.shown=mk('span','shown',ui.text);ui.rest=mk('span','rest',ui.text);
 ui.more=mk('span','kfcs-more',ui.box);ui.more.textContent='▼';ui.more.hidden=true;
 ui.skip=mk('button','');ui.skip.id='kfcs-skip';ui.skip.type='button';ui.skip.textContent='Skip ▸▸';
 ui.skip.setAttribute('aria-label','Skip cutscene');
 ui.tap.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();advance()});
 ui.skip.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();skip()});
 return ui;
}

// ------------------------------------------------------------------ dialogue
function advance(){
 if(!say)return;
 if(say.n<say.text.length){say.n=say.text.length;render();return}   // first tap completes the line
 const s=say;say=null;ui.box.classList.remove('on');ui.more.hidden=true;s.res();                  // second tap moves on
}
function render(){
 if(!say)return;
 ui.shown.textContent=say.text.slice(0,Math.floor(say.n));ui.rest.textContent=say.text.slice(Math.floor(say.n));
 ui.more.hidden=say.n<say.text.length;
}
function startSay(b){
 return new Promise(res=>{
  say={who:b.who||'',text:String(b.text||''),n:0,blip:0,done:0,auto:b.auto,pitch:b.pitch||pitchFor(b.who),voice:b.pitch||b.who||1,res};
  ui.name.textContent=say.who;
  ui.img.hidden=!b.portrait;if(b.portrait)ui.img.src=b.portrait;
  ui.box.classList.add('on');render();emit('say',{who:say.who,text:say.text});
 });
}
// World units to lower the camera so the framed centre sits midway between the top bar and the dialogue box.
// With camera.keep ([{x,y,h}] feet points + body heights, or a function returning them) the lift is then
// clamped so every kept body that is on screen horizontally stands above the box (feet first), heads below the bar.
function boxLiftTarget(){
 if(!ui||!cam||!ui.box.classList.contains('on'))return null;
 const host=ui.host.getBoundingClientRect(),b=ui.box.getBoundingClientRect(),view=root.KiGame?.view;
 const cvh=ui.cv?.offsetHeight||host.height,cvw=ui.cv?.offsetWidth||host.width;
 if(!host.height||!b.height||!view?.h||!cvh)return null;
 const top=parseFloat(ui.top.style.height)||0,boxTop=b.top-host.top;
 const uy=cvh/view.h*cam.z,ux=cvw/view.w*cam.z;
 const px=host.height/2-(top+boxTop-8)/2;
 let tg=px>0?px/uy:0;
 const pts=typeof keep==='function'?keep():keep;
 if(pts&&pts.length){
  const base=cam.cy,cx=cam.cx;let lo=-Infinity,hi=Infinity;
  for(const q of pts){
   const sx=host.width/2+(q.x-cx)*ux;
   if(sx<0||sx>host.width)continue;                          // off screen sideways: not part of this shot
   lo=Math.max(lo,q.y-(boxTop-10-host.height/2)/uy);           // feet above the box
   hi=Math.min(hi,q.y-(q.h||40)+(host.height/2-top-6)/uy);     // head below the top bar
  }
  let cy=base+tg;
  if(cy>hi)cy=hi;
  if(cy<lo)cy=lo;
  tg=cy-base;
 }
 return tg;
}
function pitchFor(who=''){let h=0;for(const ch of who)h=(h*31+ch.charCodeAt(0))%97;return .7+h/97*.9}

// ------------------------------------------------------------------ frame loop
function tick(ts){
 rafId=requestAnimationFrame(tick);
 const dt=Math.min(.1,Math.max(0,(ts-(last||ts))/1000));last=ts;
 if(!running&&phase==='idle')return;
 clock+=dt;
 for(const w of waiters.slice())if(clock>=w.at){waiters.splice(waiters.indexOf(w),1);w.res()}
 // bars
 const bt=barsTarget?1:0,speed=dt/(bt?BAR_IN:BAR_OUT);
 bars=bt?Math.min(1,bars+speed):Math.max(0,bars-speed);
 const h=Math.round(barH()*(cam?.barScale??1)*ease.inout(bars));
 ui.top.style.height=ui.bot.style.height=h+'px';ui.host.style.setProperty('--kfcs-bar',h+'px');
 // fade / flash
 if(fade){fade.t=Math.min(1,fade.t+dt/Math.max(.01,fade.dur));ui.fade.style.opacity=String(lerp(fade.from,fade.to,fade.t));if(fade.t>=1)fade=null}
 if(flash){flash.t+=dt/flash.dur;ui.fade.style.opacity=String(Math.max(fade?+ui.fade.style.opacity:0,1-flash.t));if(flash.t>=1){flash=null;if(!fade)ui.fade.style.opacity=fadeRest}}
 // camera
 if(cam){
  if(fol){const f=fol();if(f){const k=Math.min(1,dt*5);cam.cx+=(f.x-cam.cx)*k;cam.cy+=(f.y-cam.cy)*k}}
  else if(cam.tw){const t=cam.tw;t.t=Math.min(1,t.t+dt/Math.max(.01,t.dur));const k=t.ease(t.t);cam.cx=lerp(t.fx,t.tx,k);cam.cy=lerp(t.fy,t.ty,k);if(t.t>=1)cam.tw=null}
  if(cam.zw){const z=cam.zw;z.t=Math.min(1,z.t+dt/Math.max(.01,z.dur));cam.z=lerp(z.f,z.to,z.ease(z.t));if(z.t>=1)cam.zw=null}
  if(ret)ret.t=Math.min(1,ret.t+dt/ret.dur);
 }
 // dialogue-safe lift: ease toward the box offset while a line shows; hold briefly between lines so the camera doesn't bob
 {const tg=boxLiftTarget();if(tg!=null){lift+=(tg-lift)*Math.min(1,dt*5);liftHold=.6}else if((liftHold-=dt)<=0)lift+=(0-lift)*Math.min(1,dt*4);if(Math.abs(lift)<.01)lift=0}
 if(cam&&ui.cv)ui.cv.style.transform=cam.z===1?'':`scale(${cam.z.toFixed(4)})`;
 // typewriter with voice blips
 if(say){
  if(say.n<say.text.length){
   const before=Math.floor(say.n);say.n=Math.min(say.text.length,say.n+TYPE_CPS*dt);
   const after=Math.floor(say.n);
   for(let i=before;i<after;i++){const ch=say.text[i];if(ch!==' '&&/\w/.test(ch)&&++say.blip%2===0)root.KiAudio?.talkBlip?.(say.voice)}
   render();
  }else if(say.auto!=null){say.done+=dt;if(say.done>=say.auto)advance()}
 }
}
let fadeRest='0';
const sleep=sec=>skipping||sec<=0?Promise.resolve():new Promise(res=>waiters.push({at:clock+sec,res}));
const sleepUntil=t=>skipping||t<=clock?Promise.resolve():new Promise(res=>waiters.push({at:t,res}));

// ------------------------------------------------------------------ camera
function setCamera(c){
 if(!cam){cam={cx:lastFollow.x,cy:lastFollow.y,z:1}}
 ret=null;
 cam.barScale=c.barScale??1;
 if(c.resetLift){lift=0;liftHold=0}
 const dur=c.dur??1,e=ease[c.ease]||ease.inout;
 if('keep' in c||c.x!=null||c.follow)keep=c.keep||null;
 if(typeof c.follow==='function'){fol=c.follow;cam.tw=null}
 else if(c.x!=null||c.y!=null){fol=null;cam.tw={fx:cam.cx,fy:cam.cy,tx:c.x??cam.cx,ty:c.y??cam.cy,t:0,dur,ease:e}}
 if(c.zoom!=null)cam.zw={f:cam.z,to:c.zoom,t:0,dur,ease:e};
 return Math.max(dur,0);
}

// ------------------------------------------------------------------ beats
async function runBeat(b,t0){
 if(b.at!=null)await sleepUntil(t0+b.at);else if(b.after)await sleep(b.after);
 emit('beat',b);
 const vis=!skipping;
 if(b.music){
  const m=b.music;
  if(m.stop)root.KiAudio?.music?.(null);
  if(m.track)root.KiAudio?.music?.(m.track);
  if('duck' in m){if(m.duck===false){root.KiAudio?.musicHold?.(null);ducked=false}else{root.KiAudio?.musicHold?.(m.duck);ducked=true}}
 }
 if(vis){
  if(b.sfx)for(const n of [].concat(b.sfx)){root.KiAudio?.sfx?.(n);emit('sfx',n)}
  if(b.shake)game?.shake?.(b.shake.dur??.3);
  if(b.flash){const f=typeof b.flash==='object'?b.flash:{dur:b.flash===true?.25:b.flash};flash={t:0,dur:f.dur||.25};ui.fade.style.background=fade?.color||f.color||'#fff';ui.fade.style.opacity='1'}
  if(b.fade){
   const to=b.fade.to,col=to||(fade?.color)||fadeColor;
   if(to){fadeColor=to==='white'?'#fff':'#000';ui.fade.style.background=fadeColor}
   const from=+ui.fade.style.opacity||0;
   fadeRest=to?'1':'0';
   fade={from,to:to?1:0,t:0,dur:b.fade.dur??.6,color:col};
  }
  if(b.camera){const d=setCamera(b.camera);if(b.camera.wait)await sleep(d)}
 }
 if(b.call){try{await b.call()}catch(e){console.error('cutscene call failed',e)}}
 if(vis&&b.say&&!skipping)await startSay(b.say);
 if(b.wait)await sleep(b.wait);
}
let fadeColor='#000';

async function runScene(beats,opts){
 build();
 running=true;phase='play';skipping=false;wasSkipped=false;
 game=root.KiGame||null;
 clock=0;waiters=[];say=null;
 root.document.getElementById('kfg')?.classList.add('kfcs-on');
 ui.tap.classList.add('on');ui.skip.classList.add('on');
 barsTarget=1;bars=Math.max(bars,0);
 if(game&&!opts.keepMode){game.cinematic?.(true);ownsCinematic=true}
 fadeRest='0';
 const t0=0;
 for(const b of beats){
  await runBeat(b,t0);
 }
 // exit: fade clears, bars out, camera eases back to the player, then the HUD returns
 phase='exit';
 ui.skip.classList.remove('on');ui.tap.classList.remove('on');ui.box.classList.remove('on');say=null;
 barsTarget=0;
 const exitDur=skipping?.45:RETURN;
 if(cam){fol=null;cam.tw=null;ret={t:0,dur:exitDur};cam.zw={f:cam.z,to:1,t:0,dur:exitDur,ease:ease.inout}}
 const f0=+ui.fade.style.opacity||0;
 if(f0>0){fadeRest='0';fade={from:f0,to:0,t:0,dur:skipping?.3:.7}}
 skipping=false;
 await sleep(exitDur);
 await new Promise(res=>{const w=()=>{if(bars<=0&&!fade&&!flash)res();else requestAnimationFrame(w)};w()});
 cam=null;ret=null;fol=null;lift=0;liftHold=0;keep=null;
 if(ui.cv)ui.cv.style.transform='';
 ui.fade.style.opacity='0';fade=null;flash=null;
 if(ducked){root.KiAudio?.musicHold?.(null);ducked=false}
 root.document.getElementById('kfg')?.classList.remove('kfcs-on');
 if(ownsCinematic){game?.cinematic?.(false);ownsCinematic=false}
 running=false;phase='idle';
 emit('end',{skipped:wasSkipped});
}

function play(beats,opts={}){
 if(!Array.isArray(beats))beats=beats?.beats||[];
 const job=queue.then(()=>runScene(beats,opts));
 queue=job.catch(()=>{});
 curDone=job;
 return job;
}
function skip(){
 if(!running||phase!=='play'||skipping)return;
 skipping=true;wasSkipped=true;
 if(say){const s=say;say=null;ui.box.classList.remove('on');s.res()}
 const w=waiters;waiters=[];for(const x of w)x.res();
}
// engine camera hook: called every render with the normal follow centre
function camera(px,py){
 lastFollow.x=px;lastFollow.y=py;
 if(!cam)return null;
 // w: how much the director owns the view (1 in the scene, easing to 0 on the return), so a renderer with its own
 // follow anchor can blend from "camera point = screen centre" back to that anchor without a jump
 if(ret){const k=ease.inout(ret.t);return{cx:lerp(cam.cx,px,k),cy:lerp(cam.cy+lift,py,k),w:1-k}}
 return{cx:cam.cx,cy:cam.cy+lift,w:1};
}
root.addEventListener('keydown',e=>{
 if(!running)return;
 const k=e.key;
 if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();skip();return}
 if(['Enter',' ','e','E','z','Z','ArrowRight'].includes(k)){e.preventDefault();e.stopImmediatePropagation();if(phase==='play')advance()}
},true);
rafId=requestAnimationFrame(tick);

root.KiCutscene={
 play,skip,camera,
 active:()=>running,
 speaker:()=>say?.who||'',
 hideLabels:()=>running,
 on(ev,fn){(hooks[ev]=hooks[ev]||[]).push(fn)},
 state:()=>({active:running,phase,who:say?.who||'',line:say?.text||'',shown:say?ui.shown.textContent:'',typing:!!say&&say.n<say.text.length,
  bars:Math.round(bars*100)/100,barPx:ui?parseFloat(ui.top.style.height)||0:0,skipped:wasSkipped,zoom:cam?.z||1,cam:cam?{x:cam.cx,y:cam.cy+lift}:null,lift,
  box:ui&&ui.box.classList.contains('on')?(({left,top,right,bottom})=>({left,top,right,bottom}))(ui.box.getBoundingClientRect()):null}),
 ease
};
})(typeof window!=='undefined'?window:globalThis);
