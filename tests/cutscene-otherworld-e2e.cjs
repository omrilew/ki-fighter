// Directed Other World cutscenes: afterlife arrival, King Kai meeting, graduation, return to Earth.
// No placeholder letter discs, Yemma fully framed, skip == watched, camera returns.
// Run with a static server on 8765: node tests/cutscene-otherworld-e2e.cjs  (TEST_SHOTS=dir saves frames)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const shots = process.env.TEST_SHOTS;
const key = 'ki-fighter-cedar-journey-v1';
const base = {version: 4, step: 'meet', story: {stage: 'victory', raditzAt: [2668, 270]},
  gohanTraining: {arcVersion: 2, stage: 'complete', gathered: [0, 1]}};

async function open(browser, vp, otherworld) {
  const page = await browser.newPage(vp);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
  await page.addInitScript(({key, save}) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save)); },
    {key, save: otherworld ? {...base, otherworld} : base});
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await page.getByRole('button', {name: /Continue/i}).first().click();
  await page.waitForFunction(() => window.KiGame?.player && window.KiCutscene);
  return page;
}
const inKai = {stage: 'meet', audience: true, active: true, entered: true, position: {x: 1562, y: 256}};

// Sample the scene when a line has finished typing, then press Enter, until the director is done.
async function watch(page, tag, onLine) {
  const log = [];
  let n = 0;
  const end = Date.now() + 90000;
  while (Date.now() < end) {
    const s = await page.evaluate(() => KiCutscene.state());
    if (!s.active) break;
    if (s.line && !s.typing) {
      const sample = await page.evaluate(() => {
        const st = KiCutscene.state(), dbg = KiOtherWorld.sceneDebug();
        const cv = document.querySelector('#kfg canvas'), box = document.querySelector('#kfcs-box img');
        return {who: st.who, zoom: st.zoom, cam: st.cam, bars: st.barPx, dbg,
          dialogOpen: !!document.querySelector('#kfstory')?.open,
          badge: !!document.querySelector('#kfg .ks-portrait.badge') && !!document.querySelector('#kfstory')?.open,
          boxImg: box && !box.hidden ? box.getAttribute('src').slice(0, 24) : null,
          canvasH: cv.offsetHeight};
      });
      log.push(sample);
      if (onLine) await onLine(sample, log.length - 1);
      if (shots) await page.screenshot({path: path.join(shots, `${tag}-${String(n++).padStart(2, '0')}-${sample.dbg.scene || 'x'}-${sample.who.replace(/\W/g, '')}.png`)});
      await page.keyboard.press('Enter');
      await page.waitForFunction(l => KiCutscene.state().line !== l || !KiCutscene.state().active, s.line);
    } else await page.waitForTimeout(60);
  }
  assert.equal(await page.evaluate(() => KiCutscene.active()), false, tag + ': director finished');
  return log;
}
async function skipped(page) {
  await page.waitForFunction(() => KiCutscene.state().phase === 'play' && KiCutscene.state().barPx > 5);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !KiCutscene.active(), null, {timeout: 15000});
}
async function restored(page, tag) {
  const lv = page.locator('#kflevelup-continue');
  if (await lv.isVisible().catch(() => false)) await lv.click();   // the +180 XP level-up card
  await page.waitForFunction(() => KiGame.isPlaying(), null, {timeout: 5000}).catch(() => {});
  const r = await page.evaluate(() => ({cam: KiCutscene.state().cam, tf: document.querySelector('#kfg canvas').style.transform,
    playing: KiGame.isPlaying(), scene: KiOtherWorld.cutscene(), dialog: !!document.querySelector('#kfstory')?.open,
    hud: getComputedStyle(document.querySelector('.hud-player')).visibility}));
  assert.equal(r.cam, null, tag + ': camera released');
  assert.equal(r.tf, '', tag + ': no leftover zoom');
  assert.equal(r.playing, true, tag + ': control returned');
  assert.equal(r.scene, null, tag + ': no scene painter left');
  assert.equal(r.dialog, false, tag + ': no story dialog');
  assert.notEqual(r.hud, 'hidden', tag + ': HUD back');
}
function noDiscs(log, tag) {
  assert.ok(log.length > 0, tag + ': lines were shown');
  for (const s of log) {
    assert.equal(s.dbg.discs, 0, tag + ': no placeholder disc flag');
    assert.equal(s.dialogOpen, false, tag + ': story dialog (letter badge) stays closed for ' + s.who);
    assert.equal(s.badge, false, tag + ': no letter badge for ' + s.who);
  }
}
// is the scene-space box inside what the player can actually see (zoom crop + letterbox)?
async function inFrame(page, box) {
  return page.evaluate(box => {
    const st = KiCutscene.state(), d = KiOtherWorld.sceneDebug(), cv = document.querySelector('#kfg canvas');
    const z = st.zoom, ox = d.w / 2 - st.cam.x, oy = d.h / 2 - st.cam.y;
    const barU = st.barPx / cv.offsetHeight * d.h / z;
    const vx0 = d.w / 2 - d.w / (2 * z), vx1 = d.w / 2 + d.w / (2 * z);
    const vy0 = d.h / 2 - d.h / (2 * z) + barU, vy1 = d.h / 2 + d.h / (2 * z) - barU;
    return {x0: box.x0 + ox, x1: box.x1 + ox, y0: box.y0 + oy, y1: box.y1 + oy, vx0, vx1, vy0, vy1,
      ok: box.x0 + ox >= vx0 && box.x1 + ox <= vx1 && box.y0 + oy >= vy0 && box.y1 + oy <= vy1};
  }, box);
}
const strip = s => ({...s, position: undefined});

