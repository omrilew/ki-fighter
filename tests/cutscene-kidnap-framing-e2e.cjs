// Kidnap cutscene staging check: during every spoken line the dialogue box must stay inside the viewport and
// cover none of the cast (Goku, Krillin, Roshi, Gohan, Raditz). Same projection as cutscene-finisher-e2e.cjs.
// Run with a static server on 8765: node tests/cutscene-kidnap-framing-e2e.cjs
// Fixed 2026-12-03 (Batch D4): startKidnap passes a camera.keep list so the lift clears every cast body.
// Batch E1: the speaker draws its talk clip (KiCast.clip), the grab and fly beats use the one Raditz-carry
// sprite (no second Gohan) and keep it on screen above the box. KIDNAP_SHOTS=<dir> saves talk/grab/fly shots.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';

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
const shots = process.env.KIDNAP_SHOTS;
const framing = page => page.evaluate(() => {
  const st = KiCutscene.state(), v = KiGame.view, cr = document.querySelector('#kfg canvas').getBoundingClientRect();
  const ux = cr.width / v.w, uy = cr.height / v.h, cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2, p = KiGame.player;
  const kidnapObj = o => o.storyDraw?.name === 'drawKidnap';
  const cast = [{id: 'goku', x: p.x, y: p.y}, ...KiStory.objects().filter(o => (o.actor || kidnapObj(o)) && Math.hypot(o.x - p.x, o.y - p.y) < 200)
    .map(o => ({id: kidnapObj(o) ? 'raditz' : 'npc', x: o.x, y: o.y - (o.lift || 0)}))];
  const rects = cast.map(o => { const h = KiCast.height(o.id) || 40, w = h * .22;
    return {id: o.id, l: cx + (o.x - w - st.cam.x) * ux, r: cx + (o.x + w - st.cam.x) * ux, t: cy + (o.y - h - st.cam.y) * uy, b: cy + (o.y - st.cam.y) * uy}; });
  const b = st.box, over = (a, c) => Math.min(a.r, c.r) - Math.max(a.l, c.l) > 2 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 2;
  const M = 8, hr = (document.querySelector('#kfg') || document.body).getBoundingClientRect(), top = Math.max(hr.top, 0) + st.barPx + M, left = Math.max(hr.left, 0) + M, right = Math.min(hr.right, innerWidth) - M, bottom = Math.min(hr.bottom, innerHeight) - M;
  const speaker = {Raditz: 'raditz', Krillin: 'krillin', Gohan: 'gohan'}[st.who];
  return {who: st.who, n: cast.length, box: !!b, phase: KiStory.kidnap, speakerClip: speaker ? KiCast.clip(speaker) : null,
    raditzClip: KiCast.clip('raditz'), roshiClip: KiCast.clip('roshi'), gohanShown: KiStory.objects().some(o => o.actor === 'gohan'),
    lim: [top, left, right, bottom].map(Math.round), clipped: rects.filter(o => o.l < left || o.r > right || o.t < top || o.b > bottom).map(o => o.id + '@' + [o.l, o.t, o.r, o.b].map(Math.round)),
    covered: b ? rects.filter(o => over(o, {l: b.left, r: b.right, t: b.top, b: b.bottom})).map(o => o.id) : [],
    boxOnScreen: !!b && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight};
});

async function run(browser, name, viewport) {
  const page = await browser.newPage({viewport});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', {name: /New Game/i}).first().click();
  await page.waitForFunction(() => window.KiGame?.player && window.KiStory && window.KiCutscene);
  const kame = await page.evaluate(() => KiExplore.sites().find(s => s.id === 'kame-house'));
  await page.evaluate(([x, y]) => Object.assign(KiGame.player, {x, y, vx: 0, vy: 0}), [kame.x - 30, kame.y + 62]);
  await page.waitForFunction(() => KiStory.nearby?.() !== undefined);
  await page.keyboard.press('e');
  const next = page.locator('#kfstory-choices button', {hasText: /^(Next|Continue)$/}).first();
  for (let i = 0; i < 20 && !(await page.evaluate(() => KiCutscene.active())); i++) {
    if (await next.isVisible().catch(() => false)) await next.click(); else await page.waitForTimeout(150);
  }
  await page.waitForFunction(() => KiCutscene.active() && KiCutscene.state().barPx > 20, null, {timeout: 8000});
  const framed = [], beats = {};
  const t0 = Date.now();
  while (await page.evaluate(() => KiCutscene.active()) && Date.now() - t0 < 60000) {
    const s = await page.evaluate(() => KiCutscene.state());
    if (s.line && !s.typing) {
      await settled(page);
      const f = await framing(page);
      if (f.box) framed.push(f);
      if (shots && f.who === 'Raditz' && !beats.talkShot) { beats.talkShot = 1; await page.screenshot({path: `${shots}/${name}-talk.png`}); }
      await page.keyboard.press('Enter');
      await page.waitForFunction(l => KiCutscene.state().line !== l || !KiCutscene.state().active, s.line, {timeout: 8000}).catch(() => {});
    } else {
      if (s.line && s.typing) await page.keyboard.press('Enter');
      const phase = await page.evaluate(() => KiStory.kidnap);
      if ((phase === 'grab' || phase === 'fly') && !beats[phase]) {
        const f = await framing(page);
        if (f.raditzClip?.startsWith('carry') && (phase === 'grab' || f.raditzClip === 'carry-fly')) {
          if (phase === 'fly') await page.waitForTimeout(350);
          beats[phase] = phase === 'fly' ? await framing(page) : f;
          if (shots) await page.screenshot({path: `${shots}/${name}-${phase}.png`});
        }
      }
      await page.waitForTimeout(80);
    }
  }
  assert.ok(framed.length >= 5, `${name}: sampled the spoken kidnap lines, got ${framed.length}`);
  const bad = [];
  for (const f of framed) {
    assert.ok(f.n >= 4, `${name}: cast projected (${f.n}) during ${f.who}'s line`);
    assert.ok(f.boxOnScreen, `${name}: dialogue box inside the viewport during ${f.who}'s line`);
    if (f.clipped.length) bad.push(`${f.who}'s line leaves < 8px margin (lim ${f.lim}): ${f.clipped}`);
    if (f.covered.length) bad.push(`${f.who}'s line covers ${f.covered}`);
  }
  assert.deepEqual(bad, [], `${name}: dialogue box covers or clips the cast`);
  for (const f of framed) {
    if (f.who !== 'Goku') assert.equal(f.speakerClip, 'talk', `${name}: ${f.who} speaks with the talk clip`);
    assert.notEqual(f.roshiClip, 'talk', `${name}: silent Roshi stays idle during ${f.who}'s line`);
  }
  for (const phase of ['grab', 'fly']) {
    const f = beats[phase];
    assert.ok(f, `${name}: sampled the ${phase} beat with the carry sprite`);
    assert.equal(f.raditzClip, phase === 'fly' ? 'carry-fly' : 'carry-hold', `${name}: ${phase} draws Raditz carrying Gohan`);
    assert.ok(!f.gohanShown, `${name}: no second Gohan during ${phase}`);
    const r = f.clipped.filter(c => c.startsWith('raditz'));
    assert.deepEqual(r, [], `${name}: Raditz and Gohan on screen with 8px margins during ${phase}`);
    assert.ok(!f.covered.includes('raditz'), `${name}: carry sprite above the dialogue box during ${phase}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
  try {
    await run(browser, 'desktop', {width: 1280, height: 720});
    await run(browser, 'phone', {width: 390, height: 844});
    console.log('kidnap framing: dialogue box covers none of the cast on desktop and phone');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
