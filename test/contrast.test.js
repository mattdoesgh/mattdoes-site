// Token contrast for the station palette. Pink on black and black on pink
// both clear WCAG AA. White on pink does not, so flipped pages use black type.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { wcagContrast } from 'culori';
import { loadTokens, violationsInCss } from '../lib/design-tokens.js';

const css = fs.readFileSync(path.join(process.cwd(), 'static', 'station.css'), 'utf8');
const tokens = fs.readFileSync(path.join(process.cwd(), 'site', 'tokens.css'), 'utf8');

function block(source, selector) {
  const re = new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`);
  const match = source.match(re);
  assert.ok(match, selector);
  return match[1];
}

function props(body) {
  const map = new Map();
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) {
    map.set(match[1], match[2].trim());
  }
  return map;
}

function resolve(primary, fallback, name) {
  let value = primary.get(name) ?? fallback.get(name);
  for (let i = 0; i < 6; i += 1) {
    const match = value && value.match(/^var\((--[\w-]+)\)$/);
    if (!match) return value;
    value = primary.get(match[1]) ?? fallback.get(match[1]);
  }
  return value;
}

const root = props(block(tokens, ':root'));
const flip = props(block(tokens, 'body[data-polarity="flip"]'));
const ether = props(block(tokens, 'body[data-polarity="ether"]'));

test('field and ink clear AA on both polarities', () => {
  const field = resolve(root, root, '--field');
  const ink = resolve(root, root, '--ink');
  const pink = resolve(root, root, '--pink');
  assert.equal(field.toLowerCase(), '#000000');
  assert.equal(ink.toLowerCase(), '#ffffff');
  assert.equal(pink.toLowerCase(), '#f7c8d8');
  assert.ok(wcagContrast(ink, field) >= 4.5, 'white on black');
  assert.ok(wcagContrast(pink, field) >= 4.5, 'pink on black');
  assert.equal(resolve(flip, root, '--field').toLowerCase(), '#f7c8d8');
  assert.equal(resolve(flip, root, '--ink').toLowerCase(), '#000000');
  assert.ok(wcagContrast(resolve(flip, root, '--ink'), resolve(flip, root, '--field')) >= 4.5, 'black on pink');
  assert.ok(wcagContrast('#ffffff', '#f7c8d8') < 4.5, 'white on pink is below AA');
  assert.ok(wcagContrast(resolve(root, root, '--focus'), field) >= 3);
  assert.ok(wcagContrast(resolve(flip, root, '--focus'), resolve(flip, root, '--field')) >= 3);
});

test('the field has no background grid', () => {
  assert.doesNotMatch(css, /linear-gradient|repeating-linear-gradient|background-image/);
  assert.doesNotMatch(tokens, /linear-gradient|repeating-linear-gradient|background-image/);
  assert.match(css, /background-color:\s*var\(--field\)/);
});

test('the ether polarity is bone on black with a violet ring and AA glyphs', () => {
  const field = resolve(ether, root, '--field');
  assert.equal(field.toLowerCase(), '#000000');
  assert.ok(wcagContrast(resolve(ether, root, '--ink'), field) >= 4.5, 'bone on black');
  assert.ok(wcagContrast(resolve(ether, root, '--focus'), field) >= 3, 'violet ring on black');
  for (const name of ['--mint', '--violet', '--bone', '--dim']) {
    const value = resolve(root, root, name);
    assert.ok(value, name);
    assert.ok(wcagContrast(value, '#000000') >= 4.5, `${name} on black`);
  }
});

function parseRgba(value) {
  const m = value.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
  assert.ok(m, `expected rgba(): ${value}`);
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] == null ? 1 : Number(m[4])];
}

function parseHex(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function compositeOver(fgRgba, bgHex) {
  const [fr, fg, fb, a] = parseRgba(fgRgba);
  const [br, bg, bb] = parseHex(bgHex);
  const mix = (f, b) => Math.round(f * a + b * (1 - a)).toString(16).padStart(2, '0');
  return `#${mix(fr, br)}${mix(fg, bg)}${mix(fb, bb)}`;
}

test('composited --dim over --veil and --rule-control clear WCAG AA / 1.4.11', () => {
  const dim = resolve(root, root, '--dim');
  const veil = resolve(root, root, '--veil');
  for (const glyph of ['--bone', '--mint', '--pink']) {
    const bg = compositeOver(veil, resolve(root, root, glyph));
    assert.ok(wcagContrast(dim, bg) >= 4.5, `--dim over --veil on ${glyph} (${bg})`);
  }
  const controlRule = compositeOver(resolve(root, root, '--rule-control'), '#000000');
  assert.ok(wcagContrast(controlRule, '#000000') >= 3.0, `--rule-control on black (${controlRule})`);
});

test('no focus rule matches its polarity background and concepts resolve polarity focus dynamically', () => {
  const sheets = [
    ['static/station.css', 'dark'],
    ['static/hero.css', 'dark'],
    ['static/ether.css', 'dark'],
    ['concepts/hub.css', 'dark'],
    ['concepts/birds1/birds1.css', 'flip'],
  ];
  for (const [rel, kind] of sheets) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    for (const match of src.matchAll(/([^{}]*:(?:focus-visible|focus)\b[^{}]*)\{([^}]*)\}/g)) {
      const sel = match[1].trim();
      const body = match[2];
      const isFlip = kind === 'flip' || sel.includes('data-polarity="flip"');
      if (isFlip) {
        assert.doesNotMatch(body, /outline(?:-color)?\s*:\s*var\(--pink\)/, `${rel} flip focus ring must not be pink: ${sel}`);
      } else {
        assert.doesNotMatch(body, /outline\s*:\s*var\(--outline-black\)|outline-color\s*:\s*var\(--black\)/, `${rel} dark focus ring must not be black: ${sel}`);
      }
    }
  }
  for (const rel of ['concepts/hub.css', 'concepts/birds1/birds1.css']) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.doesNotMatch(src, /outline:\s*var\(--outline-focus\)/, `${rel} must use var(--line-thick) solid var(--focus) so polarity focus resolves dynamically`);
    assert.match(src, /outline:\s*var\(--line-thick\)\s+solid\s+var\(--focus\)/, rel);
  }
});

test('concept sheets take colors, fonts, and sizes from the tokens', () => {
  const known = loadTokens();
  for (const rel of ['concepts/hub.css', 'concepts/birds1/birds1.css']) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.deepEqual(violationsInCss(src, rel, known), [], rel);
  }
  assert.notDeepEqual(violationsInCss('a { color: #123456; }', 'probe.css', known), [], 'the check still catches a raw color');
});
