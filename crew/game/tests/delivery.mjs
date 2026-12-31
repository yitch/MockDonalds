// SPDX-License-Identifier: AGPL-3.0-only
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { VERSION } from '../version.js';

// Bundle the real Worker with the same text imports as the host.
const output = 'game/generated/test-worker.mjs';
await build({
  entryPoints: ['worker/index.ts'], outfile: output, platform: 'node', format: 'esm',
  bundle: true, plugins: [{
    name: 'raw-assets',
    setup(builder) {
      builder.onResolve({ filter: /\?raw$/ }, args => ({
        path: resolve(args.resolveDir, args.path.slice(0, -4)), namespace: 'raw'
      }));
      builder.onLoad({ filter: /.*/, namespace: 'raw' }, args => ({
        contents: readFileSync(args.path, 'utf8'), loader: 'text'
      }));
    }
  }]
});
const { default: worker } = await import('../generated/test-worker.mjs');
unlinkSync(output);
const origin = 'https://unit.test';
async function request(path, init = {}, status = 200) {
  const response = await worker.fetch(new Request(origin + path, init), {
    DB: { prepare() { throw Error('private diagnostic'); } }
  });
  assert.equal(response.status, status);
  const headers = response.headers;
  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.equal(headers.get('referrer-policy'), 'no-referrer');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.equal(headers.get('cache-control'), 'no-store');
  const policy = headers.get('content-security-policy');
  assert.match(policy, /default-src 'none'/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert(!policy.includes('unsafe-eval'));
  const body = await response.text();
  assert(!body.includes('private diagnostic'));
  return { body, policy, headers };
}
const root = '/game-v' + VERSION;
for (const path of ['/', '/solo', '/order']) {
  const { body, policy } = await request(path);
  assert(!body.includes('{{'));
  assert.match(policy, /script-src 'self';/);
  assert.equal(policy.includes("connect-src 'self'"), path !== '/solo');
  assert.equal(body.match(/<script/g)?.length, 1);
  const script = root + (path === '/order' ? '/order.js' : '/play.js');
  assert(body.includes('<script src="' + script + '"></script>'));
  assert.match((await request(script)).headers.get('content-type'), /^text\/javascript/);
  assert.equal((await request(path, { method: 'HEAD' })).body, '');
}
console.log('PASS versioned Worker assets, offline solo policy, frame blocking and HEAD requests');

await request('/not-found', {}, 404);
await request('/game-v0.0.0/play.js', {}, 404);
await request('/play.js', {}, 404);
await request('/crew', {}, 405);
await request('/crew?room=unused', { method: 'POST' }, 400);
await request('/crew', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-crew': '1', origin },
  body: JSON.stringify({ op: 'create' })
}, 503);
console.log('PASS closed routes and sanitized database failure responses with security headers');

const { body, headers } = await request('/source');
assert.match(headers.get('content-type'), /^text\/plain/);
assert(body.includes('==== game/server/credentials.js ===='));
assert(!body.includes('==== .env') && !body.includes('==== game/generated/'));
const standalone = readFileSync('game/generated/standalone.html', 'utf8');
const [script] = standalone.matchAll(/<script>([\s\S]*?)<\/script>/g);
const hash = createHash('sha256').update(script[1]).digest('base64');
assert(standalone.includes("script-src 'sha256-" + hash + "'"));
assert.equal(script[1], (await request(root + '/play.js')).body);
console.log('PASS source download scope and standalone script integrity against hosted gameplay');
const guestPage = readFileSync('game/generated/customer.html', 'utf8');
const guestScript = guestPage.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.equal(guestScript, (await request(root + '/order.js')).body);
assert(guestPage.includes("script-src 'sha256-" + createHash('sha256').update(guestScript).digest('base64') + "'"));
assert.doesNotMatch(guestPage, /managerDesk|gameMenu|crew-shift-18|x-crew-session|joinForm/);
console.log('PASS offline customer script integrity and separation from staff sessions and controls');
