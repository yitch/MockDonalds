// SPDX-License-Identifier: AGPL-3.0-only
import { recipe } from './recipes.js';
import { counters, sizes } from './stations.js';
import { record } from './jobs.js';

function meals(q) {
  return q.tickets ?? q.jobs.filter(j => j.type === 'pack' && !j.closed).sort((a, b) => Number(!!b.live) - Number(!!a.live) || a.orderId - b.orderId);
}
// Promote a customer's order only into an untouched ticket slot.

// Promote a customer's order only into an untouched ticket slot.
function menu(variant) {
  const burger = Math.floor(variant / 18),
    fries = Math.floor(variant / 6) % 3,
    drink = [0, 3, 2, 4, 1, 5][variant % 6];
  const name = [recipe({
    type: 'burger',
    variant: burger
  }).name, sizes[fries] + ' fries', recipe({
    type: drink % 3 === 2 ? 'hot' : 'cold',
    variant: drink
  }).name].join(' / ');
  return {
    burger,
    fries,
    drink,
    name
  };
}

function admit(q, s, variant) {
  const orderId = q.nextOrder++;
  (q.waiting ??= []).push({
    orderId,
    variant
  });
  const spare = meals(q).find(m => !m.live && m.parts.every(t => t.extra || t.state === 'waiting') && q.jobs.filter(j => j.orderId === m.orderId).every(j => !j.quest && !j.prep && j.owner == null && j.queuedBy == null && !j.closed));
  if (spare) q.jobs = q.jobs.filter(j => j.orderId !== spare.orderId);
  replenish(q, s);
  return orderId;
}

function replenish(q, s) {
  for (let count = meals(q).length; count < 3; count++) {
    const request = q.waiting?.shift();
    const orderId = request?.orderId ?? q.nextOrder ?? 101;
    if (!request) q.nextOrder = orderId + 1;
    const choice = request && menu(request.variant);
    const variant = choice?.burger ?? orderId - 101;
    const drink = choice?.drink ?? variant;
    const ticket = type => {
      const j = {
        id: ++q.serial,
        key: type + ':' + orderId,
        type,
        target: counters[type],
        variant,
        orderId,
        created: s.t,
        due: 1e9,
        overdue: false,
        closed: false,
        quest: null
      };
      if (request) {
        if (type === 'fries') j.variant = choice.fries;
        if (type === 'hot' || type === 'cold') j.variant = drink;
      }
      if (type === 'burger') j.sauce = true;
      q.jobs.push(j);
      return j;
    };
    const parts = ['burger', 'fries', drink % 3 === 2 ? 'hot' : 'cold'].map(type => {
      const j = ticket(type);
      return {
        type,
        job: j.id,
        name: recipe(j).name,
        state: 'waiting'
      };
    });
    parts.push({
      type: 'napkin',
      name: 'Napkin',
      extra: true,
      state: 'ready'
    });
    if (variant % 2) parts.push({
      type: 'fork',
      name: 'Utensils',
      extra: true,
      state: 'ready'
    });
    const order = ticket('pack');
    order.parts = parts;
    if (request) order.live = true;
    record(s, 'order_open', {
      orderId
    });
  }
}
// A missed timing window can spoil the order. Only a full overrun risks a burn.

export { admit, meals, menu, replenish };
