// SPDX-License-Identifier: AGPL-3.0-only
import { recipe } from './recipes.js';
import { activeJob } from './jobs.js';
import { adjacentToCounter } from './cooking.js';

// Options can be set before their recipe step. A matching selection advances
// only when the preceding work is done. Retain completed picks in older rooms.
function selections(j, steps = recipe(j).steps) {
  const p = j.prep,
    values = {};
  for (const [i, t] of steps.entries()) if (t.field) values[t.field] = p.picks?.[t.field] ?? (i < p.index ? t.label : null);
  return values;
}

function editable(j, steps = recipe(j).steps) {
  if (j.closed || !j.prep) return false;
  const last = steps.findLastIndex(t => t.field);
  return last >= 0 && j.prep.index <= last + 1 && (j.type === 'fries' || j.prep.start == null);
}

function advancePicks(p, steps) {
  while (steps[p.index]?.field && p.picks?.[steps[p.index].field] === steps[p.index].label) p.index++;
}

function pick(q, s, id, field, choice) {
  const j = activeJob(q);
  if (!j || j.id !== id || !j.prep || s.done || !adjacentToCounter(s, j)) return false;
  const {
      steps
    } = recipe(j),
    p = j.prep;
  const i = steps.findIndex(t => t.field && t.field === field);
  if (i < 0 || !editable(j, steps) || !Number.isInteger(choice) || choice < 0 || choice >= steps[i].choices.length) return false;
  p.picks = selections(j, steps);
  p.picks[field] = steps[i].choices[choice];
  // Changing an earlier option may reopen its step, but never skip the timer.
  if (p.start == null) {
    p.note = '';
    p.index = Math.min(p.index, i);
    advancePicks(p, steps);
  }
  return true;
}
// Front stock is shared. One short puzzle supplies several orders.

export { advancePicks, editable, pick, selections };
