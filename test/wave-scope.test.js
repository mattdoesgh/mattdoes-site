// The wave belongs to the films count word. Nothing else on the site rides it.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { buildFixtureVault, listDistHtml, makeTempDir, REPO_ROOT } from './helpers/run-build.js';

const WAVE_WORDS = new Set(['films']);

test('every built page waves only that word', () => {
  const cacheDir = makeTempDir('mattdoes-wave-');
  const fixtures = path.join(REPO_ROOT, 'test', 'fixtures', 'visual');
  fs.copyFileSync(path.join(fixtures, 'letterboxd.json'), path.join(cacheDir, 'letterboxd.json'));
  const { distDir } = buildFixtureVault({ cacheDir });
  const found = [];
  for (const file of listDistHtml(distDir)) {
    const rel = path.relative(distDir, file);
    const html = fs.readFileSync(file, 'utf8');
    const doc = new JSDOM(html).window.document;
    for (const el of doc.querySelectorAll('.wave')) {
      found.push({ rel, text: el.textContent });
      assert.equal(el.getAttribute('aria-hidden'), 'true', rel);
      assert.equal(el.closest('.total-num'), null, rel);
      assert.equal(el.closest('h1, h2, h3, h4, h5, h6'), null, rel);
      assert.equal(el.closest('a'), null, rel);
      assert.ok(WAVE_WORDS.has(el.textContent), `${rel} waved ${el.textContent}`);
    }
    for (const num of doc.querySelectorAll('.total-num')) {
      assert.equal(num.classList.contains('wave'), false, rel);
      assert.equal(num.querySelector('.wave'), null, rel);
    }
    if (rel !== 'watching/index.html') {
      assert.equal(doc.querySelector('.wave'), null, rel);
    }
  }
  assert.deepEqual(
    found.map((row) => `${row.rel}:${row.text}`).sort(),
    ['watching/index.html:films'],
  );
  const render = fs.readFileSync(path.join(REPO_ROOT, 'site', 'render.js'), 'utf8');
  assert.equal(render.match(/class="wave"/g).length, 1);
});
