// SPDX-License-Identifier: AGPL-3.0-only
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Each suite gets fresh room quotas, storage and clocks.
for (const file of [
  'scripts/source.mjs', 'game/test.mjs', 'game/marker.test.mjs',
  'game/tests/security.mjs', 'game/tests/management.mjs', 'game/tests/dispatch.mjs', 'game/tests/storage.mjs', 'game/tests/guest.mjs', 'game/tests/visitors.mjs', 'game/tests/delivery.mjs'
]) execFileSync(process.execPath, [file], { stdio: 'inherit' });

if (process.argv.includes('--pages')) {
  assert.deepEqual(readFileSync('../index.html'), readFileSync('game/generated/standalone.html'),
    'Rebuild the Pages copy with npm run pages before committing.');
  assert.deepEqual(readFileSync('../customer.html'), readFileSync('game/generated/customer.html'));
  console.log('PASS GitHub Pages matches the source build');
}
