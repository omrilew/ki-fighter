const {chromium} = require('playwright');
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});const page=await b.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>console.log('ERR',e.message));
await page.goto('http://127.0.0.1:8765/');await page.evaluate(()=>localStorage.clear());await page.reload();
await page.getByRole('button',{name:/New Game/i}).first().click();
await page.waitForFunction(()=>window.KiGame?.player&&window.KiCutscene);
const kame = await page.evaluate(() => KiExplore.sites().find(s => s.id === 'kame-house'));
console.log('kame',kame);
await page.evaluate(([x, y]) => Object.assign(KiGame.player, {x, y, vx: 0, vy: 0}), [kame.x - 30, kame.y + 62]);
await page.waitForTimeout(300);await page.keyboard.press('e');
for(let i=0;i<8;i++){const btn=page.locator('#kfstory-choices button',{hasText:/^(Next|Continue)$/}).first();if(await btn.count())await btn.click();else await page.waitForTimeout(150)}
const t0=Date.now();
for(let i=0;i<80;i++){
 const s=await page.evaluate(()=>({k:KiStory.kidnap,c:KiCutscene.state(),pl:[KiGame.player.x|0,KiGame.player.y|0]}));
 console.log(Date.now()-t0,s.k,s.c.phase,s.c.line.slice(0,12),JSON.stringify(s.c.cam&&[s.c.cam.x|0,s.c.cam.y|0]),s.c.zoom.toFixed(2));
 if(s.c.line&&!s.c.typing)await page.locator('#kfcs-box').click().catch(()=>{});
 else if(s.c.line)await page.locator('#kfcs-box').click().catch(()=>{});
 if(!s.c.active)break;
 await page.waitForTimeout(300);
}
await page.screenshot({path:'/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-a1/dbg.png'});
await b.close();})();
