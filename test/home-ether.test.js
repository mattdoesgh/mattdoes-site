// The home ether: the verb menu is the prompt inside the hero, and the
// spell line exists only once the script runs.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { renderHome } from '../site/render.js';
import { REPO_ROOT } from './helpers/run-build.js';

const assets = { 'station.css': 'station.abc12345.css', 'station.js': 'station.abc12345.js', 'hero.css': 'hero.abc12345.css', 'hero.js': 'hero.abc12345.js', 'ether.css': 'ether.abc12345.css', 'ether.js': 'ether.abc12345.js' };

function home() {
  return new JSDOM(renderHome({ siteUrl: 'https://mattdoes.online', assets, watches: [], tracks: [] })).window.document;
}

test('the verb menu is the prompt inside the hero', () => {
  const doc = home();
  const nav = doc.querySelector('[data-hero] .hero-pin > nav.hero-prompt[aria-label="verbs"]');
  assert.ok(nav);
  assert.equal(nav.querySelector('a.verb')?.getAttribute('href'), '/watching/');
  assert.equal(nav.querySelector('.home-suno-sign a')?.getAttribute('href'), '/unshared/');
  assert.equal(doc.querySelector('[data-hero] .hero-log')?.getAttribute('aria-hidden'), 'true');
  assert.equal(doc.querySelector('input'), null, 'the spell field exists only once hero.js runs');
  assert.equal(doc.querySelector('.spell-out'), null);
});

test('hero.js and ether.js keep everything in the page and summon at random', () => {
  for (const file of ['hero.js', 'ether.js']) {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'static', file), 'utf8');
    assert.doesNotMatch(src, /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|innerHTML/, file);
    assert.match(src, /crypto\.getRandomValues/, file);
  }
});

test('the water line fraction matches the token', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.js'), 'utf8');
  const tokens = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tokens.css'), 'utf8');
  const line = Number(tokens.match(/--hero-line:\s*([\d.]+)%/)[1]) / 100;
  assert.match(src, new RegExp(`var LINE = ${line};`));
});

