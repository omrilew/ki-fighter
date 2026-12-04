// Cutscene frame-capture test (AGENTS.md §11): start, middle and end frames of each reachable cutscene at
// desktop 1280x720 and phone 390x844, with generic assertions (frames not blank, no console errors, scene ends).
// Data-driven: add a row to SCENES (or SKIPPED, with a reason). Output: $TEST_ARTIFACT_DIR/cutscenes/<id>-<viewport>-<n>.png
// Run with a static server on 8765: node tests/cutscene-frames-<region>-e2e.cjs
// Env: CUTSCENE_REGION=earth|otherworld|namek (default all), CUTSCENE_ONLY=id,id, CUTSCENE_VIEWPORT=desktop|phone
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const L = require('./frame-capture.cjs');

const ENDED = '!KiCutscene.active()';
const baseSave = {version: 4, step: 'meet', story: {stage: 'victory', raditzAt: [2668, 270]}, gohanTraining: {arcVersion: 2, stage: 'complete', gathered: [0, 1]}};
const inKai = {stage: 'meet', audience: true, active: true, entered: true, position: {x: 1562, y: 256}};
const saiyanSave = stage => ({version: 4, step: 'meet', trainingStory: 'converged', stats: {level: 8, str: 8, points: 0, xp: 0},
  story: {stage: 'victory'}, otherworld: {stage: 'complete', gate: 3}, gohanTraining: {stage: 'complete', arcVersion: 2}, saiyanArrival: {stage, piccoloFell: true}});
const seedSave = (key, save) => { localStorage.setItem(key, JSON.stringify(save)); };

// ---- shared setups: each returns a page sitting at the first frame of the scene ----
const levelUp = async page => { const b = page.locator('#kflevelup-continue'); if (await b.isVisible().catch(() => false)) await b.click(); };
async function continueSave(page, save) {
  await page.goto(L.url, {waitUntil: 'domcontentloaded'});
  await page.getByRole('button', {name: /Continue/i}).first().click();
  await page.waitForFunction(() => window.KiGame?.player && window.KiCutscene);
  await levelUp(page);
}
const withSave = save => ({init: {fn: ({key, save}) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save)); }, arg: {key: L.KEY, save}}});

