// SPDX-License-Identifier: AGPL-3.0-only
import { runTeam, soloTeam } from '../jobs/dispatch.js';
import { render } from './hud.js';
import { $ } from './dom.js';
import { headToStation } from './kitchen.js';
import { openCard } from './time-card.js';
import { shortJob, showJobs } from './queue.js';
import { leaveBoard } from './keyboard.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function perform(fn) {
  if (runtime.s.done) return false;
  const ok = fn();
  if (ok) runtime.quests.started = true;
  runtime.feedback = {
    kind: ok ? 'success' : 'blocked',
    text: runtime.s.message
  };
  render();
  return ok;
}

async function pickLocal(job, field, choice) {
  const ok = Q.pick(runtime.quests, runtime.s, job, field, choice);
  render();
  return ok;
}

async function cookLocal(job, choice) {
  const ok = Q.cook(runtime.quests, runtime.s, job, choice, Date.now());
  render();
  return ok;
}

function chooseLocal(id) {
  runtime.guideId = null;
  if (runtime.s.done) {
    $('jobBoard').open = false;
    return;
  }
  if (Q.select(runtime.quests, runtime.s, id)) {
    runtime.walkToken++;
    runtime.feedback = {
      kind: 'info',
      text: 'Quest selected. Follow the gold marker and dotted route.'
    };
    $('jobBoard').open = false;
  } else runtime.feedback = {
    kind: 'blocked',
    text: 'Job unavailable.'
  };
  render();
  if (runtime.quests.active?.jobId === id) headToStation();
}

function useLocal() {
  if (runtime.s.done) {
    openCard();
    return;
  }
  const a = runtime.quests.active,
    o = Q.objective(runtime.quests, runtime.s);
  if (!a || a.done) {
    showJobs();
    return;
  }
  if (o.kind === 'wait') {
    perform(() => E.rest(runtime.s));
    return;
  }
  if (o.station && !E.adjacent(runtime.s, o.station)) return;
  if (o.kind === 'resolve') {
    Q.resolve(runtime.quests, runtime.s);
    runtime.feedback = {
      kind: 'success',
      text: runtime.quests.active.done ? 'QUEST COMPLETE! +' + (Q.activeJob(runtime.quests)?.points || 0) + ' pts' : 'Step acknowledged.'
    };
    render();
  } else if (o.kind === 'equip') perform(() => E.equip(runtime.s, o.item));else if (o.kind === 'collect') perform(() => E.collect(runtime.s, o.item, o.station));else if (o.kind === 'place') perform(() => E.place(runtime.s, o.item, o.station));else if (o.kind === 'refill') perform(() => E.refill(runtime.s, o.item));else if (o.kind === 'washTool') perform(() => E.washTool(runtime.s, o.item));else if (o.kind === 'rest') perform(() => E.rest(runtime.s));else if (o.kind === 'act') perform(() => Q.work(runtime.quests, runtime.s, o.station));
}

function equipLocal(k, hand) {
  if (!k) return;
  if (k === runtime.s.p.equipped && (hand === undefined || runtime.s.p.gearHands[hand] === runtime.s.p.selectedGear)) return;
  perform(() => E.equip(runtime.s, k, hand));
}

function updateLocal() {
  if (!runtime.s.done) Q.expireOrder(Q.activeJob(runtime.quests), runtime.s.p, Date.now());
  Q.update(runtime.quests, runtime.s);
  runTeam(runtime.s, runtime.quests, soloTeam(runtime.s, runtime.quests));
  Q.sync(runtime.quests, runtime.s);
  if (Q.takeNext(runtime.quests, runtime.s)) {
    ++runtime.walkToken;
    leaveBoard();
    runtime.feedback = {
      kind: 'success',
      text: 'Up next · ' + shortJob(Q.activeJob(runtime.quests))
    };
  }
  runtime.s.savedTargets = Q.line(runtime.quests).map(j => j.target);
}

export { chooseLocal, cookLocal, equipLocal, perform, pickLocal, updateLocal, useLocal };
