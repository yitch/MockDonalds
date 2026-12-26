// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { customerSession, restoreCrew, forgetCustomer } from '../client/storage.js';
const room = '1'.repeat(32);
function storage() {
  const map = new Map();
  return {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key)
  };
}
globalThis.sessionStorage = storage();
globalThis.localStorage = storage();
globalThis.location = { pathname: '/order', hash: '#' + room + '.' + '2'.repeat(32) };
globalThis.history = { replaceState(_, title, url) {
  assert.equal(url, '/order');
  location.hash = '';
} };
const session = customerSession();
assert.equal(location.hash, '');
assert.deepEqual(session, customerSession());
assert.equal(localStorage.getItem('diner-' + room), null);
forgetCustomer();
assert.equal(customerSession(), null);
console.log('PASS customer link removal, tab-only receipt recovery and session cleanup');

for (const value of ['{', 'null', JSON.stringify({ room, token: 'bad' }),
  JSON.stringify({ room, token: 'a'.repeat(64), until: Date.now() - 10 })]) {
  sessionStorage.setItem('crew', value);
  assert.equal(restoreCrew('crew'), null);
  assert.equal(sessionStorage.getItem('crew'), null);
}
sessionStorage.setItem('crew', JSON.stringify({ room, token: 'a'.repeat(64), invite: 'invalid' }));
const crew = restoreCrew('crew');
assert.equal(crew.room, room);
assert(crew.until > Date.now());
assert(!crew.invite);
console.log('PASS corrupt and expired sessions cleared, legacy staff restored with an expiry');
