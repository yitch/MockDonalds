// SPDX-License-Identifier: AGPL-3.0-only
import { reply, error, denied, busy } from './http.js';
import { digest, random, loadRoom, toggleDoor } from './credentials.js';
import { act, tick, snapshot, release } from '../room.js';

// A revision check guards every mutation. A concurrent winner forces reauthorization.
function staffSeat(row, room, hash) {
  if (row.host === hash) return 0;
  if (row.guest === hash && !room.keys?.[1]) return 1;
  return [1, 2, 3].find(slot => room.keys?.[slot] === hash);
}
export async function staff({
  query,
  now
}, b, auth) {
  if (!auth || !/^[0-9a-f]{64}$/.test(auth)) return denied();
  const hash = await digest(auth);
  for (let n = 0; n < 5; n++) {
    const row = await query('SELECT rev,state,host,guest FROM rooms WHERE id=? AND expires>?', b.room, now).first();
    if (!row) return denied();
    const room = await loadRoom(row);
    const i = staffSeat(row, room, hash);
    const a = room.players[i];
    if (!a || a.vacant) return denied();
    if (['doors', 'invite'].includes(b.op) && i !== 0) return denied();
    const write = b.op !== 'poll' || now - a.seen > 6500;
    if (b.op !== 'poll' && a.seq + 1 !== b.seq) return error(409, 'Game updated. Reconnecting.');
    if (b.op !== 'poll' && b.op !== 'leave' && now - a.last < (b.op === 'step' ? 75 : 240)) return busy();
    tick(room, now);
    a.seen = now;
    let result = {},
      sql = '';
    if (b.op === 'invite') {
      if (![1, 2, 3].some(k => !room.players[k] || room.players[k].vacant)) {
        const slot = [1, 2, 3].find(k => !room.players[k].seen);
        if (!slot) return error(409, 'All four staff slots are taken.');
        room.players[slot].vacant = true;
        if (room.keys) delete room.keys[slot];
        if (slot === 1) sql = ',guest=NULL';
      }
      room.inviteUsed = false;
      const fresh = random(16);
      a.seq = b.seq;
      a.last = now;
      const changed = await query('UPDATE rooms SET invite=?,state=?,rev=rev+1' + sql + ' WHERE id=? AND rev=? AND expires>?', await digest(fresh), JSON.stringify(room), b.room, row.rev, now).run();
      if (!changed.meta.changes) continue;
      return reply({
        ...snapshot(room, i, now),
        ok: true,
        invite: fresh
      });
    }
    if (b.op === 'leave') {
      if (i === 0) {
        const res = await query('DELETE FROM rooms WHERE id=? AND rev=? AND host=?', b.room, row.rev, hash).run();
        if (!res.meta.changes) continue;
        return reply({
          left: true
        });
      }
      release(room, i);
      a.vacant = true;
      if (room.keys) delete room.keys[i];
      if (i === 1) sql = ',guest=NULL';
    } else if (b.op === 'doors') {
      result = await toggleDoor(room);
      a.seq = b.seq;
      a.last = now;
    } else if (b.op !== 'poll') {
      a.seq = b.seq;
      result = act(room, i, b, now);
      a.last = now;
    }
    if (write) {
      const res = await query('UPDATE rooms SET state=?,rev=rev+1' + sql + ' WHERE id=? AND rev=? AND expires>?', JSON.stringify(room), b.room, row.rev, now).run();
      if (!res.meta.changes) continue;
    }
    if (b.op === 'leave') return reply({
      left: true
    });
    return reply({
      ...snapshot(room, i, now),
      ...result
    });
  }
  return error(409, 'Game updated. Reconnecting.');
}
