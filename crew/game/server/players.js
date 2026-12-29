// SPDX-License-Identifier: AGPL-3.0-only
import { syncTeam } from '../jobs/dispatch.js';
import { releaseDesk } from '../jobs/management.js';
import { E, Q } from '../engine.js';

function seat(i, now, nick = "") {
  const p = E.create(42, [0, 2, 1, 3][i]).p;
  if (i) {
    p.x = [3, 10, 6, 13][i];
    p.y = [6, 7, 6, 7][i];
    p.shirt = ['', '#008780', '#7352aa', '#e77e19'][i];
  }
  return {
    nick,
    p,
    tray: {
      source: null,
      parked: false
    },
    steps: 0,
    active: null,
    seen: now,
    seq: 0,
    last: 0,
    points: 0
  };
}
export function create(now, nick = "") {
  const s = E.create(),
    q = Q.newState();
  Q.sync(q, s);
  const room = {
    s,
    q,
    players: [seat(0, now, nick)],
    clock: now
  };
  detach(room);
  return room;
}
export function join(room, now, nick = "") {
  const i = [1, 2, 3].find(i => !room.players[i] || room.players[i].vacant);
  if (i == null) return -1;
  room.players[i] = seat(i, now, nick);
  syncTeam(room.s, room.players);
  E.setBuddy(room.s, !room.s.ops && room.players.filter(b => !b.vacant && b.seen && !b.memo).length === 1);
  Q.stats({
    ...room.s,
    p: room.players[i].p
  }).at = room.s.t;
  return i;
}
function attach(room, i) {
  const {
      s,
      q,
      players
    } = room,
    a = players[i];
  s.p = a.p;
  s.tray = a.tray;
  s.steps = a.steps;
  s.message = '';
  s.claims = q.jobs.filter(j => (j.owner != null || j.queuedBy != null) && !j.closed).map(j => j.target);
  E.setBuddy(s, !s.ops && players.filter(b => !b.vacant && b.seen && !b.memo).length === 1);
  E.population(s);
  s.p.nick = a.nick;
  s.otherTrays = players.filter((p, k) => k !== i && p.tray.source).map(p => p.tray.source);
  s.binBusy = players.some((b, k) => k !== i && (b.p.inv.bag || b.tray.parked && b.p.inv.liner)) || q.jobs.some(j => j.type === 'bin' && !j.closed && j.owner != null && j.owner !== i);
  for (const g of s.gear) if (g.loc === 'seat' + i) g.loc = 'player';
  q.active = q.jobs.find(j => j.id === a.active)?.quest || null;
  if (q.active) q.active.cursor = 0;
  s.events = [];
  s.trail = [];
}
function detach({
  s,
  q
}) {
  delete s.p;
  delete s.tray;
  delete s.steps;
  delete s.message;
  delete s.claims;
  delete s.binBusy;
  delete s.otherTrays;
  s.events = [];
  s.trail = [];
  q.active = null;
}
function save(room, i) {
  const {
      s,
      q,
      players
    } = room,
    a = players[i];
  a.steps = s.steps;
  a.tray = s.tray;
  a.active = q.active?.jobId ?? null;
  for (const g of s.gear) if (g.loc === 'player') g.loc = 'seat' + i;
  q.jobs = q.jobs.filter(j => !j.closed || players.some(p => p.active === j.id));
  q.history = q.history.slice(-6);
  detach(room);
}
export function release(room, i) {
  const {
      s,
      q,
      players
    } = room,
    a = players[i];
  if (!a) return;
  releaseDesk(s, i);
  for (const j of Q.line(q, i)) Q.unqueue(q, j.id, i);
  for (const j of q.jobs) if (j.owner === i && !j.closed) {
    delete j.owner;
    if (j.prep) {
      if (j.type === 'burger' && j.prep.start != null) j.prep.index = 0;
      j.prep.start = null;
      j.prep.failed = false;
      j.prep.note = '';
    }
    if (!j.quest.step) j.quest = null;
  }
  for (const g of s.gear) if (g.loc === 'seat' + i) {
    g.loc = g.type === 'mop' ? 'cart' : 'stock';
    const rack = s.staged[g.loc];
    rack[g.type] = (rack[g.type] || 0) + 1;
  }
  s.stock.liner += a.p.inv.liner;
  if (a.tray.source) {
    // A departing player leaves any unfinished tray for the remaining crew.
    if (a.p.inv.trayDirty || a.tray.parked || s.wiped?.[a.tray.source]) s.tables[a.tray.source] = 2;
  }
  if (a.p.inv.bag) {
    s.binLined = true;
    s.bin = 100;
    for (const j of q.jobs) if (j.type === 'bin' && !j.closed && j.owner == null) j.quest = null;
  }
  const reset = seat(i, 0);
  Object.assign(a, {
    speech: null,
    p: {
      ...reset.p,
      xp: a.p.xp || 0,
      stats: a.p.stats,
      energy: a.p.energy,
      dirty: a.p.dirty
    },
    tray: reset.tray,
    active: null,
    seen: 0
  });
  syncTeam(s, room.players);
  E.setBuddy(s, !s.ops && room.players.filter(b => !b.vacant && b.seen && !b.memo).length === 1);
}
export { seat, attach, detach, save };
