// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { api } from '../api.js';
import { create, tick, join, act } from '../room.js';
import { sql, db, now, send, execute, doStep, setClock } from './helpers.mjs';
const h = await send({
    op: 'create'
  }),
  r = h.room,
  poll = {
    op: 'poll',
    room: r
  };
assert(!JSON.stringify(sql.prepare('SELECT * FROM rooms').get()).includes(h.token));
assert(!JSON.stringify(sql.prepare('SELECT * FROM rooms').get()).includes(h.invite));
const g = await send({
  op: 'join',
  invite: h.invite
});
assert.equal(g.me, 1);
assert.equal(g.room, r);
assert.notEqual(g.token, h.token);
await send({
  op: 'join',
  invite: h.invite
}, '', {}, 403);
await send(poll, '', {}, 403);
await send(poll, g.token, {
  origin: 'https://other.test'
}, 403);
await send(poll, g.token, {
  'content-type': 'text/plain'
}, 415);
await send({
  ...poll,
  padding: 'x'.repeat(520)
}, g.token, {}, 400);
const x = await send({
  op: 'create'
});
await send(poll, x.token, {}, 403);
const claim = {
  op: 'claim',
  room: r,
  seq: 1,
  job: 3
};
await send({
  ...claim,
  score: 5000
}, h.token, {}, 400);
await send({
  ...claim,
  job: '3'
}, h.token, {}, 400);
await send({
  op: 'step',
  room: r,
  seq: 1,
  x: 4,
  y: 0
}, h.token, {}, 400);
// Either player can win a concurrent claim. Use a fresh room for the race
// so the subsequent mop pickup always starts next to the cleaning cart.
const raceHost = await send({
  op: 'create'
});
const raceGuest = await send({
  op: 'join',
  invite: raceHost.invite
});
const pair = await Promise.all([raceHost, raceGuest].map(p => send({
  ...claim,
  room: raceHost.room
}, p.token)));
assert.equal(pair.filter(a => a.ok).length, 1);
assert.equal((await send(claim, h.token)).ok, true);
assert.equal((await send(claim, g.token)).ok, false);
await send(claim, h.token, {}, 409);
setClock(now + 300);
const take = {
  op: 'use',
  kind: 'collect',
  item: 'mop',
  station: 'cart',
  room: r,
  job: 3,
  seq: 2
};
assert.equal((await send(take, g.token)).ok, false);
assert((await send(take, h.token)).ok);
const seen = await send(poll, g.token);
assert.equal(seen.other.p.hands[0], 'mop');
assert.equal(seen.s.staged.cart.mop, 0);
assert.equal(seen.s.p.inv.mop, 0);
assert(!JSON.stringify(seen).includes(h.token));
assert(!JSON.stringify(seen).includes(h.invite));
await send({
  op: 'step',
  room: r,
  x: 1,
  y: 0,
  seq: 3
}, h.token, {}, 429);
setClock(now + 500);
await send({
  op: 'step',
  room: r,
  x: 1,
  y: 0,
  seq: 3
}, h.token);
const guest = await send(poll, g.token);
assert.equal(guest.other.p.x, 4);
setClock(now + 500);
const res = await send({
  op: 'use',
  room: r,
  job: 3,
  seq: 4,
  kind: 'act',
  station: 'spill',
  item: ''
}, h.token);
assert(!res.ok);
assert.equal(res.s.spill, 1);
setClock(now + 46000);
const recovered = await send(poll, g.token);
assert.equal(recovered.other.online, false);
assert.equal(recovered.s.staged.cart.mop, 1);
assert.equal(recovered.q.jobs[2].owner, undefined);
setClock(now + 500);
await send({
  op: 'leave',
  room: r,
  seq: 3
}, g.token);
await send(poll, g.token, {}, 403);
await send({
  op: 'leave',
  room: r,
  seq: 5
}, h.token);
await send(poll, h.token, {}, 403);
setClock(now + 3601000);
await send({
  ...poll,
  room: x.room
}, x.token, {}, 403);
console.log('PASS session isolation, invite reuse, request size, origin, authority, replay, concurrent claims, shared inventory, movement, rate, disconnect, closure, expiry');
for (const jobs of [[3, 6], [1, 4], [5, 2], [1, 2]]) {
  const room = create(now);
  join(room, now);
  jobs.forEach((job, i) => execute(room, i, {
    op: 'claim',
    job
  }));
  for (let t = 0; t < 120; t++) {
    const a = doStep(room, 0),
      b = doStep(room, 1);
    if (!a && !b) break;
  }
  assert.equal(room.q.completed, 2, JSON.stringify(jobs) + ' ' + JSON.stringify(room.q.jobs));
  assert.equal(room.s.score, room.players[0].points + room.players[1].points);
  assert(room.players.every(p => p.points > 0));
  console.log('PASS concurrent job pair', jobs, room.s.score);
}
const own = await send({
    op: 'create'
  }),
  fresh = await send({
    op: 'invite',
    room: own.room,
    seq: 1
  }, own.token);
await send({
  op: 'join',
  invite: own.invite
}, '', {}, 403);
const member = await send({
  op: 'join',
  invite: fresh.invite
});
setClock(now + 400);
await send({
  op: 'invite',
  room: own.room,
  seq: 1
}, member.token, {}, 403);
for (const seq of [2, 3]) {
  setClock(now + 350);
  const code = await send({
    op: 'invite',
    room: own.room,
    seq
  }, own.token);
  const staff = await send({
    op: 'join',
    invite: code.invite
  });
  assert.equal(staff.me, seq);
  assert.equal(staff.others.length, seq);
  assert(!JSON.stringify(staff).includes(code.invite));
}
setClock(now + 350);
await send({
  op: 'invite',
  room: own.room,
  seq: 4
}, own.token, {}, 409);
setClock(now + 47000);
const invite2 = await send({
  op: 'invite',
  room: own.room,
  seq: 4
}, own.token);
await send({
  op: 'poll',
  room: own.room
}, member.token, {}, 403);
assert.equal((await send({
  op: 'join',
  invite: invite2.invite
})).me, 1);
console.log('PASS replacement invites, host-only access, stale session revocation');
const concurrent = await send({
  op: 'create'
});
const joinPrompt = {
  op: 'join',
  invite: concurrent.invite
};
const originalSend = async () => api(new Request('https://unit.test/crew', {
  method: 'POST',
  headers: {
    'x-crew': '1',
    origin: 'https://unit.test',
    'content-type': 'application/json'
  },
  body: JSON.stringify(joinPrompt)
}), db, now);
assert.deepEqual((await Promise.all([originalSend(), originalSend()])).map(r => r.status).sort(), [200, 403]);
const day = create(now);
join(day, now);
execute(day, 0, {
  op: 'claim',
  job: 3
});
for (let i = 0; i < 3; i++) {
  setClock(now + 500000);
  tick(day, now);
  assert(day.s.done);
  assert.equal(day.s.t, (i + 1) * 480);
  if (i < 2) execute(day, 1, {
    op: 'next'
  });
}
assert(!act(day, 1, {
  op: 'next'
}, now).ok);
console.log('PASS simultaneous invite redemption and shared shift rollover');
