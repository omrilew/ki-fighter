#!/usr/bin/env node
'use strict';
// Pick the browser tests a change affects. Usage:
//   git diff --name-only origin/main...HEAD | node scripts/select-tests.cjs   (prints a JSON array)
//   node scripts/select-tests.cjs --all                                        (full list)
// The full list lives in tests/browser-matrix.json (single source of truth).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// Tests that always run on a pull request.
const CORE = [
  'tests/browser.cjs',
  'tests/story-e2e.cjs',
  'tests/menus.cjs',
  'tests/mobile-controls.cjs',
  'tests/cutscene-director-e2e.cjs',
];
// Changing any of these runs the full suite.
const FULL_PATTERNS = [
  /^index\.html$/,
  /^\.github\/workflows\//,
  /^scripts\/select-tests\.cjs$/,
  /^scripts\/run-tests\.cjs$/,
  /^package(-lock)?\.json$/,
  /^tests\/browser-matrix\.json$/,
  /^assets\//, // atlases and the shared asset loader inputs
  /^ui-toon\.css$/,
  /^(animation|cast-toon|overworld|explore|atmosphere)\.js$/, // engine core: renderer, world, characters
];
const MAX_SELECTED = 15;
// Extra tests for a source file when grepping the tests misses a link: { 'file.js': ['tests/x.cjs'] }.
const OVERRIDES = {
  'campaign/dialogue.js': ['tests/story-e2e.cjs'],
};

const matrix = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/browser-matrix.json'), 'utf8'));

function globalsOf(file, root) {
  let src = '';
  try { src = fs.readFileSync(path.join(root, file), 'utf8'); } catch (e) { return []; }
  const out = new Set();
  const re = /(?:\b(?:root|window|globalThis|self|global)\.|\b(?:const|var|let)\s+)((?:Ki|KF)\w+)\s*=[^=]/g;
  let m;
  while ((m = re.exec(src))) out.add(m[1]);
  return [...out];
}

function select(changed, opts = {}) {
  const root = opts.root || ROOT;
  const full = opts.matrix || matrix();
  const files = changed.map(s => s.trim().replace(/\\/g, '/')).filter(Boolean);
  if (opts.all || files.some(f => FULL_PATTERNS.some(p => p.test(f)))) return full;
  const picked = new Set(CORE.filter(t => full.includes(t)));
  const sources = [];
  for (const f of files) {
    if (full.includes(f)) picked.add(f);
    else if (/\.(js|html|css)$/.test(f) && !f.startsWith('tests/')) sources.push(f);
  }
  if (sources.length) {
    const text = {};
    for (const t of full) {
      try { text[t] = fs.readFileSync(path.join(root, t), 'utf8'); } catch (e) { text[t] = ''; }
    }
    for (const f of sources) {
      const needles = [path.posix.basename(f), ...globalsOf(f, root)];
      for (const t of full) if (needles.some(n => text[t].includes(n))) picked.add(t);
      for (const t of OVERRIDES[f] || []) if (full.includes(t)) picked.add(t);
    }
  }
  if (picked.size > MAX_SELECTED) return full;
  return full.filter(t => picked.has(t));
}

module.exports = { select, CORE, FULL_PATTERNS, OVERRIDES };

if (require.main === module) {
  if (process.argv.includes('--all')) {
    process.stdout.write(JSON.stringify(matrix()) + '\n');
  } else {
    const input = fs.readFileSync(0, 'utf8').split('\n');
    process.stdout.write(JSON.stringify(select(input)) + '\n');
  }
}
