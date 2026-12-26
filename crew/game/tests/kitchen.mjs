// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { Q, E } from '../engine.js';
import { create, tick, join, snapshot, act } from '../room.js';
import { now, execute, travel, refillCmd, setClock } from './helpers.mjs';
// Counter jobs require a claimed ticket and the right appliance.
const kitchens = create(now);
join(kitchens, now);
const get = i => snapshot(kitchens, i, now);
const firstOrders = Q.meals(kitchens.q).map(m => m.orderId);
assert.deepEqual(firstOrders, [101, 102, 103]);
assert.deepEqual(Q.meals(kitchens.q).map(m => m.parts[1].name), ['Small fries', 'Medium fries', 'Large fries']);
assert.equal(Q.meals(kitchens.q)[1].parts[2].name, 'Lemon soda · no ice');
assert(Q.meals(kitchens.q)[1].parts.some(p => p.type === 'fork'));
for (let round = 0; round < 4; round++) {
  const orderId = 101 + round;
  const meal = Q.meals(kitchens.q).find(m => m.orderId === orderId);
  const i = round % 2,
    packer = 1 - i;
  const pull = choice => ({
    op: 'cook',
    job: meal.id,
    choice
  });
  execute(kitchens, packer, {
    op: 'claim',
    job: meal.id
  });
  travel(kitchens, packer, 'assembly');
  assert(!act(kitchens, packer, pull(0), now).ok);
  execute(kitchens, packer, pull(3)); // Napkin before the food is ready.
  assert(!act(kitchens, packer, pull(3), now).ok);
  for (const slot of [1, 2, 0]) {
    const ticket = get(i).q.jobs.find(j => j.id === meal.parts[slot].job);
    const type = ticket.type;
    kitchens.players[packer].seen = now;
    const job = ticket.id;
    const command = choice => ({
      op: 'cook',
      job,
      choice
    });
    assert.equal(act(kitchens, i, command(0), now).ok, false);
    execute(kitchens, i, {
      op: 'claim',
      job
    });
    assert.equal(act(kitchens, 1 - i, command(0), now).ok, false);
    const path = Q.route(get(i).s, E, ticket.target);
    if (path.length) assert.equal(act(kitchens, i, command(0), now).ok, false);
    for (const [x, y] of path) {
      const p = get(i).s.p;
      execute(kitchens, i, {
        op: 'step',
        x: x - p.x,
        y: y - p.y
      });
    }
    const before = get(i).points;
    const current = () => Q.activeJob(get(i).q);
    const steps = Q.recipe(ticket).steps;
    if (type === 'cold') assert.deepEqual(steps.slice(-4).map(t => t.label), ['Take lid', 'Fit lid', 'Add straw', 'Place on shelf']);
    if (type === 'hot') assert.deepEqual(steps.slice(-3).map(t => t.label), ['Take lid', 'Fit lid', 'Place on shelf']);
    for (let idx = 0; idx < steps.length; idx++) {
      const t = steps[idx];
      assert.equal(current().prep.index, idx);
      const supply = Q.needsStock(current(), t);
      if (supply && Q.stockState(kitchens.s, supply).count === 0) {
        const wrong = command(t.choices.indexOf(t.label));
        assert(!act(kitchens, i, wrong, now).ok);
        assert.equal(current().prep.index, idx);
        assert.equal(current().prep.start, null);
        execute(kitchens, i, refillCmd(kitchens.s, supply));
        assert.equal(current().prep.index, idx);
      }
      if (type === 'burger' && idx === 1) {
        const flip = current().prep.start;
        assert.equal(flip, now);
        execute(kitchens, i, command(0));
        assert.equal(current().prep.start, flip);
        setClock(flip + Math.floor(t.ms * .7));
      } else if (t.ms) {
        const energy = get(i).s.p.energy,
          otherEnergy = get(1 - i).s.p.energy;
        execute(kitchens, i, command(0));
        execute(kitchens, i, command(0));
        assert.equal(get(i).s.p.energy, energy);
        assert.equal(current().prep.index, idx);
        execute(kitchens, i, command(0));
        setClock(now + t.ms);
        tick(kitchens, now);
        const after = Math.max(0, energy - {
          hot: 5,
          cold: 0,
          fries: 8,
          burger: 10
        }[type]);
        assert.equal(get(i).s.p.energy, after);
        assert.equal(current().prep.failed, true);
        assert.match(current().prep.note, type === 'cold' ? /overflowed/ : /energy/);
        tick(kitchens, now + 50);
        tick(kitchens, now + 100);
        execute(kitchens, i, command(0));
        assert.equal(get(i).s.p.energy, after);
        assert.equal(get(1 - i).s.p.energy, otherEnergy);
        assert.equal(current().prep.failed, false);
        assert.equal(current().prep.index, idx);
        execute(kitchens, i, command(0));
        setClock(now + Math.floor(t.ms * .7));
      } else if (t.choices.length > 1) {
        execute(kitchens, i, command(t.choices.findIndex(k => k !== t.label)));
        assert.equal(current().prep.index, idx);
      }
      execute(kitchens, i, command(t.choices.indexOf(t.label)));
    }
    assert.equal(current().closed, true);
    if (type === 'fries' || type === 'burger' || type === 'cold') {
      const item = type === 'burger' ? 'sauce' : type === 'fries' ? type : round === 0 ? 'cola' : 'lemon';
      assert.equal(current().prep.drawn, item);
    }
    assert(get(i).points > before);
    assert.equal(get(1 - i).s.score, get(i).s.score);
    assert.equal(act(kitchens, i, command(0), now).ok, false);
    assert.equal(meal.parts[slot].state, 'ready');
    assert.equal(Q.meals(kitchens.q).length, 3);
    kitchens.players[packer].seen = now;
    execute(kitchens, packer, pull(slot));
    assert.equal(meal.parts[slot].state, 'packed');
    assert(!act(kitchens, packer, pull(slot), now).ok);
  }
  if (meal.parts.length === 5) {
    assert(!act(kitchens, packer, pull(0), now).ok);
    execute(kitchens, packer, pull(4));
  }
  assert.equal(kitchens.q.served || 0, round);
  execute(kitchens, packer, pull(6));
  assert.equal(kitchens.q.served, round + 1);
  assert(!act(kitchens, packer, pull(6), now).ok);
  assert(!Q.meals(kitchens.q).some(m => m.orderId === orderId));
  assert.equal(Q.meals(kitchens.q).length, 3);
}
assert.equal(kitchens.q.completed, 16);
assert.equal(kitchens.s.score, kitchens.players.reduce((sum, p) => sum + p.points, 0));
console.log('PASS 12 products + 4 handoffs, timed cooking, two players pulling in parallel, no early or duplicate handoff');
const tired = {
    energy: 3
  },
  late = {
    type: 'burger',
    prep: {
      start: 1000,
      index: 0,
      misses: 0
    }
  };
