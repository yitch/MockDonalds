// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { create, join, act, tick, release, snapshot } from '../room.js';
import { Q } from '../engine.js';
import { MANAGER_PLAYTEST } from '../version.js';
import { now, send, setClock } from './helpers.mjs';

function restaurant(size = 1, lead = 0) {
  const room = create(now);
  for (let i = 1; i < size; i++) join(room, now);
  room.players[lead].p.xp = 18;
  assert(act(room, lead, { op: 'manage' }, now).ok);
  return room;
}
function seconds(room, n) {
  for (let i = 0; i < n; i++) {
    setClock(now + 1000);
    for (const p of room.players) if (p.seen) p.seen = now;
    tick(room, now);
  }
}
const assign = (r, seat, post, lead = 0) => act(r, lead, {
  op: 'assign', unit: r.s.ops.units[seat].key, post
}, now).ok;

{
  const r = restaurant(2);
  const bots = () => r.s.ops.units.filter(u => !u.human).length;
  assert.equal(bots(), 2);
  const stale = r.s.ops.units[2].key;
  assert(assign(r, 2, 'grill'));
  join(r, now);
  join(r, now);
  assert.equal(bots(), 0);
  assert(!act(r, 0, { op: 'assign', unit: stale, post: 'grill' }, now).ok);
  assert.equal(r.s.ops.units[2].post, 'flex');
  release(r, 1);
  assert.equal(bots(), 1);
  assert.equal(snapshot(r, 3, now).s.relief.length, 1);
  release(r, 0);
  assert.equal(r.s.ops, undefined);
  assert.equal(snapshot(r, 3, now).s.lane, undefined);
  console.log('PASS real players displace relief workers and stale commands cannot target new occupants');
}

{
  const r = restaurant(4, 2);
  const { q, players } = r;
  const fries = q.jobs.find(j => j.type === 'fries');
  const burger = q.jobs.find(j => j.type === 'burger');
  const move = cmd => act(r, 0, cmd, now).ok;
  assert(move({ op: 'claim', job: burger.id }));
  assert(move({ op: 'queue', job: fries.id }));
  assert(assign(r, 0, 'drinks', 2));
  assert.equal(players[0].active, null);
  assert.equal(fries.queuedBy, undefined);
  assert.equal(burger.owner, undefined);
  const view = snapshot(r, 0, now);
  assert(!view.s.ops);
  assert(view.q.jobs.every(j => j.target === 'drinks'));
  assert.equal(Q.meals(view.q).length, 3);
  assert(Q.meals(view.q).every(m => m.parts.length === 1 && ['hot', 'cold'].includes(m.parts[0].type)));
  for (const cmd of [
    { op: 'tables' }, { op: 'queue', job: fries.id }, { op: 'claim', job: burger.id },
    { op: 'work', station: 'spill' }, { op: 'cook', job: burger.id, choice: 0 },
    { op: 'use', job: burger.id, kind: 'act' }
  ]) assert(!move(cmd));
  assert(move({ op: 'claim', job: view.q.jobs[0].id }));
  assert(!assign(r, 1, 'floor', 0));
  assert(assign(r, 0, 'floor', 2));
  assert.equal(Q.meals(snapshot(r, 0, now).q).length, 0);
  assert(move({ op: 'tables' }));
  players[0].tray.source = 't1';
  assert(!assign(r, 0, 'grill', 2));
  players[0].tray.source = null;
  assert(assign(r, 0, 'flex', 2));
  assert(move({ op: 'claim', job: burger.id }));
  assert(assign(r, 0, 'assembly', 2));
  const packer = snapshot(r, 0, now);
  assert(packer.q.jobs.every(j => j.type === 'pack'));
  assert(Q.meals(packer.q)[0].parts.length >= 4);
  assert(act(r, 2, { op: 'staff' }, now).ok);
  assert(move({ op: 'claim', job: fries.id }));
  console.log('PASS station boundaries cover queues, direct work and reassignment by a non-host manager');
}

