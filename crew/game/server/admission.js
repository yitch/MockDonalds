// SPDX-License-Identifier: AGPL-3.0-only
import { reply, error, denied, busy } from './http.js';
import { quota } from './limits.js';
import { digest, random, loadRoom } from './credentials.js';
import { create, join, tick, snapshot } from '../room.js';

export async function admit({
  db,
  query,
  ip,
  now
}, b) {
  const key = await digest(Math.floor(now / 3600000) + '/' + ip);
  if (!(await quota(db, b.op + key, b.op === 'create' ? 10 : 30, now, 600000))) return busy();
  const token = random(32),
    hash = await digest(token);
  if (b.op === 'create') {
    if (!(await quota(db, 'global-create', 80, now, 60000))) return busy();
    const room = random(16),
      invite = random(16),
      world = create(now, b.nick);
    if (b.preview) world.preview = true;
    const res = await db.batch([query('DELETE FROM quotas WHERE until<=?', now), query('DELETE FROM rooms WHERE expires<=?', now), query('INSERT INTO rooms(id,invite,host,rev,expires,state) SELECT ?,?,?,0,?,? WHERE (SELECT count(*) FROM rooms)<300', room, await digest(invite), hash, now + 3600000, JSON.stringify(world))]);
    if (!res[2].meta.changes) return busy();
    return reply({
      room,
      token,
      invite,
      ...snapshot(world, 0, now)
    });
  }
  const invite = await digest(b.invite);
  for (let n = 0; n < 4; n++) {
    const row = await query('SELECT id,state,rev FROM rooms WHERE invite=? AND expires>?', invite, now).first();
    if (!row) return denied();
    const room = await loadRoom(row);
    tick(room, now);
    const i = join(room, now, b.nick);
    if (i < 0) return denied();
    (room.keys ??= {})[i] = hash;
    room.inviteUsed = true;
    const res = await query('UPDATE rooms SET invite=NULL,state=?,rev=rev+1 WHERE id=? AND rev=? AND invite=? AND expires>?', JSON.stringify(room), row.id, row.rev, invite, now).run();
    if (res.meta.changes) return reply({
      room: row.id,
      token,
      ...snapshot(room, i, now)
    });
  }
  return error(409, 'Please try joining again.');
}
