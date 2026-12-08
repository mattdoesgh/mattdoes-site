// The home letterboxd row previews the newest watch from the same snapshot.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { renderHome } from '../site/render.js';
import { REPO_ROOT } from './helpers/run-build.js';

const assets = { 'station.css': 'station.abc12345.css', 'station.js': 'station.abc12345.js', 'hero.css': 'hero.abc12345.css', 'hero.js': 'hero.abc12345.js', 'ether.css': 'ether.abc12345.css', 'ether.js': 'ether.abc12345.js' };

function home(watches) {
  return renderHome({
    siteUrl: 'https://mattdoes.online',
    assets,
    watches,
    tracks: [],
    builtAt: '2026-10-20T00:00:00.000Z',
  });
}

test('the home preview shows the latest watch with whole, half, or no stars', () => {
  const html = home([
    {
      title: 'Older',
      watchedDate: '2020-01-01',
      stars: '★',
      rating: 1,
      link: 'https://letterboxd.com/mattdoes/film/older/',
    },
    {
      title: 'Blue Heron',
      watchedDate: '2026-10-01',
      stars: '★★★★½',
      rating: 4.5,
      link: 'https://letterboxd.com/mattdoes/film/blue-heron/',
    },
  ]);
  const doc = new JSDOM(html).window.document;
  const row = [...doc.querySelectorAll('.verb-row')].find((item) => item.querySelector('a.verb')?.getAttribute('href') === '/watching/');
  assert.equal(row.querySelector('a.verb').textContent, 'matt does letterboxd');
  const preview = row.querySelector('.preview');
  assert.equal(preview.querySelector('a')?.textContent, 'Blue Heron');
  assert.equal(preview.querySelector('a')?.getAttribute('href'), 'https://letterboxd.com/mattdoes/film/blue-heron/');
  const stars = preview.querySelector('.stars');
  assert.equal(stars?.childNodes[0]?.nodeValue, '****');
  assert.equal(stars?.querySelector('.star-half')?.textContent, '*');
  assert.equal(stars?.querySelector('.star-half .star-glyph')?.textContent, '*');
  assert.equal(stars?.querySelector('.star-glyph')?.getAttribute('style'), null);
  assert.equal(stars?.textContent, '*****');
  assert.equal(stars?.textContent.includes('½'), false);
  assert.equal(stars?.textContent.includes('★'), false);
  assert.equal(stars?.innerHTML.includes('\u2BE8'), false);
  assert.equal(stars?.getAttribute('style'), null);
  assert.equal(stars?.getAttribute('aria-label'), '4.5 out of 5 stars');
  assert.equal(stars?.getAttribute('role'), 'img');
  assert.equal(html.includes('Older'), false);

  const whole = new JSDOM(home([
    { title: 'Whole', watchedDate: '2026-04-04', stars: '★★★', rating: 3, link: 'https://letterboxd.com/mattdoes/film/whole/' },
  ])).window.document.querySelector('.stars');
  assert.equal(whole?.textContent, '***');
  assert.equal(whole?.querySelector('.star-half'), null);
  assert.equal(whole?.getAttribute('aria-label'), '3 out of 5 stars');

  const unrated = new JSDOM(home([
    { title: 'Unrated', watchedDate: '2026-02-02', stars: '', rating: null, link: 'https://letterboxd.com/mattdoes/film/unrated/' },
  ])).window.document.querySelector('a[href="/watching/"]')?.parentElement?.querySelector('.preview');
  assert.equal(unrated?.textContent?.trim(), 'Unrated');
  assert.equal(unrated?.querySelector('.stars'), null);
});

test('the home movie link has no underline and stars are pink ASCII with a crushed half', () => {
  const css = fs.readFileSync(path.join(REPO_ROOT, 'static', 'station.css'), 'utf8');
  assert.match(css, /\.preview a,\s*\.preview a:hover,\s*\.preview a:focus,\s*\.preview a:focus-visible,\s*\.preview a:active \{\s*text-decoration:\s*none;/);
  assert.match(css, /\.preview a:focus-visible \{\s*outline:\s*var\(--outline-focus\);\s*outline-offset:\s*var\(--outline-offset\);/);
  assert.doesNotMatch(css, /\.preview a[^{]*\{[^}]*padding/);
  const tokens = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tokens.css'), 'utf8');
  assert.match(tokens, /--outline-focus:\s*3px solid var\(--focus\);/);
  assert.match(tokens, /--outline-offset:\s*3px;/);
  assert.match(tokens, /--pink:\s*#f7c8d8;/);
  assert.match(css, /\.stars \{\s*color:\s*var\(--pink\);\s*\}/);
  assert.match(css, /body\[data-polarity="flip"\] \.stars \{\s*color:\s*var\(--black\);\s*\}/);
  assert.doesNotMatch(css, /\.stars[^{]*\{[^}]*-webkit-text-(stroke|fill-color)/);
  assert.doesNotMatch(css, /\.mark\b/);
  const hero = fs.readFileSync(path.join(REPO_ROOT, 'static', 'hero.css'), 'utf8');
  assert.match(hero, /\.hero \.preview \.stars \{\s*color:\s*var\(--pink\);/);
  assert.doesNotMatch(css, /body\[data-polarity="flip"\] \.stars\s*\{[^}]*background/);
  assert.doesNotMatch(css, /\.stars[^{]*\{[^}]*box-shadow/);
  assert.match(css, /\.stars \{\s*font-family:\s*var\(--mono\);[^}]*user-select:\s*none;/);
  assert.match(css, /\.stars \.star-glyph\s*\{[^}]*clip-path:\s*inset\(-0\.2em 50% -0\.2em -0\.2em\);/);
  const after = css.match(/\.stars \.star-half::after \{[^}]*\}/)?.[0] ?? '';
  assert.match(after, /content:\s*"\*";/);
  assert.match(after, /clip-path:\s*polygon\(50% -10%, 100% -10%, 100% 12\.5%, 50% 12\.5%, 50% 25%,/);
  assert.doesNotMatch(after, /animation|color:/);
  const motion = css.match(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.stars \.star-half::after \{[^}]*\}/)?.[0] ?? '';
  assert.match(motion, /animation:\s*star-crush 2\.8s steps\(1, end\) infinite;/);
  assert.match(css, /@keyframes star-crush \{\s*50%,\s*100% \{\s*clip-path:\s*polygon\(50% -10%, 50% -10%, 50% 12\.5%, 100% 12\.5%,/);
  assert.doesNotMatch(css, /mask-image|calc-size/);
  assert.doesNotMatch(css, /\.stars[^{]*\{[^}]*transition/);
  assert.doesNotMatch(css, /\.star-half[^{]*\{[^}]*transition/);
});

test('a hover window under 1024 keeps a pink preview and no row rule', () => {
  const css = fs.readFileSync(path.join(REPO_ROOT, 'static', 'station.css'), 'utf8');
  const start = css.indexOf('@media (hover: hover) and (max-width: 1023px)');
  const query = css.slice(start, css.indexOf('@media', start + 10));
  assert.match(query, /\.verb-row \{[^}]*border-top:\s*var\(--line-none\)/);
  assert.match(query, /\.preview,\s*\.preview a,\s*\.preview \.stars \{[^}]*color:\s*var\(--pink\)/);
});

