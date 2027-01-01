// SPDX-License-Identifier: AGPL-3.0-only
import { refreshVisitors } from './server/visitors.js';
import { runTeam, startTeam, syncTeam, allows, postFor } from './jobs/dispatch.js';
import { eligible, isPreviewHost, releaseDesk } from './jobs/management.js';
import { E, Q } from './engine.js';
import { attach, save, release } from './server/players.js';
import { VERSION } from './version.js';
export { create, join, release } from './server/players.js';
export { act } from './server/actions.js';
export function tick(room, now) {
  refreshVisitors(room,now);
  const owner = room.s.office?.owner;
  if (owner != null && !isPreviewHost(room, owner) &&
      (room.s.office.practiceUntil || !eligible(room.players[owner].p))) {
    releaseDesk(room.s, owner);
  }
  // Managers who already held the keys before the live desk update.
  if (room.s.office?.owner != null && !room.s.ops && !room.s.done) {
    startTeam(room.s, room.q, owner, room.players);
  }
  if (!room.q.nextOrder) {
    const legacy = room.q.jobs.filter(j => Q.counters[j.type]);
    for (const p of room.players) if (legacy.some(j => j.id === p.active)) p.active = null;
    room.q.jobs = room.q.jobs.filter(j => !Q.counters[j.type]);
    room.s.version = VERSION;
    attach(room, 0);
    Q.sync(room.q, room.s);
    save(room, 0);
  }
  // Settle the cook's timer even when the other player is polling.
  if (!room.s.done) for (const j of room.q.jobs) {
    if (j.owner != null && j.prep) Q.expireOrder(j, room.players[j.owner].p, now);
  }
  for (const [i, p] of room.players.entries()) if (p.seen && now - p.seen >= 45000) release(room, i);
  const {
    s,
    q
  } = room;
  if (q.started && !s.done && now > room.clock) {
    attach(room, 0);
    E.advance(s, (now - room.clock) / 1000);
    runTeam(s, q, room.players, now);
    Q.sync(q, s);
    save(room, 0);
  }
  if (q.runs) q.runs = q.runs.filter(run => run.arrival > now);
  room.clock = Math.max(room.clock, now);
}
// Keep per-player diagnostics, inventories and shift stats out of teammate views.
function publicSprite(player) {
  const { name, x, y, skin, shirt, hair, dir, height, style, equipped, hands, xp } = player;
  return { name, x, y, skin, shirt, hair, dir, height, style, equipped, hands, xp };
}

export function snapshot(room, i, now) {
  const copy = structuredClone({
    s: room.s,
    q: room.q,
    players: room.players
  });
  attach(copy, i);
  const {
      s,
      q,
      players
    } = copy,
    a = players[i];
  const identity = seat => ({
    nick: seat.nick || '',
    speech: seat.speech?.until > now ? seat.speech : null
  });
  Object.assign(s.p, identity(a));
  delete s.officeSerial;
  if (s.ops) syncTeam(s, players);
  delete s.unitSerial;
  delete s.issueSerial;
  if (s.ops) {
    if (s.ops.owner === i && !s.ops.incident?.sent) delete s.ops.incident;
    if (s.ops.owner !== i) {
      const { units, incident } = s.ops;
      const unit = units[i];
      if (incident?.seat === i) s.incident = incident;
      if (unit.reply?.until > s.t) s.support = unit.reply;
      if (unit.post !== 'flex') {
        s.lane = unit.post;
        if (unit.post !== 'assembly') {
          q.tickets = Q.meals(q).map(({ orderId, live, parts }) => ({
            orderId, live, parts: parts.filter(t => !t.extra && postFor(t) === unit.post)
          })).filter(m => m.parts.length);
        }
        q.jobs = q.jobs.filter(j => allows(unit.post, j));
        q.history = q.history.filter(j => allows(unit.post, j));
        if (unit.post !== 'floor') delete q.runs;
        delete q.waiting;
        delete s.claims;
        delete s.claimedTarget;
      }
      s.relief = units.filter(u => !u.human).map(({ seat, name, x, y }) => ({ seat, name, x, y }));
      delete s.ops;
    }
  }
  if (isPreviewHost(room, i)) s.previewHost = true;
  // Teammates see the role, never another player's private planning screen.
  if (!eligible(a.p, s.previewHost)) delete s.office;
  else if (s.office && s.office.owner !== i) s.office = { owner: s.office.owner };
  const others = [];
  for (const [k, b] of players.entries()) {
    if (k === i || b.vacant) continue;
    const view = structuredClone({
      s: room.s,
      q: room.q,
      players: room.players
    });
    attach(view, k);
    const job = Q.activeJob(view.q);
    const thought = Q.thought(b.p, view.q.active, Q.objective(view.q, view.s));
    others.push({
      seat: k,
      manager: room.s.office?.owner === k,
      p: {
        ...publicSprite(b.p),
        ...identity(b)
      },
      thought,
      replaceable: !b.seen,
      off: !!b.memo,
      online: !b.memo && !!b.seen && now - b.seen < 16000,
      job: job && !job.closed ? job.target : null,
      points: b.points
    });
  }
  return {
    s,
    q,
    serverNow: now,
    me: i,
    other: others[0] || null,
    others,
    seq: a.seq,
    points: a.points,
    memo: a.memo || null,
    ...(i ? {} : {
      doorId: room.doorId || null,
      invited: !room.inviteUsed
    })
  };
}
