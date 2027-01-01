// SPDX-License-Identifier: AGPL-3.0-only
import { $, multiplayer } from './dom.js';
import { leaveBoard } from './keyboard.js';
import { render } from './hud.js';
import { enqueue } from './crew-network.js';
import { runtime } from './state.js';
import { E } from '../engine.js';

let blockedTimer;

function stepAllowed(dx, dy) {
  if (runtime.s.done) return false;
  const notice = $('walkNotice');
  clearTimeout(blockedTimer);
  notice.hidden = true;
  if (!E.valid(runtime.s, runtime.s.p.x + dx, runtime.s.p.y + dy) || runtime.s.p.energy < .35) {
    notice.textContent = runtime.s.p.energy < .35 ? 'Out of energy · Rest first' : 'Path blocked · Try another direction';
    notice.hidden = false;
    blockedTimer = setTimeout(() => notice.hidden = true, 1300);
    return false;
  }
  return true;
}

function move(dx, dy) {
  leaveBoard();
  if (!multiplayer) {
    if (!stepAllowed(dx, dy)) return false;
    const ok = E.move(runtime.s, dx, dy, runtime.quests.started);
    if (runtime.feedback.kind === 'blocked') runtime.feedback = {
      kind: 'info',
      text: runtime.quests.started ? 'Follow the dots to the objective.' : ''
    };
    render();
    return ok;
  }
  if (!runtime.pending && !stepAllowed(dx, dy)) return false;
  enqueue({
    op: 'step',
    x: dx,
    y: dy
  });
  return true;
}

function actionLabel(f) {
  if (f.id === 'stock' && runtime.s.mess) return 'Return cartons';
  if (f.kind === 'spill') return 'Mop spill';
  if (f.kind === 'rack') return 'Tools · ' + f.label;
  if (f.id === 'utility') return 'Wash tool';
  if (f.kind === 'table' && runtime.s.tray.source === f.id) return 'Tray in use';
  if (f.kind === 'table' && runtime.s.tables[f.id] === 2 && runtime.s.p.equipped === 'blue' && !runtime.s.wiped?.[f.id]) return 'Wipe ' + f.label;
  if (f.kind === 'table') return runtime.s.tables[f.id] === 2 ? 'Pick up tray · ' + f.label : runtime.s.tables[f.id] === 1 ? 'Wipe ' + f.label : f.label + ' (clean)';
  return {
    wash: 'Wash hands',
    toilet: 'Clean toilet',
    spill: 'Mop spill',
    bin: runtime.s.p.inv.trayDirty ? 'Empty dirty tray' : runtime.s.binLined ? 'Remove rubbish' : 'Fit liner',
    trayReturn: runtime.s.p.inv.trayEmpty ? 'Return empty tray' : runtime.s.p.inv.trayDirty ? 'Park dirty tray' : runtime.s.tray.parked ? 'Retrieve dirty tray' : 'Tray return',
    waste: 'Dispose bag',
    inside: 'Wipe shelf'
  }[f.id] || f.label;
}

export { actionLabel, move, stepAllowed };
