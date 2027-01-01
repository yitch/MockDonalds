// SPDX-License-Identifier: AGPL-3.0-only
import { obstruct } from '../simulation/dining.js';
import { dispatchAction, mayWork } from '../jobs/dispatch.js';
import { isPreviewHost, manage } from '../jobs/management.js';
import { E, Q } from '../engine.js';
import { attach, detach, save, release } from './players.js';

function punch(room, i, now) {
  const a = room.players[i];
  if (a.memo || a.vacant) return;
  attach(room, i);
  a.memo = Q.memo(room.q, room.s);
  detach(room);
  release(room, i);
  a.seen = now;
}
function resume(room, a) {
  a.memo = null;
  delete a.p.stats;
  const stats = Q.stats({
    p: a.p,
    shiftStart: room.s.t,
    shiftNumber: room.s.shiftNumber
  });
  stats.at = room.s.t;
}
export function act(room, i, cmd, now) {
  const {
      s,
      q,
      players
    } = room,
    a = players[i];
  if (cmd.op === 'punch') {
    if (a.memo || !s.done && !E.adjacent({
      ...s,
      p: a.p
    }, 'office')) return {
      ok: false,
      feedback: 'Walk to the time clock first.'
    };
    punch(room, i, now);
    return {
      ok: true
    };
  }
  if (cmd.op === 'next' && s.done && s.t < s.day) {
    for (const [k, b] of players.entries()) if (!b.vacant) {
      const seen = b.seen;
      punch(room, k, now);
      b.seen = seen;
    }
    attach(room, i);
    E.nextShift(s);
    detach(room);
    room.clock = now;
    s.baseScore = s.score;
    s.baseOrders = q.served || 0;
    resume(room, a);
    return {
      ok: true
    };
  }
  if (a.memo) {
    if (cmd.op !== 'resume' || s.done) return {
      ok: false,
      feedback: 'Clock in first.'
    };
    resume(room, a);
    return {
      ok: true
    };
  }
  if (['assign', 'complain', 'dismiss', 'resolveCase'].includes(cmd.op)) {
    return dispatchAction(s, q, players, i, cmd);
  }
  if (!mayWork(s, q, i, cmd)) return { ok: false, feedback: 'Station unavailable. Check your jobs.' };
  if (['manage', 'staff', 'dispatch', 'practice'].includes(cmd.op)) {
    return manage({
      s, q, players, player: a.p, seat: i, preview: isPreviewHost(room, i),
      crew: players.filter(member => !member.vacant && member.seen && !member.memo).map(member => member.p)
    }, cmd);
  }
  // A social action cannot advance a task, spend energy or start the clock.
  if (cmd.op === 'rename' || cmd.op === 'say') {
    if (cmd.op === 'rename') {
      if (!Q.nameOK(cmd.nick)) return {
        ok: false
      };
      a.nick = cmd.nick;
    } else {
      if (!Number.isInteger(cmd.code) || !Q.signals[cmd.code]) return {
        ok: false
      };
      if (a.speech?.until > now + Q.sayMs - 1200) return {
        ok: false,
        feedback: 'Give it a second before sending another emoji.'
      };
      a.speech = {
        code: cmd.code,
        until: now + Q.sayMs
      };
      if (cmd.code === 0) E.greet(s);
    }
    a.last = now;
    return {
      ok: true
    };
  }
  attach(room, i);
  const before = s.score,
    old = Q.activeJob(q),
    o = Q.objective(q, s);
  let ok = false,
    msg = '';
  if (s.done) {
    msg = 'This shift has finished.';
  } else if (cmd.op === 'queue' || cmd.op === 'unqueue' || cmd.op === 'tables') {
    if (cmd.op === 'tables') ok = Q.stackTables(q, s, i) > 0;else if (cmd.op === 'queue') ok = Q.addJob(q, s, cmd.job, i);else ok = Q.unqueue(q, cmd.job, i);
    if (!ok) msg = 'Job unavailable. Check the updated list.';
  } else if (cmd.op === 'claim') {
    const j = q.jobs.find(j => j.id === cmd.job && !j.closed);
    if (!j || Q.reserved(j, i)) msg = 'That job is already taken or finished.';else if (s.otherTrays.includes(j.target) || j.type === 'bin' && s.binBusy) msg = 'A teammate is working here.';else if (Q.select(q, s, cmd.job)) {
      if (old && old !== j && !old.closed) delete old.owner;
      j.owner = i;
      ok = true;
      msg = 'Job accepted.';
    }
  } else if (cmd.op === 'step') {
    if (obstruct(s,a,a.p.x+cmd.x,a.p.y+cmd.y,now)) msg = 'Customer in the way! Step again to squeeze past.';
    else ok = E.move(s, cmd.x, cmd.y, q.started);
  } else if (cmd.op === 'pickup') ok = E.collect(s, cmd.item, cmd.rack);else if (cmd.op === 'work') ok = Q.work(q, s, cmd.station, i);else if (cmd.op === 'restock' || cmd.op === 'handoff') ok = Q.restock(q, s, cmd.item, cmd.round, cmd.moves, cmd.op === 'handoff', i);else if (cmd.op === 'tidy') ok = Q.tidy(q, s, cmd.item, cmd.round, cmd.moves, i);else if (!q.started) msg = 'Pick up a tool or interact with a station.';else if (cmd.op === 'pick' && old?.owner === i && old.id === cmd.job) ok = Q.pick(q, s, cmd.job, cmd.field, cmd.choice);else if (cmd.op === 'cook' && old?.owner === i && old.id === cmd.job) ok = Q.cook(q, s, cmd.job, cmd.choice, now);else if (cmd.op === 'rest' && s.p.energy < 99) ok = E.rest(s);else if (cmd.op === 'equip' && s.p.hands[cmd.hand]) ok = E.equip(s, s.p.hands[cmd.hand], cmd.hand);else if (cmd.op === 'drop' && s.p.inv[cmd.item]) ok = E.place(s, cmd.item, cmd.rack);else if (cmd.op === 'clean' && s.p.inv[cmd.item]) ok = E.washTool(s, cmd.item);else if (cmd.op === 'refill') ok = E.refill(s, cmd.item);else if (cmd.op === 'use' && o && old?.id === cmd.job && old.owner === i && o.kind === cmd.kind && (o.station || '') === cmd.station && (o.item || '') === cmd.item) {
    if (o.kind === 'equip') ok = E.equip(s, o.item);else if (o.kind === 'rest') ok = E.rest(s);else if (o.kind === 'wait') msg = 'Waiting for the station to be available.';else if (o.station && !E.adjacent(s, o.station)) msg = 'Move next to the station first.';else if (o.kind === 'collect') ok = E.collect(s, o.item, o.station);else if (o.kind === 'place') ok = E.place(s, o.item, o.station);else if (o.kind === 'refill') ok = E.refill(s, o.item);else if (o.kind === 'washTool') ok = E.washTool(s, o.item);else if (o.kind === 'act') ok = Q.work(q, s, o.station, i);else if (o.kind === 'resolve') ok = Q.resolve(q, s);
  }
  if (ok) {
    if (cmd.op === 'pickup') q.started = true;
    Q.update(q, s);
    Q.sync(q, s);
    Q.takeNext(q, s, i);
    const gain = s.score - before;
    a.points += gain;
    if (gain) msg = s.message.includes('complete · +') ? s.message : 'Job complete! +' + gain + ' team points';
    a.last = now;
  }
  const feedback = msg || s.message || (ok ? '' : 'Action unavailable. Check your current job.');
  save(room, i);
  return {
    ok,
    feedback
  };
}
