// Shared frame-capture helpers for the cutscene frame test (AGENTS.md §11).
// Scenes are driven by a data table; this module owns the generic parts: screenshots, the
// "canvas is not blank" check, page error collection, and the two advance mechanisms.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const artifactRoot = process.env.TEST_ARTIFACT_DIR || 'test-artifacts';
const outDir = path.join(artifactRoot, 'cutscenes');
const KEY = 'ki-fighter-cedar-journey-v1';
const VIEWPORTS = {
  desktop: {viewport: {width: 1280, height: 720}},
  phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1}
};

async function newPage(browser, vp, init) {
  const page = await browser.newPage(vp);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) page.errors.push('console: ' + m.text()); });
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort());
  if (init) await page.addInitScript(init.fn, init.arg);
  return page;
}

// Pixel variance of the whole rendered viewport, measured in the page from the screenshot itself.
async function frameStats(page, buf) {
  return page.evaluate(async b64 => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data, lum = [], colors = new Set();
    for (let i = 0; i < d.length; i += 4) { lum.push(.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]); colors.add((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4); }
    const m = lum.reduce((a, b) => a + b, 0) / lum.length;
    return {std: Math.sqrt(lum.reduce((a, b) => a + (b - m) ** 2, 0) / lum.length), colors: colors.size};
  }, buf.toString('base64'));
}

class Frames {
  constructor(page) { this.page = page; this.list = []; }
  async grab(label) {
    const buf = await this.page.screenshot();
    const s = await frameStats(this.page, buf);
    this.list.push({label, buf, ...s});
  }
  // keep start, middle, end; assert none is blank; write PNGs
  async save(id, vpName) {
    assert.ok(this.list.length >= 2, `${id}/${vpName}: captured ${this.list.length} frames, need at least start and end`);
    const l = this.list, picks = [l[0], l[Math.floor((l.length - 1) / 2)], l[l.length - 1]];
    fs.mkdirSync(outDir, {recursive: true});
    const files = [];
    picks.forEach((f, i) => {
      const last = i === 2;   // the end frame may be a fade or a plain landscape after the scene
      assert.ok(f.std > (last ? 3 : 6) && f.colors > (last ? 5 : 10), `${id}/${vpName}: frame ${i} (${f.label}) looks blank: std=${f.std.toFixed(1)} colors=${f.colors}`);
      const file = path.join(outDir, `${id}-${vpName}-${i}.png`);
      fs.writeFileSync(file, f.buf);
      files.push(file);
    });
    return files;
  }
}

// Director scenes (KiCutscene): press Enter once each line has finished typing.
async function advanceDirector(page, frames, until, timeoutMs = 90000) {
  const t0 = Date.now();
  let started = false;
  while (Date.now() - t0 < timeoutMs) {
    if (until && await page.evaluate(until)) return;
    const s = await page.evaluate(() => ({
      ...KiCutscene.state(),
      fadeOpacity: Number(document.querySelector('.kfcs-fade')?.style.opacity || 0)
    }));
    if (!s.active) { if (started) return; await page.waitForTimeout(80); continue; }
    // Letterbox bars can settle before the opening scene fades in.
    if (!started && s.barPx > 20 && s.fadeOpacity < .25) {
      started = true;
      await frames.grab('start');
    }
    if (s.line && !s.typing) {
      await frames.grab('line');
      await page.keyboard.press('Enter');
      await page.waitForFunction(l => KiCutscene.state().line !== l || !KiCutscene.state().active, s.line, {timeout: 8000}).catch(() => {});
    } else {
      if (s.line && s.typing) await page.keyboard.press('Enter');   // complete the typewriter
      await page.waitForTimeout(80);
    }
  }
  throw new Error('director scene did not finish within ' + timeoutMs + 'ms');
}

// Story-dialog scenes (#kfstory with Next / Continue buttons), used by the Namek chapters.
async function advanceStory(page, frames, until, timeoutMs = 60000) {
  const t0 = Date.now(), btn = page.locator('#kfstory-choices button');
  let n = 0;
  while (Date.now() - t0 < timeoutMs) {
    if (until && await page.evaluate(until)) return;
    if (await btn.count() && await btn.first().isVisible().catch(() => false)) {
      await page.waitForTimeout(250);
      await frames.grab(n++ ? 'line' : 'start');
      await btn.first().click({timeout: 3000}).catch(() => {});
    } else await page.waitForTimeout(100);
  }
  throw new Error('story scene did not finish within ' + timeoutMs + 'ms');
}

module.exports = {url, artifactRoot, outDir, KEY, VIEWPORTS, newPage, Frames, advanceDirector, advanceStory};
