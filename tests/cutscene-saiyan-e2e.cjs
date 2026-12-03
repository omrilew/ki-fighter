// Saiyan arrival scenes run through the cutscene director: letterbox and hidden HUD during a beat,
// the Great Ape looms at 3–4x Goku, watching and skipping reach the same saved state, and the
// camera hands back to gameplay. Desktop and iPhone 13.
// Run with a static server: TEST_URL=http://127.0.0.1:8765/ node tests/cutscene-saiyan-e2e.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');
// wait until the director's dialogue-safe camera lift has stopped moving (or the line is gone)
async function settled(page) {
  let prev = null;
  for (let i = 0; i < 30; i++) {
    const s = await page.evaluate(() => ({lift: KiCutscene.state().lift, line: KiCutscene.state().line}));
    if (!s.line) return;
    if (prev !== null && Math.abs(s.lift - prev) < .05) return;
    prev = s.lift;
    await page.waitForTimeout(120);
  }
}
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const out = process.env.TEST_ARTIFACT_DIR || '/tmp/ki-cutscene-saiyan';

const visible = (page, sel) => page.evaluate(s => {
  const e = document.querySelector(s);
  if (!e) return false;
  const st = getComputedStyle(e);
  return st.visibility !== 'hidden' && st.display !== 'none' && e.getBoundingClientRect().height > 0;
}, sel);