{
  const r = restaurant();
  const { s, q } = r;
  const first = Q.meals(q)[0].orderId;
  assert(assign(r, 1, 'grill'));
  assert(assign(r, 2, 'fryer'));
  assert(assign(r, 3, 'drinks'));
  seconds(r, 28);
  assert.equal(q.served || 0, 0);
  assert(Q.meals(q).find(m => m.orderId === first).parts.every(t => t.state === 'ready'));
  assert.equal(s.pantry.fries, 0);
  assert(assign(r, 1, 'assembly'));
  seconds(r, 18);
  assert(q.served >= 1);
  assert(!Q.meals(q).some(m => m.orderId === first));
  assert.equal(s.ops.missed, 1);
  assert.equal(r.players[0].p.stats.unanswered, 1);
  assert.equal(r.players[0].p.xp, 18);
  assert(s.score > 0);
  console.log('PASS dedicated NPCs use actual stock, wait for assembly, serve orders and report missed calls');
}

{
  const r = restaurant(3);
  const { s } = r;
  seconds(r, 15);
  const issue = snapshot(r, 1, now).s.incident.id;
  assert.equal(snapshot(r, 2, now).s.incident, undefined);
  assert.equal(snapshot(r, 0, now).s.ops.incident, undefined);
  const complain = { op: 'complain', issue };
  const reply = { op: 'resolveCase', issue, choice: 'cover' };
  assert(!act(r, 2, complain, now).ok);
  assert(!act(r, 0, reply, now).ok);
  assert(act(r, 1, complain, now).ok);
  assert(!act(r, 1, complain, now).ok);
  assert(!act(r, 2, reply, now).ok);
  assert(act(r, 0, reply, now).ok);
  assert(!act(r, 0, reply, now).ok);
  assert.equal(s.ops.handled, 1);
  assert.equal(snapshot(r, 1, now).s.support.cover, true);
  assert.equal(r.players[0].p.energy, 94);
  assert.equal(r.players[1].p.energy, 100);
  seconds(r, 66);
  assert(act(r, 2, { op: 'dismiss', issue: s.ops.incident.id }, now).ok);
  assert.equal(s.ops.incident, null);
  assert.equal(s.ops.missed, 0);
  console.log('PASS private worker choice, one-time escalation, manager-only resolution and optional dismissal');
}

{
  const r = restaurant();
  const j = r.q.jobs.find(j => j.type === 'burger');
  assert(act(r, 0, { op: 'claim', job: j.id }, now).ok);
  seconds(r, 100);
  assert(!j.closed);
  const used = r.q.finished;
  for (let n = 0; n < 10; n++) tick(r, now);
  assert.equal(r.q.finished, used);
  const stop = r.s.ops.at;
  r.s.done = true;
  tick(r, now + 5000);
  assert.equal(stop, r.s.ops.at);
  assert(!assign(r, 1, 'drinks'));
  assert(act(r, 0, { op: 'punch' }, now).ok);
  assert.equal(r.s.ops, undefined);
  console.log('PASS relief respects human tickets, duplicate polls, shift end and clock-out');
}

if (MANAGER_PLAYTEST) {
  const host = await send({ op: 'create', nick: 'Manager', preview: true });
  const guest = await send({ op: 'join', invite: host.invite });
  const room = host.room;
  const entered = await send({ room, op: 'manage', seq: 1 }, host.token);
  const unit = entered.s.ops.units[1].key;
  const cmd = { room, op: 'assign', seq: 2, unit, post: 'fryer' };
  setClock(now + 400);
  for (const body of [{ ...cmd, unit: 0 }, { ...cmd, unit: 1.1 }, { ...cmd, post: 'owner' },
    { ...cmd, xp: 20 }, { ...cmd, post: ['fryer'] }, { room, seq: 2, op: 'complain', issue: 1, text: 'hi' }]) {
    await send(body, host.token, {}, 400);
  }
  assert(!(await send({ ...cmd, seq: 1 }, guest.token)).ok);
  assert((await send(cmd, host.token)).ok);
  setClock(now + 16000);
  const worker = await send({ room, op: 'poll' }, guest.token);
  assert(worker.q.jobs.every(j => j.type === 'fries'));
  assert(!worker.s.ops && worker.s.incident);
  const issue = worker.s.incident.id;
  assert((await send({ room, op: 'complain', issue, seq: 2 }, guest.token)).ok);
  const lead = await send({ room, op: 'resolveCase', issue, choice: 'listen', seq: 3 }, host.token);
  assert.equal(lead.s.ops.handled, 1);
  assert((await send({ room, op: 'poll' }, guest.token)).s.support);
  console.log('PASS saved multiplayer rooms validate roster actions, filter tickets and propagate complaint replies');
}
