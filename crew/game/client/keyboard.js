// SPDX-License-Identifier: AGPL-3.0-only
import { $, multiplayer } from './dom.js';
import { social } from './social.js';
import { counter } from './panels.js';
import { lobby } from './crew-lobby.js';
import { move } from './movement.js';
import { controlMode } from './viewport.js';
import { interact, near, toolHint } from './interaction.js';
import { activateObjective } from './jobs.js';
import { selectItem } from './inventory.js';
import { runtime } from './state.js';
import { E } from '../engine.js';

const walkKeys = new Map();

const directions = {
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0]
};

let walkTimer;

function stopKeys() {
  clearTimeout(walkTimer);
  walkKeys.clear();
}

function canWalk() {
  if ($('practiceRoles')?.open) return false;
  return !$('managerDesk')?.open && !document.hidden && !runtime.s.done && !$('punchCard')?.open && !$('peopleBook')?.open && !social.open && !counter.open && !$('orders')?.open && !$('storeroom')?.open && (!multiplayer || !!runtime.session && !lobby.open) && document.documentElement.dataset.menu !== 'open';
}

function leaveBoard() {
  $('jobBoard').open = false;
  document.documentElement.dataset.inspect = 'closed';
  $('inspectToggle').setAttribute('aria-expanded', 'false');
}

function stepKeys(held = false) {
  clearTimeout(walkTimer);
  if (!canWalk() || !walkKeys.size || $('jobBoard').open) {
    stopKeys();
    return;
  }
  // Never queue a backlog of auto-repeated commands while waiting for the room.
  if (multiplayer && held && runtime.pending) {
    walkTimer = setTimeout(() => stepKeys(true), 40);
    return;
  }
  const [dx, dy] = Array.from(walkKeys.values()).at(-1);
  if (!move(dx, dy)) {
    clearTimeout(walkTimer);
    return;
  }
  walkTimer = setTimeout(() => stepKeys(true), held ? 130 : 205);
}

export function bindKeyboard() {
  document.addEventListener('keydown', e => {
    if ($('managerDesk')?.open || $('peopleBook')?.open || $('punchCard')?.open || social.open || counter.open || $('storeroom')?.open || $('orders')?.open || multiplayer && (lobby.open || !runtime.session)) return;
    if (e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey || e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'Escape') {
      stopKeys();
      leaveBoard();
      document.documentElement.dataset.menu = 'closed';
      $('mobileMenu').setAttribute('aria-expanded', 'false');
      return;
    }
    if (document.documentElement.dataset.menu === 'open') return;
    const key = e.key.toLowerCase(),
      code = e.code || key;
    const direction = Object.hasOwn(directions, key) ? directions[key] : /^Key[WASD]$/.test(code) ? directions[code.slice(3).toLowerCase()] : null;
    if (direction) {
      e.preventDefault();
      if (e.repeat || walkKeys.has(code) || !canWalk()) return;
      runtime.walkToken++;
      runtime.gesture = null;
      controlMode(false);
      leaveBoard();
      walkKeys.set(code, direction);
      stepKeys();
      return;
    }
    if ($('jobBoard').open || e.repeat) return;
    if (key === 'e') {
      e.preventDefault();
      stopKeys();
      controlMode(false);
      const h = toolHint();
      if (near() && h?.station && !E.adjacent(runtime.s, h.station)) interact();else activateObjective();
    }
    if (key === '1' || key === '2') {
      e.preventDefault();
      const hand = Number(key) - 1;
      selectItem(runtime.s.p.hands[hand], hand);
    }
  });
  document.addEventListener('keyup', e => {
    if (walkKeys.delete(e.code || e.key.toLowerCase()) && !walkKeys.size) stopKeys();
  });
  window.addEventListener('blur', stopKeys);
  document.addEventListener('visibilitychange', stopKeys);
  document.addEventListener('pointerdown', stopKeys, true);
}

export { leaveBoard, stopKeys };