assert.equal(Q.expireOrder(late, tired, 5899), false);
assert.equal(Q.expireOrder(late, tired, 5900), true);
assert.equal(tired.energy, 0);
assert.equal(Q.expireOrder(late, tired, 6000), false);
assert.equal(late.prep.misses, 1);
console.log('PASS lid order, per-player injuries, energy floor, cold overflow, early stop and timeout deduplication');
{
  const room = create(now);
  join(room, now);
  const [a, b] = Q.meals(room.q);
  execute(room, 0, {
    op: 'claim',
    job: a.id
  });
  travel(room, 0, 'assembly');
  assert(!act(room, 0, {
    op: 'cook',
    choice: 6,
    job: a.id
  }, now).ok);
  assert(!act(room, 1, {
    op: 'cook',
    choice: 3,
    job: a.id
  }, now).ok);
  execute(room, 0, {
    op: 'cook',
    choice: 3,
    job: a.id
  });
  assert.equal(b.parts[3].state, 'ready');
  assert.equal(a.parts[3].state, 'packed');
  const burger = b.parts[0].job;
  execute(room, 1, {
    op: 'claim',
    job: burger
  });
  travel(room, 1, 'grill');
  const cook = {
    op: 'cook',
    job: burger,
    choice: 0
  };
  execute(room, 1, cook);
  setClock(now + 3100);
  execute(room, 1, cook);
  const patty = room.q.jobs.find(j => j.id === burger);
  assert.equal(patty.prep.start, now);
  setClock(now + 4000);
  tick(room, now);
  assert(patty.prep.failed);
  execute(room, 1, cook);
  assert.equal(patty.prep.index, 0);
  assert.equal(b.parts[0].state, 'waiting');
  console.log('PASS ticket isolation, early handoff refusal and automatic second-side overrun');
}

