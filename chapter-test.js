/* Standalone checkpoint fixtures for the local chapter picker. */
(function(root){
'use strict';
const clearedEarth={
 story:{stage:'victory'},trainingStory:'converged',otherworld:{stage:'complete',gate:3},
 gohanTraining:{stage:'complete',arcVersion:2},saiyanArrival:{stage:'saiyan-victory',piccoloFell:true}
};
const expedition={briefed:true,complete:true,parts:['pod-scanner','reserve-kit']};
const earth=(x,y)=>({area:'earth',x,y});
// positions are written in the original chart units and scaled with the islands
const namek=(surface,position)=>({
 ...clearedEarth,expeditionPrep:expedition,namekFlight:{stage:'landed',surface:{...surface,coords:root.KiNamekGeo.COORDS},
  position:position&&root.KiNamekGeo.migrate(position)}
});
const entries=[
 ['cedar','Cedar Village',1,{}],
 ['raditz','Raditz Standoff',4,{story:{stage:'confront'},location:earth(2645,270)}],
 ['gohan','Gohan’s Wilderness Training',2,{story:{stage:'victory'},trainingStory:'gohan',gohanTraining:{stage:'forage',arcVersion:2}}],
 ['snake','Snake Way',4,{story:{stage:'victory'},trainingStory:'otherworld',otherworld:{stage:'road',active:true}}],
 ['kai','King Kai’s Training',5,{story:{stage:'victory'},trainingStory:'otherworld',otherworld:{stage:'meet',gate:3,active:true}}],
 ['saiyans','Saiyan Arrival',8,{...clearedEarth,saiyanArrival:{stage:'idle'},location:earth(2500,360)}],
 ['expedition','Namek Expedition',8,{...clearedEarth,location:earth(2500,360)}],
 ['gravity','Gravity Ship',9,{...clearedEarth,expeditionPrep:expedition,namekFlight:{stage:'footwork'}}],
 ['namek','Namek Landing Shore',10,namek({stage:'signal'})],
 ['patrol','Frieza Force Patrol',10,namek({stage:'hideout'},{x:1127,y:448})],
 ['moori','Rescue Dende · Moori’s Village',10,namek({stage:'complete'},{x:1127,y:448})],
 ['elder','Meet the Grand Elder',11,namek({stage:'complete',village:{stage:'complete'}},{x:1127,y:448})],
 ['relay','The Stolen Shipment',11,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'}},{x:1370,y:319})],
 ['guldo','The Ginyu Force Arrives',11,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'complete'}},{x:1127,y:441})],
 ['dodoria','Dodoria’s Pursuit',12,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'reinforcements'}},{x:1392,y:496})],
 ['zarbon','Zarbon’s Hunt',13,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'zarbon'}},{x:1559,y:517})],
 ['western','An Uneasy Alliance',14,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'ginyuNext'}},{x:915,y:615})],
 ['recoome','Recoome’s Challenge',15,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'recoomeNext'}},{x:669,y:562})],
 ['ginyu-duo','Break the Formation',16,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'jeiceBurterNext'}},{x:898,y:612})],
 ['ginyu-captain','Captain Ginyu’s Challenge',17,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'ginyuCaptainNext'}},{x:913,y:625})],
 ['ginyu-body-change','The Stolen Body',17,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'bodySwapNext'}},{x:923,y:623})],
 ['namek-wishes','The Wishes of Namek',17,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'porungaNext'}},{x:950,y:616})],
 ['namek-nail','The Last Guardian',17,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'friezaNext'}},{x:901,y:616})],
 ['namek-frieza','The Emperor Arrives',19,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'friezaBattleNext'}},{x:931,y:617})],
 ['namek-frieza-second','The Emperor Unbound',20,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'friezaSecondNext'}},{x:931,y:617})],
 ['namek-frieza-third','Under Fire',21,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'friezaThirdNext'}},{x:937,y:617})],
 ['namek-super-saiyan-brothers','Super Saiyan Brothers',22,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'friezaFinalNext'}},{x:951,y:628})],
 ['namek-homecoming','The Planet That Lived',23,namek({stage:'complete',village:{stage:'complete'},elder:{stage:'complete'},relay:{stage:'friezaFinalBeyond',showdown:1}},{x:1127,y:441})]
];
root.KiChapterTest={
 list:entries.map(([id,label])=>({id,label})),
 seed(id){
  const entry=entries.find(row=>row[0]===id);
  if(!entry)return null;
  const [,label,level,checkpoint]=entry;
  return {label,save:structuredClone({version:6,step:'meet',stats:{level,str:Math.max(1,level-1),kistat:Math.max(1,level-1),dex:level>3?2:1},...checkpoint})};
 }
};
})(window);
