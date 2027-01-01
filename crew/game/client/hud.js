// SPDX-License-Identifier: AGPL-3.0-only
import { drawOperations } from './operations.js';
import { stationAllowed } from '../jobs/dispatch.js';
import { syncOffice } from './manager.js';
import { stationCheck } from './kitchen.js';
import { checkSupply } from './stockroom.js';
import { $, multiplayer } from './dom.js';
import { clockLabel, shiftUI } from './time-card.js';
import { updateLocal } from './solo-actions.js';
import { renderJobs, showNext } from './queue.js';
import { renderQuest } from './jobs.js';
import { draw } from './floor.js';
import { renderInventory } from './inventory.js';
import { updateCamera } from './viewport.js';
import { near } from './interaction.js';
import { actionLabel } from './movement.js';
import { runtime } from './state.js';
import { E } from '../engine.js';

function renderTimers() {
  stationCheck();
  checkSupply();
  $('mobileJobs').disabled = runtime.s.done;
  const day = Math.max(0, runtime.s.day - runtime.s.t),
    shift = Math.max(0, runtime.s.shift - runtime.s.t),
    d = day / runtime.s.day,
    f = shift / Math.max(1, runtime.s.shift - runtime.s.shiftStart);
  $('dayRemaining').textContent = clockLabel(day);
  $('shiftRemaining').textContent = clockLabel(shift);
  $('dayTimer').dataset.urgent = day <= 60;
  $('shiftTimer').dataset.urgent = shift <= 60;
  $('sandTop').setAttribute('y', 28 - 20 * d);
  $('sandTop').setAttribute('height', 20 * d);
  $('sandBottom').setAttribute('y', 48 - 20 * (1 - d));
  $('sandBottom').setAttribute('height', 20 * (1 - d));
  $('sandStream').style.visibility = runtime.quests.started && !runtime.s.done ? 'visible' : 'hidden';
  $('watchArc').setAttribute('stroke-dasharray', 100 * f + ' 100');
  $('watchArc').setAttribute('stroke', shift <= 60 ? '#ff9a79' : '#93dfad');
  $('watchHand').setAttribute('transform', 'rotate(' + 360 * f + ' 23 28.5)');
  $('dayTimer').title = 'Restaurant day · ' + clockLabel(day) + ' remaining';
  $('shiftTimer').title = 'Employee shift ' + runtime.s.shiftNumber + ' · ' + clockLabel(shift) + ' remaining';
  shiftUI();
  syncOffice();
}

function render() {
  if (!multiplayer) updateLocal();
  renderTimers();
  if (runtime.s.done) {
    $('jobBoard').open = false;
    document.documentElement.dataset.inspect = 'closed';
    $('inspectToggle').setAttribute('aria-expanded', 'false');
  }
  renderJobs();
  renderQuest();
  showNext();
  draw();
  drawOperations();
  $('mobileStats').innerHTML = '<b>' + runtime.s.score + ' pts</b><span class="statusValues">⚡ ' + Math.round(runtime.s.p.energy) + '% · ☺ ' + Math.round(runtime.s.satisfaction) + '%</span><span class="satisfactionTrack" title="Guest satisfaction"><i style="width:' + runtime.s.satisfaction + '%"></i></span>';
  $('profileinfo').textContent = runtime.s.p.name + ' · ' + runtime.s.p.height + ' cm · ' + runtime.s.p.style + ' shirt · estimated reach cost varies by task';
  $('profile').value = String(runtime.s.p.profile);
  $('profile').disabled = multiplayer || runtime.s.t > 0;
  $('stats').innerHTML = [['Clock', runtime.s.t.toFixed(1) + 's'], ['Energy', Math.round(runtime.s.p.energy) + '%'], ['Distance', (runtime.s.steps * .6).toFixed(1) + 'm'], ['Points', runtime.s.score], ['Satisfaction', Math.round(runtime.s.satisfaction) + '%']].map(([a, b]) => '<div class="stat"><small>' + a + '</small><b>' + b + '</b></div>').join('');
  $('msg').dataset.kind = runtime.feedback.kind;
  $('msg').textContent = {
    success: '✓ DONE · ',
    blocked: '✗ NOT DONE · ',
    info: '→ '
  }[runtime.feedback.kind] + runtime.feedback.text;
  $('objectiveResult').dataset.kind = runtime.feedback.kind;
  $('objectiveResult').textContent = runtime.feedback.kind === 'info' ? '' : $('msg').textContent;
  $('objectiveResult').title = $('objectiveResult').textContent;
  renderInventory();
  $('inspectToggle').disabled = !$('stock').innerHTML.trim();
  if ($('inspectToggle').disabled) {
    document.documentElement.dataset.inspect = 'closed';
    $('inspectToggle').setAttribute('aria-expanded', 'false');
  }
  $('inspectToggle').textContent = $('stock').innerHTML.trim() ? 'Nearby !' : 'Nearby';
  $('itemTray').style.setProperty('--dock-height', $('itemTray').offsetHeight + 'px');
  document.documentElement.style.setProperty('--dock-height', $('itemTray').offsetHeight + 'px');
  updateCamera();
  $('tasks').innerHTML = Object.entries(runtime.s.tables).map(([k, v]) => '<div>Table ' + k.slice(1) + ': ' + ['clean', 'needs wiping', 'tray & crumbs'][v] + '</div>').join('') + '<div>Toilet: ' + (runtime.s.toilet ? 'needs cleaning' : 'clean') + '</div><div>Bin: ' + (runtime.s.binLined ? runtime.s.bin + '% full' : 'needs new liner') + '</div><div>Hands: ' + (runtime.s.p.dirty ? 'wash required' : 'clean') + '</div>';
  $('report').innerHTML = 'Walking: ' + (runtime.s.steps * .6).toFixed(1) + ' metres / ' + (runtime.s.steps * .6).toFixed(1) + ' seconds<br>Events recorded: ' + runtime.s.events.length + '<br>Day: ' + clockLabel(runtime.s.day - runtime.s.t) + ' remaining · Shift ' + runtime.s.shiftNumber + ': ' + clockLabel(runtime.s.shift - runtime.s.t) + ' remaining<br>NPC customers present: ' + runtime.s.customers.length;
  $('tasks').hidden = !!runtime.s.lane && runtime.s.lane !== 'floor';
  const nearby = E.sites(runtime.s).filter(f => E.adjacent(runtime.s, f.id) && stationAllowed(runtime.s.lane, f.id));
  $('interact').textContent = near() ? 'Interact · ' + near().label : 'Interact';
  $('interact').disabled = !near() || runtime.s.done;
  $('nearActions').innerHTML = nearby.map(f => '<button data-station="' + f.id + '">' + actionLabel(f) + '</button>').join('');
}

export { render };
