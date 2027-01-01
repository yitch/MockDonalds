// SPDX-License-Identifier: AGPL-3.0-only
import { obstruct } from './dining.js';
import { emit, site } from './world.js';
import { distanceTo } from './map.js';
import { valid } from './movement.js';
import { remember, reservedArea } from './regulars.js';
import { dirtyLimit, useTool } from './hygiene.js';

// A relief worker fills one vacant place. Real staff always take priority.
function crewRoute(s, x, y, id) {
  const f = site(id),
    q = [[x, y, []]],
    seen = new Set([x + ',' + y]);
  for (let i = 0; i < q.length; i++) {
    const [a, b, path] = q[i];
    if (distanceTo(f, a, b) <= 1) return path;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = a + dx,
        ny = b + dy,
        k = nx + ',' + ny;
      if (!seen.has(k) && valid(s, nx, ny)) {
        seen.add(k);
        q.push([nx, ny, [...path, [nx, ny]]]);
      }
    }
  }
  return [];
}

function setBuddy(s, active) {
  s.noBuddy = !active;
  if (!active && (s.npc.gear || s.npc.target)) buddyTick(s, s.t);
}

function buddyTick(s, at) {
  const n = s.npc;
  if (!n.memory) Object.assign(n, {
    memory: [],
    plan: 'Looking for work',
    belief: 'I can help with wiping.',
    tables: 0,
    shelves: 0
  });
  const putBack = () => {
    const g = s.gear.find(g => g.id === n.gear && g.loc === 'npc');
    if (g) {
      g.loc = n.home;
      const rack = s.staged[n.home];
      rack[g.type] = (rack[g.type] || 0) + 1;
      emit(s, 'place', {
        actor_kind: 'npc',
        gear_id: g.id,
        station: g.loc,
        item: g.type
      });
    }
    n.gear = null;
    n.target = null;
    n.phase = 'idle';
  };
  if (s.noBuddy) {
    if (n.gear || n.target) putBack();
    n.plan = 'Off duty · human crew on the floor';
    n.next = at + 3;
    return;
  }
  if (n.next > at) return;
  n.next = at + 1;
  const step = id => {
    if (distanceTo(site(id), n.x, n.y) <= 1) return true;
    const next = crewRoute(s, n.x, n.y, id)[0];
    if (next) {
      if (obstruct(s,n,next[0],next[1],at*1000)) return false;
      [n.x, n.y] = next;
      n.energy = Math.max(0, n.energy - .35);
      emit(s, 'npc_move', {
        actor_kind: 'npc',
        actor_id: 'crew-1',
        x: n.x,
        y: n.y,
        scheduled_seconds: at
      });
    }
    return false;
  };
  const eligible = id => !reservedArea(s, id) && (id === 'inside' ? s.inside : s.tables[id] === 1 && !s.customers.some(c => c.table === id));
  const cloth = k => s.gear.find(g => g.type === k && g.dirt < dirtyLimit && ['stock', 'cart'].includes(g.loc));
  if (n.phase === 'idle') {
    n.energy = Math.min(100, n.energy + 2);
    const jobs = [...Object.keys(s.tables), 'inside'].filter(eligible).filter(id => cloth(id === 'inside' ? 'green' : 'blue') && s.supplies.sanitiser.amount >= 8);
    if (!jobs.length || n.energy < 20) {
      n.plan = n.energy < 12 ? 'Taking a breather' : 'Watching for dirty tables';
      n.next = at + 3;
      return;
    }
    const preferShelf = n.tables > n.shelves + 1 && !s.waiter;
    if (preferShelf && jobs.includes('inside')) jobs.unshift('inside');
    n.target = jobs[0];
    n.type = n.target === 'inside' ? 'green' : 'blue';
    n.phase = 'fetch';
    n.plan = 'Fetching a ' + n.type + ' cloth';
    if (s.waiter && n.type === 'blue') remember(n, at, 'wait', 'Someone needs a seat. Tables first.', 4);
  }
  if (['fetch', 'work'].includes(n.phase) && !eligible(n.target)) {
    remember(n, at, 'yield', 'The crew took ' + site(n.target).label + '. I’ll switch.', 3);
    n.phase = n.gear ? 'return' : 'idle';
    n.plan = 'Leaving this job to the crew';
    n.next = at + 2;
    return;
  }
  if (n.phase === 'fetch') {
    const g = cloth(n.type);
    if (!g) {
      n.phase = 'idle';
      return;
    }
    if (!step(g.loc)) return;
    const rack = s.staged[g.loc];
    if (rack[g.type] > 0) rack[g.type]--;else if (g.loc === 'stock' && s.stock[g.type] > 0) s.stock[g.type]--;else {
      n.phase = 'idle';
      return;
    }
    n.home = g.loc;
    g.loc = 'npc';
    n.gear = g.id;
    n.phase = 'work';
    n.next = at + 2;
    n.plan = 'Wiping ' + site(n.target).label;
    emit(s, 'collect', {
      actor_kind: 'npc',
      gear_id: g.id,
      item: g.type,
      station: n.home
    });
    return;
  }
  if (n.phase === 'work') {
    if (!step(n.target)) return;
    const g = s.gear.find(g => g.id === n.gear);
    if (g && useTool(s, g, 'npc')) {
      const inside = n.target === 'inside';
      if (inside) {
        s.inside = 0;
        n.shelves++;
      } else {
        s.tables[n.target] = 0;
        n.tables++;
      }
      n.energy = Math.max(0, n.energy - 3);
      remember(n, at, 'work', 'I wiped ' + site(n.target).label + '.', 2, n.target);
      n.belief = n.tables > n.shelves + 1 ? 'I’ve focused on tables. Check the shelf next.' : 'When guests are waiting, tables come first.';
      emit(s, 'task', {
        actor_kind: 'npc',
        actor_id: 'crew-1',
        task: inside ? 'inside' : 'wipe',
        station: n.target,
        gear_id: g.id
      });
    }
    n.phase = 'return';
    n.plan = 'Bringing the cloth back';
    n.next = at + 4;
    return;
  }
  if (n.phase === 'return' && step(n.home)) {
    putBack();
    n.next = at + 5;
    n.plan = 'Checking the floor';
  }
}

export { buddyTick, setBuddy };
