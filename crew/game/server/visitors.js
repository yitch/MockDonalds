// SPDX-License-Identifier: AGPL-3.0-only
import { arrival, play, visible } from '../simulation/dining.js';
import { attach, save } from './players.js';
import { Q } from '../engine.js';
import { reply, error, busy } from './http.js';
import { burst } from './limits.js';

// Only anonymous sprites cross the room boundary, never receipt keys.
export function refreshVisitors(room,now) {
  if (!room.visits) return;
  const guests = [];
  for (const [key,p] of Object.entries(room.visits)) {
    if (now-p.seen >= 20000) delete room.visits[key];
    else guests.push(visible(p,now));
  }
  room.s.visitors=guests;
}

export async function visit(world,b,key,row,query,now) {
  const {s,q,players}=world;
  const visits=world.visits ??= {};
  const p=visits[key] || arrival();
  if (!visits[key] && Object.keys(visits).length>=128) return error(409,'Dining room full. Try again soon.');
  const others=Object.values(visits).filter(v=>v!==p);
  const write=b.action!=='look' || !p.seen || now-p.seen>=6500;
  let message='';
  if (write) {
    if (b.action!=='look' && now-p.moved<105) return busy();
    if (!visits[key] && !burst('arrivals:'+b.room,now,128)) return busy();
    visits[key]=p;
    p.seen=now;
    if (b.action!=='look') p.moved=now;
    message=play(s,p,b.action,now,others);
    refreshVisitors(world,now);
    if (b.action==='spill' || b.action==='crumbs') {
      attach(world,0);
      Q.sync(q,s);
      save(world,0);
    }
    const result=await query('UPDATE rooms SET state=?,rev=rev+1 WHERE id=? AND rev=? AND expires>?',
      JSON.stringify(world),b.room,row.rev,now).run();
    if (!result.meta.changes) return null;
  }
  const staff=players.filter(a=>a.seen && !a.memo && !a.vacant).map(a=>({
    x:a.p.x, y:a.p.y, wave:a.speech?.code===0 && a.speech.until>now
  }));
  for (const u of s.ops?.units || []) if (!u.human) staff.push(u);
  if (!s.noBuddy) staff.push(s.npc);
  return reply({
    me:visible(p,now), others:others.map(o=>visible(o,now)), message,
    staff:staff.filter(a=>a.y>=5 && a.x>=3 && a.x<=15).map(({x,y,wave})=>({x,y,wave:!!wave})),
    tables:s.tables, spill:s.spill, puddles:s.puddles||[],
    regulars:s.customers.map(g=>Number(g.table.slice(1)))
  });
}
