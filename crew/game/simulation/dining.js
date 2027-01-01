// SPDX-License-Identifier: AGPL-3.0-only
// Public side of the counter. The south chair at each table is a player seat.
// NPC regulars use the opposite side.
import { fixtures, distanceTo } from './map.js';

export const tables = fixtures.filter(f => f.kind === 'table');
export const directions = { left:[-1,0], right:[1,0], up:[0,-1], down:[0,1] };
export const arrival = () => ({x:14, y:6, dir:'left', seat:0});
export function chair(n) {
  const t = tables[n-1];
  return {x:t.x + (n % 2 ? 0 : 1), y:t.y+1};
}
export function walkable(x,y) {
  return x>=3 && x<=15 && y>=6 && y<=11 &&
    !fixtures.some(f => f.kind !== 'spill' && distanceTo(f,x,y) === 0);
}
export function pathTo(start, x, y) {
  const queue = [{...start,path:[]}], seen = new Set();
  for (const p of queue) {
    if (p.x === x && p.y === y) return p.path;
    for (const [direction,[dx,dy]] of Object.entries(directions)) {
      const a=p.x+dx, b=p.y+dy, key=b*18+a;
      if (walkable(a,b) && !seen.has(key)) {
        seen.add(key);
        queue.push({x:a,y:b,path:[...p.path,direction]});
      }
    }
  }
  return null;
}
export const sites = s => s?.puddles?.length ? fixtures.concat(s.puddles) : fixtures;
export const wet = (s,id) => id === 'spill' ? !!s.spill : !!s.puddles?.some(p=>p.id===id);
export function dry(s,id) {
  if (id==='spill') s.spill=0;
  else s.puddles = s.puddles.filter(p=>p.id!==id);
}
export function seated(s,id) {
  return s.visitors?.some(v=>'t'+v.seat===id);
}
export const occupied = (s,x,y) => s.visitors?.some(v=>!v.seat && v.x===x && v.y===y);

// First contact stops the worker. An immediate retry lets them squeeze past.
export function obstruct(s,worker,x,y,now) {
  const stop = worker.obstacle;
  delete worker.obstacle;
  if (!occupied(s,x,y) || (stop?.x===x && stop.y===y && now<stop.until)) return false;
  worker.obstacle={x,y,until:now+3400};
  return true;
}
function spillLabel(x,y) {
  const landmarks=fixtures.filter(f=>['table','trayrack','counter'].includes(f.kind));
  const closest=landmarks.sort((a,b)=>distanceTo(a,x,y)-distanceTo(b,x,y))[0];
  return 'Spill by '+closest.label;
}
export function play(s, p, action, now, others) {
  if (Object.hasOwn(directions,action)) {
    const [dx,dy]=directions[action];
    if (!walkable(p.x+dx,p.y+dy)) return 'Stay in the dining room.';
    const stood=p.seat;
    p.seat=0;
    p.x+=dx; p.y+=dy; p.dir=action;
    return stood ? 'You left Table '+stood+'.' : '';
  }
  if (action==='sit') {
    if (p.seat) {
      p.seat=0;
      return 'Standing up.';
    }
    const n=tables.findIndex((_,i)=>distanceTo(chair(i+1),p.x,p.y)===0)+1;
    if (!n) return 'Tap a table to walk over and sit.';
    if (others.some(o=>o.seat===n)) return 'Seat taken. Try another table.';
    p.seat=n;
    p.dir='up';
    return 'Seated at Table '+n+'.';
  }
  if (action==='wave') {
    p.wave=now+3200;
    return 'You waved at the crew!';
  }
  if (action==='look') return '';
  if (s.done) return 'This shift has ended.';
  if (p.cool>now) return 'Wait '+Math.ceil((p.cool-now)/1000)+'s before another mess.';
  if (action==='crumbs') {
    if (!p.seat) return 'Sit at a table first.';
    const id='t'+p.seat;
    if (s.tables[id]) return 'This table already needs cleaning.';
    s.tables[id]=1;
    if (s.wiped) delete s.wiped[id];
    p.cool=now+8000;
    return 'Crumbs everywhere! Stand up so staff can wipe the table.';
  }
  if (action==='spill') {
    const {x,y}=p, spots=s.puddles ??= [];
    if (sites(s).some(f=>f.kind==='spill' && f.x===x && f.y===y && wet(s,f.id))) return 'Already wet here. Try a dry tile.';
    if (spots.length>=6) return 'Let the crew catch up with the spills.';
    if (x===9 && y===8) s.spill=1;
    else spots.push({x,y,id:'wet-'+x+'-'+y,kind:'spill',label:spillLabel(x,y)});
    p.cool=now+8000;
    return 'Drink spilled! The crew needs a mop.';
  }
  return '';
}

export function visible(p,now) {
  const {x,y,seat,dir}=p;
  return {x,y,seat,dir,wave:p.wave>now};
}