const earthKidnap = {
  async setup(page) {
    await page.goto(L.url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByRole('button', {name: /New Game/i}).first().click();
    await page.waitForFunction(() => window.KiGame?.player && window.KiStory && window.KiCutscene);
    const kame = await page.evaluate(() => KiExplore.sites().find(s => s.id === 'kame-house'));
    await page.evaluate(([x, y]) => Object.assign(KiGame.player, {x, y, vx: 0, vy: 0}), [kame.x - 30, kame.y + 62]);
    await page.waitForTimeout(300);
    await page.keyboard.press('e');
    for (let i = 0; i < 20 && !(await page.evaluate(() => KiCutscene.active())); i++) {
      const btn = page.locator('#kfstory-choices button', {hasText: /^(Next|Continue)$/}).first();
      if (await btn.count()) await btn.click(); else await page.waitForTimeout(150);
    }
    await page.waitForFunction(() => KiCutscene.active(), null, {timeout: 6000});
  },
  advance: 'director', done: () => KiStory.stage === 'investigate' && !KiCutscene.active() && KiGame.isPlaying()
};
const finisher = {
  ...withSave({version: 4, step: 'meet', stats: {level: 6, points: 0, xp: 0}, story: {stage: 'fight'}}),
  async setup(page) {
    await page.goto(L.url, {waitUntil: 'domcontentloaded'});
    await page.locator('#kfplay').click();
    await page.evaluate(() => Object.assign(KiGame.player, {x: 2650, y: 270}));
    await page.waitForFunction(() => KiGame.enemies().some(e => e.id === 'raditz'));
    await page.evaluate(() => {
      window.__fin = false;
      KiCutscene.on('end', () => { window.__fin = true; });   // the finisher hands off to the afterlife scene
      KiGame.enemies().find(e => e.id === 'raditz').hp = 1;
    });
    await page.waitForFunction(() => KiCutscene.active(), null, {timeout: 8000});
  },
  advance: 'director', handoff: true, until: () => window.__fin === true, done: () => KiStory.stage === 'victory'
};
const otherworld = (otherworldSave, start, doneFn) => ({
  ...withSave(otherworldSave ? {...baseSave, otherworld: otherworldSave} : baseSave),
  async setup(page) {
    await continueSave(page);
    await page.waitForFunction(() => KiOtherWorld.active !== undefined);
    if (otherworldSave) await page.waitForFunction(() => KiOtherWorld.active && KiGame.isPlaying());
    await page.evaluate(start);
    await page.waitForFunction(() => KiCutscene.active(), null, {timeout: 8000});
  },
  advance: 'director', done: doneFn
});
const saiyan = stage => ({
  ...withSave(saiyanSave(stage)),
  async setup(page) {
    await page.goto(L.url, {waitUntil: 'commit'});
    await page.waitForFunction(() => window.KiGame && document.querySelector('#kfplay.tb:not(:disabled)'));
    await page.locator('#kfplay').click();
    await page.waitForFunction(() => window.KiGame?.player && window.KiCutscene);
    await levelUp(page);
    await page.evaluate(() => Object.assign(KiGame.player, {x: 2500, y: 360, vx: 0, vy: 0}));
    await page.waitForFunction(() => KiSaiyanArrival.nearby());
    await page.getByRole('button', {name: 'Interact', exact: true}).click();
    await page.waitForFunction(() => KiCutscene.active() && KiSaiyanArrival.cutscene());
  },
  advance: 'director', done: () => !KiCutscene.active() && KiGame.isPlaying()
});
// Namek chapters: seed through the chapter picker, press Interact and read the story dialogue.
const namek = (chapter, opts = {}) => ({
  async setup(page) {
    await page.goto(L.url, {waitUntil: 'domcontentloaded'});
    await page.locator('#kfchapter-open').click();
    await page.locator('#kfchapter-select').selectOption(chapter);
    await page.getByRole('button', {name: 'Start Test'}).click();
    await page.waitForFunction(() => KiGame.isPlaying());
    await page.waitForTimeout(800);
    await levelUp(page);
    if (opts.teleport) await page.evaluate(opts.teleport);
    await page.waitForFunction(() => document.querySelector('#kfinteract') && !document.querySelector('#kfinteract').hidden, null, {timeout: 8000});
    await page.locator('#kfinteract').click();
    await page.waitForFunction(() => document.querySelector('#kfstory')?.open || KiCutscene.active(), null, {timeout: 8000});
  },
  advance: 'story', until: opts.until || (() => !document.querySelector('#kfstory')?.open && !KiCutscene.active() && !KiNamekFlight.cutscene()),
  done: opts.done || (() => !document.querySelector('#kfstory')?.open && !KiCutscene.active())
});

// Seeded checkpoint: take a chapter-picker fixture, patch the save in the page, Continue, then press Interact.
const seeded = (chapter, patch, teleport, ready, until, done) => ({
  async setup(page) {
    await page.goto(L.url, {waitUntil: 'domcontentloaded'});
    await page.evaluate(([chapter, patch, key]) => {
      const {save} = KiChapterTest.seed(chapter);
      localStorage.setItem(key, JSON.stringify(new Function('save', patch)(save) || save));
    }, [chapter, patch, L.KEY]);
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('#kfplay.tb:not(:disabled)'));
    await page.locator('#kfplay').click();
    await page.waitForFunction(() => KiGame.isPlaying() && window.KiCutscene);
    await levelUp(page);
    await page.waitForFunction(ready, null, {timeout: 8000});
    await page.evaluate(teleport);
    await page.waitForFunction(() => document.querySelector('#kfinteract') && !document.querySelector('#kfinteract').hidden, null, {timeout: 8000});
    await page.locator('#kfinteract').click();
    await page.waitForFunction(() => document.querySelector('#kfstory')?.open || KiCutscene.active(), null, {timeout: 8000});
  },
  advance: 'story', until, done
});

