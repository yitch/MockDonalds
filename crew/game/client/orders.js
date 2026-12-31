// SPDX-License-Identifier: AGPL-3.0-only
import { leaveBoard, stopKeys } from './keyboard.js';
import { exitKitchen } from './kitchen.js';
import { board, orderIcon } from './panels.js';
import { $ } from './dom.js';
import { chooseJob, jobStatus } from './queue.js';
import { runtime } from './state.js';
import { Q } from '../engine.js';

function openOrders(station = '') {
  if (runtime.s.done) return;
  ++runtime.walkToken;
  stopKeys();
  leaveBoard();
  exitKitchen();
  runtime.orderFocus = station;
  board.dataset.last = "";
  renderOrders();
  if (!board.open) board.showModal();
}

function renderOrders() {
  if (runtime.s.done && board.open) board.close();
  const partial = !!runtime.quests.tickets;
  const meals = Q.meals(runtime.quests),
    ready = meals.filter(m => m.parts.every(t => t.state !== 'waiting')).length;
  $('ordersBtn').textContent = ready ? 'Orders · ' + ready + ' ready' : 'Orders · ' + meals.length;
  $('ordersBtn').hidden = runtime.s.lane === 'floor';
  if (board.open && $('ordersBtn').hidden) board.close();
  $('ordersBtn').disabled = runtime.s.done;
  $('ordersBtn').classList.toggle('ready', !!ready);
  if (!board.open && board.dataset.last) return;
  $('servedCount').textContent = (runtime.quests.served || 0) + ' served' + (runtime.quests.waiting?.length ? ' · ' + runtime.quests.waiting.length + ' queued' : '');
  function status(j) {
    if (Q.reserved(j, runtime.me)) return 'Crew';
    if (j.id === runtime.quests.active?.jobId) return 'Yours';
    if (j.queuedBy === runtime.me) return 'Pinned';
    return j.prep ? 'Resume' : 'Start';
  }
  const html = meals.map(m => {
    const food = m.parts.filter(t => !t.extra),
      filled = food.filter(t => t.state !== 'waiting').length;
    const rows = food.map(t => {
      const j = runtime.quests.jobs.find(j => j.id === t.job && !j.closed);
      const label = t.state === 'packed' ? 'Packed' : t.state === 'ready' ? 'On shelf' : j ? status(j) : 'Waiting';
      return '<button class="dish ' + t.state + (j && runtime.orderFocus === j.target ? ' focus' : '') + '" ' + (j ? 'data-ticket="' + j.id + '" ' : '') + (!j || Q.reserved(j, runtime.me) ? 'disabled' : '') + '>' + orderIcon(t.type) + '<span>' + t.name + '</span><small>' + label + '</small></button>';
    }).join('');
    if (partial) return '<section class="meal"><div class="mealTop"><strong>#' + m.orderId + '</strong></div>' + rows + '</section>';
    const extras = m.parts.filter(t => t.extra).map(t => (t.state === 'packed' ? '✓ ' : '') + t.name).join(' + ');
    return '<section class="meal' + (filled === 3 ? ' full' : '') + '"><div class="mealTop"><strong>' + (m.live ? (m.table ? 'TABLE ' + m.table : 'PICKUP') + ' · ' : '') + '#' + m.orderId + '</strong><span>' + (filled === 3 ? 'Ready to pack' : filled + ' / 3 made') + '</span></div>' + rows + '<div class="addOns">' + extras + '</div><button class="packBtn' + (runtime.orderFocus === 'assembly' ? ' focus' : '') + '" data-ticket="' + m.id + '" ' + (Q.reserved(m, runtime.me) ? 'disabled' : '') + '>' + (Q.reserved(m, runtime.me) ? 'Crew packing' : m.parts.every(t => t.state === 'packed') ? 'Hand over' : m.prep ? 'Resume packing' : 'Pack') + ' #' + m.orderId + '</button></section>';
  }).join('');
  if (html !== board.dataset.last && !runtime.pointerBusy) {
    $('orderCards').innerHTML = html;
    board.dataset.last = html;
  }
}

function kitchenBoard(jobs, line) {
  renderOrders();
  const panel = $('kitchenJobs');
  const html = Object.keys(Q.counters).map(type => {
    const options = jobs.filter(j => j.type === type);
    const j = options.find(j => j.id === runtime.quests.active?.jobId) || options.find(j => !Q.reserved(j, runtime.me) && (type !== 'pack' || j.parts.every(t => t.state !== 'waiting'))) || options.find(j => !Q.reserved(j, runtime.me)) || options[0];
    if (!j) return '';
    const taken = Q.reserved(j, runtime.me),
      position = line.indexOf(j) + 1;
    const status = jobStatus(j, position, runtime.quests.active?.jobId === j.id);
    return '<button data-job="' + j.id + '" ' + (taken ? 'disabled' : '') + (position ? ' data-waiting' : '') + '>' + orderIcon(type) + '<span>#' + j.orderId + ' ' + Q.stationNames[type] + '<small>' + (status || (j.prep ? 'Resume · ' : '') + Q.recipe(j).name) + '</small></span></button>';
  }).join('');
  if (panel.dataset.last !== html) {
    panel.innerHTML = html;
    panel.dataset.last = html;
  }
}

export function bindOrders() {
  $('ordersBtn').onclick = () => openOrders();
  $('closeOrders').onclick = () => board.close();
  $('counterOrders').onclick = () => openOrders();
  $('orderCards').onclick = e => {
    const b = e.target.closest('button[data-ticket]');
    if (!b || b.disabled) return;
    board.close();
    chooseJob(Number(b.dataset.ticket));
  };
}

export { kitchenBoard, openOrders };
