// SPDX-License-Identifier: AGPL-3.0-only
import { handoff } from './service.js';
import { E } from '../simulation/index.js';
import { activeJob, record, sync } from './jobs.js';
import { counters } from './stations.js';
import { recipe } from './recipes.js';
import { advancePicks, pick } from './selection.js';
import { expireOrder } from './timing.js';
import { needsStock, stockState } from './supplies.js';
import { meals } from './orders.js';
import { update } from './work.js';

function cook(q, s, id, choice, now) {
  const j = activeJob(q);
  if (!j || j.id !== id || !counters[j.type] || j.closed || s.done || !adjacentToCounter(s, j)) return false;
  const order = recipe(j),
    p = j.prep,
    step = order.steps[p.index];
  // Handoff has a distinct input so a repeated pull cannot dispatch the order.
  if (j.type === 'pack' && p.index === j.parts.length) {
    if (choice !== 6) return false;
    choice = 0;
  }
  if (!step || !Number.isInteger(choice) || choice < 0 || choice >= step.choices.length) return false;
  if (step.field) return pick(q, s, id, step.field, choice);
  if (j.type === 'pack') {
    if (p.index < j.parts.length) {
      const part = j.parts[choice];
      if (part?.state !== 'ready') return false;
      part.state = 'packed';
      p.index++;
      p.note = '';
      return true;
    }
    if (j.parts.some(part => part.state !== 'packed')) return false;
  }
  expireOrder(j, s.p, now);
  if (p.failed) {
    if (j.type === 'burger') p.index = 0;
    p.start = null;
    p.failed = false;
    p.note = '';
    return true;
  }
  const item = needsStock(j, step);
  if (item && p.start == null) {
    const {
      count
    } = stockState(s, item);
    if (!count) return false;
    (s.pantry ??= {})[item] = count - 1;
    p.drawn = item; // Interrupted pours and timer retries keep the same portion.
  }
  p.note = '';
  if (step.ms) {
    if (p.start == null) {
      p.start = now;
      return true;
    }
    const level = (now - p.start) / step.ms;
    if (j.type === 'burger' && p.index === 1 && level < .60) {
      p.note = 'Still searing. Watch the marker.';
      p.misses++;
      return true;
    }
    p.start = null;
    if (level < .60 || level > .88) {
      if (j.type === 'burger' && p.index === 1) {
        p.index = 0;
        p.note = 'Overcooked. Start a new patty.';
        p.misses++;
        return true;
      }
      p.note = level < .60 ? 'Too early. Try again in the marked zone.' : 'Too late. Try that step again.';
      p.misses++;
      return true;
    }
  } else if (step.choices[choice] !== step.label) {
    p.note = 'Check the ticket. Next up is ' + step.label.toLowerCase() + '.';
    p.misses++;
    return true;
  }
  p.index++;
  advancePicks(p, order.steps);
  if (j.type === 'burger' && p.index === 1) p.start = now;
  if (p.index === order.steps.length) {
    if (j.type === 'pack') {
      handoff(q, j, now);
      record(s, 'handoff', {
        orderId: j.orderId
      });
    } else {
      const meal = meals(q).find(m => m.orderId === j.orderId);
      const slot = meal?.parts.find(t => t.job === id);
      if (!slot || slot.state !== 'waiting') {
        p.index--;
        return false;
      }
      slot.state = 'ready';
      record(s, 'shelf', {
        orderId: j.orderId,
        item: order.name
      });
    }
    record(s, 'task', {
      task: 'serve',
      station: j.target,
      item: order.name,
      misses: p.misses
    });
    update(q, s);
    sync(q, s);
  }
  return true;
}

function adjacentToCounter(s, j) {
  return E.adjacent(s, j.target);
}

export { adjacentToCounter, cook };
