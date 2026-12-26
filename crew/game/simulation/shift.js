// SPDX-License-Identifier: AGPL-3.0-only
import { SHIFT_LENGTH } from './map.js';
import { emit } from './world.js';
import { advance } from './clock.js';

function nextShift(s) {
  if (!s.done || s.t >= s.day) return false;
  s.lobbyBase = {
    ...s.lobbyStats
  };
  s.shiftStart = s.t;
  s.shift = Math.min(s.day, s.t + SHIFT_LENGTH);
  s.shiftNumber++;
  s.done = false;
  s.message = 'Clocked in for shift ' + s.shiftNumber + '.';
  emit(s, 'shift_start', {
    shift: s.shiftNumber,
    deadline: s.shift
  });
  return true;
}

function rest(s) {
  if (s.done) return false;
  advance(s, 12);
  s.p.energy = Math.min(100, s.p.energy + 8);
  emit(s, 'rest', {
    duration: 12
  });
  s.message = 'Recovered energy.';
  return true;
}

export { nextShift, rest };
