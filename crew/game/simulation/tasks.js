// SPDX-License-Identifier: AGPL-3.0-only
import { wet, dry, seated } from './dining.js';
import { adjacent, emit, site } from './world.js';
import { ergonomic, reject } from './movement.js';
import { consume, heldGear, toolReady, useTool, washTool } from './hygiene.js';
import { carry, freeHands, release } from './equipment.js';
import { advance } from './clock.js';
import { taskLabels } from './map.js';

function act(s, id) {
  if (s.done || !adjacent(s, id)) return reject(s, 'Walk next to the task first.');
  let p = s.p,
    f = site(id,s),
    a = '',
    sec = 0,
    e = 0;
  if (p.energy < 3 && id !== 'wash') return reject(s, 'Too tired — take a breather.');
  if (f.kind === 'table') {
    if (seated(s,id) || s.customers.some(c => c.table === id)) return reject(s, 'A customer is still using this table.');
    if (!s.tables[id]) return reject(s, 'Table is already clean.');
    if (s.tables[id] === 2 && p.equipped === 'blue' && !s.wiped?.[id]) {
      if (p.dirty) return reject(s, 'Wash hands before wiping a table.');
      if (!toolReady(s, 'blue')) return false;
      useTool(s, heldGear(s, 'blue'));
      (s.wiped ??= {})[id] = true;
      a = 'wipeAround';
      sec = 6;
      e = .8;
    } else if (s.tables[id] === 2) {
      if (s.tray.source) return reject(s, 'Finish returning the previous tray first.');
      if (!freeHands(s)) return reject(s, 'Free one hand to carry the tray.');
      carry(s, 'trayDirty');
      p.equipped = 'trayDirty';
      p.dirty = true;
      s.tray.source = id;
      s.tray.parked = false;
      s.tables[id] = 1;
      a = 'clear';
      sec = 3;
      e = .5;
    } else {
      if (s.tray.source === id) return reject(s, 'Empty and return this table’s tray first.');
      if (p.equipped !== 'blue') return reject(s, 'Equip a blue lobby cloth.');
      if (p.dirty) return reject(s, 'Wash hands before wiping a table.');
      if (!toolReady(s, 'blue')) return false;
      useTool(s, heldGear(s, 'blue'));
      s.tables[id] = 0;
      a = 'wipe';
      sec = 6;
      e = .8;
      s.completed++;
    }
  } else if (id === 'toilet') {
    if (!s.toilet) return reject(s, 'Restroom already cleaned.');
    if (p.equipped !== 'red') return reject(s, 'Equip the dedicated red cloth.');
    if (!toolReady(s, 'red')) return false;
    useTool(s, heldGear(s, 'red'));
    s.toilet = 0;
    p.dirty = true;
    a = 'toilet';
    sec = 9;
    e = 1.2;
    s.completed++;
  } else if (id === 'inside') {
    if (!s.inside) return reject(s, 'Service shelf is already clean.');
    if (p.equipped !== 'green' || p.dirty) return reject(s, 'Use a green cloth with clean hands.');
    if (!toolReady(s, 'green')) return false;
    useTool(s, heldGear(s, 'green'));
    s.inside = 0;
    a = 'inside';
    sec = 7;
    e = .9;
    s.completed++;
  } else if (f.kind === 'spill') {
    if (!wet(s,id)) return reject(s, 'Floor is already clean.');
    if (p.equipped !== 'mop') return reject(s, 'Equip the mop.');
    if (!toolReady(s, 'mop')) return false;
    useTool(s, heldGear(s, 'mop'));
    dry(s,id);
    a = 'mop';
    sec = 8;
    e = 1.1;
    p.dirty = true;
    s.completed++;
  } else if (id === 'bin') {
    if (p.inv.trayDirty) {
      if (!s.binLined || s.bin + 8 > 100) return reject(s, 'Bin cannot accept more rubbish. Park the tray at Tray return, then service the bin.');
      release(s, 'trayDirty');
      carry(s, 'trayEmpty');
      p.equipped = 'trayEmpty';
      s.bin += 8;
      a = 'emptyTray';
      sec = 4;
      e = .6;
    } else if (p.inv.trayEmpty) return reject(s, 'Take the empty tray to Tray return beside the bin.');else if (s.binLined && s.bin >= 80) {
      if (freeHands(s) < 2) return reject(s, 'A full rubbish bag needs both hands. Put equipment down first.');
      s.binLined = false;
      s.bin = 0;
      carry(s, 'bag');
      p.equipped = 'bag';
      p.dirty = true;
      a = 'remove';
      sec = 5;
      e = 1.4;
    } else if (!s.binLined) {
      if (p.equipped !== 'liner') return reject(s, 'Equip a fresh bin liner.');
      if (p.dirty) return reject(s, 'Wash hands before fitting a clean liner.');
      release(s, 'liner');
      s.binLined = true;
      a = 'replace';
      sec = 4;
      e = .5;
      s.completed++;
    } else return reject(s, 'Bin is not full yet.');
  } else if (id === 'trayReturn') {
    if (p.inv.trayEmpty) {
      release(s, 'trayEmpty');
      s.returnedTrays++;
      const table = s.tray.source;
      if (s.wiped?.[table]) {
        delete s.wiped[table];
        s.tables[table] = 0;
        s.completed++;
      }
      s.tray = {
        source: null,
        parked: false
      };
      if (p.equipped === 'none' && p.inv.blue) {
        p.equipped = 'blue';
        p.selectedGear = p.gearHands[p.hands.indexOf('blue')];
      }
      a = 'returnTray';
      sec = 3;
      e = .3;
    } else if (p.inv.trayDirty) {
      if (s.tray.parked) return reject(s, 'Dirty tray buffer occupied.');
      release(s, 'trayDirty');
      s.tray.parked = true;
      a = 'parkTray';
      sec = 2;
      e = .2;
    } else if (s.tray.parked) {
      if (!freeHands(s)) return reject(s, 'Free one hand to retrieve the tray.');
      carry(s, 'trayDirty');
      p.equipped = 'trayDirty';
      p.dirty = true;
      s.tray.parked = false;
      a = 'retrieveTray';
      sec = 2;
      e = .2;
    } else return reject(s, 'Bring a tray here to return it.');
  } else if (id === 'waste') {
    if (p.equipped !== 'bag') return reject(s, 'Carry a full rubbish bag to the waste bay.');
    release(s, 'bag');
    p.dirty = true;
    a = 'dispose';
    sec = 3;
    e = 1;
  } else if (id === 'wash') {
    if (s.p.hands.some(k => k && !['blue', 'red', 'green'].includes(k))) return reject(s, 'Put bulky items down before washing your hands.');
    if (!consume(s, 'soap', 3)) return reject(s, 'Hand soap empty. Refill it from supplies.');
    p.dirty = false;
    a = 'wash';
    sec = 20;
    e = .3;
  } else if (id === 'utility') return washTool(s, p.equipped);else if (id === 'assembly' || id === 'grill' || id === 'drinks') {
    return reject(s, 'Production station locked: food safety and station training required.');
  } else return reject(s, 'No task available here.');
  const workHeight = {
    wipe: 75,
    clear: 75,
    emptyTray: 95,
    returnTray: 95,
    parkTray: 95,
    retrieveTray: 95,
    inside: 105,
    toilet: 55,
    remove: 95,
    replace: 95,
    mop: 85,
    dispose: 85,
    wash: 90
  }[a] || 90;
  const factor = ergonomic(p.height, workHeight);
  e = +(e * factor).toFixed(3);
  advance(s, sec, e);
  emit(s, 'task', {
    task: a,
    station: id,
    duration: sec,
    energy: e,
    ergonomic_factor: factor,
    work_height_cm: workHeight,
    equipped: p.equipped,
    hands: [...p.hands]
  });
  if (!s.done) s.message = taskLabels[a] + (factor > 1 ? ' · Reach ×' + factor : '');
  return true;
}

export { act };
