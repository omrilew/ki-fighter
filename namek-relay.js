/* Namek relay and Frieza Force chapters. Only story progress is saved. */
(function(root){
'use strict';
const game=()=>root.KiGame;
const homecoming=root.KiNamekHomecoming;
const {X,Y,at,place,prop}=root.KiNamekGeo;
const camp=at(1511,347),relay=at(1584,302),cache=at(1584,330);
const hideout=at(1127,441),basin=at(1376,482),guldoSpot=at(1418,476);
const pod=place({x:1436,y:449,rx:10,ry:6});
const guldo={id:'namek-ginyu-guldo',...guldoSpot,kind:'soldier',variant:'ginyu-guldo',
 name:'Guldo',bossName:'Guldo',boss:true,radius:130};
const ridge=at(1516,518),duel=at(1581,500),debrief=at(1569,524);
const dodoria={id:'namek-frieza-dodoria',...at(1608,496),kind:'soldier',variant:'frieza-dodoria',
 name:'Dodoria',bossName:'Dodoria',boss:true,radius:146};
const zarbonGate=at(1559,517),zarbonReport=at(1569,524);
const zarbon={id:'namek-frieza-zarbon',...at(1595,510),kind:'soldier',variant:'frieza-zarbon',
 name:'Zarbon',bossName:'Zarbon',boss:true,radius:146};
const beast={...zarbon,id:'namek-frieza-zarbon-beast',variant:'frieza-zarbon-beast',bossName:'Zarbon · Transformed'};
const zarbonObjectives={zarbon:'Intercept Zarbon at Needle Ridge',zarbonDuel:'Defeat Zarbon',
 zarbonTransform:'Zarbon is transforming',zarbonBeast:'Defeat transformed Zarbon',
 zarbonReport:'Speak to Raditz'};
const westernShoal=at(915,615),westernBeach=at(693,570),westernReport=at(688,590);
const vegeta={...at(939,615),variant:'saiyan-vegeta'};
const trackers=[
 {id:'namek-western-tracker',...at(723,578),kind:'ninja',variant:'frieza-silver-scouter',
  name:'Scouter Tracker',bossName:'Scouter Tracker',boss:true,radius:122},
 {id:'namek-western-captain',...at(731,594),kind:'soldier',variant:'frieza-four-arm',
  name:'Search Captain',bossName:'Search Captain',boss:true,radius:126}
];
const westernObjectives={ginyuNext:'Find Vegeta on the western shoal',westernBeach:'Land on the southern beach',
 westernTracker:'Defeat the scouter tracker',westernCaptain:'Defeat the search captain',
 westernReport:'Regroup with Vegeta'};
const recoomeGate=at(669,562),recoomeReport=at(678,576);
const recoome={id:'namek-ginyu-recoome',...at(708,568),kind:'soldier',variant:'ginyu-recoome',
 name:'Recoome',bossName:'Recoome',boss:true,radius:142};
const recoomeObjectives={recoomeNext:'Intercept Recoome on the beach',recoomeFight:'Defeat Recoome',
 recoomeReport:'Check in with Vegeta'};
const duoGate=at(898,612),duoReport=at(913,625);
const [burter,jeice]=[
 {id:'namek-ginyu-burter',...at(926,604),kind:'soldier',variant:'ginyu-burter',name:'Burter',bossName:'Burter',boss:true,radius:150,
  level:16,hpScale:2.9,powerScale:.62,specialCd:2.7,commitWindup:true},
 {id:'namek-ginyu-jeice',...at(948,628),kind:'ninja',variant:'ginyu-jeice',name:'Jeice',bossName:'Jeice',boss:true,radius:150,
  level:16,hpScale:2.6,powerScale:.60,specialCd:.25,attackLunge:0,commitWindup:true}
];
const duoObjectives={jeiceBurterNext:'Intercept Jeice and Burter on Western Shoal',duoFight:'Break the Ginyu formation',
 duoBurter:'Defeat Burter',duoJeice:'Defeat Jeice',duoReport:'Regroup with Vegeta'};
const captainGate=at(913,625),captainReport=at(923,623);
const captainBoss={id:'namek-ginyu-captain',...at(944,611),kind:'soldier',variant:'ginyu-captain',
 name:'Captain Ginyu',bossName:'Captain Ginyu',boss:true,radius:165,level:17,
 hpScale:4.6,powerScale:.68,specialCd:.25,attackArc:1.05,commitWindup:true};
const captainObjectives={ginyuCaptainNext:'Meet Captain Ginyu on Western Shoal',
 captainFight:'Defeat Captain Ginyu',captainReport:'Check on Captain Ginyu'};
const swapEnd=at(931,622);
const stolenBody={...captainBoss,id:'namek-ginyu-stolen-body',variant:'ginyu-stolen-body',
 name:'Ginyu in Goku’s Body',bossName:'Ginyu in Goku’s Body',hpScale:3.6,powerScale:.60,
 attackReach:30,attackWindup:.51,attackRecovery:.48,attackLunge:88};
const swapObjectives={bodySwapNext:'Reach Goku and Raditz on Western Shoal',swapFight:'Stop Ginyu in Goku’s body',
 swapRecovery:'Help Goku recover his body'};
const wishCache=at(952,614),piccoloShore=at(900,616);
const wishObjectives={porungaNext:'Meet Dende at the Dragon Ball cache',
 piccoloArrival:'Find Piccolo on Western Shoal'};
const nailCove=at(1025,527),nailSite=at(1044,522),nailReport=at(939,606);
const nailGuard={id:'namek-nail-pursuer',...at(1049,536),kind:'soldier',variant:'frieza-four-arm',
 name:'Frieza’s Pursuer',bossName:'Frieza’s Pursuer',boss:true,radius:140,level:17,
 hpScale:2.8,powerScale:.66,specialCd:.8,attackReach:34,attackWindup:.56,attackRecovery:.46,commitWindup:true};
const nailObjectives={friezaNext:'Fly to Nail’s cove',nailGuard:'Defeat the pursuer',
 nailFusion:'Reach Piccolo and Nail',nailReport:'Return to Raditz'};
const friezaGate=at(937,608),friezaAfter=at(933,617);
const frieza={id:'namek-frieza-first',...at(947,604),kind:'soldier',variant:'frieza-first',
 name:'Frieza',bossName:'Frieza · First Form',boss:true,radius:184,level:19,
 hpScale:4.1,powerScale:.73,specialCd:.15,attackReach:32,attackWindup:.58,attackRecovery:.49,
 attackLunge:94,commitWindup:true};
const friezaObjectives={friezaBattleNext:'Confront Frieza on Western Shoal',friezaFight:'Break Frieza’s guard',
 friezaAfter:'Regroup with Vegeta'};
const secondGate=friezaAfter,secondReport=at(939,617);
const second={...frieza,id:'namek-frieza-second',variant:'frieza-second',bossName:'Frieza · Second Form',
 level:20,hpScale:4.7,powerScale:.69,specialCd:.1,attackReach:37,attackWindup:.62,attackRecovery:.56,attackLunge:113};
const secondObjectives={friezaSecondNext:'Face Frieza’s new form',friezaSecondFight:'Hold the shoal',
 friezaSecondReport:'Speak to Piccolo'};
const thirdGate=secondReport,thirdReport=at(954,627);
const third={...second,id:'namek-frieza-third',variant:'frieza-third',bossName:'Frieza · Third Form',
 ...at(961,610),level:21,hpScale:5,powerScale:.65,attackReach:34,attackWindup:.50,attackRecovery:.47,attackLunge:140};
const thirdObjectives={friezaThirdNext:'Back up Piccolo',friezaThirdFight:'Drive back Frieza',
 friezaThirdReport:'Regroup with the others'};
const finalGate=thirdReport,finalReport=at(966,626);
const finalForm={...third,...at(978,612),id:'namek-frieza-final',variant:'frieza-final',
 bossName:'Frieza · Final Form',level:22,hpScale:12.4,powerScale:.64,attackReach:34,
 attackWindup:.43,attackRecovery:.49,attackLunge:150,specialCd:.65};
const finalBase={...finalForm,id:'namek-frieza-last-stand',hpScale:15,powerScale:.73,specialCd:.9};
const finalFull={...finalForm,id:'namek-frieza-full-power',bossName:'Frieza · 100%',
 fullPower:1,level:23,hpScale:15.8,powerScale:.72,attackWindup:.40,attackReach:38,attackLunge:160,specialCd:.25};
const finalFights={friezaFinalBase:finalBase,friezaFinalFight:finalForm,friezaFullFight:finalFull};
const finalObjectives={friezaFinalNext:'Reach Vegeta',friezaFinalBase:'Fight beside Vegeta and Raditz',
 friezaFinalFall:'Protect the others',friezaFinalFight:'Drive Frieza back with Raditz',
 friezaFullPower:'Frieza is gathering power',friezaFullFight:'Defeat Frieza at 100%',
 friezaFinalReport:'Regroup with Krillin'};
const finalStage=()=>Object.hasOwn(finalObjectives,stage);
const brothersAwakened=()=>order.indexOf(stage)>=order.indexOf('friezaFinalFight');
const thirdStage=()=>Object.hasOwn(thirdObjectives,stage);
const secondStage=()=>Object.hasOwn(secondObjectives,stage);
const friezaStage=()=>Object.hasOwn(friezaObjectives,stage);
const nailStage=()=>Object.hasOwn(nailObjectives,stage);
const wishStage=()=>Object.hasOwn(wishObjectives,stage);
const trail=[ridge,at(1547,507),duel];
const fighters=[
 {id:'namek-relay-sentry',...at(1545,336),kind:'soldier',variant:'frieza-green-horn',name:'Relay Sentry',radius:115},
 {id:'namek-relay-captain',...at(1607,342),kind:'ninja',variant:'frieza-tusked-heavy',name:'Relay Captain',bossName:'Relay Captain',boss:true,radius:130}
];
const objectives={briefing:'Speak to Raditz at the refuge',approach:'Scout the Frieza Force relay',
 sentry:'Clear the relay entrance',captain:'Defeat the relay captain',recover:'Recover the stolen Dragon Ball'};
const ginyuObjectives={complete:'Warn Bulma at the hideout',intercept:'Intercept the pod in the southern basin',
 guldo:'Defeat Guldo',regroup:'Speak to Raditz'};
const rally=at(1392,496);
const dodoriaObjectives={reinforcements:'Speak to Raditz in the basin',ridge:'Land at Needle Ridge',
 tail:'Follow Dodoria along the ridge',confront:'Confront Dodoria',dodoria:'Defeat Dodoria',
 debrief:'Speak to Raditz'};
const order=[...Object.keys(objectives),...Object.keys(ginyuObjectives),...Object.keys(dodoriaObjectives),...Object.keys(zarbonObjectives),...Object.keys(westernObjectives),...Object.keys(recoomeObjectives),...Object.keys(duoObjectives),...Object.keys(captainObjectives),...Object.keys(swapObjectives),...Object.keys(wishObjectives),...Object.keys(nailObjectives),...Object.keys(friezaObjectives),...Object.keys(secondObjectives),...Object.keys(thirdObjectives),...Object.keys(finalObjectives),...Object.keys(homecoming.objectives)];
const shipmentRecovered=()=>order.indexOf(stage)>=order.indexOf('complete');
const basinOpen=()=>shipmentRecovered()&&stage!=='complete';
const ridgeOpen=()=>order.indexOf(stage)>=order.indexOf('ridge');
let stage='briefing',scene=null,ally=null,runner=null,transformation=null,vegetaSupport=null,lastStandTime=0;
const image=new Image();
image.src='assets/ki-fighter-art-library/master-art-pack/20_items_ui/item-dragonball-2.png';
function opponent(){return stage==='sentry'?fighters[0]:stage==='captain'?fighters[1]:stage==='guldo'?guldo:stage==='dodoria'?dodoria:stage==='zarbonDuel'?zarbon:stage==='zarbonBeast'?beast:stage==='westernTracker'?trackers[0]:stage==='westernCaptain'?trackers[1]:stage==='recoomeFight'?recoome:stage==='duoFight'||stage==='duoBurter'?burter:stage==='duoJeice'?jeice:stage==='captainFight'?captainBoss:stage==='swapFight'?stolenBody:stage==='nailGuard'?nailGuard:stage==='friezaFight'?frieza:stage==='friezaSecondFight'?second:stage==='friezaThirdFight'?third:finalFights[stage]||null}
function target(refuge){
 const enemy=opponent();
 if(enemy)return game().enemies().find(e=>e.id===enemy.id)||enemy;
 return homecoming.targets[stage]||{briefing:refuge,approach:camp,recover:cache,complete:hideout,intercept:basin,regroup:rally,reinforcements:rally,ridge,tail:runner||ridge,confront:duel,debrief,zarbon:zarbonGate,zarbonReport,ginyuNext:westernShoal,westernBeach,westernReport,recoomeNext:recoomeGate,recoomeReport,jeiceBurterNext:duoGate,duoReport,ginyuCaptainNext:captainGate,captainReport,bodySwapNext:captainReport,swapRecovery:swapEnd,porungaNext:wishCache,piccoloArrival:piccoloShore,friezaNext:nailCove,nailFusion:nailSite,nailReport,friezaBattleNext:friezaGate,friezaAfter,friezaSecondNext:secondGate,friezaSecondReport:secondReport,friezaThirdNext:thirdGate,friezaThirdReport:thirdReport,friezaFinalNext:finalGate,friezaFinalReport:finalReport}[stage]||null;
}
function nearby(refuge){
 const p=game().player,at=target(refuge);
 return !!(at&&!p.fly&&!opponent()&&stage!=='tail'&&Math.hypot(at.x-p.x,at.y-p.y)<24);
}
function sequence(lines,shot,finish){
 const sceneStart=performance.now();
 function show(i){
  const [speaker,text,portrait]=lines[i],last=i===lines.length-1;
  const button=game().dialog(speaker,text,[{label:last?'Continue':'Next',primary:true,run:()=>{
   if(!last){show(i+1);return}
   scene=null;
   game().closeDialog();
   finish();
   game().save();
  }}],portrait);
  scene={speaker,shot,button,start:performance.now(),sceneStart,line:i};
  const cue=({friezaFinalFall:{0:[500,'kiImpact'],2:[1430,'fall'],4:[910,'transform']},
   friezaFullPower:{1:[340,'transform']},friezaFinalReport:{0:[770,'fall'],1:[735,'kiImpact']}})[stage]?.[i]||homecoming.cues[stage]?.[i];
  if(cue)setTimeout(()=>{if(scene?.button===button)root.KiAudio?.sfx(cue[1])},cue[0]);
  const holdWish=shot===wishCache&&(i===1||i===6);
  const holdArrival=shot===piccoloShore&&i===0;
  const holdFusion=shot===nailSite&&i===2;
  const holdFrieza=shot===friezaGate&&i===0||stage==='friezaAfter'&&last||stage==='friezaSecondNext'&&i===0||shot===secondReport&&i===0||thirdStage()&&i===0;
  const holdFinal=({friezaFinalNext:[1300],friezaFinalFall:[1750,0,1900,0,4000],friezaFullPower:[1300,2450],friezaFinalReport:[1700,2150]})[stage]?.[i]||homecoming.holds[stage]?.[i];
  if(holdFinal||holdWish||holdArrival||holdFusion||holdFrieza||(shot===captainReport&&stage==='captainReport'&&last)||(shot===swapEnd&&i===0)){
   button.disabled=true;
   setTimeout(()=>{if(scene?.button===button)button.disabled=false},holdFinal?holdFinal:holdFusion?1800:holdFrieza?1300:shot===wishCache?1500:shot===swapEnd?1180:1000);
  }
 }
 show(0);
}
function interact(refuge,cleanup){
 if(!nearby(refuge))return false;
 if(stage==='briefing')sequence([
  ['Raditz','I picked up a shipment order on the scouter. A patrol took a Dragon Ball to the relay across the eastern channel.'],
  ['Goku','Then we’ll get it back together. Let’s land on the western shore and approach on foot.']
 ],refuge,()=>{stage='approach';game().selectStoryFighter('goku')});
 else if(stage==='approach')sequence([
  ['Raditz','The sentry is between us and the relay. I’ll flank him. Watch for the captain’s Ki shots.'],
  ['Goku','Ready when you are.']
 ],camp,()=>{cleanup();stage='sentry';ally=null});
 else if(stage==='recover')sequence([
  ['Goku','Two stars. That makes two Dragon Balls with the one Guru gave us.'],
  ['Raditz','The captain sent a distress call. Frieza is calling in the Ginyu Force to pick up the remaining balls.'],
  ['Goku','We’d better get word to Bulma before they land.']
 ],cache,()=>{
  stage='complete';
  ally=null;
  game().notice('TWO-STAR DRAGON BALL ACQUIRED');
 });
 else if(stage==='complete')sequence([
  ['Bulma','Five pods just dropped out of orbit. One broke formation over the southern basin.'],
  ['Raditz','That’ll be their scout. If he marks this hideout, the others will know where we’re keeping the Dragon Balls.'],
  ['Goku','Leave the balls here. We’ll head south and stop him before he reports back.']
 ],hideout,()=>{stage='intercept';game().selectStoryFighter('goku')});
 else if(stage==='intercept')sequence([
  ['Guldo','Two Saiyans? Hold still. I can stop you both without breaking a sweat.'],
  ['Raditz','Look at the ground when he holds his breath. Get clear of that ring before he lets it go.'],
  ['Goku','Right. We hit him when he’s catching his breath.']
 ],basin,()=>{cleanup();stage='guldo';ally=null});
 else if(stage==='regroup')sequence([
  ['Raditz','Guldo’s scouter already sent his last position. Four more pods are closing in.'],
  ['Goku','Then we keep them here, away from Bulma and the Dragon Balls.']
 ],rally,()=>{stage='reinforcements';ally=null});
 else if(stage==='reinforcements')sequence([
  ['Raditz','One scouter just broke away from the pods. Dodoria. Frieza trusts him to finish anything his patrols start.'],
  ['Goku','He’s flying east. Let’s get between him and whoever he’s tracking.']
 ],rally,()=>{stage='ridge';game().selectStoryFighter('goku')});
 else if(stage==='ridge')sequence([
  ['Dodoria','The villages can wait. Frieza will pay handsomely for two Saiyan traitors.'],
  ['Raditz','He’s pulling back to higher ground. Stick close. I’ll come around from the south.']
 ],ridge,()=>{cleanup();stage='tail';runner=null});
 else if(stage==='confront')sequence([
  ['Dodoria','You’re a long way from Frieza’s ship, Raditz. He’ll want to know who taught you to disobey.'],
  ['Raditz','I learned from watching what he did to the people who obeyed him.'],
  ['Goku','When he lines up that blast, move sideways. He can’t turn it once he fires.']
 ],duel,()=>{stage='dodoria';ally=null});
 else if(stage==='debrief')sequence([
  ['Goku','The scouter went quiet. Did he call for help?'],
  ['Raditz','He was reporting to Zarbon. He’s still out there looking for the Namekians. We need to warn them.']
 ],debrief,()=>{stage='zarbon';ally=null});

 else if(stage==='zarbon')sequence([
  ['Zarbon','Dodoria lost his quarry. I found the trail he missed. It leads straight to the Grand Elder.'],
  ['Raditz','You’ll have to go through us to follow it.'],
  ['Goku','I’ll draw him out. Raditz, watch his hands.']
 ],zarbonGate,()=>{cleanup();stage='zarbonDuel';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='zarbonReport')sequence([
  ['Raditz','His scouter was tracking Vegeta. The last reading is over the western islands.'],
  ['Goku','If Vegeta has a Dragon Ball, the other four pods will be heading there too.'],
  ['Raditz','I’ll warn Bulma. We can’t let them pin her between their squads.']
 ],zarbonReport,()=>{stage='ginyuNext';ally=null});
 else if(stage==='ginyuNext')sequence([
  ['Vegeta','I saw Zarbon’s signal disappear. I was hoping to hear him beg before he went down.'],
  ['Raditz','His scouter told us where to find you. If we can read it, so can the Force.'],
  ['Vegeta','I hid my Dragon Balls before their pods landed. Two search officers are sweeping the beach for the cache.'],
  ['Goku','Raditz and I will stop them from reporting in. Then we talk about putting the Dragon Balls together.'],
  ['Vegeta','I’ll move the cache while you buy me time. And Kakarot? Don’t mistake this for loyalty.']
 ],westernShoal,()=>{stage='westernBeach';ally=null});
 else if(stage==='westernBeach')sequence([
  ['Raditz','The tracker is here. The captain’s circling behind him. I’ll hit them from the side.'],
  ['Goku','Keep them away from the water. If one gets to a pod, they can signal the whole Force.']
 ],westernBeach,()=>{cleanup();stage='westernTracker';ally=null});
 else if(stage==='westernReport')sequence([
  ['Vegeta','The cache is secure. I heard the captain’s last call. Recoome is coming to see why the tracker went quiet.'],
  ['Raditz','He’ll look here first. We should draw him away before he finds the others.'],
  ['Goku','We’ll take the fight together. Vegeta, this includes you.'],
  ['Vegeta','Fine. But I get the first shot.']
 ],westernReport,()=>{stage='recoomeNext';ally=null});
 else if(stage==='recoomeNext')sequence([
  ['Recoome','Captain Ginyu wants those Dragon Balls. Hand them over and I might remember your names.'],
  ['Vegeta','Try to remember this.'],
  ['Recoome','That’s your opening shot? I didn’t even drop my guard.'],
  ['Raditz','His boots haven’t moved. Kakarot, stay off his centerline when he draws breath.'],
  ['Goku','Vegeta, circle behind him. Raditz and I will keep his eyes here.']
 ],recoomeGate,()=>{cleanup();stage='recoomeFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='recoomeReport')sequence([
  ['Vegeta','His scouter was still transmitting when he went down. Two more signals, moving in formation.'],
  ['Raditz','Jeice and Burter. One to draw our fire and one to cut us off.'],
  ['Goku','Then let’s get away from the beach before they can come at us from both sides.']
 ],recoomeReport,()=>{stage='jeiceBurterNext';ally=null});
 else if(stage==='jeiceBurterNext')sequence([
  ['Vegeta','The Dragon Balls are hidden. Keep the two of them here and away from the cache.'],
  ['Jeice','Between my Crusher Ball and his speed, you won’t have anywhere to stand.'],
  ['Burter','Watch the red one if you like. You’ll never see me coming.'],
  ['Raditz','I’ll keep Burter busy. Kakarot, move when Jeice lifts his hand.']
 ],duoGate,()=>{cleanup();stage='duoFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='duoReport')sequence([
  ['Vegeta','Jeice got his signal out. Ginyu knows we broke the formation.'],
  ['Raditz','Then he’ll come himself. That gives us a window to move the Dragon Balls.'],
  ['Goku','Get them somewhere safe. We’ll stay together when Ginyu comes.']
 ],duoReport,()=>{stage='ginyuCaptainNext';ally=null});
 else if(stage==='ginyuCaptainNext')sequence([
  ['Captain Ginyu','Jeice gave me your position. Where are the Dragon Balls?'],
  ['Raditz','Far enough away that you’ll have to go through us first.'],
  ['Goku','Watch his hands, Raditz. He’s already gathering Ki.']
 ],captainGate,()=>{cleanup();stage='captainFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='captainReport')sequence([
  ['Raditz','He’s down, Kakarot. But his Ki is still rising.'],
  ['Captain Ginyu','This body has done its job. Let’s see what yours can do.'],
  ['Captain Ginyu','Change!']
 ],captainReport,()=>{
  stage='bodySwapNext';ally=null;
  game().selectStoryFighter('goku');
 });
 else if(stage==='bodySwapNext')sequence([
  ['Ginyu in Goku’s Body','There’s enough power in this body to wipe out this whole island. Why won’t it answer me?'],
  ['Goku in Ginyu’s Body','Raditz! It’s me. He doesn’t know how to control my Ki.'],
  ['Raditz','I know. Kakarot leads with his left. Wear him down and I’ll cover you. Keep it simple until you’re back in your body.']
 ],captainReport,()=>{cleanup();stage='swapFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='swapRecovery')sequence([
  ['Ginyu in Goku’s Body','This body is useless to me. Yours will do, Raditz. Change!'],
  ['Goku','Got there just in time. He’s back in his own body, and I’m back in mine.'],
  ['Vegeta','Ginyu’s done. Dende just arrived at the Dragon Ball cache. He says we need him to make the wish.']
 ],swapEnd,()=>{
  stage='porungaNext';ally=null;
  game().clearCombatEffects();
  game().selectStoryFighter('goku');
 });


 else if(stage==='porungaNext')sequence([
  ['Dende','Two Dragon Balls from you, five from Vegeta. He went to watch the channel. Stand back while I call the dragon.'],
  ['Dende','Takkaraput pop porunga pupiritt paro!'],
  ['Porunga','I will grant three wishes. Speak your first.'],
  ['Goku','Bring Piccolo back to life. If he returns, so does Kami.'],
  ['Dende','Now bring Piccolo to Planet Namek. Put him somewhere safe.'],
  ['Porunga','It is done. He is on the western shore. Name your last wish.'],
  ['Vegeta','Make me immortal! I can stop Frieza before he reaches the shore!'],
  ['Dende','Grand Elder… I can’t feel him anymore. The Dragon Balls have gone cold.'],
  ['Raditz','Frieza’s coming. Kakarot, find Piccolo. I’ll watch the channel with Dende.']
 ],wishCache,()=>{stage='piccoloArrival';game().selectStoryFighter('goku')});
 else if(stage==='piccoloArrival')sequence([
  ['Piccolo','Goku. Good. I was starting to think I’d landed on the wrong planet.'],
  ['Goku','Dende brought you back. Gohan’s safe. Frieza’s headed this way.'],
  ['Piccolo','Then go back to your brother. There’s someone alive across the channel. I can still feel his Ki.']
 ],piccoloShore,()=>{stage='friezaNext'});
 else if(stage==='friezaNext')sequence([
  ['Piccolo','Over here. He’s hurt, but he’s still breathing.'],
  ['Nail','Frieza left me alive. One of his men followed me down to the cove.'],
  ['Goku','Stay with him, Piccolo. I’ll draw the soldier away.']
 ],nailCove,()=>{cleanup();stage='nailGuard';game().selectStoryFighter('goku')});
 else if(stage==='nailFusion')sequence([
  ['Nail','I bought Dende time, but Frieza is already looking for the Dragon Balls. You’ll need my strength.'],
  ['Piccolo','You mean joining with me? What happens to you?'],
  ['Nail','You’ll still be yourself. Put your hand on my chest. I’ll do the rest.'],
  ['Piccolo','His strength… and his memories. I can feel where Frieza is. He’s already crossed the channel.'],
  ['Goku','Raditz is still at the shoal. I’m heading back.'],
  ['Piccolo','Go. I’ll catch up.']
 ],nailSite,()=>{stage='nailReport'});
 else if(stage==='nailReport')sequence([
  ['Raditz','Dende’s with Bulma. Vegeta stayed. He thinks he can take Frieza by himself.'],
  ['Vegeta','I’ve spent my whole life under him. He’s going to answer for it.'],
  ['Goku','Then let us fight with you. We’ll have a better chance together.'],
  ['Raditz','There he is. Above the water.']
 ],nailReport,()=>{stage='friezaBattleNext'});
 else if(stage==='friezaBattleNext')sequence([
  ['Frieza','All that trouble for seven little balls. Tell me, Vegeta. What did you wish for?'],
  ['Vegeta','I was going to make sure you could never hurt another Saiyan. I’ll settle for beating you here.'],
  ['Raditz','Kakarot, watch his hands. I’ll fire when he turns toward you.'],
  ['Frieza','Three Saiyans left, and I’ve managed to gather you all in one place. How convenient.']
 ],friezaGate,()=>{cleanup();stage='friezaFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='friezaAfter')sequence([
  ['Goku','Raditz, keep your guard up. He stopped defending himself.'],
  ['Vegeta','You can change forms, can’t you? This is the shape you wore around us. Show us what you were hiding.'],
  ['Frieza','Very well, Vegeta. Keep watching.']
 ],friezaAfter,()=>{stage='friezaSecondNext';ally=null});
 else if(stage==='friezaSecondNext')sequence([
  ['Frieza · Second Form','Look closely, Vegeta. This is how I used to fight on the front lines.'],
  ['Vegeta','His Ki just doubled. Get back from the water!'],
  ['Raditz','I’ll cover the shoreline. Kakarot, keep him facing you.']
 ],secondGate,()=>{cleanup();stage='friezaSecondFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='friezaSecondReport')sequence([
  ['Piccolo','Vegeta, get clear!'],
  ['Frieza · Second Form','A Namekian. I could have sworn your strongest warrior was already dead.'],
  ['Piccolo','You’re looking at him. Goku, take Raditz and get Vegeta back on his feet.'],
  ['Frieza · Second Form','Then I’ll show you how much worse this can get.']
 ],secondReport,()=>{stage='friezaThirdNext';ally=null});
 else if(stage==='friezaThirdNext')sequence([
  ['Frieza · Third Form','You were quick enough to get between us once. Try it again.'],
  ['Piccolo','He’s lining up another shot. Keep moving!'],
  ['Raditz','Kakarot, draw his fire. I’ll hit him from the flank.']
 ],thirdGate,()=>{cleanup();stage='friezaThirdFight';ally=null;game().selectStoryFighter('goku')});
 else if(stage==='friezaThirdReport')sequence([
  ['Piccolo','The next shot would have gone straight through me. You two bought us time.'],
  ['Vegeta','Listen. His Ki is dropping. He’s preparing to change again.'],
  ['Frieza · Third Form','One more form. Then you’ll see how little of my power I’ve needed.']
 ],thirdReport,()=>{stage='friezaFinalNext';ally=null});
 else if(stage==='friezaFinalNext')sequence([
  ['Frieza · Final Form','You were waiting for something bigger?'],
  ['Vegeta','I’ll take the front. Kakarot, keep him busy. Raditz, hit him from the flank.'],
  ['Raditz','Together, then. Let’s see him keep up with all three of us.']
 ],finalGate,()=>{cleanup();beginFinalFight('friezaFinalBase')});
 else if(stage==='friezaFinalReport')showFinalVictory();
 else if(homecoming.beats[stage])sequence(homecoming.beats[stage],homecoming.targets[stage],()=>{stage=homecoming.next[stage]});
 return true;
}
function beginFinalFight(next){
 const g=game(),p=g.player;
 stage=next;ally=null;vegetaSupport=null;lastStandTime=0;
 g.selectStoryFighter('goku');
 Object.assign(p,finalGate,{hp:p.max,ki:p.mki,hurt:0,inv:.65,vx:0,vy:0,fly:false});
 if(brothersAwakened())g.awakenSuperSaiyan(true);
}
function lastStandEnds(){
 const g=game(),p=g.player;
 g.removeEnemy(finalBase.id);g.clearCombatEffects();
 stage='friezaFinalFall';vegetaSupport=null;ally=null;
 p.hp=Math.max(1,p.hp);
 Object.assign(p,finalGate,{fly:false,hurt:0,vx:0,vy:0});
 g.save();
}
function showAwakening(){
 sequence([
  ['Frieza · Final Form','All three of you. Was that everything?'],
  ['Vegeta','Kakarot. Raditz. He destroyed our home. Don’t let him take this one, too.'],
  ['Vegeta','I thought I had to beat him alone. You two… don’t make the same mistake.'],
  ['Krillin','Vegeta! He’s breathing. Go! I’ll stay with him.'],
  ['Frieza · Final Form','That light. What are you two doing?'],
  ['Raditz','Kakarot. I can feel it. You too?','raditz-ssj'],
  ['Goku','Yeah. Krillin, stay back. Raditz, with me.','goku-ssj']
 ],finalGate,()=>beginFinalFight('friezaFinalFight'));
}
function showFullPower(){
 sequence([
  ['Raditz','Stay with me, Kakarot. He’s already giving ground.','raditz-ssj'],
  ['Frieza · 100%','I was saving my full power. One hundred percent. Take a good look.'],
  ['Goku','He’s burning through it. We can win this. Together.','goku-ssj']
 ],finalGate,()=>beginFinalFight('friezaFullFight'));
}
function showFinalVictory(){
 sequence([
  ['Frieza · 100%','I gave it everything. How are you both still standing?'],
  ['Raditz','He’s aiming at Krillin. Kakarot, now!','raditz-ssj'],
  ['Krillin','Vegeta’s alive. Frieza’s Ki is gone. This time he’s dead.'],
  ['Goku','Namek’s still here. Find Bulma. We can use the Dragon Balls to bring everyone home.','goku-ssj']
 ],finalReport,()=>{stage='friezaFinalBeyond';ally=null});
}
function advancePursuit(dt){
 const p=game().player;
 runner??={x:ridge.x,y:ridge.y,index:1,faceAngle:0,gait:0,walking:false};
 const at=trail[runner.index];
 const dx=at.x-runner.x,dy=at.y-runner.y,remaining=Math.hypot(dx,dy);
 runner.walking=!p.fly&&Math.hypot(p.x-runner.x,p.y-runner.y)<48;
 if(!runner.walking)return;
 const distance=Math.min(remaining,37*dt);
 runner.faceAngle=Math.atan2(dy,dx);
 runner.x+=Math.cos(runner.faceAngle)*distance;
 runner.y+=Math.sin(runner.faceAngle)*distance;
 runner.gait=(runner.gait+distance*.25)%(Math.PI*2);
 if(distance<remaining)return;
 if(++runner.index<trail.length)return;
 runner=null;
 stage='confront';
 game().save();
}
function update(dt){
 if(stage==='friezaFinalFall'||stage==='friezaFullPower'){
  if(!scene&&game().isPlaying())(stage==='friezaFinalFall'?showAwakening:showFullPower)();
  return;
 }
 if(stage==='tail'){advancePursuit(dt);return}
 if(stage==='zarbonTransform'){
  transformation??={x:zarbon.x,y:zarbon.y,faceAngle:Math.PI,time:0};
  transformation.time+=dt;
  if(transformation.time>=root.KiZarbonMotion.clips.transform.duration){
   stage='zarbonBeast';
   game().save();
  }
  return;
 }
 const details=opponent();
 if(!details)return;
 const g=game();
 for(const member of stage==='duoFight'?[burter,jeice]:details===burter||details===jeice?[details]:[]){
  if(!g.enemies().some(e=>e.id===member.id))g.spawnEnemy(member);
 }
 let enemy=g.enemies().find(e=>e.id===details.id);
 if(!enemy){
  g.spawnEnemy(details===beast
   ?{...beast,x:transformation?.x??beast.x,y:transformation?.y??beast.y,level:14,hpScale:2.9,powerScale:.74,specialCd:.9,commitWindup:true}
   :details===zarbon
   ?{...zarbon,level:14,hpScale:2.25,powerScale:.68,specialCd:.85,commitWindup:true}
   :details===dodoria
   ?{...dodoria,level:13,hpScale:3.75,powerScale:.7,specialCd:1.2,attackArc:.88,commitWindup:true}
   :details===guldo
   ?{...guldo,level:11,hpScale:2.45,powerScale:.66,specialCd:1.65,attackArc:1.04,attackLunge:68,commitWindup:true}
   :details===recoome
   ?{...recoome,level:15,hpScale:3.65,powerScale:.72,specialCd:.95,attackArc:1.02,commitWindup:true}
   :details===captainBoss||details===stolenBody||details===nailGuard||details===frieza||details===second||details===third||finalFights[stage]?details
   :trackers.includes(details)
   ?{...details,level:14,hpScale:details===trackers[0]?2.25:2.65,powerScale:.68,specialCd:1.25,
    attackReach:details===trackers[0]?30:36,attackWindup:details===trackers[0]?.46:.64,
    attackLunge:details===trackers[0]?92:69,attackRecovery:.51,commitWindup:true}
   :{...details,level:9,hpScale:details.boss?2.15:1.42,powerScale:details.boss?.72:.78,
    attackReach:31,attackWindup:.52,attackLunge:55,attackRecovery:.38,commitWindup:true});
  enemy=g.enemies().find(e=>e.id===details.id);
 }
 if(!enemy||details===nailGuard)return;
 if(stage==='friezaFinalBase'){
  if(enemy.engaged)lastStandTime+=dt;
  if(enemy.hp<=enemy.max*.60||lastStandTime>=14||g.player.hp<=g.player.max*.22){lastStandEnds();return}
  updateVegeta(enemy,dt);
 }
 if(enemy.hp<=0)return;
 const landing=landingFor(details),showdown=!!finalFights[stage];
 if(!ally){
  const start=showdown&&flankSpot(enemy,landing,62,g.player,vegetaSupport);
  ally={...(start||{x:landing.x+5,y:landing.y+(details.boss&&details!==fighters[1]?33:14)}),distance:0,faceAngle:0,cd:.85,stride:0};
 }
 ally.surge=brothersAwakened();
 const angle=Math.atan2(enemy.y-ally.y,enemy.x-ally.x);
 ally.faceAngle=angle;
 if(ally.attack){
  const attack=ally.attack,previous=attack.time;
  ally.attack.time+=dt;
  if(previous<attack.windup&&attack.time>=attack.windup&&(!showdown||clearVolley(ally,enemy,g.player,vegetaSupport)))
   g.raditzVolley(ally,enemy,ally.surge?2.25:1.4);
  if(attack.time>=attack.windup+.22)ally.attack=null;
  return;
 }
 ally.cd-=dt;
 const distance=Math.hypot(enemy.x-ally.x,enemy.y-ally.y);
 if(showdown){
  const ready=distance>=43&&distance<=86&&bodyClear(ally,enemy)&&clearVolley(ally,enemy,g.player,vegetaSupport);
  if(ready){
   ally.stride=0;
   if(enemy.engaged&&ally.cd<=0&&g.activeFighter!=='raditz'){
    ally.attack={time:0,windup:.26,ranged:true};
    ally.cd=ally.surge?1.65:2.3;
   }
   return;
  }
  const spot=flankSpot(enemy,ally,62,g.player,vegetaSupport);
  const travel=spot?moveToFlank(ally,spot,(ally.surge?83:62)*dt):0;
  ally.stride=travel>.01?1:0;
  ally.distance+=travel;
  if(ally.stride)ally.faceAngle=ally.moveAngle;
  return;
 }
 const flankAngle=details.boss&&details!==fighters[1]?Math.atan2(enemy.y+38-ally.y,enemy.x-ally.x):angle;
 ally.stride=distance>48?1:0;
 if(ally.stride){
  const x=ally.x,y=ally.y,speed=ally.surge?83:62;
  g.moveAlly(ally,Math.cos(flankAngle)*speed*dt,Math.sin(flankAngle)*speed*dt);
  const travel=Math.hypot(ally.x-x,ally.y-y);
  if(travel>.01)ally.faceAngle=Math.atan2(ally.y-y,ally.x-x);
  ally.stride=travel>.01?1:0;
  ally.distance+=travel;
 }else if(ally.cd<=0&&enemy.engaged&&g.activeFighter!=='raditz'){
  ally.attack={time:0,windup:.31,ranged:true};
  ally.cd=2.9;
 }
}
// Foot positions are compared in the same top-down projection used by the sprites.
function bodyClear(point,other){
 return !other||Math.abs(point.x-other.x)>=27||Math.abs(point.y-other.y)>=39;
}
function clearVolley(from,enemy,...friends){
 const dx=enemy.x-from.x,dy=enemy.y-from.y;
 return friends.every(friend=>{
  if(!friend)return true;
  if(!bodyClear(from,friend))return false;
  const u=((friend.x-from.x)*dx+(friend.y-from.y)*dy)/(dx*dx+dy*dy);
  return u<=0||u>=1||Math.hypot(friend.x-from.x-u*dx,friend.y-from.y-u*dy)>=15;
 });
}
function flankSpot(enemy,from,radius,...friends){
 let best=null,score=Infinity;
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6;
  const spot={x:enemy.x+Math.cos(angle)*radius,y:enemy.y+Math.sin(angle)*radius};
  if(root.KiNamekSurface.solid(spot.x,spot.y)||!bodyClear(spot,enemy)||!clearVolley(spot,enemy,...friends))continue;
  // Favor side-on positions to keep the boss silhouette and nameplate visible.
  const cost=Math.hypot(spot.x-from.x,spot.y-from.y)+Math.abs(spot.y-enemy.y)*.65;
  if(cost<score){best=spot;score=cost}
 }
 return best;
}
function moveToFlank(fighter,spot,budget){
 const dx=spot.x-fighter.x,dy=spot.y-fighter.y,distance=Math.hypot(dx,dy);
 if(distance<1)return 0;
 const {x,y}=fighter,step=Math.min(budget,distance);
 game().moveAlly(fighter,dx/distance*step,dy/distance*step);
 fighter.moveAngle=Math.atan2(fighter.y-y,fighter.x-x);
 return Math.hypot(fighter.x-x,fighter.y-y);
}
function updateVegeta(enemy,dt){
 const g=game();
 const start=vegetaSupport?null:flankSpot(enemy,{x:finalGate.x-14,y:finalGate.y-14},38,g.player,ally);
 const v=vegetaSupport??={...(start||{x:finalGate.x-14,y:finalGate.y-14}),angle:0,gait:0,cd:.2};
 const dx=enemy.x-v.x,dy=enemy.y-v.y,distance=Math.hypot(dx,dy);
 v.angle=Math.atan2(dy,dx);
 v.walking=false;
 if(v.attack){
  const previous=v.attack.time;
  v.attack.time+=dt;
  if(previous<v.attack.windup&&v.attack.time>=v.attack.windup&&distance<49)
   g.allyStrike(enemy,enemy.max*.033);
  if(v.attack.time>=v.attack.windup+.36)v.attack=null;
  return;
 }
 v.cd-=dt;
 if(distance<30||distance>43||!bodyClear(v,enemy)||!bodyClear(v,g.player)||!bodyClear(v,ally)){
  const spot=flankSpot(enemy,v,38,g.player,ally);
  const walked=spot?moveToFlank(v,spot,75*dt):0;
  v.walking=walked>.02;
  v.gait+=walked*.30;
 }else if(enemy.engaged&&v.cd<=0){
  v.attack={x:dx/distance||1,y:dy/distance||0,time:0,windup:.31};
  v.cd=1.25;
 }
}
function clearReportPosition(){
 const p=game().player;
 if(p.fly)return;
 const actors=root.KiFriezaChapter.finalActors(finalReport,finalFull,drawVegeta,true);
 const clear=point=>actors.every(actor=>bodyClear(point,actor));
 if(clear(p))return;
 // Pick the closest clear shore position within each ring around the report.
 for(const radius of [16,24,36,48,60]){
  let best=null,distance=Infinity;
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8;
   const spot={x:finalReport.x+radius*Math.cos(angle),y:finalReport.y+radius*Math.sin(angle)};
   if(!clear(spot)||root.KiNamekSurface.solid(spot.x,spot.y))continue;
   const step=Math.hypot(spot.x-p.x,spot.y-p.y);
   if(step<distance){best=spot;distance=step}
  }
  if(best){Object.assign(p,best,{vx:0,vy:0,walking:false});return}
 }
}
function defeat(enemy){
 if(stage==='duoFight'&&(enemy.id===jeice.id||enemy.id===burter.id)){
  stage=enemy.id===jeice.id?'duoBurter':'duoJeice';
  if(ally)ally.attack=null;
  game().save();
  return true;
 }
 if(opponent()?.id!==enemy.id)return false;
 if(ally)ally.attack=null;
 if(stage==='friezaFight'){
  stage='friezaAfter';ally=null;
  game().clearCombatEffects();
 }else if(stage==='friezaSecondFight'){
  stage='friezaSecondReport';ally=null;
  game().clearCombatEffects();
 }else if(stage==='friezaThirdFight'){
  stage='friezaThirdReport';ally=null;
  game().clearCombatEffects();
 }else if(stage==='friezaFinalFight'){
  stage='friezaFullPower';ally=null;
  game().clearCombatEffects();
 }else if(stage==='friezaFullFight'){
  stage='friezaFinalReport';ally=null;
  game().removeEnemy(enemy.id,{includeFallen:true});
  game().clearCombatEffects();
  clearReportPosition();
 }else if(stage==='nailGuard'){
  stage='nailFusion';
  game().clearCombatEffects();
 }else if(stage==='swapFight'){
  stage='swapRecovery';
  game().clearCombatEffects();
 }else if(stage==='captainFight'){
  stage='captainReport';
  game().clearCombatEffects();
 }else if(stage==='duoBurter'||stage==='duoJeice'){
  stage='duoReport';
  game().clearCombatEffects();
 }else if(stage==='recoomeFight'){
  stage='recoomeReport';
 }else if(stage==='westernTracker'||stage==='westernCaptain'){
  stage=stage==='westernTracker'?'westernCaptain':'westernReport';
 }else if(stage==='zarbonDuel'){
  transformation={x:enemy.x,y:enemy.y,faceAngle:enemy.faceAngle,time:0};

  game().clearCombatEffects();
  stage='zarbonTransform';
 }else stage=stage==='zarbonBeast'?'zarbonReport':stage==='sentry'?'captain':stage==='captain'?'recover':stage==='guldo'?'regroup':'debrief';
 game().save();
 return true;
}
function landingFor(details){
 if(details===frieza)return friezaGate;
 if(details===second)return secondGate;
 if(details===third)return thirdGate;
 if(finalFights[stage]===details)return finalGate;
 if(details===nailGuard)return nailCove;
 if(details===captainBoss)return captainGate;
 if(details===stolenBody)return captainReport;
 if(details===burter||details===jeice)return duoGate;
 if(details===recoome)return recoomeGate;
 if(trackers.includes(details))return westernBeach;
 return details===beast||details===zarbon?zarbonGate:details===dodoria?duel:details===guldo?basin:camp;
}
function retry(){
 if(!opponent())return false;
 if(stage==='friezaFinalBase'){lastStandEnds();return true}
 const g=game(),p=g.player;
 for(const enemy of [...fighters,guldo,dodoria,zarbon,beast,...trackers,recoome,burter,jeice,captainBoss,stolenBody,nailGuard,frieza,second,third,...Object.values(finalFights)])g.removeEnemy(enemy.id);
 g.clearCombatEffects();
 ally=null;
 transformation=null;
 Object.assign(p,landingFor(opponent()),{hp:p.max,ki:p.mki,hurt:0,inv:1,vx:0,vy:0,fly:false});
 if(brothersAwakened())g.awakenSuperSaiyan();
 g.save();
 return true;
}
function relayScenery(c){
 root.KiNamekVisuals.building(c,'hall',relay.x,relay.y,74);
 const t=performance.now()/1000;
 c.save();
 c.strokeStyle='#273e54';
 c.lineWidth=2;
 c.beginPath();c.moveTo(relay.x+28,relay.y);c.lineTo(relay.x+28,relay.y-46);c.stroke();
 c.fillStyle=Math.sin(t*5)>.1?'#ffdd97':'#b66950';
 c.beginPath();c.arc(relay.x+28,relay.y-46,2.4,0,Math.PI*2);c.fill();
 c.restore();
}
function drawBall(c,t){
 if(!image.naturalWidth)return;
 c.drawImage(image,cache.x-6,cache.y-13+Math.sin(t*3)*1.3,12,12);
}
const basinProps=[['tree',1343,462,27],['rocks',1469,486,22],['shrubs',1427,521,22],['rocks',1359,507,14],['tree',1458,520,25]].map(prop);
const ridgeProps=[['tree',1523,488,24],['rocks',1562,468,30],['shrubs',1553,542,24],['rocks',1615,464,31],['tree',1628,525,27],['rocks',1640,503,19]].map(prop);
const campProps=[['tree',1491,320,27],['rocks',1520,371,21],['shrubs',1552,365,17],['tree',1635,314,29],['rocks',1627,365,22],['shrubs',1562,293,17]].map(prop);
// Footprints of these props, for scenery collision (basin and ridge only while shown).
function scenery(){
 const list=(props,when)=>props.map(([kind,x,y,size])=>({kind,x,y,size,when}));
 return [...list(campProps),...list(basinProps,basinOpen),...list(ridgeProps,ridgeOpen)];
}
function basinActors(){
 return [
  {y:pod.y,storyDraw:c=>root.KiToonBuildings.draw(c,'pod',pod.x,pod.y,34)},
  ...basinProps.map(([kind,x,y,size])=>({
    y,storyDraw:c=>root.KiNamekVisuals.draw(c,kind,x,y,size)
   }))
 ];
}
function ridgeActors(){
 return ridgeProps.map(([kind,x,y,size])=>({
   y,storyDraw:c=>root.KiNamekVisuals.draw(c,kind,x,y,size)
  }));
}
function drawDodoria(c,at,t,talk=false){
 root.KiEncounterSprites.draw(c,{...at,variant:dodoria.variant,talk},at.faceAngle??Math.PI,t);
}
function drawGuldo(c,x,y,t,talk=false){
 root.KiEncounterSprites.draw(c,{variant:guldo.variant,x,y,talk},Math.PI,t);
}
function drawVegeta(c,at,t,walking=false){
 root.KiEncounterSprites.draw(c,{...vegeta,...at,walking:at.walking??walking,gait:at.gait??t*11},at.angle??Math.PI,t);
}
function drawRecoome(c,at,t){
 root.KiEncounterSprites.draw(c,{...recoome,...at},Math.PI,t);
}
function openingShot(c,x,y,t){
 if(t>=.26)return;
 const travel=t/.26,px=x+travel*29;
 c.save();c.globalAlpha=1-travel*.4;
 c.fillStyle='#db92ff';c.beginPath();c.ellipse(px,y,8+travel*4,4,0,0,Math.PI*2);c.fill();
 c.fillStyle='#fff0ff';c.beginPath();c.ellipse(px+3,y,5,2,0,0,Math.PI*2);c.fill();
 c.restore();
}
function actors(from){
 const list=[...homecoming.actors(stage),{y:relay.y,storyDraw:relayScenery},...campProps.map(([kind,x,y,size])=>({y,storyDraw:c=>root.KiNamekVisuals.draw(c,kind,x,y,size)}))];
 if(basinOpen())list.push(...basinActors());
 if(ridgeOpen())list.push(...ridgeActors());
 const pursuing=stage==='ridge'?ridge:stage==='tail'?(runner||ridge):stage==='confront'?dodoria:null;
 if(pursuing)list.push({y:pursuing.y,storyDraw:c=>drawDodoria(c,pursuing,performance.now()/1000)});
 if(stage==='zarbon'||stage==='zarbonTransform'){
  const at=stage==='zarbonTransform'?transformation||zarbon:zarbon;
  list.push({y:at.y,storyDraw:c=>root.KiEncounterSprites.draw(c,{
   ...at,variant:zarbon.variant,transformProgress:stage==='zarbonTransform'?(at.time||0)/root.KiZarbonMotion.clips.transform.duration:null
  },at.faceAngle??Math.PI,performance.now()/1000)});
 }
 if(stage==='intercept')list.push({y:guldoSpot.y,storyDraw:c=>drawGuldo(c,guldoSpot.x,guldoSpot.y,performance.now()/1000)});
 const at=({briefing:{x:from.x-15,y:from.y+10},approach:{x:camp.x+15,y:camp.y},
  complete:{x:hideout.x-26,y:hideout.y+8},regroup:{x:rally.x+24,y:rally.y},reinforcements:{x:rally.x+24,y:rally.y},debrief:{x:debrief.x+24,y:debrief.y},
  zarbonReport:{x:zarbonReport.x+24,y:zarbonReport.y}})[stage]||ally;
 if(at&&game().activeFighter!=='raditz'){
  list.push({y:at.y,storyDraw:c=>{
   if(at===ally&&root.KiStory.drawRaditzCompanion(c,ally))return;
   root.KiCast.draw(c,'raditz',at.x,at.y,{dir:'right'});
  }});
 }
 if(stage==='recoomeNext')list.push({y:recoome.y,storyDraw:c=>drawRecoome(c,recoome,performance.now()/1000)});
 if(stage==='jeiceBurterNext'){
  for(const member of [burter,jeice])list.push({y:member.y,storyDraw:c=>root.KiEncounterSprites.draw(c,member,Math.PI,performance.now()/1000)});
 }
 if(stage==='ginyuCaptainNext'||stage==='captainReport'){
  const member=stage==='captainReport'?{...captainBoss,x:captainReport.x+25,y:captainReport.y-8}:captainBoss;
  list.push({y:member.y,storyDraw:c=>root.KiEncounterSprites.draw(c,member,Math.PI,performance.now()/1000)});
 }
 if(stage==='duoReport')list.push({y:duoReport.y,storyDraw:c=>drawVegeta(c,{x:duoReport.x+20,y:duoReport.y},performance.now()/1000)});
 if(stage==='ginyuNext'||stage==='westernReport'||stage==='recoomeReport'){
  const report=stage==='recoomeReport'?recoomeReport:westernReport;
  const at=stage==='ginyuNext'?vegeta:{x:report.x+28,y:report.y-4};
  list.push({y:at.y,storyDraw:c=>drawVegeta(c,at,performance.now()/1000)});
 }
 if(stage==='bodySwapNext'||stage==='swapFight'||stage==='swapRecovery'){
  const recovery=stage==='swapRecovery',waiting=stage!=='swapFight';
  const spot=recovery?swapEnd:captainReport;
  if(waiting){
   const companion={x:spot.x-23,y:spot.y+8};
   list.push({y:companion.y,storyDraw:c=>root.KiCast.draw(c,'raditz',companion.x,companion.y,{dir:'right'})});
   const other={...stolenBody,x:spot.x+26,y:spot.y-7,grounded:recovery,faceAngle:Math.PI};
   list.push({y:other.y,storyDraw:c=>game().drawBorrowedBody(c,other,performance.now()/1000)});
  }
 }
 if(wishStage()){
  const time=performance.now()/1000;
  const dende={x:wishCache.x+12,y:wishCache.y+3,row:2};
  list.push({y:dende.y,storyDraw:c=>root.KiNamekVillage.drawDende(c,dende,time)});
  if(stage==='porungaNext'){
   root.KiNamekWishes.prepare();
   list.push({y:wishCache.y-6,storyDraw:c=>root.KiNamekWishes.balls(c,wishCache,time)});
  }else{
   if(game().activeFighter!=='raditz')list.push({y:wishCache.y+16,storyDraw:c=>
    root.KiCast.draw(c,'raditz',wishCache.x-10,wishCache.y+16,{dir:'up',t:time})});
   list.push({y:piccoloShore.y-7,storyDraw:c=>
    root.KiCast.draw(c,'piccolo',piccoloShore.x-13,piccoloShore.y-7,{dir:'down',t:time})});
  }
 }
 if(['friezaNext','nailGuard','nailFusion'].includes(stage)){
  list.push({y:nailSite.y,storyDraw:c=>root.KiNailChapter.drawCove(c,nailSite,performance.now()/1000)});
 }
 if(stage==='nailReport'){
  list.push({y:nailReport.y,storyDraw:c=>root.KiNailChapter.drawShoal(c,nailReport,performance.now()/1000,drawVegeta)});
 }
 if(friezaStage()&&stage!=='friezaFight'){
  const spot=stage==='friezaBattleNext'?friezaGate:friezaAfter;
  list.push(...root.KiFriezaChapter.actors(spot,frieza,performance.now()/1000,drawVegeta,false));
 }
 if(stage==='friezaFinalBase'&&vegetaSupport){
  list.push({y:vegetaSupport.y,storyDraw:c=>drawVegeta(c,vegetaSupport,performance.now()/1000)});
 }
 if(finalStage()&&!opponent()){
  const spot=stage==='friezaFinalNext'?finalGate:finalReport;
  list.push(...root.KiFriezaChapter.finalActors(spot,stage==='friezaFinalNext'?third:finalFull,drawVegeta,stage==='friezaFinalReport'));
 }
 if(thirdStage()&&stage!=='friezaThirdFight'){
  const report=stage!=='friezaThirdNext';
  list.push(...root.KiFriezaChapter.actors(report?thirdReport:thirdGate,report?third:second,
   performance.now()/1000,drawVegeta,false,true,game().activeFighter!=='raditz'));
 }
 if(secondStage()&&stage!=='friezaSecondFight'){
  const report=stage!=='friezaSecondNext';
  list.push(...root.KiFriezaChapter.actors(report?secondReport:secondGate,second,performance.now()/1000,drawVegeta,false,report,game().activeFighter!=='raditz'));
 }
 if(stage==='recover')list.push({y:cache.y,storyDraw:c=>drawBall(c,performance.now()/1000)});
 return list;
}
function drawBodyChange(c,member,targetX,targetY,t,muzzle=root.KiEncounterSprites.muzzle(member,t)){
 const x=member.x+(muzzle?.x??-10),y=member.y+(muzzle?.y??-24);
 const length=Math.hypot(targetX-x,targetY-y);
 const progress=Math.min(1,Math.max(0,(t-.42)/.23));
 const fade=Math.max(0,1-Math.max(0,t-.74)*3.1);
 if(fade<=0)return;
 c.save();c.translate(x,y);c.rotate(Math.atan2(targetY-y,targetX-x));
 c.globalAlpha=fade;
 if(!progress){
  const radius=1.8+t*8;
  c.fillStyle='#ae72ef';c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
  c.fillStyle='#fff4b6';c.beginPath();c.arc(0,0,radius*.5,0,Math.PI*2);c.fill();
 }else{
  const reach=length*progress;
  const color=c.createLinearGradient(0,0,reach,0);
  color.addColorStop(0,'#fff3b0');color.addColorStop(.45,'#eeb9ff');color.addColorStop(1,'#9864ee');
  c.fillStyle=color;
  c.beginPath();c.moveTo(0,-1);
  c.bezierCurveTo(reach*.38,-2,reach*.64,-6,reach,-7);
  c.quadraticCurveTo(reach+9,0,reach,7);
  c.bezierCurveTo(reach*.60,6,reach*.35,2,0,1);c.fill();
  c.strokeStyle='#fffbe7';c.lineWidth=1.7;c.lineCap='round';
  c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(reach*.6,Math.sin(t*43)*3,reach,0);c.stroke();
  for(let i=0;i<5;i++){
   const position=reach*((t*3+i/5)%1);
   const offset=Math.sin(i*3+t*24)*(3+position*.12);
   c.strokeStyle=i%2?'#ffd688':'#c293ff';c.lineWidth=1;
   c.beginPath();c.moveTo(position,offset);c.lineTo(position+3+i,offset*.8);c.stroke();
  }
  if(progress===1){
   c.strokeStyle='#fff3b0';c.lineWidth=1.35;
   c.beginPath();c.ellipse(length,0,6+(t-.65)*13,10+(t-.65)*20,0,0,Math.PI*2);c.stroke();
  }
 }
 c.restore();
}
function paint(c,w,h,background){
 if(homecoming.active(stage)){homecoming.paint(c,w,h,background,scene,stage,drawVegeta);return}
 if(finalStage()){
  root.KiFriezaChapter.paintFinal(c,w,h,background,scene,third,finalForm,finalFull,drawVegeta,stage);
  return;
 }
 if(thirdStage()){
  root.KiFriezaChapter.paintThird(c,w,h,background,scene,second,third,drawVegeta,stage==='friezaThirdReport');
  return;
 }
 if(secondStage()){
  root.KiFriezaChapter.paintSecond(c,w,h,background,scene,frieza,second,drawVegeta,stage==='friezaSecondReport');
  return;
 }
 if(scene.shot===friezaGate||scene.shot===friezaAfter){
  root.KiFriezaChapter.paint(c,w,h,background,scene,frieza,drawVegeta,scene.shot===friezaAfter);
  return;
 }
 if([nailCove,nailSite,nailReport].includes(scene.shot)){
  root.KiNailChapter.paint(c,w,h,background,scene,scene.shot===nailReport?'report':scene.shot===nailSite?'fusion':'cove',drawVegeta);
  return;
 }
 if(scene.shot===wishCache||scene.shot===piccoloShore){
  root.KiNamekWishes.paint(c,w,h,background,scene,scene.shot===wishCache,drawVegeta);
  return;
 }
 const {shot,speaker,start,sceneStart}=scene,t=(performance.now()-start)/1000;
 const swapScene=shot===swapEnd||shot===captainReport&&stage==='bodySwapNext';
 const captainScene=!swapScene&&(shot===captainGate||shot===captainReport);
 // When Vegeta walks in after the swap, the camera pulls back to hold all four.
 const pullBack=shot===swapEnd&&scene.line===2?1-Math.exp(-t*2.4):0;
 const k=1.27+(1-Math.exp(-t*3))*.13-pullBack*.25,baseline=h*(w<h?.4:.52);
 const cameraX=shot.x+((shot===duoGate||captainScene)&&w<h?8:swapScene&&w<h?-2:0)+pullBack*10;
 // Ginyu stands taller than the cast, so his scenes sit a little higher in frame.
 const cameraY=shot.y-(captainScene||swapScene?4:0);
 c.save();c.translate(w/2,baseline);c.scale(k,k);c.translate(-cameraX,-cameraY);
 background(c,cameraX-w/(2*k),cameraY-baseline/k,w/k,h/k,false);
 if(shot===camp||shot===cache)relayScenery(c);
 else if(shot===hideout)root.KiNamekVisuals.building(c,'hall',X(1100),Y(431),84);
 else if(shot===basin||shot===rally){
  for(const prop of basinActors())prop.storyDraw(c);
 }else if(shot===ridge||shot===duel||shot===debrief||shot===zarbonGate||shot===zarbonReport){
  for(const prop of ridgeActors())prop.storyDraw(c);
 }else if(![westernShoal,westernBeach,westernReport,recoomeGate,recoomeReport,duoGate,duoReport,captainGate,captainReport,swapEnd].includes(shot)){
  const {x,y}=root.KiNamekElder.house;
  root.KiNamekVisuals.building(c,'sanctuary',x,y,102);
 }
 // Every figure is a cast entry with its own lane, drawn in feet order. The
 // lineups keep bodies apart and stay on a shallow band above the dialog box.
 const cast=[],elapsed=(performance.now()-sceneStart)/1000;
 const add=(id,x,y,draw,body)=>cast.push({id,x,y,body,draw});
 if(swapScene){
  const recovering=shot===swapEnd,restored=recovering&&(scene.line>0||t>=1.15);
  const crossing=recovering&&scene.line===0?Math.min(1,Math.max(0,(t-.24)/.43)):0;
  const crossed=scene.line>0&&recovering?1:crossing;
  const raditz={x:shot.x-42,y:shot.y+6};
  // Goku, still in Ginyu's body, steps out of his own lane into the beam's path in front of Raditz.
  const ginyuBody={...captainBoss,x:shot.x+10-crossed*20,y:shot.y+3+crossed*3,
   walking:crossing>0&&crossing<1,gait:crossing*13,
   groundedProgress:restored?.85:null,talk:speaker==='Goku in Ginyu’s Body'};
  const other={...stolenBody,x:shot.x+40,y:shot.y+4,faceAngle:Math.PI,
   bodyChange:recovering&&scene.line===0&&!restored,
   attack:recovering&&scene.line===0&&!restored?{x:-1,y:0,time:t,windup:.42,special:{ranged:true}}:null};
  add('raditz',raditz.x,raditz.y,()=>root.KiCast.draw(c,'raditz',raditz.x,raditz.y,{dir:'right',talk:speaker==='Raditz',t}));
  // Once Ginyu is back in his own body he lies across his lane; his box follows the fallen pose.
  add('ginyu-body',ginyuBody.x+(restored?3:0),ginyuBody.y,()=>root.KiEncounterSprites.draw(c,ginyuBody,0,t),restored?'ginyu-down':'ginyu');
  add('goku-body',other.x,other.y,()=>game().drawBorrowedBody(c,other,t),'goku');
  if(scene.line===2&&recovering){
   const approach=Math.max(0,1-t/.75),at={x:shot.x+66+approach*20,y:shot.y+2};
   add('vegeta',at.x,at.y,()=>drawVegeta(c,at,t,approach>0));
  }
  root.KiNamekVisuals.stage(c,cast);
  if(recovering&&scene.line===0&&t<1.15){
   const targetY=ginyuBody.y-23;
   drawBodyChange(c,other,ginyuBody.x,targetY,t,game().borrowedMuzzle(other,t));
   const spark=Math.max(0,1-Math.abs(t-.68)/.13);
   c.save();
   c.globalAlpha=spark*.72;
   c.fillStyle='#ffecb7';
   c.beginPath();c.ellipse(ginyuBody.x,targetY,5+spark*7,9+spark*13,0,0,Math.PI*2);c.fill();
   c.restore();
  }
  c.restore();
  root.KiNamekVisuals.lens(c,w,h);
  return;
 }
 const duoScene=shot===duoGate||shot===duoReport||captainScene;
 const alliance=shot===westernShoal||shot===westernReport||shot===recoomeReport;
 const intercept=shot===basin||shot===ridge||shot===duel||shot===zarbonGate;
 // [Goku x, Goku y, Raditz x, Raditz y] relative to the shot
 const lineup=shot===recoomeGate||shot===duoGate?[-42,6,-16,8]:shot===westernBeach?[-36,6,-10,7]:
  alliance||intercept||duoScene?[-30,6,-4,7]:shot===hideout?[-26,7,0,6]:[-24,7,20,6];
 const goku={x:shot.x+lineup[0],y:shot.y+lineup[1]},raditz={x:shot.x+lineup[2],y:shot.y+lineup[3]};
 add('goku',goku.x,goku.y,()=>root.KiCast.draw(c,'goku',goku.x,goku.y,{dir:'right',talk:speaker==='Goku',t}));
 add('raditz',raditz.x,raditz.y,()=>root.KiCast.draw(c,'raditz',raditz.x,raditz.y,
  {dir:alliance||intercept||duoScene||shot===recoomeGate||shot===westernBeach?'right':'left',talk:speaker==='Raditz',t}));
 if(alliance){
  const at={x:shot.x+26+Math.max(0,1-elapsed/.7)*14,y:shot.y+2};
  add('vegeta',at.x,at.y,()=>drawVegeta(c,at,elapsed,elapsed<.7));
 }
 if(shot===hideout)add('bulma',shot.x+28,shot.y+2,()=>root.KiCast.draw(c,'bulma',shot.x+28,shot.y+2,{dir:'left',talk:speaker==='Bulma',t}));
 if(shot===basin)add('guldo',shot.x+40,shot.y-2,()=>drawGuldo(c,shot.x+40,shot.y-2,t,speaker==='Guldo'));
 if(shot===ridge||shot===duel)add('dodoria',shot.x+38,shot.y-2,()=>drawDodoria(c,{x:shot.x+38,y:shot.y-2},t,speaker==='Dodoria'));
 if(shot===zarbonGate)add('zarbon',shot.x+32,shot.y-2,()=>root.KiEncounterSprites.draw(c,{variant:zarbon.variant,x:shot.x+32,y:shot.y-2,talk:speaker==='Zarbon'},Math.PI,t));
 if(shot===westernBeach){
  const x=shot.x+28+Math.max(0,1-t)*12;
  add('scout',x,shot.y-1,()=>root.KiLibrarySprites.drawEnemy(c,{...trackers[0],x,y:shot.y-1,walking:t<1,gait:t*10},'left',t));
 }
 let shotFx=null;
 if(shot===recoomeGate){
  const firing=speaker==='Vegeta';
  const attack=firing&&t<.84?{time:t,windup:.36,ranged:true,x:1,y:0}:null;
  add('vegeta',shot.x+10,shot.y-1,()=>drawVegeta(c,{x:shot.x+10,y:shot.y-1,angle:0,attack},t));
  add('recoome',shot.x+44,shot.y,()=>drawRecoome(c,{x:shot.x+44,y:shot.y,talk:speaker==='Recoome',hurt:firing&&t>.60&&t<.68?.68-t:0},t));
  if(firing&&t>=.36)shotFx=()=>openingShot(c,shot.x+19,shot.y-13,t-.36);
 }
 if(shot===duoGate){
  add('vegeta',shot.x+5,shot.y,()=>drawVegeta(c,{x:shot.x+5,y:shot.y,angle:0},t));
  for(const [member,offset,lane] of [[burter,30,-2],[jeice,54,8]]){
   const approach=Math.max(0,1-elapsed/.85)*12,x=shot.x+offset+approach,y=shot.y+lane;
   add(member===burter?'burter':'jeice',x,y,()=>root.KiEncounterSprites.draw(c,{...member,x,y,
    walking:approach>0,gait:elapsed*12,talk:approach===0&&speaker===member.name},Math.PI,t));
  }
 }
 let change=false,member=null;
 if(captainScene){
  const incoming=Math.max(0,1-(performance.now()-sceneStart)/850);
  change=shot===captainReport&&speaker==='Captain Ginyu'&&scene.line===2;
  member={...captainBoss,x:shot.x+30+(shot===captainGate?incoming*15:0),y:shot.y+6,
   walking:shot===captainGate&&incoming>0,gait:incoming*14,talk:speaker==='Captain Ginyu'&&!change,
   attack:change?{x:-1,y:.37,time:Math.min(t,.60),windup:.42,special:{beam:true}}:null};
  add('ginyu',member.x,member.y,()=>root.KiEncounterSprites.draw(c,member,Math.PI,t));
 }
 if(shot===duoReport)add('vegeta',shot.x+24,shot.y+1,()=>drawVegeta(c,{x:shot.x+24,y:shot.y+1},t));
 if(shot===cache)cast.push({y:cache.y,draw:()=>drawBall(c,t)});
 root.KiNamekVisuals.stage(c,cast);
 if(change)drawBodyChange(c,member,goku.x,goku.y-25,t);
 if(shotFx)shotFx();
 c.restore();
 root.KiNamekVisuals.lens(c,w,h);
}
const usesGinyuBody=()=>['bodySwapNext','swapFight','swapRecovery'].includes(stage);
root.KiNamekRelay={
 relay,westernShoal,westernOpen:()=>order.indexOf(stage)>=order.indexOf('ginyuNext'),basin,pod,basinOpen,ridge,ridgeOpen,scenery,target,nearby,interact,update,defeat,retry,actors,paint,
 cutscene:()=>scene?.button?.closest('dialog')?.open?'relay':null,
 save:()=>({stage,balls:shipmentRecovered()?[2]:[],...(finalStage()||homecoming.active(stage)?{showdown:1}:{})}),
 load(data){stage=order.includes(data?.stage)?data.stage:'briefing';if(!data?.showdown&&['friezaFinalReport','friezaFinalBeyond'].includes(stage))stage='friezaFullPower';scene=null;ally=null;runner=null;transformation=null;vegetaSupport=null;lastStandTime=0},
 resume(){
  if(opponent()||usesGinyuBody()||wishStage()||nailStage()||friezaStage()||secondStage()||thirdStage()||finalStage())game().selectStoryFighter('goku');
  if(opponent()&&brothersAwakened())game().awakenSuperSaiyan();
  if(stage==='friezaFinalReport')clearReportPosition();
 },
 usesGinyuBody,brothersAwakened,ending:()=>stage==='yardratBound',peace:()=>homecoming.active(stage),
 restored:()=>homecoming.restored(stage),departed:()=>stage==='yardratBound',
 canFly:()=>!opponent()&&stage!=='zarbonTransform',objective:()=>homecoming.objectives[stage]||finalObjectives[stage]||thirdObjectives[stage]||secondObjectives[stage]||friezaObjectives[stage]||nailObjectives[stage]||wishObjectives[stage]||swapObjectives[stage]||captainObjectives[stage]||duoObjectives[stage]||objectives[stage]||ginyuObjectives[stage]||dodoriaObjectives[stage]||zarbonObjectives[stage]||westernObjectives[stage]||recoomeObjectives[stage],
 journal:()=>{
  const pursuingDodoria=Object.hasOwn(dodoriaObjectives,stage);
  const pursuingZarbon=Object.hasOwn(zarbonObjectives,stage);
  const western=Object.hasOwn(westernObjectives,stage);
  const recoomeChapter=Object.hasOwn(recoomeObjectives,stage);
  const duoChapter=Object.hasOwn(duoObjectives,stage);
  const captainChapter=Object.hasOwn(captainObjectives,stage);
  const swapChapter=Object.hasOwn(swapObjectives,stage);
  const chapter=homecoming.active(stage)?homecoming.objectives:finalStage()?finalObjectives:thirdStage()?thirdObjectives:secondStage()?secondObjectives:friezaStage()?friezaObjectives:nailStage()?nailObjectives:wishStage()?wishObjectives:swapChapter?swapObjectives:captainChapter?captainObjectives:duoChapter?duoObjectives:recoomeChapter?recoomeObjectives:western?westernObjectives:pursuingZarbon?zarbonObjectives:pursuingDodoria?dodoriaObjectives:shipmentRecovered()?ginyuObjectives:objectives;
  return {title:homecoming.active(stage)?'The Planet That Lived':finalStage()?'Super Saiyan Brothers':thirdStage()?'Under Fire':secondStage()?'The Emperor Unbound':friezaStage()?'The Emperor Arrives':nailStage()?'The Last Guardian':wishStage()?'The Wishes of Namek':swapChapter?'The Stolen Body':captainChapter?'Captain Ginyu’s Challenge':duoChapter?'Break the Formation':recoomeChapter?'Recoome’s Challenge':western?'An Uneasy Alliance':pursuingZarbon?'Zarbon’s Hunt':pursuingDodoria?'Dodoria’s Pursuit':shipmentRecovered()?'The Ginyu Force Arrives':'The Stolen Shipment',
   steps:Object.entries(chapter).filter(([key])=>
    !['duoBurter','duoJeice'].includes(key)||key===stage).map(([key,label])=>({
    label,state:key===stage&&key!=='yardratBound'?'current':order.indexOf(stage)>=order.indexOf(key)?'done':'pending'
   }))};
 }
};
})(window);
