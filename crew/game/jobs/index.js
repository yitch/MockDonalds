// SPDX-License-Identifier: AGPL-3.0-only
import { signals, sayMs, nameOK, thought } from './social.js';
import { sizes, counters, stationNames, templates } from './stations.js';
import { rank, stats, memo } from './progression.js';
import { recipe } from './recipes.js';
import { menu, admit, meals } from './orders.js';
import { hazards, expireOrder } from './timing.js';
import { pick, selections, editable } from './selection.js';
import { tidy, goods, stockState, supplyFor, needsStock, layout, shelfMove, shelfState, restock } from './supplies.js';
import { cook } from './cooking.js';
import { newState, sync, open, activeJob } from './jobs.js';
import { line, reserved, unqueue, addJob, stackTables, takeNext, availableTables } from './queue.js';
import { assist, next, select } from './assignment.js';
import { work, update } from './work.js';
import { objective, resolve, route } from './objectives.js';

export const Q = Object.freeze({
  menu,
  admit,
  rank,
  stats,
  memo,
  tidy,
  goods,
  stockState,
  supplyFor,
  needsStock,
  layout,
  shelfMove,
  shelfState,
  restock,
  pick,
  selections,
  editable,
  assist,
  meals,
  sizes,
  work,
  line,
  reserved,
  unqueue,
  addJob,
  stackTables,
  takeNext,
  availableTables,
  signals,
  sayMs,
  nameOK,
  thought,
  recipe,
  counters,
  cook,
  hazards,
  expireOrder,
  stationNames,
  templates,
  newState,
  next,
  update,
  objective,
  resolve,
  route,
  sync,
  open,
  select,
  activeJob
});
