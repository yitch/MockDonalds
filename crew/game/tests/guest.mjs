// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { sql, now, setClock, send } from './helpers.mjs';
import { act, tick } from '../room.js';
import { Q } from '../engine.js';

const host = await send({op:'create'});
const room = host.room;
const {door} = await send({op:'doors', seq:1, room}, host.token);
const status = {op:'status', room, door, customer:'a'.repeat(32)};
const order = {...status, op:'order', variant:20, table:3};
for (const table of [0, 5, 2.3, null, '1', true]) await send({...order, table}, '', {}, 400);
await send({...order, preview:true}, '', {}, 400);
await send({room, op:'poll'}, door, {}, 403);
await send({room, op:'manage', seq:2}, status.customer, {}, 403);
console.log('PASS table range, guest credentials cannot start a shift or manage');
const first = await send(order);
assert.equal(first.table, 3);
const world = JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
assert.equal(Q.meals(world.q).find(m=>m.orderId===first.orderId).table, 3);
world.players[0].p.xp = 18;
assert(act(world, 0, {op:'manage'}, now).ok);
for (let n=0; n<150 && !world.q.runs?.length; n++) {
  setClock(now + 1000);
  world.players[0].seen = now;
  tick(world, now);
}
const run = world.q.runs?.[0];
assert.equal(run?.orderId, first.orderId);
assert.equal(run.arrival - run.departure, 11000);
sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify(world), room);
const transit = await send(status);
assert.equal(transit.status, 'Delivering');
assert.deepEqual(await send({...order,table:1}),transit);
assert.deepEqual(await send({...status, customer:'b'.repeat(32)}),{status:'Welcome'});
setClock(run.arrival);
const delivered = await send(status);
assert.equal(delivered.status,'Delivered');
assert.equal(delivered.table,3);
assert.equal(delivered.meal,first.meal);
assert(!delivered.s && !delivered.token && !delivered.q);
console.log('PASS live kitchen through packing, duplicate protection in transit and private table arrival');
sql.close();
