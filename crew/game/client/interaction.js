// SPDX-License-Identifier: AGPL-3.0-only
import { stationAllowed } from '../jobs/dispatch.js';
import { $, multiplayer } from './dom.js';
import { enqueue } from './crew-network.js';
import { perform } from './solo-actions.js';
import { render } from './hud.js';
import { leaveBoard } from './keyboard.js';
import { openCard } from './time-card.js';
import { openTidy } from './stockroom.js';
import { enterStation } from './kitchen.js';
import { chooseJob } from './queue.js';
import { openOrders } from './orders.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

// Prefer a usable fixture, even if a different job is pinned.
function near() {
  const p = runtime.s.p,
    nearby = E.sites(runtime.s).filter(f => E.adjacent(runtime.s, f.id) && f.id !== 'pickup' && stationAllowed(runtime.s.lane, f.id));
  const score = f => {
    if (f.id === 'bin' && p.inv.trayDirty || f.id === 'trayReturn' && p.inv.trayEmpty || f.id === 'waste' && p.inv.bag) return 6;
    if (f.kind === 'table' && runtime.s.tables[f.id] && p.equipped === 'blue' || f.kind === 'spill' && p.inv.mop || f.id === 'wash' && p.dirty || f.id === 'bin' && !runtime.s.binLined && p.inv.liner) return 5;
    if (f.id === runtime.quests.active?.target && !runtime.quests.active.done) return 4;
    if (f.kind === 'rack' || f.kind === 'table' && runtime.s.tables[f.id]) return 3;
    if (f.id === 'trayReturn' && !runtime.s.tray.source) return 0;
    return 1;
  };
  return nearby.sort((a, b) => score(b) - score(a))[0];
}

function rackOpen(open) {
  document.documentElement.dataset.inspect = open ? 'open' : 'closed';
  $('inspectToggle').setAttribute('aria-expanded', String(open));
}

function toolHint() {
  if (!runtime.guideId) return null;
  const o = Q.assist(runtime.quests, runtime.s, runtime.guideId, runtime.me);
  if (!o) runtime.guideId = null;
  return o;
}

function pickTool(item, rack) {
  if (multiplayer) enqueue({
    op: 'pickup',
    item,
    rack
  });else if (perform(() => E.collect(runtime.s, item, rack))) rackOpen(false);
}

function interact(id) {
  if (runtime.s.done) return;
  const f = id ? E.sites(runtime.s).find(t => t.id === id) : near();
  if (!f || !E.adjacent(runtime.s, f.id)) {
    runtime.feedback = {
      kind: 'blocked',
      text: 'Move next to a table or station.'
    };
    render();
    return;
  }
  if (!stationAllowed(runtime.s.lane, f.id)) {
    runtime.feedback = { kind: 'blocked', text: 'Station unavailable. Check your jobs.' };
    render();
    return;
  }
  ++runtime.walkToken;
  leaveBoard();
  if (['table', 'toilet', 'shelf', 'spill'].includes(f.kind) || f.id === 'bin' && !runtime.s.p.inv.trayDirty) runtime.guideId = f.id;
  if (f.id === 'office') {
    openCard();
    return;
  }
  if (f.id === 'stock' && runtime.s.mess) {
    openTidy();
    return;
  }
  if (f.kind === 'rack') {
    rackOpen(true);
    return;
  }
  if (Object.values(Q.counters).includes(f.id)) {
    if (runtime.quests.active?.target === f.id && !runtime.quests.active.done) {
      enterStation();
      return;
    }
    const orders = Q.open(runtime.quests, runtime.s).filter(j => j.target === f.id && !Q.reserved(j, runtime.me));
    if (orders.length === 1) chooseJob(orders[0].id);else openOrders(f.id);
    return;
  }
  if (multiplayer) enqueue({
    op: 'work',
    station: f.id
  });else perform(() => Q.work(runtime.quests, runtime.s, f.id));
}

export { interact, near, pickTool, rackOpen, toolHint };
