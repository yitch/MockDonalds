// SPDX-License-Identifier: AGPL-3.0-only
import { itemNames, tools } from './map.js';
import { reject } from './movement.js';
import { advance } from './clock.js';
import { adjacent, emit, site } from './world.js';
import { cleaningType, heldGear } from './hygiene.js';

function gripSize(item) {
  return {
    blue: 1,
    green: 1,
    red: 1,
    liner: 1,
    mop: 2,
    bag: 2,
    trayDirty: 1,
    trayEmpty: 1
  }[item] || 0;
}

function freeHands(s) {
  return s.p.hands.filter(x => x === null).length;
}

function carry(s, item) {
  const n = gripSize(item);
  if (!n || freeHands(s) < n) return false;
  for (let i = 0; i < n; i++) s.p.hands[s.p.hands.indexOf(null)] = item;
  s.p.inv[item]++;
  return true;
}

function release(s, item) {
  if (!s.p.inv[item]) return false;
  for (let i = 0; i < gripSize(item); i++) s.p.hands[s.p.hands.indexOf(item)] = null;
  s.p.inv[item]--;
  if (s.p.equipped === item && !s.p.inv[item]) s.p.equipped = 'none';
  return true;
}

function equip(s, item, hand) {
  if (s.done) return false;
  if (!tools.includes(item) || item !== 'none' && !s.p.inv[item]) return reject(s, 'You are not carrying that item.');
  s.p.equipped = item;
  s.p.selectedGear = s.p.gearHands[hand] && s.p.hands[hand] === item ? s.p.gearHands[hand] : s.p.gearHands[s.p.hands.indexOf(item)] || null;
  advance(s, .4, .02);
  emit(s, 'equip', {
    item,
    hands: [...s.p.hands]
  });
  s.message = item === 'none' ? 'No active tool selected. Your hands still carry their items.' : 'Selected: ' + itemNames[item];
  return true;
}

function collect(s, item, station = 'stock') {
  if (s.done || !s.staged[station] || !adjacent(s, station)) return reject(s, 'Walk next to the supplies rack or utility cart.');
  if (s.p.dirty) return reject(s, 'Wash hands before handling equipment.');
  if (!gripSize(item) || ['bag', 'trayDirty', 'trayEmpty'].includes(item)) return reject(s, 'This is not a supply item.');
  if (freeHands(s) < gripSize(item)) return reject(s, 'Not enough free hands. Set something down at a rack or cart first.');
  const gear = cleaningType(item) ? s.gear.filter(g => g.type === item && g.loc === station).sort((a, b) => a.dirt - b.dirt)[0] : null;
  if (cleaningType(item) && !gear) return reject(s, 'That tool is no longer here. Check the other rack or wait for crew to return it.');
  const staged = s.staged[station];
  if (staged[item] > 0) staged[item]--;else if (station === 'stock' && s.stock[item] > 0) s.stock[item]--;else return reject(s, 'No item available here.');
  carry(s, item);
  if (gear) {
    gear.loc = 'player';
    for (let i = 0; i < 2; i++) if (s.p.hands[i] === item && !s.p.gearHands[i]) {
      s.p.gearHands[i] = gear.id;
      if (gripSize(item) === 1) break;
    }
  }
  advance(s, 2, .3);
  emit(s, 'collect', {
    item,
    station,
    gear_id: gear?.id,
    dirt: gear?.dirt,
    hands: [...s.p.hands]
  });
  s.p.equipped = item;
  s.p.selectedGear = gear?.id || null;
  s.message = 'Equipped ' + itemNames[item] + '.';
  return true;
}

function place(s, item, station) {
  if (s.done || !s.staged[station] || !adjacent(s, station)) return reject(s, 'Use the supplies rack or utility cart to put equipment down.');
  if (item === 'bag') return reject(s, 'Take the full rubbish bag to the waste bay.');
  if (item === 'trayDirty' || item === 'trayEmpty') return reject(s, 'Use the tray return station, not the equipment rack.');
  if (!s.p.inv[item]) return reject(s, 'You are not holding that item.');
  const g = heldGear(s, item);
  if (g) {
    for (let i = 0; i < 2; i++) if (s.p.gearHands[i] === g.id) {
      s.p.gearHands[i] = null;
      s.p.hands[i] = null;
    }
    s.p.inv[item]--;
    g.loc = station;
    if (s.p.selectedGear === g.id) {
      s.p.selectedGear = null;
      s.p.equipped = 'none';
    }
  } else release(s, item);
  s.staged[station][item] = (s.staged[station][item] || 0) + 1;
  advance(s, 1, .1);
  emit(s, 'place', {
    item,
    station,
    hands: [...s.p.hands]
  });
  s.message = 'Placed ' + itemNames[item] + ' at ' + site(station).label + '.';
  return true;
}

export { carry, collect, equip, freeHands, gripSize, place, release };
