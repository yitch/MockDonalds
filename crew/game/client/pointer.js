// SPDX-License-Identifier: AGPL-3.0-only
import { stationAllowed } from '../jobs/dispatch.js';
import { leaveBoard } from './keyboard.js';
import { $, multiplayer } from './dom.js';
import { enqueue } from './crew-network.js';
import { move } from './movement.js';
import { interact } from './interaction.js';
import { enterStation, headToStation } from './kitchen.js';
import { applyLayout, controlMode, inputSurface, mapContentRect, updateCamera } from './viewport.js';
import { guestCoords, onFloor, openPeople } from './people.js';
import { chooseJob } from './queue.js';
import { openOrders } from './orders.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function desktopRoute(x, y, station) {
  const queue = [[runtime.s.p.x, runtime.s.p.y, []]],
    seen = new Set([runtime.s.p.x + ',' + runtime.s.p.y]);
  for (let i = 0; i < queue.length; i++) {
    const [a, b, path] = queue[i];
    if (station ? E.distanceTo(station, a, b) <= 1 : a === x && b === y) return path;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = a + dx,
        ny = b + dy,
        k = nx + ',' + ny;
      if (!seen.has(k) && E.valid(runtime.s, nx, ny)) {
        seen.add(k);
        queue.push([nx, ny, [...path, [nx, ny]]]);
      }
    }
  }
  return [];
}

function clickWalk(x, y, station = false) {
  leaveBoard();
  const path = desktopRoute(x, y, station),
    token = ++runtime.walkToken;
  async function walk() {
    for (const [nx, ny] of path) {
      if (token !== runtime.walkToken || multiplayer && !runtime.session || runtime.s.done) break;
      const dx = nx - runtime.s.p.x,
        dy = ny - runtime.s.p.y;
      if (Math.abs(dx) + Math.abs(dy) !== 1) break;
      if (multiplayer) {
        if (!(await enqueue({
          op: "step",
          x: dx,
          y: dy
        }))) break;
      } else {
        if (!move(dx, dy)) break;
        await new Promise(resolve => setTimeout(resolve, 90));
      }
    }
    if (token === runtime.walkToken && station) {
      if (station.id === 'office' || station.id === 'stock' && runtime.s.mess) interact(station.id);else if (station.id === runtime.quests.active?.target) enterStation();
    }
  }
  walk();
}

function tileStep(dx, dy, threshold) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  return Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
}

function mapTile(px, py) {
  const b = mapContentRect();
  if (!b.width || !b.height) return [-1, -1];
  const x = (px - b.left) / b.width,
    y = (py - b.top) / b.height;
  return [Math.floor(x * E.WIDTH), Math.floor(y * E.HEIGHT)];
}

function applySwipe(ev) {
  if (!runtime.gesture || runtime.gesture.id !== ev.pointerId || ev.pointerType === 'mouse') return;
  const g = runtime.gesture,
    threshold = Math.max(15, Math.min(32, mapContentRect().width / E.WIDTH * .8));
  let step;
  let limit = 0;
  while ((step = tileStep(ev.clientX - g.x, ev.clientY - g.y, threshold)) && limit++ < 20) {
    g.moved = true;
    g.x += step[0] * threshold;
    g.y += step[1] * threshold;
    if (!move(...step)) {
      g.x = ev.clientX;
      g.y = ev.clientY;
      break;
    }
  }
}

export function bindPointer() {
  window.addEventListener('resize', () => {
    applyLayout();
    updateCamera();
  });
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--dock-height', $('itemTray').offsetHeight + 'px');
      updateCamera();
    });
    ro.observe(inputSurface);
    ro.observe($('itemTray'));
  }
  inputSurface.addEventListener('pointerdown', ev => {
    if (multiplayer && !runtime.session || ev.target.closest('button') || !ev.isPrimary || ev.button !== 0) return;
    runtime.walkToken++;
    controlMode(ev.pointerType === 'touch' || ev.pointerType === 'pen');
    runtime.gesture = {
      id: ev.pointerId,
      x: ev.clientX,
      y: ev.clientY,
      startX: ev.clientX,
      startY: ev.clientY,
      moved: false
    };
    inputSurface.setPointerCapture(ev.pointerId);
  });
  inputSurface.addEventListener('pointermove', applySwipe);
  inputSurface.addEventListener('pointerup', ev => {
    if (!runtime.gesture || runtime.gesture.id !== ev.pointerId) return;
    runtime.skipMapClick = true;
    applySwipe(ev);
    const g = runtime.gesture;
    runtime.gesture = null;
    if (g.moved || Math.hypot(ev.clientX - g.startX, ev.clientY - g.startY) > 12) return;
    const [x, y] = mapTile(ev.clientX, ev.clientY);
    if (!runtime.s.done) {
      const guest = onFloor().find(g => {
        const [tx, ty] = g === runtime.s.npc ? [g.x, g.y] : guestCoords(g);
        return x === tx && y === ty;
      });
      if (guest && !(x === runtime.s.p.x && y === runtime.s.p.y)) {
        openPeople(guest === runtime.s.npc ? 4 : guest.who);
        return;
      }
    }
    const f = E.sites(runtime.s).find(f => E.distanceTo(f, x, y) === 0);
    if (f) {
      if (!stationAllowed(runtime.s.lane, f.id)) return;
      if (Object.values(Q.counters).includes(f.id)) {
        if (runtime.quests.active?.target === f.id && !runtime.quests.active.done) {
          headToStation();
          return;
        }
        const orders = Q.open(runtime.quests, runtime.s).filter(j => j.target === f.id);
        if (orders.length === 1) chooseJob(orders[0].id);else openOrders(f.id);
        return;
      }
      if (!E.adjacent(runtime.s, f.id)) {
        clickWalk(x, y, f);
        return;
      }
      interact(f.id);
      return;
    }
    if (Math.abs(x - runtime.s.p.x) + Math.abs(y - runtime.s.p.y) === 1) move(x - runtime.s.p.x, y - runtime.s.p.y);else if (E.valid(runtime.s, x, y)) clickWalk(x, y);
  });
  inputSurface.addEventListener('pointercancel', () => {
    runtime.gesture = null;
  });
  inputSurface.addEventListener('lostpointercapture', () => {
    runtime.gesture = null;
  });
}

export { clickWalk };
