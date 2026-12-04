// Checks on the built pages that share one fixture build:
// - Shipped HTML has no inline handler, no third-party asset without
//   subresource integrity, and no external link that can retarget the opener.
// - Internal links resolve. External URLs are left to the network. Anchors
//   land on an id in the target document.
// - /watching/ is a real page without JavaScript, and a redirect source is
//   never a real page. An empty or missing _redirects file passes.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { buildFixtureVault, listDistHtml, readDist, REPO_ROOT } from './helpers/run-build.js';

let distDir;
test.before(() => { ({ distDir } = buildFixtureVault()); });

test('pages have no inline event handlers or inline scripts', () => {
  const files = listDistHtml(distDir);
  assert.ok(files.length >= 3);
  for (const file of files) {
    const doc = new JSDOM(fs.readFileSync(file, 'utf8')).window.document;
    for (const el of doc.querySelectorAll('*')) {
      for (const attr of el.attributes) {
        assert.equal(/^on/i.test(attr.name), false, `${path.relative(distDir, file)} ${attr.name}`);
      }
    }
    for (const script of doc.querySelectorAll('script')) {
      assert.ok(script.getAttribute('src'), `${path.relative(distDir, file)} has an inline script`);
      assert.equal(script.textContent.trim(), '');
    }
    assert.equal(doc.querySelector('[style]'), null, path.relative(distDir, file));
  }
});

test('external links use rel=noopener and third-party assets carry integrity', () => {
  for (const file of listDistHtml(distDir)) {
    const doc = new JSDOM(fs.readFileSync(file, 'utf8')).window.document;
    for (const anchor of doc.querySelectorAll('a[href]')) {
      const href = anchor.getAttribute('href') || '';
      const rel = anchor.getAttribute('rel') || '';
      if (/^https?:\/\//i.test(href) || anchor.getAttribute('target') === '_blank') {
        assert.match(rel, /\bnoopener\b/, `${path.relative(distDir, file)} ${href}`);
      }
      assert.doesNotMatch(href, /^javascript:/i);
    }
    const assets = [
      ...doc.querySelectorAll('script[src]'),
      ...doc.querySelectorAll('link[rel="stylesheet"][href]'),
    ];
    for (const el of assets) {
      const url = el.getAttribute('src') || el.getAttribute('href') || '';
      if (url.startsWith('/') || url.startsWith('./')) continue;
      assert.ok(el.getAttribute('integrity'), `${url} needs subresource integrity`);
      assert.match(el.getAttribute('crossorigin') || '', /anonymous|use-credentials/, url);
    }
  }
});

const ORIGIN = 'https://mattdoes.online';

function pageUrl(file) {
  const rel = path.relative(distDir, file).split(path.sep).join('/');
  if (rel === 'index.html') return `${ORIGIN}/`;
  if (rel.endsWith('/index.html')) return `${ORIGIN}/${rel.slice(0, -'index.html'.length)}`;
  return `${ORIGIN}/${rel}`;
}

function localTarget(file, href) {
  if (!href || /^(mailto:|tel:|javascript:|data:)/i.test(href)) return null;
  let url;
  try { url = new URL(href, pageUrl(file)); } catch { return { broken: href }; }
  if (url.origin !== ORIGIN) return null;
  return { pathname: url.pathname, hash: url.hash };
}

function fileForPath(pathname) {
  if (pathname.endsWith('/')) {
    const rel = pathname === '/' ? 'index.html' : `${pathname.slice(1)}index.html`;
    return path.join(distDir, rel);
  }
  return path.join(distDir, pathname.slice(1));
}

test('no internal link 404s', () => {
  const misses = [];
  for (const file of listDistHtml(distDir)) {
    const doc = new JSDOM(fs.readFileSync(file, 'utf8')).window.document;
    const attrs = [
      ...doc.querySelectorAll('[href]'),
      ...doc.querySelectorAll('[src]'),
    ];
    for (const el of attrs) {
      const raw = el.getAttribute('href') || el.getAttribute('src');
      const target = localTarget(file, raw);
      if (!target) continue;
      if (target.broken) {
        misses.push(`${path.relative(distDir, file)} → ${target.broken}`);
        continue;
      }
      const dest = fileForPath(target.pathname);
      if (!fs.existsSync(dest)) {
        misses.push(`${path.relative(distDir, file)} → ${target.pathname}`);
        continue;
      }
      if (!target.hash) continue;
      const id = target.hash.slice(1);
      const destDoc = new JSDOM(fs.readFileSync(dest, 'utf8')).window.document;
      if (!destDoc.getElementById(id)) {
        misses.push(`${path.relative(distDir, file)} → ${target.pathname}${target.hash}`);
      }
    }
  }
  assert.deepEqual(misses, []);
});

test('sitemap locs are pages that were built', () => {
  const sitemap = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.ok(locs.length >= 3);
  assert.ok(locs.includes('https://mattdoes.online/unshared/'));
  assert.ok(locs.includes('https://mattdoes.online/unshared/birds1/'));
  for (const loc of locs) {
    const url = new URL(loc);
    assert.equal(fs.existsSync(fileForPath(url.pathname)), true, loc);
  }
});

const REAL_PAGES = ['/', '/watching/'];

function rules() {
  const file = path.join(REPO_ROOT, 'static', '_redirects');
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
}

function redirectSourceKey(src) {
  if (!src.startsWith('/')) return null;
  const bare = src.replace(/\/\*$/, '').replace(/\/$/, '');
  return bare === '' ? '/' : `${bare}/`;
}

test('watching is a real page without JavaScript', () => {
  const html = readDist(distDir, 'watching/index.html');
  assert.ok(!/http-equiv=["']?refresh/i.test(html));
  const doc = new JSDOM(html).window.document;
  assert.ok(doc.querySelector('main#main'));
  assert.equal(doc.querySelector('iframe'), null);
});

test('no redirect source is a real page', () => {
  const real = new Set(REAL_PAGES);
  for (const rule of rules()) {
    const key = redirectSourceKey(rule.split(/\s+/)[0]);
    if (!key) continue;
    assert.equal(real.has(key), false, `${rule} would redirect a real page`);
  }
});
