// Pins the header shapes of workers/lib/transport.js that the csp-report
// Worker uses. The worker integration tests assert payloads and status codes;
// these pins hold the header contract (CORS envelope, error cache policy,
// fail-open KV) steady, since a regression there is invisible to payloads.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ALLOWED_ORIGIN, json, errorJson, kvPut } from '../workers/lib/transport.js';

// ── json: the CORS envelope every payload wears ─────────────────────────
test('transport: json() emits the full CORS envelope', async () => {
  const res = json({ a: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'),                 'application/json; charset=utf-8');
  assert.equal(res.headers.get('access-control-allow-origin'),  ALLOWED_ORIGIN);
  assert.equal(res.headers.get('access-control-allow-methods'), 'GET, OPTIONS');
  assert.equal(res.headers.get('access-control-allow-headers'), 'content-type');
  assert.equal(res.headers.get('vary'),                         null);
  assert.equal(res.headers.get('x-content-type-options'),       'nosniff');
  assert.equal(res.headers.get('x-frame-options'),              'DENY');
  assert.equal(res.headers.get('referrer-policy'),              'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('cross-origin-opener-policy'),   'same-origin');
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal(res.headers.get('strict-transport-security'),    'max-age=31536000');
  assert.match(res.headers.get('permissions-policy'),           /geolocation=\(\)/);
  assert.equal(
    res.headers.get('content-security-policy'),
    "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  );
  assert.deepEqual(await res.json(), { a: 1 });
});

// ── errorJson: error cache policy ───────────────────────────────────────
test('transport: errorJson() is no-store and sets retry-after only when asked', () => {
  const res = errorJson({ error: 'rate_limited' }, 429);
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('retry-after'),   null);
  // Error responses carry the same CORS envelope as success responses.
  assert.equal(res.headers.get('access-control-allow-origin'),  ALLOWED_ORIGIN);
  assert.equal(res.headers.get('access-control-allow-methods'), 'GET, OPTIONS');
  assert.equal(res.headers.get('access-control-allow-headers'), 'content-type');
  assert.equal(res.headers.get('vary'),                         null);
  assert.equal(res.headers.get('x-content-type-options'),       'nosniff');

  const retry = errorJson({ error: 'rate_limited' }, 429, { retryAfterS: 60 });
  assert.equal(retry.headers.get('retry-after'), '60');
  assert.equal(retry.headers.get('cache-control'), 'no-store');
});

// ── fail-open KV ────────────────────────────────────────────────────────
test('transport: kvPut() fails open and passes opts through', async () => {
  await kvPut(undefined, 'k', 'v');                         // no binding — no throw
  const broken = { put() { throw new Error('kv down'); } };
  await kvPut(broken, 'k', 'v');                            // throwing — swallowed
  const seen = [];
  const ns = { async put(key, value, opts) { seen.push([key, value, opts]); } };
  await kvPut(ns, 'k', 'v', { expirationTtl: 60 });
  assert.deepEqual(seen, [['k', 'v', { expirationTtl: 60 }]]);
});