test('the spell line reads as a terminal line on a phone', () => {
  const html = renderHome({ siteUrl: 'https://mattdoes.online', assets, watches: [], tracks: [] }).replace(/<script[^>]*><\/script>/g, '');
  const { window } = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const noop = () => {};
  window.HTMLCanvasElement.prototype.getContext = () => ({
    setTransform: noop, clearRect: noop, translate: noop, scale: noop, save: noop, restore: noop,
    beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, fillText: noop,
    measureText: () => ({ width: 7, actualBoundingBoxAscent: 5 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  });
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.requestAnimationFrame = () => 1;
  window.eval(fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.js'), 'utf8'));
  const input = window.document.querySelector('.spell input');
  assert.ok(input);
  assert.equal(input.getAttribute('autocorrect'), 'off');
  assert.equal(input.getAttribute('autocapitalize'), 'off');
  assert.equal(input.getAttribute('autocomplete'), 'off');
  assert.equal(input.spellcheck, false);
  assert.equal(window.document.querySelector('.spell .spell-sign')?.textContent, '>\u00a0');
  const css = fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.css'), 'utf8');
  assert.doesNotMatch(css, /\.spell:focus-within\s*\{[^}]*outline:\s*var\(--outline-focus\)/);
  const tokens = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tokens.css'), 'utf8');
  const floor = Number(tokens.match(/--type-prompt:\s*clamp\(([\d.]+)rem/)[1]);
  assert.ok(floor >= 1, 'iOS Safari zooms into a field under 16px');
});

function ward() {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.js'), 'utf8');
  const from = src.indexOf('  /* The ward.');
  const to = src.indexOf('  /* The verb links summon, then open. */');
  assert.ok(from > 0 && to > from);
  const atob = (s) => Buffer.from(s, 'base64').toString('binary');
  return new Function('window', src.slice(from, to) + '; return cursed;')({ atob });
}

test('the ward refuses slurs and profanity, tricks included, and spares innocent words', () => {
  const cursed = ward();
  const refused = ["bjFnZzNy","Zi51LmMuaw==","ZnV1dXVjaw==","cyBoIGkgdA==","Y8O6bnQ=","QjFUQ0hFUw==","cjRwaXN0","c2ghdGhlYWQ=","bW90aGVyZnVja2Vycw==","d2gwcmU="].map((s) => Buffer.from(s, 'base64').toString());
  for (const word of refused) assert.equal(cursed(word), true);
  const spared = ['class', 'scunthorpe', 'grape', 'torpedo', 'analysis', 'japan', 'montenegro', 'shoe', 'ashkenazi', 'assess', 'niger', 'shiitake', 'therapist', 'cocktail', 'pakistan', 'raccoon', 'summon', 'take me home'];
  for (const word of spared) assert.equal(cursed(word), false, word);
});

test('the ward sees through invisible characters, lookalike letters and sound-alike spellings', () => {
  const cursed = ward();
  const refused = ["ZnXigItjaw==","ZuKBoHVjaw==","c2hpwq10","ZnXRgWs=","0YF1bnQ=","YuKAjWl0Y2g=","cGh1Y2s=","ZnZjaw=="].map((s) => Buffer.from(s, 'base64').toString());
  for (const word of refused) assert.equal(cursed(word), true, JSON.stringify(word));
  const spared = ['phone', 'graphic', 'phages', 'vacation', 'cove', 'vivid', 'привет'];
  for (const word of spared) assert.equal(cursed(word), false, word);
});

test('a summoning draws only single glyphs, even on a frame stamped before the keypress', () => {
  const html = renderHome({ siteUrl: 'https://mattdoes.online', assets, watches: [], tracks: [] }).replace(/<script[^>]*><\/script>/g, '');
  const { window } = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const drawn = [];
  window.HTMLCanvasElement.prototype.getContext = function () {
    const el = this;
    const noop = () => {};
    return {
      setTransform: noop, clearRect: noop, translate: noop, scale: noop, save: noop, restore: noop,
      beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop,
      measureText: () => ({ width: 7, actualBoundingBoxAscent: 5 }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      fillText(ch) { if (el.classList.contains('hero-water')) drawn.push(ch); },
    };
  };
  window.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ width: 390, height: 844, top: 0, left: 0, bottom: 844, right: 390 });
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  let clock = 1000;
  window.performance.now = () => clock;
  let pending = null;
  window.requestAnimationFrame = (cb) => { pending = cb; return 1; };
  window.eval(fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.js'), 'utf8'));
  const step = (stamp) => { const cb = pending; pending = null; cb(stamp); };
  step(1100);
  const input = window.document.querySelector('.spell input');
  for (const word of ['online', 'second']) {
    clock += 3000;
    input.value = word;
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    step(clock - 300);
    for (let k = 1; k <= 50; k += 1) step(clock + k * 40);
  }
  assert.ok(drawn.length > 1000);
  assert.deepEqual(drawn.filter((ch) => typeof ch !== 'string' || ch.length !== 1), []);
});

test('a touch drag on the hero drops no wells and a bare resize does not relay out', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.js'), 'utf8');
  const move = src.slice(src.indexOf("hero.addEventListener('pointermove'"), src.indexOf("hero.addEventListener('pointerleave'"));
  assert.match(move, /event\.pointerType === 'touch'[\s\S]*?return;\s*\}/);
  const down = src.slice(src.indexOf("hero.addEventListener('pointerdown'"), src.indexOf("hero.addEventListener('pointerup'"));
  assert.match(down, /event\.pointerType === 'touch'\) \{\s*tap = [^;]+;\s*return;/);
  assert.match(src, /hero\.addEventListener\('pointercancel'/);
  const up = src.slice(src.indexOf("hero.addEventListener('pointerup'"));
  assert.match(up, /if \(held > 500\) return;/);
  assert.match(src, /Math\.abs\(rect\.width - W\) < 1 && Math\.abs\(rect\.height - H\) < 1 && d === dpr\) return;/);
  const band = fs.readFileSync(path.join(REPO_ROOT, 'static', 'ether.js'), 'utf8');
  assert.match(band, /if \(Math\.abs\(w - lastWidth\) < 1\) return;/);
});

test('the ascii glyphs cannot be selected, but the spell input can', () => {
  const hero = fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.css'), 'utf8');
  assert.match(hero, /\.hero \{[^}]*user-select:\s*none;[^}]*-webkit-touch-callout:\s*none;[^}]*-webkit-tap-highlight-color:\s*transparent;/);
  assert.match(hero, /\.hero input \{[^}]*user-select:\s*text;/);
  const ether = fs.readFileSync(path.join(REPO_ROOT, 'static', 'ether.css'), 'utf8');
  assert.match(ether, /\.ether-band \{[^}]*user-select:\s*none;/);
});

test('printable keys do not hijack focus, Escape clears/blurs spell input, and SR output hides ASCII noise', () => {
  const html = renderHome({ siteUrl: 'https://mattdoes.online', assets, watches: [], tracks: [] }).replace(/<script[^>]*><\/script>/g, '');
  const { window } = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const noop = () => {};
  window.HTMLCanvasElement.prototype.getContext = () => ({
    setTransform: noop, clearRect: noop, translate: noop, scale: noop, save: noop, restore: noop,
    beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, fillText: noop,
    measureText: () => ({ width: 7, actualBoundingBoxAscent: 5 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  });
  window.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ width: 390, height: 844, top: 0, left: 0, bottom: 844, right: 390 });
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  let clock = 1000;
  window.performance.now = () => clock;
  let pending = null;
  window.requestAnimationFrame = (cb) => { pending = cb; return 1; };
  window.eval(fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.js'), 'utf8'));
  const step = (stamp) => { const cb = pending; pending = null; if (cb) cb(stamp); };
  step(1100);

  const verb = window.document.querySelector('a.verb');
  const input = window.document.querySelector('.spell input');
  verb.focus();
  verb.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  assert.equal(window.document.activeElement, verb, 'single character key must not hijack focus from links');

  input.focus();
  input.value = 'test';
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(input.value, '');
  assert.notEqual(window.document.activeElement, input);

  clock += 3000;
  input.value = 'online';
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  for (let k = 1; k <= 60; k += 1) step(clock + k * 40);
  const out = window.document.querySelector('.spell-out');
  const spoken = [...out.childNodes]
    .filter((n) => n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true')
    .map((n) => n.textContent)
    .join('');
  assert.ok(spoken.length > 0, 'spell output has spoken text');
  assert.doesNotMatch(spoken, /[✗✓~{}<-]/, `SR text must not include decorative ASCII noise: ${spoken}`);
});