async function open(browser, profile, stage) {
  const page = await browser.newPage(profile);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.addInitScript(stage => localStorage.setItem('ki-fighter-cedar-journey-v1', JSON.stringify({
    version: 4, step: 'meet', trainingStory: 'converged', stats: {level: 8, str: 8, points: 0, xp: 0},
    story: {stage: 'victory'}, otherworld: {stage: 'complete', gate: 3}, gohanTraining: {stage: 'complete', arcVersion: 2},
    saiyanArrival: {stage, piccoloFell: true}
  })), stage);
  await page.goto(url, {waitUntil: 'commit'});
  await page.waitForFunction(() => window.KiGame && document.querySelector('#kfplay.tb:not(:disabled)'));
  if (profile.hasTouch) await page.locator('#kfplay').tap(); else await page.locator('#kfplay').click();
  await page.waitForFunction(() => window.KiGame?.player && window.KiCutscene);
  const level = page.locator('#kflevelup-continue');
  if (await level.isVisible()) await level.click();
  await page.evaluate(() => Object.assign(KiGame.player, {x: 2500, y: 360, vx: 0, vy: 0}));
  await page.waitForFunction(() => KiSaiyanArrival.nearby());
  await page.getByRole('button', {name: 'Interact', exact: true}).click();
  await page.waitForFunction(() => KiCutscene.active() && KiSaiyanArrival.cutscene());
  return page;
}
// height of the Great Ape as drawn by the staged scene, over Goku's cast height
const apeRatio = page => page.evaluate(() => {
  const ctx = document.createElement('canvas').getContext('2d'), draw = ctx.drawImage.bind(ctx);
  let h = 0;
  ctx.drawImage = (img, ...a) => { if (/great-ape/.test(img.src || '')) h = Math.max(h, a[7]); return draw(img, ...a); };
  for (const o of KiSaiyanArrival.objects()) o.storyDraw?.(ctx);
  return h * (310 - 46) / 320 / KiCast.height('goku');   // visible body rows of the 320 px cell
});
async function finish(page) {
  await page.waitForFunction(() => !KiCutscene.active() && KiGame.isPlaying(), null, {timeout: 30000});
  return page.evaluate(() => ({
    save: KiSaiyanArrival.save(), fighter: KiGame.activeFighter,
    player: {x: Math.round(KiGame.player.x), y: Math.round(KiGame.player.y)},
    cam: KiCutscene.camera(KiGame.player.x, KiGame.player.y), transform: document.querySelector('#kfc').style.transform,
    staging: KiSaiyanArrival.staging(), moment: KiSaiyanArrival.cutscene()
  }));
}
// Every staged body (not the Great Ape, framed to loom past the edges) that is on screen, projected from its feet
// and height, must stay clear of the dialogue box while a line is shown.
const boxCovers = page => page.evaluate(() => {
  const st = KiCutscene.state(), v = KiGame.view, cr = document.querySelector('#kfc').getBoundingClientRect(), b = st.box;
  if (!b || !st.cam) return {who: st.who, box: false, covered: []};
  const ux = cr.width / v.w, uy = cr.height / v.h, cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  const covered = KiSaiyanArrival.objects().filter(o => o.id && o.id !== 'ape').map(o => {
    const y = o.y - (o.lift || 0), w = o.h * .22;
    return {id: o.id, l: cx + (o.x - w - st.cam.x) * ux, r: cx + (o.x + w - st.cam.x) * ux, t: cy + (y - o.h - st.cam.y) * uy, b: cy + (y - st.cam.y) * uy};
  }).filter(o => o.r > 0 && o.l < innerWidth && Math.min(o.r, b.right) - Math.max(o.l, b.left) > 2 && Math.min(o.b, b.bottom) - Math.max(o.t, b.top) > 2)
    .map(o => `${o.id}:${Math.round(o.b - b.top)}px`);
  // painted silhouette of each body (alpha bounds of its own draw), in screen px
  const rects = {};
  for (const o of KiSaiyanArrival.objects()) {
    if (!o.id || o.id === 'ape' || !o.storyDraw) continue;
    const cv = document.createElement('canvas'); cv.width = cv.height = 400;
    const c = cv.getContext('2d'); c.translate(200 - o.x, 300 - o.y); o.storyDraw(c);
    const d = c.getImageData(0, 0, 400, 400).data; let l = 1e9, r = -1, t = 1e9, bt = -1;
    for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) if (d[(y * 400 + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bt = Math.max(bt, y); }
    if (r < 0) continue;
    rects[o.id] = {l: cx + (l - 200 + o.x - st.cam.x) * ux, r: cx + (r - 200 + o.x - st.cam.x) * ux, t: cy + (t - 300 + o.y - st.cam.y) * uy, b: cy + (bt - 300 + o.y - st.cam.y) * uy};
  }
  return {who: st.who, moment: KiSaiyanArrival.cutscene(), box: true, covered, rects, boxTop: b.top, barPx: st.barPx, vw: innerWidth};
});
// a painted body sits fully inside the camera, below the top bar and above the dialogue box
// (its soft ground shadow may graze the box edge by a few px)
const framed = (f, id) => { const r = f.rects[id]; return !!r && r.l >= 0 && r.r <= f.vw && r.t >= f.barPx && r.b <= f.boxTop + 6; };
async function watch(page, shots, framing) {
  let last = '';
  for (let i = 0; i < 400 && await page.evaluate(() => KiCutscene.active()); i++) {
    const m = await page.evaluate(() => KiSaiyanArrival.cutscene());
    if (shots[m]) { await page.waitForTimeout(shots[m][1]); await page.screenshot({path: shots[m][0]}); delete shots[m]; }
    const s = await page.evaluate(() => KiCutscene.state());
    if (s.line && s.phase === 'play') {
      if (framing && !s.typing && s.line !== last) {
        last = s.line;
        await settled(page);                              // let the dialogue-safe camera lift settle
        framing.push(await boxCovers(page));
      }
      await page.keyboard.press('Enter');
    }
    await page.waitForTimeout(90);
  }
}

(async () => {
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch();
  try {
    for (const [name, profile] of [['desktop', {viewport: {width: 1280, height: 720}}], ['mobile', devices['iPhone 13']]]) {
      if (process.env.TEST_PROFILE && name !== process.env.TEST_PROFILE) continue;
      const shot = label => path.join(out, `${name}-${label}.png`);

      // 1. Great Ape transformation: letterbox and hidden HUD, the ape looms, hero layer is hidden
      let page = await open(browser, profile, 'ape-ready');
      await page.waitForFunction(() => KiCutscene.state().barPx > 20);
      assert.equal(await visible(page, '.hud-player'), false, 'HUD hidden during a beat');
      assert.equal(await visible(page, '.controls'), false, 'controls hidden during a beat');
      assert.equal(await page.evaluate(() => KiSaiyanArrival.staging()), true, 'scene owns the cast');
      await page.waitForFunction(() => KiCutscene.state().line);
      await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
      await page.waitForFunction(() => KiSaiyanArrival.cutscene() === 'vegeta-ape-rise');
      await page.waitForTimeout(2300);
      assert.ok(await page.evaluate(() => KiCutscene.state().barPx > 20), 'letterbox stays during the transformation');
      const ratio = await apeRatio(page);
      assert.ok(ratio >= 2.8 && ratio <= 4.2, 'Great Ape is 3-4x Goku, got ' + ratio.toFixed(2));
      await page.screenshot({path: shot('great-ape')});
      await page.keyboard.press('Escape');
      const ape = await finish(page);
      assert.equal(ape.save.stage, 'ape');
      assert.equal(ape.cam, null, 'camera returns to the gameplay follow');
      assert.equal(ape.transform, '');
      assert.equal(ape.staging, false);
      assert.equal(await visible(page, '.hud-player'), true, 'HUD restored');
      assert.deepEqual(page.errors, []);
      await page.close();

      // 2. Nappa's fate and the Spirit Bomb: watched vs skipped reach the same state
      for (const [stage, shots] of [
        ['report', {'nappa-blast': [shot('nappa-blast'), 950]}],
        ['ape-finish', {'spirit-handoff': [shot('spirit-bomb'), 2400], 'spirit-impact': [shot('spirit-impact'), 1300]}]
      ]) {
        const results = {};
        for (const mode of ['watch', 'skip']) {
          page = await open(browser, profile, stage);
          await page.waitForFunction(() => KiCutscene.state().barPx > 20);
          if (mode === 'watch') {
            if (stage === 'report') {
              await page.waitForFunction(() => KiCutscene.state().line);
              await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
              await page.waitForFunction(() => KiSaiyanArrival.cutscene() === 'nappa-blast');
              await page.waitForTimeout(1600);
              const nappaLeft = await page.evaluate(() => {
                const ids = [], ctx = document.createElement('canvas').getContext('2d'), draw = ctx.drawImage.bind(ctx);
                ctx.drawImage = (img, ...a) => { ids.push(img.src || ''); return draw(img, ...a); };
                for (const o of KiSaiyanArrival.objects()) o.storyDraw?.(ctx);
                return ids.some(s => /nappa-toon/.test(s));
              });
              assert.equal(nappaLeft, false, 'Vegeta’s blast removes Nappa');
            }
            const framing = [];
            await watch(page, shots, framing);
            assert.ok(framing.length >= 2, `${stage}: sampled the spoken lines (${framing.length})`);
            for (const f of framing) assert.deepEqual(f.covered, [], `${name} ${stage}: dialogue box covers ${f.covered} during ${f.who}'s line (${f.moment})`);
          } else {
            await page.waitForFunction(() => KiCutscene.state().line);
            if (profile.hasTouch) await page.locator('#kfcs-skip').tap(); else await page.keyboard.press('Escape');
          }
          results[mode] = await finish(page);
          assert.equal(results[mode].cam, null, `${stage} ${mode}: camera returns`);
          assert.equal(results[mode].moment, null);
          assert.deepEqual(page.errors, []);
          await page.close();
        }
        assert.deepEqual(results.skip.save, results.watch.save, stage + ': skip and watch save the same state');
        assert.equal(results.skip.fighter, results.watch.fighter);
        assert.deepEqual(results.skip.player, results.watch.player);
        assert.equal(results.watch.save.stage, stage === 'report' ? 'duel' : 'aftermath');
      }

      // 3. Great Ape lines: Goku and Raditz silhouettes stay apart and framed. Vegeta's retreat line: he stays on screen.
      for (const stage of ['ape-ready', 'aftermath']) {
        page = await open(browser, profile, stage);
        const framing = [];
        fs.mkdirSync(out, {recursive: true});
        await watch(page, stage === 'aftermath' ? {'vegeta-retreat': [path.join(out, `d5-vegeta-${name}.png`), 2500]} : {}, framing);
        for (const f of framing) assert.deepEqual(f.covered, [], `${name} ${stage}: dialogue box covers ${f.covered} during ${f.who}'s line (${f.moment})`);
        if (stage === 'ape-ready') {
          assert.ok(framing.length >= 3, `ape lines sampled (${framing.length})`);
          for (const f of framing) {
            for (const id of ['goku', 'raditz']) assert.ok(framed(f, id), `${name} ${f.moment}: ${id} framed above the box ${JSON.stringify(f.rects[id])}`);
            const gap = f.rects.raditz.l - f.rects.goku.r;
            assert.ok(gap >= 12, `${name} ${f.moment}: Goku and Raditz silhouettes ${gap.toFixed(0)} px apart`);
          }
        } else {
          const v = framing.find(f => f.who === 'Vegeta');
          assert.equal(v?.moment, 'vegeta-retreat');
          assert.ok(framed(v, 'vegeta'), `${name}: Vegeta on screen during his retreat line ${JSON.stringify(v.rects.vegeta)}`);
          for (const id of ['goku', 'raditz', 'gohan', 'vegeta']) assert.ok(framed(v, id), `${name}: ${id} fully on screen during Vegeta's line ${JSON.stringify(v.rects[id])}`);
          for (const f of framing) {
            const ids = ['goku', 'raditz', 'gohan', 'vegeta'].filter(id => f.rects[id]).sort((a, b) => f.rects[a].l - f.rects[b].l);
            for (let i = 1; i < ids.length; i++) {
              const gap = f.rects[ids[i]].l - f.rects[ids[i - 1]].r;
              assert.ok(gap >= 0, `${name} ${f.moment}: ${ids[i - 1]} and ${ids[i]} overlap (${gap.toFixed(1)} px)`);
            }
          }
        }
        await finish(page);
        assert.deepEqual(page.errors, []);
        await page.close();
      }
      console.log(name + ' Saiyan cutscenes: letterbox, Great Ape scale, Nappa blast, Spirit Bomb, skip = watch, camera return, ape spacing, Vegeta retreat framing passed');
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
