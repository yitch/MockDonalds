// SPDX-License-Identifier: AGPL-3.0-only
import { DT, HEIGHT, WIDTH, distanceTo, fixtures } from './map.js';
import { advance } from './clock.js';
import { emit } from './world.js';

function ergonomic(height, workHeight) {
  const optimal = height * .56;
  return +(1 + Math.max(0, Math.abs(workHeight - optimal) - 8) / 30).toFixed(2);
}

function reject(s, msg) {
  s.message = msg;
  return false;
}

function valid(s, x, y) {
  return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && !fixtures.some(f => distanceTo(f, x, y) === 0 && f.kind !== 'spill') && !(y === 4 && x > 1 && x < 16 && x !== 6 && x !== 11 && x !== 15);
}

function move(s, dx, dy, onShift = true) {
  if (s.done || Math.abs(dx) + Math.abs(dy) !== 1) return false;
  let p = s.p,
    x = p.x + dx,
    y = p.y + dy;
  if (!valid(s, x, y)) return reject(s, 'That route is blocked.');
  if (p.energy < .35) return reject(s, 'Too tired — take a breather.');
  p.dir = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
  p.x = x;
  p.y = y;
  if (!onShift) return true;
  s.steps++;
  s.trail.push([x, y]);
  advance(s, DT, .35);
  emit(s, 'move', {
    x,
    y,
    distance_m: .6,
    energy: .35,
    hands: [...p.hands]
  });
  return true;
}

export { ergonomic, move, reject, valid };
