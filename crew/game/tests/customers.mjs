// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { Q } from '../engine.js';
import { create, join } from '../room.js';
import { sql, now, send, execute, travel, refillCmd, setClock } from './helpers.mjs';
{
  setClock(now + 3600000);
  const host = await send({
      op: 'create'
    }),
    room = host.room;
  const g = await send({
    op: 'join',
    invite: host.invite
  });
  const {
    door
  } = await send({
    op: 'doors',
    room,
    seq: 1
  }, host.token);
  assert(door);
  assert.equal((await send({
    op: 'poll',
    room
  }, g.token)).door, undefined);
  await send({
    op: 'doors',
    room,
    seq: 1
  }, g.token, {}, 403);
  const diner = i => ({
    op: 'order',
    room,
    door,
    customer: i.toString(16).padStart(32, '0'),
    variant: i % 36
  });
  await send({
    ...diner(1),
    variant: 36
  }, '', {}, 400);
  await send({
    ...diner(1),
    door: '0'.repeat(32)
  }, '', {}, 403);
  const first = await send(diner(1));
  assert(!first.s && !first.q && !first.token);
  assert.equal((await send(diner(1))).orderId, first.orderId);
  for (let i = 2; i <= 128; i++) {
    const receipt = await send(diner(i));
    assert.equal(receipt.position, Math.max(0, i - 3));
  }
  await send(diner(129), '', {}, 409);
  const staff = await send({
    op: 'poll',
    room
  }, host.token);
  assert.equal(Q.meals(staff.q).filter(m => m.live).length, 3);
  assert.equal(staff.q.waiting.length, 125);
  assert(!JSON.stringify(staff).includes(diner(1).customer));
  const status = {
    op: 'status',
    room,
    door,
    customer: diner(1).customer
  };
  assert.equal((await send(status)).orderId, first.orderId);
  // Complete one order through the normal server kitchen path with four crew.
  const world = JSON.parse(sql.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
  join(world, now);
  join(world, now);
  const meal = Q.meals(world.q)[0];
  assert.equal(meal.parts.slice(0, 3).map(p => p.name).join(' / '), first.meal);
  for (let i = 0; i < 3; i++) {
    const job = meal.parts[i].job;
    execute(world, i, {
      op: 'claim',
      job
    });
    const j = world.q.jobs.find(j => j.id === job);
    travel(world, i, j.target);
    for (const t of Q.recipe(j).steps) {
      const supply = Q.needsStock(j, t);
      if (supply && !Q.stockState(world.s, supply).count) execute(world, i, refillCmd(world.s, supply));
      const cmd = {
        op: 'cook',
        job,
        choice: t.choices.indexOf(t.label)
      };
      if (t.ms) {
        if (j.prep.start == null) execute(world, i, cmd);
        setClock(j.prep.start + Math.round(t.ms * .7) - 300);
      }
      execute(world, i, cmd);
    }
  }
  execute(world, 3, {
    op: 'claim',
    job: meal.id
  });
  travel(world, 3, 'assembly');
  for (let i = 0; i < meal.parts.length; i++) execute(world, 3, {
    op: 'cook',
    job: meal.id,
    choice: i
  });
  execute(world, 3, {
    op: 'cook',
    job: meal.id,
    choice: 6
  });
  assert.equal(world.q.waiting.length, 124);
  assert.equal(world.players[3].p.stats.orders, 1);
  sql.prepare('UPDATE rooms SET state=? WHERE id=?').run(JSON.stringify(world), room);
  assert.equal((await send(status)).status, 'Served');
  setClock(now + 300);
  await send({
    op: 'doors',
    room,
    seq: 2
  }, host.token);
  await send(status, '', {}, 403);
  console.log('PASS host-only counter, 128 open orders, overflow, replay, four-person kitchen, receipt, revocation');
}
{
  for (let variant = 0; variant < 36; variant++) {
    const world = create(now);
    const m = Q.meals(world.q)[0];
    m.parts[0].state = 'ready';
    world.q.jobs = world.q.jobs.filter(j => j.id !== m.parts[0].job);
    const id = Q.admit(world.q, world.s, variant);
    assert(Q.meals(world.q).includes(m));
    const live = Q.meals(world.q).find(t => t.orderId === id);
    assert.equal(live.parts.slice(0, 3).map(t => t.name).join(' / '), Q.menu(variant).name);
  }
  console.log('PASS all 36 menu combinations, protected partially prepared meals');
}