// Namek finale (relay stages after the final-form reveal): seed the brothers chapter at a relay stage.
// Stages with a story beat start on their own; the others need Interact at the stage's target.
const relayStage = (stage, next) => ({
  async setup(page) {
    await page.goto(L.url, {waitUntil: 'domcontentloaded'});
    await page.evaluate(([stage, key]) => {
      const {save} = KiChapterTest.seed('namek-super-saiyan-brothers');
      save.namekFlight.surface.relay = {stage, showdown: 1};
      localStorage.setItem(key, JSON.stringify({...save, tbc: 'namek-homecoming'}));
    }, [stage, L.KEY]);
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('#kfplay.tb:not(:disabled)'));
    await page.locator('#kfplay').click();
    await page.waitForFunction(() => KiGame.isPlaying() || document.querySelector('#kfstory')?.open);
    await levelUp(page);
    await page.waitForTimeout(400);
    if (await page.evaluate(() => document.querySelector('#kfstory')?.open)) return;
    await page.evaluate(() => {
      const goal = KiNamekRelay.target(), p = KiGame.player;
      for (let r = 0; r < 23; r += 3) for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, x = goal.x + r * Math.cos(a), y = goal.y + r * Math.sin(a);
        if (!KiNamekSurface.solid(x, y)) { Object.assign(p, {x, y, vx: 0, vy: 0, fly: false}); return; }
      }
    });
    await page.waitForFunction(() => document.querySelector('#kfinteract') && !document.querySelector('#kfinteract').hidden, null, {timeout: 8000});
    await page.locator('#kfinteract').click();
    await page.waitForFunction(() => document.querySelector('#kfstory')?.open, null, {timeout: 8000});
  },
  advance: 'story', until: new Function(`return KiNamekRelay.save().stage===${JSON.stringify(next)}&&!document.querySelector('#kfstory')?.open`),
  done: new Function(`return KiNamekRelay.save().stage===${JSON.stringify(next)}`)
});

// ---- the table ----
const SCENES = [
  {id: 'kidnap', region: 'earth', ...earthKidnap},
  {id: 'finisher', region: 'earth', ...finisher},
  {id: 'afterlife', region: 'otherworld', ...otherworld(null, () => { Object.assign(KiGame.player, KiOtherWorld.portal()); KiOtherWorld.beginAfterlife(); },
    () => KiOtherWorld.save().active === true && KiGame.isPlaying())},
  {id: 'kingkai-meet', region: 'otherworld', ...otherworld(inKai, () => KiOtherWorld.interact(), () => KiGame.isPlaying() && !KiOtherWorld.cutscene())},
  {id: 'kingkai-grad', region: 'otherworld', ...otherworld({...inKai, stage: 'graduation'}, () => KiOtherWorld.interact(), () => KiGame.isPlaying() && KiOtherWorld.trainingComplete())},
  {id: 'return', region: 'otherworld', ...otherworld({...inKai, stage: 'complete', rewarded: true}, () => { window.__ret = 0; KiOtherWorld.returnScene(() => { window.__ret++; }); },
    () => window.__ret === 1 && KiGame.isPlaying())},
  {id: 'saiyan-beats-ape', region: 'earth', ...saiyan('ape-ready')},
  {id: 'saiyan-beats-nappa', region: 'earth', ...saiyan('report')},
  {id: 'saiyan-beats-spirit', region: 'earth', ...saiyan('ape-finish')},
  {id: 'namek-elder', region: 'namek', ...namek('elder')},
  {id: 'ginyu-body-change', region: 'namek', ...namek('ginyu-body-change')},
  {id: 'namek-wishes', region: 'namek', ...namek('namek-wishes')},
  {id: 'namek-frieza', region: 'namek', ...namek('namek-frieza')},
  {id: 'namek-frieza-second', region: 'namek', ...namek('namek-frieza-second')},
  {id: 'namek-super-saiyan-brothers', region: 'namek', ...namek('namek-super-saiyan-brothers')},
  {id: 'namek-landing', region: 'namek', ...namek('namek')},
  {id: 'namek-village', region: 'namek', ...namek('moori')},
  {id: 'namek-relay', region: 'namek', ...namek('relay')},
  {id: 'ginyu-restore', region: 'namek', ...seeded('namek-wishes', "save.namekFlight.surface.relay={stage:'swapRecovery'};return save", () => Object.assign(KiGame.player, KiNamekRelay.target()),
    () => KiNamekRelay.save().stage === 'swapRecovery', () => KiNamekRelay.save().stage === 'porungaNext' && !document.querySelector('#kfstory')?.open,
    () => KiNamekRelay.save().stage === 'porungaNext')},
  {id: 'gohan-moon', region: 'earth', ...seeded('gohan', "save.gohanTraining={stage:'moon',arcVersion:2,gathered:[0,1]};return save", () => Object.assign(KiGame.player, {x: 2275, y: 352, vx: 0, vy: 0}),
    () => KiGohanTraining.save().stage === 'moon', () => KiGohanTraining.save().stage === 'focus' && !KiGohanTraining.moonScene() && !document.querySelector('#kfstory')?.open,
    () => KiGohanTraining.save().stage === 'focus' && KiGame.isPlaying())},
  {id: 'ship-launch', region: 'namek', ...seeded('expedition', "save.expeditionPrep={briefed:true,complete:true,parts:['pod-scanner','reserve-kit']};return save", () => Object.assign(KiGame.player, {x: 1660, y: 272, vx: 0, vy: 0}),
    () => !!window.KiNamekFlight, () => !!KiNamekFlight.save().stage && !document.querySelector('#kfstory')?.open,
    () => !!KiNamekFlight.save().stage && KiGame.isPlaying())},
  {id: 'ship-arrival', region: 'namek', ...seeded('gravity', "save.namekFlight={stage:'arrival-ready',round:1};return save", () => Object.assign(KiGame.player, {x: 718, y: 510, vx: 0, vy: 0}),
    () => KiNamekFlight.save().stage === 'arrival-ready', () => KiNamekFlight.save().stage === 'landed' && !document.querySelector('#kfstory')?.open,
    () => KiNamekFlight.save().stage === 'landed')},
  {id: 'namek-nail', region: 'namek', ...namek('namek-nail', {teleport: () => Object.assign(KiGame.player, KiNamekRelay.target())})},
  {id: 'namek-awakening', region: 'namek', ...relayStage('friezaFinalFall', 'friezaFinalFight')},
  {id: 'namek-full-power', region: 'namek', ...relayStage('friezaFullPower', 'friezaFullFight')},
  {id: 'namek-last-strike', region: 'namek', ...relayStage('friezaFinalReport', 'friezaFinalBeyond')},
  {id: 'namek-homecoming-report', region: 'namek', ...relayStage('friezaFinalBeyond', 'namekRestore')},
  {id: 'namek-restore', region: 'namek', ...relayStage('namekRestore', 'namekDeparture')},
  {id: 'namek-departure', region: 'namek', ...relayStage('namekDeparture', 'yardratBound')}
];
const SKIPPED = [
  {id: 'road-run', reason: 'no dedicated scene code exists (story-mode.js has no road-run beat); it is the continuous overworld run, not a staged cutscene to frame-capture'}
];

