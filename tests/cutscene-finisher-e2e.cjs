// Directed Raditz finisher: letterbox, hidden HUD, camera push, watched vs skipped give the same story state, camera returns.
// Run with a static server: TEST_URL=http://127.0.0.1:8765/ node tests/cutscene-finisher-e2e.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-cutscene-finisher';
fs.mkdirSync(out, {recursive: true});

async function run(browser, name, profile, mode) {
  const page = await browser.newPage(profile);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
  await page.addInitScript(() => {
    const key = 'ki-fighter-cedar-journey-v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({version: 4, step: 'meet', stats: {level: 6, points: 0, xp: 0}, story: {stage: 'fight'}}));
  });
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await page.locator('#kfplay').click();
  await page.evaluate(() => Object.assign(KiGame.player, {x: 2650, y: 270}));
  await page.waitForFunction(() => KiGame.enemies().some(e => e.id === 'raditz'));
  await page.evaluate(() => {
    window.__log = [];
    KiCutscene.on('sfx', n => __log.push(n));
    // The finisher hands off to the directed afterlife chapter, so "the scene ended" is the finisher's own end event.
    window.__fin = null;
    KiCutscene.on('end', () => { if (!window.__fin) window.__fin = {save: JSON.stringify({...KiStory.save(), seen: KiStory.save().seen.sort()}), stage: KiStory.stage,
      cam: KiCutscene.camera(KiGame.player.x, KiGame.player.y), sfx: __log.slice()}; });
    KiGame.enemies().find(e => e.id === 'raditz').hp = 1;
  });
  await page.waitForFunction(() => KiCutscene.active(), null, {timeout: 8000});
  await page.waitForFunction(() => KiCutscene.state().barPx > 20, null, {timeout: 4000});
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#kfg .ui')).visibility), 'hidden', 'HUD hidden during the scene');
  let frame = 0, sawBox = false, maxZoom = 1;
  const shots = [];
  const t0 = Date.now();
  if (mode === 'skip') {
    await page.waitForFunction(() => KiCutscene.state().line, null, {timeout: 8000});
    await page.keyboard.press('Escape');
  }
  while (!(await page.evaluate(() => !!window.__fin)) && Date.now() - t0 < 30000) {
    const st = await page.evaluate(() => KiCutscene.state());
    maxZoom = Math.max(maxZoom, st.zoom);
    if (mode === 'watch') {
      const f = path.join(out, `${name}-seq-${String(frame++).padStart(3, '0')}.png`);
      await page.screenshot({path: f});
      shots.push({f, ms: Date.now() - t0, zoom: st.zoom, phase: st.phase, line: st.line, sfx: await page.evaluate(() => __log.length)});
      if (st.line) {sawBox = true; if (!st.typing) await page.locator('#kfcs-box').click({timeout: 1000}).catch(() => {})}
    } else await page.waitForTimeout(100);
  }
  if (mode === 'watch') {
    assert.ok(sawBox, 'dialogue lines appeared');
    assert.ok(maxZoom > 1.4, 'camera pushed in for the beam, zoom ' + maxZoom);
    fs.writeFileSync(path.join(out, `${name}-shots.json`), JSON.stringify(shots));
  }
  const res = await page.evaluate(() => window.__fin);
  assert.ok(res, 'scene ended');
  assert.equal(res.stage, 'victory');
  assert.equal(res.cam, null, 'camera back on the player');
  if (mode === 'watch') for (const n of ['charge', 'beam', 'hit']) assert.ok(res.sfx.includes(n), n + ' sfx played');
  await page.waitForFunction(() => KiOtherWorld.cutscene() === 'farewell', null, {timeout: 15000});
  assert.deepEqual(errors, []);
  await page.close();
  return res;
}

(async () => {
  const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
  try {
    for (const [name, profile] of [['desktop', {viewport: {width: 1100, height: 750}}], ['mobile', devices['iPhone 13']]]) {
      const watched = await run(browser, name, profile, 'watch');
      const skipped = await run(browser, name, profile, 'skip');
      assert.equal(skipped.save, watched.save, name + ': skipping leaves the same story state as watching');
      console.log(name + ' directed Raditz finisher: letterbox, camera push, skip parity and camera return passed');
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1});
