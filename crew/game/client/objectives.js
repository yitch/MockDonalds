// SPDX-License-Identifier: AGPL-3.0-only
import { multiplayer } from './dom.js';
import { cookLocal, pickLocal } from './solo-actions.js';
import { enqueue } from './crew-network.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function describeObjective(o, f, route, nearby, touch) {
  if (o.kind === 'kitchen') return {
    headline: Q.recipe(Q.activeJob(runtime.quests)).name,
    hint: nearby ? 'Open the station to work on the order.' : 'Follow the dots to ' + f.label + '.',
    button: nearby ? o.label : 'Walk to ' + f.label,
    ready: true
  };
  if (!multiplayer) {
    if (o.kind === "wait") return {
      headline: o.label,
      hint: "Tap Wait to advance time by 12 seconds, or handle another job.",
      button: "Wait (+12s)",
      ready: true
    };
  }
  if (o.kind === "wait") return {
    headline: o.label,
    hint: "The station will update automatically. You can check on your teammate.",
    button: null,
    ready: false
  };
  if (!nearby) {
    const delta = route.length ? route[0] : null;
    return {
      headline: o.label + ' · ' + f.label,
      hint: route.length ? "Go to " + f.label + " (" + route.length + " tiles) · Follow the dots. " + (touch ? "Swipe or tap destination." : "Use WASD or arrow keys.") : "Find a clear path to the gold marker.",
      button: null,
      ready: false,
      next: delta
    };
  }
  const name = o.label;
  return {
    headline: name + (f && o.kind === "act" && !name.toLowerCase().includes(f.label.toLowerCase()) ? " · " + f.label : ""),
    hint: o.kind === "collect" ? "Pick up a tool to equip it. Switch hands with 1 or 2." : o.kind === "equip" ? "Tap the highlighted hand slot, then tap the station to use it." : o.kind === "resolve" ? "Tap to confirm this step is already done." : o.kind === "rest" ? "Tap to recover energy." : "Tap the button below or the highlighted station to act.",
    button: o.kind === 'equip' ? null : name,
    ready: o.kind !== 'equip'
  };
}

function questChecklist(a) {
  if (!a || !Q.counters[a.type]) return [];
  const j = Q.activeJob(runtime.quests);
  return Q.recipe(j).steps.map((step, i) => ({
    text: step.label,
    done: i < j.prep.index
  }));
}

function remainingPercent(j, t) {
  return Math.max(0, Math.min(100, (j.due - t) / (j.due - j.created) * 100));
}

function timeLabel(j) {
  const v = Math.ceil(j.due - runtime.s.t);
  const seconds = Math.abs(v);
  return (v <= 0 ? 'LATE +' : '') + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function urgency(j) {
  const rem = j.due - runtime.s.t;
  return rem <= 0 ? 'late' : rem <= 20 ? 'urgent' : rem <= 45 ? 'soon' : 'normal';
}

function jobName(j) {
  const f = E.sites(runtime.s).find(f => f.id === j.target);
  return {
    table: 'Clean ' + f?.label,
    spill: 'Mop ' + (f?.label || 'floor spill'),
    bin: 'Empty lobby bin',
    toilet: 'Clean restroom',
    shelf: 'Wipe service shelf'
  }[j.type];
}

function sendKitchen(job, choice) {
  if (!multiplayer) return cookLocal(job, choice);
  return enqueue({
    op: 'cook',
    job,
    choice
  }, Q.activeJob(runtime.quests)?.prep?.index);
}

function sendPick(job, field, choice) {
  if (!multiplayer) return pickLocal(job, field, choice);
  return enqueue({
    op: 'pick',
    job,
    field,
    choice
  });
}

export { describeObjective, jobName, questChecklist, remainingPercent, sendKitchen, sendPick, timeLabel, urgency };
