// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { Q, E } from '../engine.js';
import { create, join, snapshot, act } from '../room.js';
import { now, send, execute, doStep, setClock } from './helpers.mjs';
// Optional names and timed reactions are scoped to a seat. Polling cannot replay a bubble.
{
  setClock(now + 3700000);
  const host = await send({
    op: 'create',
    nick: 'Yi Chiao'
  });
  const guest = await send({
    op: 'join',
    invite: host.invite,
    nick: '小陈'
  });
  const room = host.room,
    watch = {
      op: 'poll',
      room
    };
  assert.equal(guest.other.p.nick, 'Yi Chiao');
  assert.equal((await send(watch, host.token)).other.p.nick, '小陈');
  const rename = {
    op: 'rename',
    room,
    seq: 1,
    nick: 'Jo-Anne'
  };
  for (const nick of ['\u202Eabc', '<img>', null, {}, 'name\n', '1234567890123', '  ', 'hello\u200B']) await send({
    ...rename,
    nick
  }, host.token, {}, 400);
  await send({
    ...rename,
    seat: 1
  }, host.token, {}, 400);
  const renamed = await send(rename, host.token);
  assert.equal(renamed.s.p.nick, 'Jo-Anne');
  assert.equal(renamed.other.p.nick, '小陈');
  const say = {
    op: 'say',
    room,
    seq: 2,
    code: 2
  };
  setClock(now + 500);
  for (const code of [-1, 8, '👋', false, 2.1, {}]) await send({
    ...say,
    code
  }, host.token, {}, 400);
  await send({
    ...say,
    until: now + 999999
  }, host.token, {}, 400);
  const said = await send(say, host.token);
  assert(said.ok);
  assert.equal(said.s.p.speech.until, now + 5000);
  await send(say, host.token, {}, 409);
  const got = await send(watch, guest.token);
  assert.equal(got.other.p.nick, 'Jo-Anne');
  assert.equal(got.s.p.speech, null);
  assert.equal(got.other.p.speech.code, 2);
  assert.equal(got.s.score, 0);
  assert.equal(got.s.t, 0);
  assert(!got.q.started);
  assert.equal(got.s.p.energy, 100);
  setClock(now + 300);
  assert.equal((await send({
    ...say,
    seq: 3
  }, host.token)).ok, false);
  setClock(now + 4800);
  assert.equal((await send(watch, guest.token)).other.p.speech, null);
  assert.equal((await send({
    ...rename,
    nick: '',
    seq: 4
  }, host.token)).s.p.nick, '');
  assert.equal((await send(watch, guest.token)).other.p.nick, '');
  assert.equal(Q.thought({
    energy: 12
  }, null)[0], '😴');
  assert.equal(Q.thought(guest.s.p, {
    type: 'fries'
  })[0], '🍟');
  assert.equal(Q.thought(guest.s.p, {
    type: 'bin'
  }, {
    station: 'wash'
  })[0], '🧼');
  console.log('PASS multilingual names, invalid input, independent seats, signal delivery, expiry, cooldown and unchanged shift');
}
{
  // Both clients can explore before accepting a job. Only the room decides when costs apply.
  setClock(now + 3700000);
  const host = await send({
      op: 'create'
    }),
    guest = await send({
      op: 'join',
      invite: host.invite
    });
  const room = host.room;
  const move = {
    op: 'step',
    room,
    x: 1,
    y: 0,
    seq: 1
  };
  let state = await send(move, host.token);
  assert(state.ok);
  assert.equal(state.s.p.x, 4);
  assert.equal(state.s.p.energy, 100);
  assert.equal(state.s.t, 0);
  assert.equal(state.s.steps, 0);
  assert(!state.q.started);
  assert.equal(state.q.active, null);
  state = await send({
    ...move,
    x: 0,
    y: -1
  }, guest.token);
  assert(state.ok);
  assert.equal(state.other.p.x, 4);
  assert.equal(state.s.p.y, 6);
  setClock(now + 1000);
  state = await send({
    ...move,
    seq: 2,
    x: 0,
    y: -1
  }, host.token);
  assert(state.ok);
  assert.equal(state.s.t, 0);
  setClock(now + 300);
  state = await send({
    ...move,
    seq: 3,
    x: 0,
    y: -1
  }, host.token);
  assert(!state.ok);
  assert.equal(state.s.p.y, 5);
  assert.equal(state.s.t, 0);
  setClock(now + 300);
  assert((await send({
    op: 'claim',
    job: 3,
    room,
    seq: 4
  }, host.token)).ok);
  setClock(now + 300);
  await send({
    ...move,
    seq: 2,
    onShift: false
  }, guest.token, {}, 400);
  state = await send({
    ...move,
    seq: 2
  }, guest.token);
  assert(state.ok && state.s.p.energy < 100 && state.q.started && state.s.t > 0);
  assert.equal(state.s.steps, 1);
  console.log('PASS free walking in both seats, collisions, shared start and server-owned costs');
}

