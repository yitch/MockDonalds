// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { database } from './database.mjs';
import { api } from '../api.js';
import { quota, createLimiter } from '../server/limits.js';
import { parse, valid } from '../server/validation.js';
import { digest } from '../server/credentials.js';

const { sql, db } = database();
const origin = 'https://game.test';
const standard = { origin, 'x-crew': '1', 'content-type': 'application/json' };
let now = 90000000;
async function send(body, token = '', expected = 200, headers = {}) {
  const req = new Request(origin + '/crew', {
    method: 'POST', headers: { ...standard, 'x-crew-session': token, ...headers },
    body: JSON.stringify(body)
  });
  const res = await api(req, db, now);
  assert.equal(res.status, expected, body.op);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('access-control-allow-origin'), null);
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  return res.json();
}

for (const headers of [{ origin: 'null' }, { 'sec-fetch-site': 'cross-site' }, { 'x-crew': '' }]) {
  await send({ op: 'create' }, '', 403, headers);
}
for (const headers of [{ 'content-encoding': 'gzip' }, { 'content-type': 'text/plain' }]) {
  await send({ op: 'create' }, '', 415, headers);
}
assert.equal(sql.prepare('SELECT COUNT(*) n FROM rooms').get().n, 0);
console.log('PASS rejected requests never create a room, including opaque origins and encoded payloads');

async function stream(...parts) {
  const body = new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(part);
      controller.close();
    }
  });
  return parse({ body, headers: new Headers() });
}
const bytes = text => new TextEncoder().encode(text);
assert.deepEqual(await stream(bytes('{"op":'), bytes('"create"}'.padEnd(506))), { op: 'create' });
assert.equal(await stream(bytes('{"op":'), bytes('"create"}'.padEnd(507))), null);
assert.equal(await stream(bytes('"'), Uint8Array.of(255), bytes('"')), null);
console.log('PASS 512-byte streaming boundary and invalid UTF-8 handling');

const host = await send({ op: 'create', nick: 'Pat' });
const { room } = host;
const guest = await send({ op: 'join', invite: host.invite });
const row = () => sql.prepare('SELECT * FROM rooms WHERE id=?').get(room);
const poll = { op: 'poll', room };
const original = row();
for (const b of [
  { ...poll, score: 5 }, { op: 'rename', room, seq: 1, nick: 'A\u202eB' },
  { op: 'step', room, seq: 1, x: '1', y: 0 },
  { op: 'pick', room, seq: 1, job: 1, field: 'ice', choice: 2 },
  { op: 'doors', room, seq: 1, me: 0 },
  { op: 'restock', room, seq: 1, item: 'liner', round: 0, moves: [1,2,3,4,5,0] }
]) {
  assert.equal(valid(b), false);
  await send(b, guest.token, 400);
}
assert.deepEqual(row(), original);
console.log('PASS malformed state changes leave the server revision and player data untouched');

const open = { op: 'doors', room, seq: 1 };
const { door, doorId } = await send(open, host.token);
const hostView = await send(poll, host.token);
const guestView = await send(poll, guest.token);
assert(door && doorId);
assert.equal(hostView.doorId, doorId);
assert.equal(guestView.doorId, undefined);
for (const view of [hostView, guestView]) {
  for (const key of ['stats', 'inv', 'gearHands', 'memo', 'seen', 'last']) {
    assert(!Object.hasOwn(view.other.p, key));
  }
}
const customer = '7'.repeat(32);
const status = { op: 'status', room, door, customer };
await send(status);
await send(poll, door, 403);
for (const secret of [host.token, guest.token, host.invite, door]) {
  assert(!JSON.stringify(row()).includes(secret));
  for (const view of [hostView, guestView]) {
    assert(!JSON.stringify(view).includes(secret));
    assert(!JSON.stringify(view).includes(await digest(secret)));
  }
}
console.log('PASS raw room credentials absent from saved state and all polling responses');

const order = { ...status, op: 'order', variant: 5 };
const [first, second] = await Promise.all([send(order), send(order)]);
assert.deepEqual(first, second);
assert.deepEqual(Object.keys(first).sort(), ['meal', 'orderId', 'position', 'ready', 'status', 'table']);
assert.deepEqual(await send({ ...status, customer: '6'.repeat(32) }), { status: 'Welcome' });
assert(!JSON.stringify(row()).includes(customer));
assert.equal(Object.keys(JSON.parse(row().state).diners).length, 1);
console.log('PASS simultaneous duplicate orders, anonymous receipt isolation and one stored order');

now += 300;
await send({ ...open, seq: 2 }, host.token);
await send(status, '', 403);
now += 300;
const reopened = await send({ ...open, seq: 3 }, host.token);
assert.notEqual(door, reopened.door);
assert.notEqual(doorId, reopened.doorId);
await send(order, '', 403);
assert.equal((await send({ ...status, door: reopened.door })).orderId, first.orderId);
console.log('PASS counter closure and reopening revoke old links without losing prepared tickets');

const world = JSON.parse(row().state);
delete world.doorId;
delete world.doorHash;
world.door = door;
sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify(world), room);
now += 8000;
const migrated = await send(poll, host.token);
assert.equal(migrated.doorId, 'legacy');
assert.equal(JSON.parse(row().state).doorHash, await digest(door));
assert(!row().state.includes(door));
assert.equal((await send(status)).orderId, first.orderId);
console.log('PASS live room upgrades migrate old customer links on the next write');

const next = { op: 'step', x: 1, y: 0, room, seq: 4 };
const results = await Promise.allSettled([send(next, host.token), send(next, host.token)]);
assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
assert.equal(results.find(r => r.status === 'rejected').reason.actual, 409);
assert.equal((await send(poll, host.token)).seq, 4);
now += 3600000;
await send(status, '', 403);
await send(poll, guest.token, 403);
await send(poll, host.token, 403);
console.log('PASS one staff action per sequence and room expiry across every role');

const limit = createLimiter(3);
for (const k of ['a','b','c','d']) assert(limit(k, now, 1));
assert(!limit('c', now, 1));
assert(limit('c', now + 5000, 1));
assert(await quota(db, 'scope', 1, now, 60000));
assert(!await quota(db, 'scope', 1, now, 60000));
assert(await quota(db, 'other', 1, now, 60000));
assert(await quota(db, 'scope', 1, now + 60000, 60000));
sql.close();
console.log('PASS isolated quotas, bounded limiter eviction and window resets');
