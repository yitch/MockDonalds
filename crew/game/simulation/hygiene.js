// SPDX-License-Identifier: AGPL-3.0-only
import { adjacent, emit } from './world.js';
import { reject } from './movement.js';
import { advance } from './clock.js';
import { itemNames } from './map.js';
import { freeHands } from './equipment.js';

function cleaningType(k) {
  return ['blue', 'green', 'red', 'mop'].includes(k);
}

function heldGear(s, k) {
  return s.gear.find(g => g.id === s.p.selectedGear && g.loc === 'player' && g.type === k) || s.gear.find(g => g.loc === 'player' && g.type === k);
}

const cleaningRules = {
  blue: {
    supply: 'sanitiser',
    dose: 8,
    dirt: 22
  },
  green: {
    supply: 'sanitiser',
    dose: 8,
    dirt: 18
  },
  red: {
    supply: 'sanitiser',
    dose: 12,
    dirt: 35
  },
  mop: {
    supply: 'floorSolution',
    dose: 60,
    dirt: 35
  }
};

const dirtyLimit = 75;

const supplyNames = {
  sanitiser: 'Surface sanitiser',
  floorSolution: 'Floor solution',
  soap: 'Hand soap',
  detergent: 'Tool detergent',
  liner: 'Bin liners'
};

function consume(s, key, qty, actor = 'human') {
  const v = s.supplies[key];
  if (!v || v.amount < qty) return false;
  v.amount -= qty;
  emit(s, 'consume', {
    actor_kind: actor,
    supply: key,
    quantity: qty,
    remaining: v.amount
  });
  return true;
}

function useTool(s, g, actor = 'human') {
  const r = cleaningRules[g?.type];
  if (!r || g.dirt >= dirtyLimit || !consume(s, r.supply, r.dose, actor)) return false;
  g.dirt = Math.min(100, g.dirt + r.dirt);
  emit(s, 'tool_soiling', {
    actor_kind: actor,
    gear_id: g.id,
    item: g.type,
    dirt: g.dirt
  });
  return true;
}

function toolReady(s, k) {
  const g = heldGear(s, k),
    r = cleaningRules[k];
  if (!g) return reject(s, 'Select the required cleaning tool first.');
  if (g.dirt >= dirtyLimit) return reject(s, 'Tool is too dirty. Wash it at the tool wash sink.');
  if (s.supplies[r.supply].amount < r.dose) return reject(s, 'Not enough ' + supplyNames[r.supply] + '. Refill from supplies.');
  return true;
}

function washTool(s, k) {
  if (!adjacent(s, 'utility')) return reject(s, 'Go to the tool wash sink, not the handwash sink.');
  const g = heldGear(s, k);
  if (!g) return reject(s, 'Carry the tool to wash it.');
  if (!consume(s, 'detergent', 15)) return reject(s, 'Tool detergent is empty. Refill it from supplies.');
  g.dirt = 0;
  s.p.dirty = true;
  advance(s, 12, .7);
  emit(s, 'wash_tool', {
    gear_id: g.id,
    item: k,
    dirt: 0
  });
  s.message = 'Cleaned ' + itemNames[k] + '. Wash your hands before handling clean supplies.';
  return true;
}

function refill(s, key, restored = false) {
  if (key === 'liner' && !restored) return reject(s, 'Find a carton of liners in the stockroom.');
  if (!adjacent(s, 'stock')) return reject(s, 'Go to the supplies rack to refill.');
  if (freeHands(s) < 2) return reject(s, 'Free both hands before refilling.');
  const reserve = s.supplies.reserve;
  if (!Object.hasOwn(reserve, key)) return reject(s, 'Unknown supply.');
  const v = s.supplies[key],
    needed = key === 'liner' ? 5 - s.stock.liner : v.capacity - v.amount,
    qty = Math.min(Math.max(0, needed), reserve[key]);
  if (qty <= 0) return reject(s, 'Already full or reserve is empty.');
  reserve[key] -= qty;
  if (key === 'liner') s.stock.liner += qty;else v.amount += qty;
  advance(s, 5, .3);
  emit(s, 'refill', {
    supply: key,
    quantity: qty,
    remaining_reserve: reserve[key]
  });
  s.message = 'Refilled ' + supplyNames[key] + ' by ' + qty + (key === 'liner' ? ' liners' : ' ml') + '.';
  return true;
}

export { cleaningRules, cleaningType, consume, dirtyLimit, heldGear, refill, supplyNames, toolReady, useTool, washTool };
