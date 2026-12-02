// Steer across the inside of Bubbles' circuit using the same keyboard as the game.
exports.catchBubbles = async function catchBubbles(page) {
  const keys = ['KeyA', 'KeyD', 'KeyW', 'KeyS'];
  let held = [];
  const deadline = Date.now() + 45000;
  try {
    while (Date.now() < deadline) {
      const next = await page.evaluate(() => {
        if (KiOtherWorld.stage !== 'gravity') return null;
        const b = KiOtherWorld.objectiveTarget();
        const p = KiGame.player;
        const route = KiOtherWorld.save().chasePass
          ? {x:1670,y:290,rx:174,ry:117,speed:-115} : {x:1640,y:276,rx:140,ry:94,speed:94};
        const angle = Math.atan2((b.y-route.y)/route.ry,(b.x-route.x)/route.rx);
        // Find the earliest point on the curved route the slower player
        // can reach. Following the monkey from behind can't close the gap.
        let theta = angle, x = b.x, y = b.y;
        for(let time=0;time<6;time+=.07){
          x=route.x+route.rx*Math.cos(theta);
          y=route.y+route.ry*Math.sin(theta);
          if(Math.hypot(x-p.x,y-p.y)<50*time+6)break;
          const radius=Math.hypot(route.rx*Math.sin(theta),route.ry*Math.cos(theta));
          theta+=.07*route.speed/radius;
        }
        return {x:x-p.x,y:y-p.y};
      });
      if (!next) return;
      const desired = [next.x < -3 ? keys[0] : next.x > 3 ? keys[1] : null,
        next.y < -3 ? keys[2] : next.y > 3 ? keys[3] : null].filter(Boolean);
      for (const key of held) if (!desired.includes(key)) await page.keyboard.up(key);
      for (const key of desired) if (!held.includes(key)) await page.keyboard.down(key);
      held = desired;
      await page.waitForTimeout(55);
    }
    const state=await page.evaluate(()=>({pass:KiOtherWorld.save().chasePass, target:KiOtherWorld.objectiveTarget(), x:KiGame.player.x,y:KiGame.player.y}));
    throw Error('Bubbles chase timed out: '+JSON.stringify(state));
  } finally {
    for (const key of held) await page.keyboard.up(key);
  }
};
