// Every page reads in the home page's mono. Anton stays only as the home
// hero's hidden name mask, and the footer marks match home on every page.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from './helpers/run-build.js';

const read = (...parts) => fs.readFileSync(path.join(REPO_ROOT, ...parts), 'utf8');

test('pages set their type in mono, not Anton or the system sans', () => {
  const station = read('static', 'station.css');
  assert.match(station, /\nbody \{[^}]*font-family:\s*var\(--mono\);/);
  assert.match(station, /\.sign,\s*\.verb,\s*\.contact a,\s*\.prize-line a \{[^}]*font-family:\s*var\(--mono\);/);
  assert.doesNotMatch(station, /font-family:\s*var\(--display\)/);
  const hub = read('concepts', 'hub.css');
  assert.doesNotMatch(hub, /font-family:\s*var\(--(display|body)\)/);
  const tokens = read('site', 'tokens.css');
  assert.match(tokens, /--type-sign:\s*clamp\(1\.75rem, 7\.2vw, 6rem\);/);
  assert.match(read('static', 'hero.css'), /\.hero-word \{[^}]*font-family:\s*var\(--display\);/);
});

test('the footer marks are pink with the pink hover on the ether pages too', () => {
  const ether = read('static', 'ether.css');
  assert.doesNotMatch(ether, /\.socials/);
  const station = read('static', 'station.css');
  assert.match(station, /\.socials a \{[^}]*color:\s*var\(--pink\);/);
  assert.match(station, /\.socials a:hover,\s*\.socials a:focus-visible \{[^}]*background:\s*var\(--pink\);/);
});

test('the desktop sign fits its mono heading inside the row', () => {
  const tokens = read('site', 'tokens.css');
  const station = read('static', 'station.css');
  assert.match(tokens, /--type-sign-desk:\s*calc\(var\(--row-size\) \* 0\.69\);/);
  assert.match(station, /\.sign \{\s*font-size: var\(--type-sign-desk\);\s*\}/);
  assert.match(read('concepts', 'hub.css'), /\.sign \{\s*font-size: var\(--type-sign-desk\);/);
});