async function run(browser, name, vp) {
  // ---- 1. afterlife arrival, watched
  let page = await open(browser, vp);
  await page.evaluate(() => { Object.assign(KiGame.player, KiOtherWorld.portal()); KiOtherWorld.beginAfterlife(); });
  const cams = [];
  const yemma = [];
  let log = await watch(page, name + '-afterlife', async sample => {
    cams.push(JSON.stringify(sample.cam));
    if (sample.who === 'Kami') assert.equal(sample.boxImg, null, 'Kami is a voice only: no portrait');
    if (sample.who === 'Ogre Guide') assert.ok(sample.boxImg?.startsWith('data:image/png'), 'ogre guide has its own drawn portrait');
    if (sample.who === 'Ogre Guide') assert.ok(sample.dbg.ogre, 'ogre guide is staged on screen');
    if (sample.dbg.yemma) yemma.push(await inFrame(page, sample.dbg.yemma));
  });
  noDiscs(log, name + ' afterlife');
  assert.deepEqual(log.map(s => s.who), ['Krillin', 'Piccolo', 'Krillin', 'Kami', 'King Yemma', 'Ogre Guide', 'Raditz', 'Goku', 'Raditz'], 'same nine lines');
  assert.ok(new Set(cams).size >= 6, name + ': the camera moves between speakers');
  assert.ok(log.some(s => s.zoom > 1.2), name + ': push-in on speakers');
  assert.equal(yemma.length, 2, 'Yemma is on screen for two lines');
  for (const y of yemma) assert.ok(y.ok, name + ': Yemma fully in frame ' + JSON.stringify(y));
  await restored(page, name + ' afterlife');
  const watchedSave = strip(await page.evaluate(() => KiOtherWorld.save()));
  assert.equal(watchedSave.active, true);
  assert.equal(watchedSave.audience, true);
  assert.equal(await page.evaluate(() => KiOtherWorld.region()), 'Snake Way');
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- 2. afterlife arrival, skipped: same state
  page = await open(browser, vp);
  await page.evaluate(() => { Object.assign(KiGame.player, KiOtherWorld.portal()); KiOtherWorld.beginAfterlife(); });
  await skipped(page);
  await restored(page, name + ' afterlife skip');
  assert.deepEqual(strip(await page.evaluate(() => KiOtherWorld.save())), watchedSave, name + ': skip and watched give the same save');
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- 3-5. scenes in the live world
  const cases = [
    ['meet', inKai, () => KiOtherWorld.interact(), ['Goku', 'King Kai'],
      () => ({stage: KiOtherWorld.stage, save: KiOtherWorld.save().chasePass})],
    ['graduation', {...inKai, stage: 'graduation'}, () => KiOtherWorld.interact(), ['Goku', 'Raditz', 'Goku'],
      () => ({stage: KiOtherWorld.stage, rewarded: KiOtherWorld.trainingComplete(), xp: KiGame.player.xp, level: KiGame.player.level})],
    ['return', {...inKai, stage: 'complete', rewarded: true}, () => { window.__ret = 0; KiOtherWorld.returnScene(() => { window.__ret++; }); },
      ['Master Roshi', 'Raditz', 'Goku', 'Krillin', 'Piccolo'], () => ({ret: window.__ret})]
  ];
  for (const [id, save, start, who, probe] of cases) {
    const tag = `${name} ${id}`;
    page = await open(browser, vp, save);
    await page.waitForFunction(() => KiOtherWorld.active && KiGame.isPlaying());
    await page.evaluate(start);
    const zooms = [], seen = [];
    log = await watch(page, `${name}-${id}`, s => { zooms.push(s.zoom); seen.push(JSON.stringify(s.cam)); });
    noDiscs(log, tag);
    assert.deepEqual(log.map(s => s.who), who, tag + ': same lines');
    assert.ok(Math.max(...zooms) > 1.05, tag + ': camera pushes in');
    assert.ok(new Set(seen).size >= 2, tag + ': camera moves');
    await restored(page, tag);
    const end = await page.evaluate(probe);
    const endSave = strip(await page.evaluate(() => KiOtherWorld.save()));
    assert.deepEqual(page.errors, []);
    await page.close();

    page = await open(browser, vp, save);
    await page.waitForFunction(() => KiOtherWorld.active && KiGame.isPlaying());
    await page.evaluate(start);
    await skipped(page);
    await restored(page, tag + ' skip');
    assert.deepEqual(await page.evaluate(probe), end, tag + ': skip and watched give the same outcome');
    assert.deepEqual(strip(await page.evaluate(() => KiOtherWorld.save())), endSave, tag + ': same save');
    assert.deepEqual(page.errors, []);
    await page.close();
  }
  console.log(name + ' ok');
}

(async () => {
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
  try {
    await run(browser, 'desktop', {viewport: {width: 1280, height: 720}});
    await run(browser, 'iphone13', devices['iPhone 13']);
    console.log('cutscene-otherworld-e2e ok');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
