// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { Q, E } from '../engine.js';
import { create, tick, join, snapshot, act } from '../room.js';
import { now } from './helpers.mjs';
// The memory stream is scoped to the restaurant. Longer actions and frequent
// client polls must produce the same visits, plans and use of supplies.
{
  const a = E.create(),
    b = E.create();
  E.greet(a);
  E.greet(a);
  E.greet(b);
  assert.equal(a.lobbyStats.waves, 1);
  assert.equal(a.people[0].memory.filter(e => e.kind === 'wave').length, 1);
  E.advance(a, 95);
  for (let i = 0; i < 95; i++) E.advance(b, 1);
  assert.deepEqual(a.people, b.people);
  assert.deepEqual(a.npc, b.npc);
  assert.deepEqual(a.customers, b.customers);
  assert(a.people[0].visits >= 2);
  assert(a.people[1].memory.some(e => e.text.includes('Mei told me')));
  assert(a.lobbyStats.returned > 0);
  assert.equal(E.create().lobbyStats.waves, 0);
  const saved = a.people.map(p => p.visits);
  E.advance(a, 500);
  assert(E.nextShift(a));
  assert(a.people.every((p, i) => p.visits >= saved[i] && p.memory.length <= 12));
  assert.equal(Q.memo(Q.newState(), a).lobby.waves, 0);
  assert.equal(a.npc.memory.length <= 12, true);
  console.log('PASS recurring diners, bounded recall, cross-shift history and tick equivalence');
}
{
  const s = E.create();
  E.setBuddy(s, false);
  s.tables.t4 = 1;
  E.advance(s, 18);
  assert.equal(s.waiter.who, 1);
  const limit = s.waiter.until;
  E.greet(s);
  E.greet(s);
  assert.equal(s.waiter.until, limit + 6);
  E.advance(s, limit - s.t + 1);
  assert(s.waiter);
  s.tables.t4 = 0;
  E.advance(s, 1);
  assert(!s.waiter);
  assert(s.customers.some(g => g.who === 1 && g.waved && g.table === 't4'));
  const before = s.people[1].memory.length;
  assert(before > 0);
  assert.equal(s.lobbyStats.away, 0);
  console.log('PASS a greeting buys six seconds once and the waiting guest replans');
}
{
  const s = E.create();
  E.setBuddy(s, false);
  s.tables.t4 = 1;
  s.tables.t2 = 0;
  E.advance(s, 19);
  const ravi = s.customers.find(g => g.who === 1);
  assert(ravi.sawSpill);
  assert.equal(s.people[2].avoid, 't2');
  assert(s.people[2].memory.some(e => e.kind === 'tip' && e.text.includes('Ravi')));
  const leave = ravi.leave;
  s.spill = 0;
  E.advance(s, 1);
  assert.equal(ravi.leave, leave + 8);
  assert.equal(s.people[1].avoid, null);
  assert(s.people[1].memory.some(e => e.kind === 'clean'));
  s.tables.t1 = 0;
  s.tables.t4 = 0;
  E.advance(s, 16);
  assert.equal(s.customers.find(g => g.who === 2).table, 't4');
  const choices = E.create();
  E.setBuddy(choices, false);
  choices.tables.t1 = 0;
  choices.tables.t2 = 0;
  choices.spill = 0;
  const informed = structuredClone(choices);
  informed.people[1].memory.push({
    kind: 'tip',
    weight: 4,
    table: 't2',
    at: 0,
    text: 'A warning about Table 2.'
  });
  E.advance(choices, 18);
  E.advance(informed, 18);
  assert.equal(choices.customers[1].table, 't2');
  assert.notEqual(informed.customers[1].table, 't2');
  console.log('PASS spill warnings change seat choice and cleanup reverses the diner’s plan');
}
{
  const room = create(now);
  room.q.started = true;
  tick(room, now + 18000);
  assert(room.s.npc.gear);
  const id = room.s.npc.gear;
  join(room, now + 18000, 'Second');
  assert(room.s.noBuddy);
  assert(!room.s.gear.some(g => g.loc === 'npc'));
  assert.equal(room.s.gear.filter(g => g.id === id).length, 1);
  assert(act(room, 1, {
    op: 'say',
    code: 0
  }, now + 18000).ok);
  const a = snapshot(room, 0, now + 18000),
    b = snapshot(room, 1, now + 18000);
  assert.deepEqual(a.s.people, b.s.people);
  assert(a.s.people[0].memory.some(e => e.kind === 'wave'));
  const reserved = E.create();
  reserved.savedTargets = ['t2', 'inside'];
  E.advance(reserved, 28);
  assert.equal(reserved.npc.gear, null);
  assert.equal(reserved.tables.t2, 1);
  console.log('PASS shared observations, reserved jobs and immediate human takeover of relief tools');
}