(async () => {
  const region = process.env.CUTSCENE_REGION, only = process.env.CUTSCENE_ONLY?.split(','), vpOnly = process.env.CUTSCENE_VIEWPORT;
  const todo = SCENES.filter(s => (!region || s.region === region) && (!only || only.includes(s.id)));
  const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
  const results = [], failures = [], t0 = Date.now();
  try {
    for (const scene of todo) for (const [vpName, vp] of Object.entries(L.VIEWPORTS)) {
      if (vpOnly && vpOnly !== vpName) continue;
      const tag = `${scene.id}/${vpName}`, t = Date.now();
      let page;
      try {
        page = await L.newPage(browser, vp, scene.init);
        await scene.setup(page);
        const frames = new L.Frames(page);
        await (scene.advance === 'story' ? L.advanceStory : L.advanceDirector)(page, frames, scene.until);
        // end state: director released, control returned, scene's own end condition holds
        if (!scene.handoff) await page.waitForFunction(() => !KiCutscene.active(), null, {timeout: 20000});   // handoff scenes flow straight into the next scene
        await levelUp(page);
        await page.waitForTimeout(400);
        await frames.grab('end');
        assert.equal(await page.evaluate(scene.done), true, `${tag}: scene did not reach its end state`);
        assert.deepEqual(page.errors, [], `${tag}: page errors`);
        const files = await frames.save(scene.id, vpName);
        results.push({tag, ms: Date.now() - t, frames: frames.list.length, files});
        console.log(`ok   ${tag} (${frames.list.length} frames, ${((Date.now() - t) / 1000).toFixed(1)}s)`);
      } catch (e) {
        failures.push({tag, error: e.message});
        console.log(`FAIL ${tag}: ${e.message.split('\n')[0]}`);
        try { if (page) { require('node:fs').mkdirSync(L.outDir, {recursive: true}); await page.screenshot({path: `${L.outDir}/${scene.id}-${vpName}-FAILED.png`}); } } catch {}
      } finally { await page?.close().catch(() => {}); }
    }
  } finally { await browser.close(); }
  console.log(`\nCovered ${new Set(results.map(r => r.tag.split('/')[0])).size} scenes, ${results.length} captures in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${L.outDir}`);
  console.log('Skipped (not hidden):');
  for (const s of SKIPPED) console.log(`  - ${s.id}: ${s.reason}`);
  if (failures.length) { console.error('\nFailures:\n' + failures.map(f => `  ${f.tag}: ${f.error}`).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
