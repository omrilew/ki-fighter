// Namek finale framing (Batch F, AGENTS.md §11): the Western Shoal showdown beats (final-form reveal,
// awakening, 100% reveal, last strike) and the homecoming beats (report, Porunga's wishes, departure).
// For every story line on desktop 1280x720 and phone 390x844 it reads the painted cast from
// KiNamekVisuals.staging() and checks: every body at least 8 px inside the screen, feet above the
// story box, no overlapping bodies, and the touch controls hidden. One frame per line is saved to
// $TEST_ARTIFACT_DIR/cutscenes-finale/<stage>-<viewport>-<line>.png.
// Run with a static server: TEST_URL=http://127.0.0.1:8765/ node tests/cutscene-namek-finale-e2e.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const L = require('./lib/frame-capture.cjs');

const out = path.join(L.artifactRoot, 'cutscenes-finale');
// [relay stage, next stage, overlaps that the staging intends]
const STAGES = [
  ['friezaFinalNext', 'friezaFinalBase'],
  ['friezaFinalFall', 'friezaFinalFight'],
  ['friezaFullPower', 'friezaFullFight'],
  ['friezaFinalReport', 'friezaFinalBeyond'],
  ['friezaFinalBeyond', 'namekRestore'],
  ['namekRestore', 'namekDeparture'],
  // line 3: Goku and Raditz walk up the ramp into the ship
  ['namekDeparture', 'yardratBound', ['ship/goku', 'ship/raditz']]
];
const only = process.env.FINALE_ONLY?.split(',');

async function open(page, stage) {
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
  const levelUp = page.locator('#kflevelup-continue');
  if (await levelUp.isVisible().catch(() => false)) await levelUp.click();
  await page.waitForTimeout(400);
  if (await page.evaluate(() => document.querySelector('#kfstory')?.open)) return;   // the awakening and 100% beats start on their own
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
}

// The cast of the frame on screen, in CSS px, plus the story box top and visible touch controls.
const measure = page => page.evaluate(() => {
  const view = document.querySelector('#kfg canvas').getBoundingClientRect();
  const boxTop = Math.min(...[...document.querySelectorAll('#kfstory .ks-box,#kfstory .ks-name')]
    .map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => r.top));
  const cast = KiNamekVisuals.staging().map(o => ({id: o.id,
    l: view.left + o.screen.left * view.width, r: view.left + o.screen.right * view.width,
    t: view.top + o.screen.top * view.height, f: view.top + o.screen.feet * view.height}));
  const controls = [...document.querySelectorAll('.stick,[data-a]')].filter(e => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return r.width && r.height && s.visibility !== 'hidden' && s.display !== 'none' && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e;
  }).length;
  return {cast, boxTop, controls, vw: innerWidth, text: document.querySelector('#kfstory-text').innerText};
});

function problems(m, allowed = []) {
  const bad = [];
  for (const o of m.cast) {
    if (o.l < 8 || o.r > m.vw - 8) bad.push(`${o.id} within 8 px of the side`);
    if (o.t < 8) bad.push(`${o.id} within 8 px of the top`);
    if (o.f > m.boxTop && o.id !== 'ship') bad.push(`${o.id} feet under the story box`);
  }
  for (let i = 0; i < m.cast.length; i++) for (let j = i + 1; j < m.cast.length; j++) {
    const a = m.cast[i], b = m.cast[j], pair = a.id + '/' + b.id;
    if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.f, b.f) - Math.max(a.t, b.t) > 1 && !allowed.includes(pair)) bad.push(pair + ' overlap');
  }
  if (m.controls) bad.push(m.controls + ' touch controls visible');
  return bad;
}

(async () => {
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch({args: ['--no-sandbox']});
  const failures = [];
  try {
    for (const [stage, next, allowed] of STAGES.filter(([s]) => !only || only.includes(s))) for (const [vpName, vp] of Object.entries(L.VIEWPORTS)) {
      const page = await L.newPage(browser, vp);
      const tag = `${stage}/${vpName}`;
      try {
        await open(page, stage);
        let lines = 0, knockedBackX;
        for (;;) {
          const button = page.locator('#kfstory-choices button').first();
          await button.waitFor({state: 'visible', timeout: 8000});
          if (stage === 'friezaFinalReport' && lines === 1) {
            await page.waitForFunction(() => KiCast.clip('goku') === 'release' && KiCast.clip('raditz') === 'release',
              null, {timeout: 6000});
            await page.screenshot({path: path.join(out, `${stage}-${vpName}-counter.png`)});
          }
          await page.waitForFunction(() => !document.querySelector('#kfstory-choices button')?.disabled, null, {timeout: 9000});   // held beats re-enable Next when their action settles
          await page.waitForTimeout(250);
          await page.screenshot({path: path.join(out, `${stage}-${vpName}-${lines}.png`)});
          const m = await measure(page);
          assert.ok(m.cast.length >= 2, `${tag} line ${lines}: cast recorded`);
          const adult = m.cast.find(o => o.id === (stage === 'namekDeparture' && lines === 4 ? 'bulma' : 'goku'));
          if (stage === 'friezaFinalFall' && lines === 0) {
            knockedBackX = await page.evaluate(() => KiNamekVisuals.staging().find(o => o.id === 'goku').x);
          }
          if (stage === 'friezaFinalFall' && lines === 1) {
            const recoveredX = await page.evaluate(() => KiNamekVisuals.staging().find(o => o.id === 'goku').x);
            assert.ok(recoveredX >= knockedBackX + 8, `${tag}: Goku recovers from the knockback`);
          }
          const wideWish = stage === 'namekRestore' && lines > 0 && lines < 8;
          if (stage === 'namekRestore') {
            assert.equal(m.cast.some(o => o.id === 'guru'), lines >= 3, `${tag} line ${lines}: Guru remains after revival`);
          }
          if (stage === 'friezaFinalBeyond' && vpName === 'desktop' && adult) {
            assert.ok(adult.f - adult.t <= 200, `${tag}: Bulma’s report uses the ceremony’s close scale`);
          }
          if (adult && !wideWish) {
            const wideLaunch = stage === 'namekDeparture' && lines === 4;
            const minimum = vpName === 'desktop' ? (wideLaunch ? 95 : 144) : 78;
            if (adult.f - adult.t < minimum) failures.push(`${tag} line ${lines}: ${adult.id} is shorter than ${minimum}px`);
          }
          for (const p of problems(m, allowed)) failures.push(`${tag} line ${lines} (${m.text.slice(0, 32)}…): ${p}`);
          const last = /Continue/.test(await button.innerText());
          await button.click();
          lines++;
          if (last) break;
        }
        await page.waitForFunction(next => KiNamekRelay.save().stage === next, next, {timeout: 8000});
        assert.deepEqual(page.errors, [], `${tag}: page errors`);
        console.log(`ok   ${tag}: ${lines} lines`);
      } catch (e) {
        failures.push(`${tag}: ${e.message.split('\n')[0]}`);
        await page.screenshot({path: path.join(out, `${stage}-${vpName}-FAILED.png`)}).catch(() => {});
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
  if (failures.length) { console.error('Framing problems:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('Namek finale framing: cast inside the screen, above the story box, no overlaps, controls hidden -> ' + out);
})().catch(e => { console.error(e); process.exit(1); });
