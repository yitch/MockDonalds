// SPDX-License-Identifier: AGPL-3.0-only
import { visit } from './visitors.js';
import { reply, error, denied, busy } from './http.js';
import { quota } from './limits.js';
import { digest, loadRoom } from './credentials.js';
import { Q } from '../engine.js';
import { tick } from '../room.js';

// Diners get only their own ticket status. No player snapshots or staff tokens.
export async function diner({
  db,
  query,
  ip,
  now
}, b) {
  const doorHash = await digest(b.door);
  let counted = false;
  const key = await digest(b.customer);
  if (b.op === 'order' && !(await quota(db, 'order:' + (await digest(Math.floor(now / 3600000) + '/' + ip)), 160, now, 60000))) return busy();
  for (let n = 0; n < 6; n++) {
    const row = await query('SELECT rev,state FROM rooms WHERE id=? AND expires>?', b.room, now).first();
    if (!row) return denied();
    const world = await loadRoom(row);
    if (world.doorHash !== doorHash) return denied();
    if (b.op === 'visit') {
      tick(world,now);
      const floor = await visit(world,b,key,row,query,now);
      if (floor) return floor;
      continue;
    }
    const {
        q,
        s
      } = world,
      guests = world.diners ??= {};
    const current = guests[key];
    const waiting = id => q.waiting?.findIndex(j => j.orderId === id) ?? -1;
    let meals = Q.meals(q);
    const enRoute = id => q.runs?.find(run => run.orderId === id && run.arrival > now);
    const pending = id => waiting(id) >= 0 || meals.some(m => m.orderId === id) || !!enRoute(id);
    function receipt(orderId) {
      const slot = waiting(orderId),
        meal = meals.find(m => m.orderId === orderId);
      const run = enRoute(orderId);
      const table = guests[key].table || 0;
      return reply({
        orderId, table, ...(run ? { remaining: Math.ceil((run.arrival - now) / 1000) } : {}),
        meal: guests[key].meal,
        status: slot >= 0 ? 'Queued' : run ? 'Delivering' : !meal ? (table ? 'Delivered' : 'Served') : meal.parts.some(t => t.state === 'waiting') ? 'Cooking' : 'Packing',
        position: slot + 1,
        ready: meal ? meal.parts.filter(t => !t.extra && t.state !== 'waiting').length : slot < 0 ? 3 : 0
      });
    }
    if (current && (b.op === 'status' || pending(current.orderId))) return receipt(current.orderId);
    if (b.op === 'status') return reply({
      status: 'Welcome'
    });
    tick(world, now);
    if (s.done) return error(409, 'Between shifts. Please try again shortly.');
    const entries = Object.entries(guests);
    if (current && now - current.at < 10000) return busy();
    if (entries.length >= 128 && !current) {
      const old = entries.filter(([, v]) => !pending(v.orderId)).sort((a, b) => a[1].at - b[1].at)[0];
      if (!old) return error(409, 'The queue is full. Try again later.');
      delete guests[old[0]];
    }
    if (!counted) {
      if (!(await quota(db, 'room-orders:' + b.room, 160, now, 60000))) return busy();
      counted = true;
    }
    const orderId = Q.admit(q, s, b.variant, b.table);
    const meal = Q.menu(b.variant).name;
    guests[key] = {
      orderId,
      at: now,
      table: b.table || 0,
      meal
    };
    const res = await query('UPDATE rooms SET state=?,rev=rev+1 WHERE id=? AND rev=? AND expires>?', JSON.stringify(world), b.room, row.rev, now).run();
    if (res.meta.changes) {
      meals = Q.meals(q);
      return receipt(orderId);
    }
  }
  return error(409, 'Busy counter. Please retry.');
}
