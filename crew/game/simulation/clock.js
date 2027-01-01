// SPDX-License-Identifier: AGPL-3.0-only
import { buddyTick } from './coworker.js';
import { lobbyTick } from './regulars.js';
import { emit } from './world.js';

function advance(s, seconds, cost = 0) {
  if (s.done) return;
  const end = s.t + Math.max(0, Math.min(seconds, s.day - s.t, s.shift - s.t));
  s.p.energy = Math.max(0, s.p.energy - cost);
  // Process long actions and variably spaced polls in the same order as short steps.
  for (let at = Math.floor(s.t) + 1; at <= end; at++) {
    s.t = at;
    const target = 100 - Object.values(s.tables).filter(Boolean).length * 7 - (s.spill ? 15 : 0) - Math.min(24, (s.puddles?.length || 0) * 5) - (s.bin >= 80 ? 10 : 0) - (s.toilet ? 8 : 0);
    s.satisfaction += (target - s.satisfaction) / 35;
    buddyTick(s, at);
    lobbyTick(s, at);
  }
  s.t = end;
  if (s.t >= s.day || s.t >= s.shift) {
    s.done = true;
    s.message = s.t >= s.day ? 'Restaurant day complete.' : 'Employee shift complete.';
    emit(s, s.t >= s.day ? 'day_complete' : 'shift_complete', {
      shift: s.shiftNumber
    });
  }
}

export { advance };