// Select first, change the selection, then cook. A wrong pick is editable
// and cannot fill a box or start a pour, even after a round trip to a room.
for (const [id, type] of [[101, 'cold'], [102, 'cold'], [103, 'hot'], [101, 'fries'], [102, 'fries'], [103, 'fries']]) {
  const room = create(now);
  join(room, now);
  const ticket = Q.meals(room.q).find(t => t.orderId === id);
  const job = ticket.parts.find(t => t.type === type).job;
  const j = room.q.jobs.find(t => t.id === job);
  const pick = (field, choice) => ({
    op: 'pick',
    job,
    field,
    choice
  });
  const cook = choice => execute(room, 0, {
    op: 'cook',
    job,
    choice
  });
  execute(room, 0, {
    op: 'claim',
    job
  });
  const steps = Q.recipe(j).steps,
    options = steps.filter(t => t.field).reverse();
  const cmd = pick(options[0].field, 0);
  if (!E.adjacent(snapshot(room, 0, now).s, j.target)) assert(!act(room, 0, cmd, now).ok);
  travel(room, 0, j.target);
  if (id === 102 && type === 'cold') execute(room, 0, refillCmd(room.s, 'lemon'));
  assert(!act(room, 1, cmd, now).ok);
  assert(!act(room, 0, pick('invalid', 0), now).ok);
  assert(!act(room, 0, pick(options[0].field, 3), now).ok);
  const select = (t, i) => {
    execute(room, 0, pick(t.field, i));
    const other = snapshot(room, 1, now).q.jobs.find(item => item.id === job);
    assert.equal(Q.selections(other)[t.field], t.choices[i]);
  };
  for (const t of options) {
    for (let i = 0; i < t.choices.length; i++) select(t, i);
    select(t, t.choices.indexOf(t.label));
    assert.equal(j.prep.index, 0);
  }
  cook(steps[0].choices.indexOf(steps[0].label));
  if (type === 'fries') {
    cook(0);
    const start = j.prep.start;
    select(options[0], (j.variant + 1) % 3);
    assert.equal(j.prep.start, start);
    setClock(start + 3900);
    cook(0);
    cook(0);
    cook(0);
    assert.equal(j.prep.index, 4);
    select(options[0], j.variant % 3);
  }
  const gate = steps.findLastIndex(t => t.field) + 1;
  assert.equal(j.prep.index, gate);
  for (const t of options) {
    select(t, t.choices.findIndex(label => label !== t.label));
    assert.equal(j.prep.index, steps.indexOf(t));
    assert.equal(j.prep.start, null);
    select(t, t.choices.indexOf(t.label));
    assert.equal(j.prep.index, gate);
  }
  cook(0);
  assert(!act(room, 0, cmd, now).ok);
  if (type === 'fries') assert.equal(steps[j.prep.index].label, 'Place on shelf');else assert.equal(j.prep.start, now);
}
console.log('PASS editable small/medium/large boxes, running fryer, both cold drinks, hot drinks, ice toggles, co-op visibility and locking');