// Stacks belong to the cook, and a pending ticket does not start a second timer.
{
  const room = create(now);
  join(room, now);
  const state = (seat = 0) => snapshot(room, seat, now);
  const pending = seat => Q.line(state(seat).q, seat).map(j => j.id);
  execute(room, 0, {
    op: 'tables'
  });
  assert.equal(state().q.active.target, 't1');
  assert.deepEqual(pending(0), [2]);
  assert(!act(room, 1, {
    op: 'claim',
    job: 2
  }, now).ok);
  assert(!act(room, 0, {
    op: 'queue',
    job: 2
  }, now).ok);
  assert(!act(room, 1, {
    op: 'unqueue',
    job: 2
  }, now).ok);
  execute(room, 0, {
    op: 'queue',
    job: 3
  });
  const coffee = room.q.jobs.find(j => j.type === 'hot').id;
  execute(room, 0, {
    op: 'queue',
    job: coffee
  });
  assert.deepEqual(pending(0), [2, 3, coffee]);
  assert(!room.q.jobs.find(j => j.id === coffee).prep);
  let visited = [];
  for (let step = 0; step < 350; step++) {
    const v = state(),
      id = v.q.active.jobId;
    if (visited.at(-1) !== id) {
      // Check each table at handoff. New customers can dirty it again during the next job.
      if (id === 2) assert.equal(v.s.tables.t1, 0);
      if (id === 3) {
        assert.equal(v.s.tables.t2, 0);
        assert.equal(v.s.p.equipped, 'blue');
      }
      visited.push(id);
    }
    if (id === coffee) break;
    if (!doStep(room, 0)) break;
  }
  assert.deepEqual(visited, [1, 2, 3, coffee]);
  assert.equal(state().q.completed, 3);
  assert.equal(room.s.score, room.players[0].points);
  assert.deepEqual(state().q.history.map(h => h.target), ['t1', 't2', 'spill']);
  assert.equal(Q.activeJob(state().q).due, state().s.t + 85);
  assert.equal(Q.activeJob(state().q).owner, 0);
  assert.deepEqual(pending(0), []);
  console.log('PASS two tables, mop and coffee in order with separate scoring and deferred kitchen timer');
}
{
  setClock(now + 3700000);
  const host = await send({
      op: 'create'
    }),
    guest = await send({
      op: 'join',
      invite: host.invite
    }),
    room = host.room;
  const cmd = (op, job, seq, seat = host) => {
    setClock(now + 400);
    return send({
      op,
      job,
      seq,
      room
    }, seat.token);
  };
  assert((await cmd('tables', undefined, 1)).ok);
  assert(!(await cmd('queue', 2, 1, guest)).ok);
  assert(!(await cmd('unqueue', 2, 2, guest)).ok);
  assert((await cmd('unqueue', 2, 2)).ok);
  assert((await cmd('claim', 2, 3, guest)).ok);
  assert((await cmd('queue', 3, 3)).ok);
  assert(!(await cmd('claim', 3, 4, guest)).ok);
  assert((await cmd('queue', 6, 5, guest)).ok);
  const q = (await send({
    op: 'poll',
    room
  }, host.token)).q;
  assert.deepEqual(Q.line(q, 0).map(j => j.id), [3]);
  assert.deepEqual(Q.line(q, 1).map(j => j.id), [6]);
  await send({
    op: 'queue',
    room,
    job: 4,
    seq: 4,
    owner: 1
  }, host.token, {}, 400);
  await send({
    op: 'queue',
    room,
    job: 3,
    seq: 3
  }, host.token, {}, 409);
  setClock(now + 46000);
  assert((await cmd('claim', 3, 6, guest)).ok);
  console.log('PASS independent co-op queues, removals, seat checks, replay protection and disconnect release');
}

