// SPDX-License-Identifier: AGPL-3.0-only
import { sites } from './dining.js';
import { DAY_LENGTH, SHIFT_LENGTH, distanceTo, fixtures, itemNames, profiles, WIDTH, HEIGHT } from './map.js';
import { create, adjacent } from './world.js';
import { regulars, population, greet, recall } from './regulars.js';
import { setBuddy } from './coworker.js';
import { advance } from './clock.js';
import { move, valid, ergonomic } from './movement.js';
import { equip, collect, place, freeHands, gripSize } from './equipment.js';
import { heldGear, cleaningRules, dirtyLimit, washTool, refill, supplyNames } from './hygiene.js';
import { act } from './tasks.js';
import { nextShift, rest } from './shift.js';

export const E = Object.freeze({
  create,
  setBuddy,
  regulars,
  population,
  greet,
  recall,
  advance,
  nextShift,
  DAY_LENGTH,
  SHIFT_LENGTH,
  move,
  equip,
  collect,
  place,
  distanceTo,
  freeHands,
  gripSize,
  act,
  rest,
  heldGear,
  cleaningRules,
  dirtyLimit,
  washTool,
  refill,
  supplyNames,
  fixtures,
  sites,
  itemNames,
  adjacent,
  valid,
  profiles,
  ergonomic,
  WIDTH,
  HEIGHT
});
