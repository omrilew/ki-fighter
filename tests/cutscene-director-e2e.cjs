// Shared cutscene director: letterbox, hidden HUD, typewriter, skip, camera return, and the directed Kame House kidnapping.
// Run with a static server on 8765: node tests/cutscene-director-e2e.cjs
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';

async function fresh(browser, viewport) {
  const page = await browser.newPage({viewport});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', {name: /New Game/i}).first().click();
  await page.waitForFunction(() => window.KiGame?.player && window.KiStory && window.KiCutscene);
  return page;
}
const visible = (page, sel) => page.evaluate(s => {
  const e = document.querySelector(s);
  if (!e) return false;
  const st = getComputedStyle(e);
  return st.visibility !== 'hidden' && st.display !== 'none' && e.getBoundingClientRect().height > 0;
}, sel);

(async () => {
  const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
  try {
    // 1. generic scene: letterbox, HUD, typewriter, camera return
    const page = await fresh(browser, {width: 1280, height: 720});
    await page.evaluate(() => {
      window.__order = [];
      const p = KiGame.player;
      window.__scene = KiCutscene.play([
        {camera: {x: p.x + 160, y: p.y - 60, zoom: 1.2, dur: .5}, call: () => __order.push('a')},
        {say: {who: 'Tester', text: 'The quick brown fox jumps over the lazy dog. '.repeat(8)}, call: () => __order.push('b')},
        {say: {who: 'Tester', text: 'Second line.'}},
        {call: () => __order.push('c'), music: {duck: .4}}
      ]).then(() => __order.push('end'));
    });
    await page.waitForFunction(() => KiCutscene.state().phase === 'play' && KiCutscene.state().barPx > 20);
    assert.ok(await visible(page, '.kfcs-bar.t') || await page.evaluate(() => KiCutscene.state().barPx > 20), 'letterbox shows');
    assert.equal(await visible(page, '#kfminimap'), false, 'minimap hidden');
    assert.equal(await visible(page, '.hud-player'), false, 'HUD hidden');
    assert.equal(await visible(page, '.controls'), false, 'touch controls hidden');
    assert.equal(await page.evaluate(() => KiCutscene.active()), true);
    await page.waitForFunction(() => KiCutscene.state().line.startsWith('The quick'));
    const early = await page.evaluate(() => KiCutscene.state());
    assert.ok(early.typing && early.shown.length < early.line.length, 'typewriter reveals gradually');
    await page.locator('#kfcs-box').click();
    const done = await page.evaluate(() => KiCutscene.state());
    assert.equal(done.shown, done.line, 'tap completes the line');
    assert.equal(done.typing, false);
    await page.locator('#kfcs-box').click();
    await page.waitForFunction(() => KiCutscene.state().line === 'Second line.');
    await page.keyboard.press('Enter');         // complete
    await page.keyboard.press('Enter');         // advance
    await page.waitForFunction(() => __order.includes('end'), null, {timeout: 8000});
    assert.deepEqual(await page.evaluate(() => __order), ['a', 'b', 'c', 'end']);
    // camera is back on the player, UI restored, no leftover transform
    const after = await page.evaluate(() => ({
      active: KiCutscene.active(), cam: KiCutscene.camera(KiGame.player.x, KiGame.player.y),
      tf: document.querySelector('#kfc').style.transform, mode: KiGame.isPlaying()
    }));
    assert.equal(after.active, false);
    assert.equal(after.cam, null, 'gameplay camera owns the view again');
    assert.equal(after.tf, '');
    assert.equal(after.mode, true, 'gameplay resumes');
    assert.equal(await visible(page, '.hud-player'), true, 'HUD restored');

    // 2. skip runs call beats in order
    await page.evaluate(() => {
      window.__order = [];
      KiCutscene.play([
        {say: {who: 'A', text: 'One'}, call: () => __order.push(1)},
        {camera: {x: KiGame.player.x + 99, y: KiGame.player.y, dur: 3, wait: true}, call: () => __order.push(2)},
        {wait: 5, call: () => __order.push(3)},
        {call: () => __order.push(4)}
      ]).then(() => __order.push('end'));
    });
    await page.waitForFunction(() => KiCutscene.state().line === 'One');
    assert.ok(await visible(page, '#kfcs-skip'), 'skip button is visible');
    assert.match(await page.locator('#kfcs-skip').textContent(), /Skip/);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => __order.includes('end'), null, {timeout: 5000});
    assert.deepEqual(await page.evaluate(() => __order), [1, 2, 3, 4, 'end']);
    assert.equal(await page.evaluate(() => KiCutscene.camera(1, 1)), null);
    assert.deepEqual(page.errors, []);
    await page.close();

    // 3. the Kame House kidnapping: watched and skipped end in the same story state
    async function kidnap(viewport, mode) {
      const pg = await fresh(browser, viewport);
      const kame = await pg.evaluate(() => KiExplore.sites().find(s => s.id === 'kame-house'));
      await pg.evaluate(([x, y]) => Object.assign(KiGame.player, {x, y, vx: 0, vy: 0}), [kame.x - 30, kame.y + 62]);
      await pg.waitForTimeout(300);
      await pg.keyboard.press('e');
      for (let i = 0; i < 12 && !(await pg.evaluate(() => KiCutscene.active())); i++) {
        const btn = pg.locator('#kfstory-choices button', {hasText: /^(Next|Continue)$/}).first();
        if (await btn.count()) await btn.click(); else await pg.waitForTimeout(150);
      }
      await pg.waitForFunction(() => KiCutscene.active(), null, {timeout: 6000});
      await pg.waitForFunction(() => KiCutscene.state().barPx > 20);
      if (mode === 'watch') {
        let seenBox = false;
        for (let i = 0; i < 80 && await pg.evaluate(() => KiCutscene.active()); i++) {
          if (await visible(pg, '#kfcs-box')) {
            seenBox = true;
            await pg.locator('#kfcs-box').click({timeout: 1500}).catch(() => {});
          } else await pg.waitForTimeout(120);
        }
        assert.ok(seenBox, 'dialogue box appeared');
      } else {
        await pg.waitForFunction(() => KiCutscene.state().line, null, {timeout: 8000});
        await pg.keyboard.press('Escape');
      }
      await pg.waitForFunction(() => !KiCutscene.active(), null, {timeout: 15000});
      const out = await pg.evaluate(() => ({save: JSON.stringify({...KiStory.save(), seen: KiStory.save().seen.sort()}), stage: KiStory.stage,
        kidnap: KiStory.kidnap, playing: KiGame.isPlaying(), cam: KiCutscene.camera(KiGame.player.x, KiGame.player.y)}));
      assert.equal(out.stage, 'investigate');
      assert.equal(out.kidnap, null);
      assert.equal(out.playing, true);
      assert.equal(out.cam, null);
      assert.deepEqual(pg.errors, []);
      await pg.close();
      return out;
    }
    const watched = await kidnap({width: 1280, height: 720}, 'watch');
    const skipped = await kidnap({width: 1280, height: 720}, 'skip');
    assert.equal(skipped.save, watched.save, 'skipping leaves the same story state as watching');
    const phone = await kidnap({width: 390, height: 844}, 'watch');
    assert.equal(phone.stage, 'investigate');
    console.log('Cutscene director: letterbox, HUD hiding, typewriter, skip, camera return and the directed kidnapping pass.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