// Real requests exercise station validation as well as the gameplay rules.
{
  setClock(now + 3700000);
  const host = await send({
      op: 'create'
    }),
    room = host.room;
  let seq = 0;
  const command = body => {
    setClock(now + 320);
    return send({
      ...body,
      room,
      seq: ++seq
    }, host.token);
  };
  const step = (x, y = 0) => command({
    op: 'step',
    x,
    y
  });
  const work = station => command({
    op: 'work',
    station
  });
  for (const invalid of [{
    op: 'work',
    station: 't9'
  }, {
    op: 'work',
    station: 't2',
    points: 500
  }, {
    op: 'pickup',
    rack: 'cart',
    item: 'trayDirty'
  }, {
    op: 'pickup',
    rack: 'cart',
    item: 'blue',
    seat: 1
  }]) {
    await send({
      ...invalid,
      room,
      seq: 1
    }, host.token, {}, 400);
  }
  assert(!(await work('t2')).ok);
  const gear = await command({
    op: 'pickup',
    item: 'blue',
    rack: 'cart'
  });
  assert(gear.ok && gear.q.started && !gear.q.active);
  assert.equal(gear.s.p.equipped, 'blue');
  for (let i = 0; i < 8; i++) assert((await step(1)).ok);
  const clean = await work('t2');
  assert(clean.ok && clean.points > 0 && !clean.q.active);
  assert.equal(clean.s.tables.t2, 0);
  assert.equal(clean.q.history[0].target, 't2');
  const duplicate = await work('t2');
  assert(!duplicate.ok);
  assert.equal(duplicate.points, clean.points);
  assert.equal(duplicate.s.supplies.sanitiser.amount, 492);
  console.log('PASS unassigned pickup, auto-equip, distance checks, numbered tables and one-time credit through the room API');
}
{
  const room = create(now);
  join(room, now);
  const play = cmd => execute(room, 0, cmd);
  const go = station => {
    const {
      s
    } = snapshot(room, 0, now);
    for (const [x, y] of Q.route(s, E, station)) {
      const p = room.players[0].p;
      play({
        op: 'step',
        x: x - p.x,
        y: y - p.y
      });
    }
  };
  const visit = station => {
    go(station);
    play({
      op: 'work',
      station
    });
  };
  play({
    op: 'tables'
  });
  play({
    op: 'claim',
    job: 2
  });
  assert.deepEqual(Q.line(room.q, 0).map(j => j.id), [1]);
  play({
    op: 'claim',
    job: 1
  });
  assert.deepEqual(Q.line(room.q, 0).map(j => j.id), [2]);
  assert(!act(room, 1, {
    op: 'work',
    station: 't2'
  }, now).ok);
  play({
    op: 'pickup',
    item: 'blue',
    rack: 'cart'
  });
  visit('t2');
  assert.equal(room.players[0].active, 1);
  assert.equal(Q.line(room.q, 0).length, 0);
  assert.equal(room.s.tables.t2, 0);
  assert.equal(room.q.completed, 1);
  visit('t1');
  assert(room.s.wiped.t1);
  assert.equal(room.q.completed, 1);
  visit('t1');
  assert.deepEqual(room.players[0].p.hands, ['blue', 'trayDirty']);
  play({
    op: 'claim',
    job: 3
  });
  assert(!act(room, 1, {
    op: 'queue',
    job: 1
  }, now).ok);
  visit('bin');
  visit('trayReturn');
  assert.equal(room.s.tables.t1, 0);
  assert.equal(room.q.completed, 2);
  assert.equal(room.players[0].active, 3);
  assert.equal(room.players[0].p.equipped, 'blue');
  assert.equal(room.s.score, room.players[0].points);
  assert.deepEqual(room.q.history.map(h => h.target), ['t2', 't1']);
  console.log('PASS reverse table order, wipe before tray pickup, focus changes with a tray, and shared table protection');
}
{
  const s = E.create(),
    q = Q.newState();
  Q.sync(q, s);
  const guide = id => Q.assist(q, s, id);
  assert.equal(guide('t2').station, 'cart');
  assert.equal(guide('spill').item, 'mop');
  assert.equal(guide('toilet').item, 'red');
  assert.equal(guide('inside').item, 'green');
  assert.equal(q.active, null);
  const walk = id => {
    for (const [x, y] of Q.route(s, E, id)) assert(E.move(s, x - s.p.x, y - s.p.y));
  };
  walk('bin');
  assert(Q.work(q, s, 'bin'));
  assert.equal(guide('bin').station, 'waste');
  walk('waste');
  assert(Q.work(q, s, 'waste'));
  assert.equal(guide('bin').station, 'wash');
  walk('wash');
  assert(Q.work(q, s, 'wash'));
  assert.equal(guide('bin').item, 'liner');
  assert.equal(guide('bin').station, 'stock');
  walk('stock');
  assert(E.collect(s, 'liner'));
  assert(E.collect(s, 'green'));
  assert.equal(guide('bin').kind, 'equip');
  assert(E.equip(s, 'liner'));
  assert.equal(guide('bin').station, 'bin');
  walk('bin');
  assert(Q.work(q, s, 'bin'));
  assert.equal(guide('bin'), null);
  assert.equal(q.active, null);
  console.log('PASS contextual supply hints, hand switch, bin disposal and return without pinning a job');
}
