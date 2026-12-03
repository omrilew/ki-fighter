'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { select, CORE } = require('../scripts/select-tests.cjs');
const full = require('./browser-matrix.json');

test('cutscene-only change selects a small set including the core tests', () => {
  const r = select(['cutscene-director.js']);
  assert.ok(r.length < full.length && r.length <= 15);
  for (const t of CORE) assert.ok(r.includes(t), t);
});

test('index.html change gives the full list', () => {
  assert.deepStrictEqual(select(['index.html']), full);
});

test('a changed test file includes itself', () => {
  const r = select(['tests/kaioken-e2e.cjs']);
  assert.ok(r.includes('tests/kaioken-e2e.cjs'));
  assert.ok(r.length < full.length);
});

test('docs-only change runs just the core set', () => {
  assert.deepStrictEqual(select(['docs/STORY_INDEX.md']), full.filter(t => CORE.includes(t)));
});

test('matrix entries exist on disk', () => {
  for (const t of full) assert.ok(fs.existsSync(path.join(__dirname, '..', t)), t);
});
