// axe-core on the generated pages, WCAG A/AA. color-contrast is disabled
// here because jsdom does not lay out; test/contrast.test.js covers the tokens.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { buildFixtureVault, listDistHtml } from './helpers/run-build.js';

const AXE_SRC = fs.readFileSync(
  path.join(process.cwd(), 'node_modules', 'axe-core', 'axe.min.js'), 'utf8',
);

let distDir;
test.before(() => { ({ distDir } = buildFixtureVault()); });

async function axeScan(html) {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(AXE_SRC);
  return dom.window.axe.run(dom.window.document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
}

function doc(rel) {
  return new JSDOM(fs.readFileSync(path.join(distDir, rel), 'utf8')).window.document;
}

test('every generated page has zero WCAG A/AA axe violations', async (t) => {
  for (const file of listDistHtml(distDir)) {
    const rel = path.relative(distDir, file);
    await t.test(rel, async () => {
      const results = await axeScan(fs.readFileSync(file, 'utf8'));
      const summary = results.violations
        .map((v) => `${v.id} (${v.nodes.length}×): ${v.help}`)
        .join('\n  ');
      assert.equal(results.violations.length, 0, `${rel} has axe violations:\n  ${summary}`);
    });
  }
});

test('every page has a skip link, one focusable main, a favicon, and a description', () => {
  for (const file of listDistHtml(distDir)) {
    const rel = path.relative(distDir, file);
    const d = doc(rel);
    const skip = d.querySelector('a.skip-link');
    assert.equal(skip?.getAttribute('href'), '#main', rel);
    const mains = d.querySelectorAll('main#main');
    assert.equal(mains.length, 1, rel);
    assert.equal(mains[0].getAttribute('tabindex'), '-1', rel);
    assert.equal(d.querySelector('link[rel="icon"]')?.getAttribute('href'), '/favicon.svg', rel);
    assert.ok(d.querySelector('meta[name="description"]')?.getAttribute('content'), rel);
    assert.ok(d.querySelector('link[rel="canonical"]'), rel);
  }
});

test('404 offers recovery navigation and birds1 exposes clean interactive ARIA', () => {
  const notFound = doc('404.html');
  const nav = notFound.querySelector('nav[aria-label="verbs"]');
  assert.ok(nav, '404 must provide recovery nav');
  const hrefs = [...nav.querySelectorAll('a')].map((a) => a.getAttribute('href'));
  assert.deepEqual(hrefs, ['/', '/watching/']);

  const birds = doc('unshared/birds1/index.html');
  const field = birds.querySelector('#field');
  assert.equal(field?.getAttribute('role'), 'application');
  assert.match(field?.getAttribute('aria-label') || '', /arrow keys/i);
  const play = birds.querySelector('#play');
  assert.equal(play?.getAttribute('aria-label'), 'play');
  assert.equal(play?.hasAttribute('aria-pressed'), false, 'dynamic play/stop label must not also toggle aria-pressed');
  assert.equal(birds.querySelector('#volume')?.getAttribute('aria-valuetext'), '35%');
  assert.equal(birds.querySelector('#status')?.getAttribute('aria-live'), 'polite');
});

