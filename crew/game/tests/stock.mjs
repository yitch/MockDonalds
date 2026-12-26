// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { Q } from '../engine.js';
import { create, join, snapshot, act } from '../room.js';
import { now, execute, travel, refillCmd } from './helpers.mjs';
// Shared refills must confirm a complete, legal path exactly once. The cook
// keeps their selections when another player handles the stockroom.
{
  const room = create(now);
  join(room, now);
  const meal = Q.meals(room.q)[1],
    job = meal.parts[2].job;
  const pour = choice => ({
    op: 'cook',
    job,
    choice
  });
  execute(room, 0, {
    op: 'claim',
    job
  });
  travel(room, 0, 'drinks');
  for (const field of ['drink', 'ice']) execute(room, 0, {
    op: 'pick',
    job,
    field,
    choice: 1
  });
  execute(room, 0, pour(1));
  const prior = structuredClone(room.q.jobs.find(j => j.id === job).prep);
  const syrup = refillCmd(room.s, 'lemon');
  assert(!act(room, 0, pour(0), now).ok);
  assert(!act(room, 0, {
    ...syrup,
    moves: [(syrup.moves[0] + 1) % 3]
  }, now).ok);
  assert(!act(room, 1, syrup, now).ok);
  travel(room, 1, 'stock');
  execute(room, 1, syrup);
  assert.deepEqual(room.q.jobs.find(j => j.id === job).prep, prior);
  assert(!act(room, 0, syrup, now).ok);
  execute(room, 0, pour(0));
  assert.equal(room.s.pantry.lemon, 5);
  execute(room, 0, pour(0));
  execute(room, 0, pour(0));
  assert.equal(room.s.pantry.lemon, 5);
  for (const item of ['liner', 'fries', 'sauce', 'cola']) {
    if (item === 'liner') {
      room.s.stock.liner = 0;
      assert(!act(room, 1, {
        op: 'refill',
        item
      }, now).ok);
    } else room.s.pantry[item] = 0;
    const cmd = refillCmd(room.s, item);
    const partial = {
      ...cmd,
      moves: cmd.moves.slice(0, -1)
    };
    assert(!act(room, 1, partial, now).ok);
    assert(!act(room, 1, {
      ...cmd,
      round: 7
    }, now).ok);
    execute(room, 1, cmd);
    assert.equal(Q.stockState(snapshot(room, 0, now).s, item).count, Q.goods[item].cap);
    assert(!act(room, 1, cmd, now).ok);
  }
  assert.equal(room.s.supplies.reserve.liner, 5);
  console.log('PASS teammate restock, stockout gating, preserved picks, timer retries, partial moves and duplicate refills');
}
for (let round = 0; round < 30; round++) {
  const s = {
    seed: 42,
    deliveries: {
      fries: round
    }
  };
  const p = Q.layout(s, 'fries'),
    state = Q.shelfState(p);
  assert(!Q.shelfMove(p, state, 5));
  const other = (p.col + 1) % 3;
  assert(Q.shelfMove(p, state, other));
  assert(Q.shelfMove(p, state, 3));
  for (const m of refillCmd(s, 'fries').moves) assert(Q.shelfMove(p, state, m));
  assert(state.done);
  assert.deepEqual(state.heights, Q.shelfState(p).heights);
  assert(!Q.shelfMove(p, state, 0));
}
console.log('PASS 30 solvable stockroom layouts with undo and full shelf restoration');

// Four independent seats. A handoff transfers the actual remaining cartons once.
{
  const room = create(now, 'A');
  for (let i = 1; i <= 3; i++) assert.equal(join(room, now, 'Crew' + i), i);
  assert.equal(join(room, now), -1);
  assert.equal(snapshot(room, 3, now).others.length, 3);
  assert(!act(room, 3, {
    op: 'punch'
  }, now).ok);
  travel(room, 2, 'stock');
  const refill = refillCmd(room.s, 'fries'),
    take = refill.moves.indexOf(5) + 1;
  const pass = {
    ...refill,
    op: 'handoff',
    moves: refill.moves.slice(0, take)
  };
  const tidy = {
    ...refill,
    op: 'tidy',
    moves: refill.moves.slice(take)
  };
  assert(!act(room, 2, {
    ...pass,
    moves: []
  }, now).ok);
  execute(room, 2, pass);
  assert.equal(room.s.mess.owner, 2);
  assert.equal(room.s.mess.name, 'Crew2');
  assert.equal(room.s.pantry.fries, Q.goods.fries.cap);
  assert(!act(room, 3, tidy, now).ok);
  assert(!act(room, 2, refillCmd(room.s, 'liner'), now).ok);
  travel(room, 3, 'stock');
  assert(!act(room, 3, {
    ...tidy,
    round: 42
  }, now).ok);
  assert(!act(room, 3, {
    ...tidy,
    moves: [5]
  }, now).ok);
  execute(room, 3, tidy);
  assert(!act(room, 2, tidy, now).ok);
  assert.equal(room.s.mess, undefined);
  assert.equal(room.s.thanks.to, 2);
  assert.equal(room.players[3].p.xp, 1);
  execute(room, 3, {
    op: 'claim',
    job: 3
  });
  travel(room, 3, 'office');
  execute(room, 3, {
    op: 'punch'
  });
  const off = snapshot(room, 3, now);
  assert.equal(off.memo.assists, 1);
  assert.equal(off.memo.rank.xp, 1);
  assert.equal(room.s.done, false);
  assert(!act(room, 3, {
    op: 'claim',
    job: 3
  }, now).ok);
  execute(room, 0, {
    op: 'claim',
    job: 3
  });
  execute(room, 3, {
    op: 'resume'
  });
  assert.equal(room.players[3].p.stats.assists, 0);
  assert.equal(room.players[3].p.xp, 1);
  room.s.t = room.s.shift;
  room.s.done = true;
  execute(room, 0, {
    op: 'next'
  });
  assert.equal(snapshot(room, 2, now).memo.restocks, 1);
  assert.equal(snapshot(room, 2, now).memo.shift, 1);
  assert.equal(room.s.shiftNumber, 2);
  execute(room, 2, {
    op: 'resume'
  });
  console.log('PASS four staff, shared cart, exclusive assist, early punch, team continuity and shift memos');
}
{
  let prior = 6000;
  for (const [level, xp] of [0, 3, 9, 18].entries()) {
    const room = create(now);
    room.players[0].p.xp = xp;
    const ticket = room.q.jobs.find(j => j.type === 'fries');
    execute(room, 0, {
      op: 'claim',
      job: ticket.id
    });
    const pace = Q.recipe(ticket).steps[1].ms;
    assert.equal(ticket.level, level);
    assert(pace < prior);
    prior = pace;
    room.players[0].p.xp += 10;
    assert.equal(Q.recipe(ticket).steps[1].ms, pace);
  }
  assert.equal(Q.rank({
    xp: 500
  }).name, 'Sergeant');
  assert.equal(Q.rank({
    xp: 500
  }).level, 3);
  console.log('PASS chevron thresholds, capped ranks and stable recipe pace');
}
