// SPDX-License-Identifier: AGPL-3.0-only
import { recipe } from './recipes.js';

// A missed timing window can spoil the order. Only a full overrun risks a burn.
const hazards = {
  hot: {
    name: 'Steam burn',
    cost: 5
  },
  fries: {
    name: 'Oil splash',
    cost: 8
  },
  burger: {
    name: 'Grill burn',
    cost: 10
  }
};

function expireOrder(j, player, now) {
  if (!j?.prep || j.closed || j.prep.failed || j.prep.start == null) return false;
  const p = j.prep,
    step = recipe(j).steps[p.index];
  if (!step?.ms || now - p.start < step.ms) return false;
  p.failed = true;
  p.misses++;
  const hazard = hazards[j.type];
  if (hazard) {
    const loss = Math.min(player.energy, hazard.cost);
    player.energy = Math.max(0, player.energy - loss);
    p.note = hazard.name + '! −' + Math.round(loss) + ' energy. Reset to try again.';
  } else p.note = 'Cup overflowed. Reset and pour again.';
  return true;
}
// Options can be set before their recipe step. A matching selection advances
// only when the preceding work is done. Retain completed picks in older rooms.

export { expireOrder, hazards };
