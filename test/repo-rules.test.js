// Rules that used to be prose in AGENTS.md. Each runs on the repo and on a
// broken example, so a rule cannot pass by never matching.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  REPO_ROOT,
  agentTextViolations,
  audioViolations,
  cssFiles,
  dependencyViolations,
  fastTierViolations,
  pseudoHitAreaViolations,
  trackedFiles,
  wranglerViolations,
} from '../lib/repo-rules.js';

const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

test('no runtime dependency beyond sharp and no bundler', () => {
  assert.deepEqual(dependencyViolations(pkg), []);
  assert.equal(dependencyViolations({ dependencies: { sharp: '1', lodash: '4' } }).length, 1);
  assert.equal(dependencyViolations({ devDependencies: { vite: '7' } }).length, 1);
});

test('no stored audio is tracked', () => {
  assert.deepEqual(audioViolations(trackedFiles()), []);
  assert.equal(audioViolations(['concepts/birds1/call.mp3', 'a.js']).length, 1);
});

test('agent instructions live in AGENTS.md; no new guide or rules file', () => {
  assert.deepEqual(agentTextViolations(trackedFiles()), []);
  assert.ok(agentTextViolations(['docs/ARCHITECTURE.md']).length);
  assert.ok(agentTextViolations(['.cursor/rules/site.mdc']).length);
  assert.ok(agentTextViolations(['CLAUDE.md']).length);
});

test('a pseudo-element never grows a hit area', () => {
  const found = cssFiles().flatMap(f => pseudoHitAreaViolations(fs.readFileSync(path.join(REPO_ROOT, f), 'utf8'), f));
  assert.deepEqual(found, []);
  assert.equal(pseudoHitAreaViolations('a.x::before { content: ""; position: absolute; inset: -8px; }', 't.css').length, 1);
  assert.equal(pseudoHitAreaViolations('a::after { position: absolute; top: calc(0px - var(--hit)); }', 't.css').length, 1);
  assert.equal(pseudoHitAreaViolations('.rule::after { position: absolute; left: 0; top: 50%; }', 't.css').length, 0);
});

test('test:fast stays build-free', () => {
  assert.deepEqual(fastTierViolations(pkg.scripts['test:fast']), []);
  assert.ok(fastTierViolations('node --test test/built-pages.test.js').length);
});

test('wrangler runs from the lockfile binary, never npx', () => {
  assert.deepEqual(wranglerViolations(trackedFiles()), []);
});

test('npm run check runs every gate CI runs except the browser tests', () => {
  const check = pkg.scripts.check;
  for (const gate of ['typecheck', 'build:offline', 'lint', 'check:assets', 'check:tokens', 'test:all']) {
    assert.match(check, new RegExp(`npm run ${gate.replace(':', '\\:')}( |$|&)`), gate);
  }
  const yml = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'build.yml'), 'utf8');
  const ciRuns = [...yml.matchAll(/run: npm run ([\w:]+)/g)].map(m => m[1]).filter(s => !['audit', 'test:visual'].includes(s));
  for (const gate of ciRuns) assert.ok(check.includes(`npm run ${gate}`), `npm run check misses ${gate}, which CI runs`);
});

test('test:visual names a missing browser before it runs a spec', () => {
  assert.match(pkg.scripts['test:visual'], /^node scripts\/visual-preflight\.js && playwright test /);
});
