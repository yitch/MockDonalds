// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { create, join, act, tick, snapshot, release } from '../room.js';
import { Q } from '../engine.js';
import { MANAGER_PLAYTEST } from '../version.js';
import { eligible, jobsLeft, products, events, coverage } from '../jobs/management.js';
import { stockState, goods } from '../jobs/supplies.js';
import { now, send, execute, doStep, setClock } from './helpers.mjs';

const start = { op: 'manage' };
const plan = { op: 'dispatch', plan: 1, breaks: [2, 0, 1], cases: [3, 1, 1] };
const inventory = s => products.map(item => stockState(s, item).count);

{
  const room = create(now);
  const { s, q, players } = room;
  const employee = players[0].p;
  employee.xp = 17;
  assert(!eligible(employee));
  assert(!act(room, 0, start, now).ok);
  execute(room, 0, { op: 'claim', job: 3 });
  for (let n = 0; n < 100 && !q.finished; n++) doStep(room, 0);
  assert.equal(q.finished, 1);
  assert.equal(employee.xp, 18);
  assert(eligible(employee));
  assert.equal(s.office, undefined);
  console.log('PASS completing a real job at 17 XP unlocks a choice and leaves the employee on staff');

  join(room, now);
  execute(room, 0, start);
  assert.equal(snapshot(room, 1, now).s.office, undefined);
  players[1].p.xp = 18;
  assert.deepEqual(snapshot(room, 1, now).s.office, { owner: 0 });
  assert(!act(room, 1, start, now).ok);
  assert(!act(room, 1, plan, now).ok);
  assert(!act(room, 1, { op: 'staff' }, now).ok);
  execute(room, 0, { op: 'staff' });
  execute(room, 1, start);
  assert.equal(s.office.id, 1);
  console.log('PASS only one manager holds the keys and can transfer an unfinished brief');

  employee.energy = 50;
  players[1].p.energy = 97;
  const before = inventory(s);
  execute(room, 1, plan);
  assert.equal(s.office.report.score, 100);
  assert.deepEqual(players.map(({ p }) => p.energy), [59, 100]);
  assert.deepEqual(inventory(s), products.map((item, i) => Math.min(goods[item].cap, before[i] + plan.cases[i] * 2)));
  assert.equal(Q.memo(q, snapshot(room, 1, now).s).lastPlan, 100);
  assert.equal(players[1].p.xp, 18);
  assert.equal(jobsLeft(s, q), 3);
  assert(!act(room, 1, plan, now).ok);
  assert(!act(room, 1, { op: 'practice' }, now).ok);
  release(room, 1);
  execute(room, 0, start);
  assert(!act(room, 0, plan, now).ok);
  assert.equal(employee.energy, 59);
  q.finished += 3;
  execute(room, 0, start);
  assert.equal(s.office.id, 2);
  assert(!act(room, 0, plan, now).ok);
  tick(room, now + 46000);
  assert.equal(s.office.owner, null);
  console.log('PASS capped delivery and energy apply once, memo records the result and inactive managers release the desk');
}

{
  const room = create(now);
  room.players[0].p.xp = 18;
  room.q.waiting = [0, 1, 2, 3].map(variant => ({ variant }));
  const base = create(now);
  base.players[0].p.xp = 18;
  for (const world of [base, room]) assert(act(world, 0, start, now).ok);
  const bookings = state => state.s.office.items.map(line => line.booked);
  const original = bookings(base);
  assert.deepEqual(bookings(room), original.map((n, i) => n + [3, 1, 1][i]));
  room.q.waiting.length = 0;
  assert.equal(bookings(room)[0], original[0] + 3);
  for (let id = 1; id <= 6; id++) {
    const { rates, event } = room.s.office;
    const target = events[event].demand;
    const solution = rates.map(rate => target.indexOf(9 - rate));
    assert.deepEqual(coverage(rates, solution), target);
    execute(room, 0, { ...plan, plan: id, breaks: [0, 0, 0], cases: [0, 1, 0] });
    assert(room.s.office.report.score < 60);
    room.q.finished = (room.q.finished || 0) + 3;
    execute(room, 0, start);
  }
  console.log('PASS forecast freezes open bookings and the first three waiting customers, all six staffing layouts are solvable');
}

const regular = await send({ op: 'create' });
const request = { ...start, room: regular.room, seq: 1 };
for (const bad of [
  { ...request, preview: true }, { ...request, xp: 18 }, { ...request, ...plan, cases: [3, 3, 1] },
  { ...request, ...plan, breaks: [0, 0, 3] }, { ...request, ...plan, cases: [2.5, 0, 0] },
  { ...request, ...plan, cases: [-1, 1, 2] }, { ...request, ...plan, breaks: [1, 2] }
]) await send(bad, regular.token, {}, 400);
assert.equal((await send(request, regular.token)).ok, false);
console.log('PASS normal rooms enforce earned XP and accept only valid break and cargo inputs');

const testRoom = { op: 'create', nick: 'Pat', preview: true };
if (MANAGER_PLAYTEST) {
  const host = await send(testRoom);
  const guest = await send({ op: 'join', invite: host.invite });
  assert.equal(host.s.previewHost, true);
  assert.equal(guest.s.previewHost, undefined);
  const move = (who, seq, cmd) => {
    setClock(now + 350);
    return send({ room: host.room, seq, ...cmd }, who.token);
  };
  assert.equal((await move(guest, 1, start)).ok, false);
  assert((await move(host, 1, start)).ok);
  const live = await move(host, 2, plan);
  assert.equal(live.s.office.report.score, 100);
  const shadow = await move(guest, 2, plan);
  assert.equal(shadow.ok, false);
  assert.equal(shadow.other.manager, true);
  assert.equal(shadow.s.office, undefined);
  for (let i = 0; i < 2; i++) {
    const trial = await move(host, 3 + i * 2, { op: 'practice' });
    const result = await move(host, 4 + i * 2, { ...plan, plan: trial.s.office.id });
    assert(result.ok);
    assert.deepEqual(inventory(result.s), inventory(live.s));
    assert.deepEqual(result.s.deliveries, live.s.deliveries);
    assert.deepEqual(result.s.p.stats, live.s.p.stats);
    assert.equal(result.s.p.xp, host.s.p.xp);
    assert.equal(result.s.p.energy, live.s.p.energy);
    assert.equal(result.s.office.prior.prior, undefined);
  }
  await move(host, 7, { op: 'staff' });
  const back = await move(host, 8, start);
  assert.deepEqual(back.s.office, live.s.office);
  console.log('PASS only test hosts skip XP and repeated practice leaves live stock, rewards and original report intact');
} else {
  await send(testRoom, '', {}, 400);
  await send({ ...request, op: 'practice', seq: 2 }, regular.token, {}, 400);
  const old = create(now);
  old.preview = true;
  old.s.office = { owner: 0 };
  tick(old, now);
  assert.equal(old.s.office.owner, null);
  assert.equal(snapshot(old, 0, now).s.previewHost, undefined);
  assert(!act(old, 0, start, now).ok);
  console.log('PASS launch build rejects test rooms and revokes the shortcut in existing rooms');
}
