// The Unshared hub. One registry row becomes one label link.
// Published Suno songs are the cover grid and the title list.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { siteConfig } from '../site.config.js';
import { esc } from '../lib/safe-url.js';
import { loadSunoSongs, renderSunoSongs } from '../lib/suno-songs.js';
import { unsharedEntries, unsharedHref } from './entries.js';

const SONGS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'suno', 'songs.json');

/**
 * @param {string} [siteUrl]
 * @param {Record<string, string>} [assets] hashed names; ether.js draws the band
 * @returns {string}
 */
export function renderHubDocument(siteUrl = siteConfig.url, assets = {}) {
  const origin = String(siteUrl || siteConfig.url || 'https://mattdoes.online').replace(/\/$/, '');
  const canonical = `${origin}/unshared/`;
  const rows = unsharedEntries.map((entry) => {
    const href = esc(unsharedHref(entry));
    const label = esc(entry.label);
    return `<li class="verb-row"><a class="verb" href="${href}"><span class="verb-label">${label}</span></a></li>`;
  }).join('\n          ');
  const songs = renderSunoSongs(loadSunoSongs(SONGS));
  const ether = assets && assets['ether.js'] ? `\n    <script src="/${esc(assets['ether.js'])}" defer></script>` : '';
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>unshared does suno</title>
    <meta name="description" content="unshared does suno.">
    <link rel="canonical" href="${esc(canonical)}">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <meta property="og:title" content="unshared does suno">
    <meta property="og:description" content="unshared does suno.">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:type" content="website">
    <link rel="stylesheet" href="./hub.css">
  </head>
  <body data-polarity="ether">
    <a class="skip-link" href="#main">Skip to content</a>
    <main id="main" tabindex="-1">
      <canvas class="ether-band" aria-hidden="true" data-word="unshared"></canvas>
      <h1 class="sign"><a href="/">unshared does suno</a></h1>
      ${songs}
      <nav aria-label="unshared">
        <ol class="verbs">
          ${rows}
        </ol>
      </nav>
    </main>${ether}
  </body>
</html>
`;
}
