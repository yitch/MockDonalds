// SPDX-License-Identifier: AGPL-3.0-only
import { wet } from '../simulation/dining.js';
import { E } from '../simulation/index.js';
import { counters, templates } from './stations.js';
import { reserved } from './queue.js';
import { finish } from './assignment.js';

// Credit the actual work site. A pinned job only supplies navigation hints.
function work(q, s, id, seat = 0) {
  const source = s.tray.source;
  const target = id === 'trayReturn' ? source : id;
  const j = q.jobs.find(t => !t.closed && t.target === target && !counters[t.type]);
  const dumping = id === 'bin' && s.p.inv.trayDirty;
  if (!dumping && (j && reserved(j, seat) || id === 'bin' && s.binBusy || s.otherTrays?.includes(id))) {
    s.message = 'A teammate is working here.';
    return false;
  }
  if (!E.act(s, id)) return false;
  q.started = true;
  if (!j || dumping) return true;
  const complete = j.type === 'table' ? s.tables[target] === 0 : j.type === 'spill' ? !wet(s,target) : j.type === 'toilet' ? !s.toilet : j.type === 'shelf' ? !s.inside : j.type === 'bin' && s.binLined && s.bin < 80;
  if (complete) {
    const a = j.quest ??= {
      jobId: j.id,
      type: j.type,
      target: j.target
    };
    a.done = true;
    a.step = templates[j.type].steps.length;
    delete j.queuedBy;
    delete j.queuePos;
    q.completed++;
    q.history.push({
      type: j.type,
      target,
      sim_seconds: s.t
    });
    finish(q, s, a);
    s.message = (j.type === 'table' ? 'Table ' + target.slice(1) : j.type === 'spill' ? 'Spill' : E.fixtures.find(f => f.id === target).label) + ' complete · +' + j.points + ' pts';
  }
  return true;
}

function update(q, s) {
  const a = q.active;
  if (!a || a.done) return false;
  const t = templates[a.type];
  // A bag may have been removed or disposed of while another ticket was pinned.
  if (a.type === 'bin' && !s.binLined) {
    a.step = s.p.inv.bag ? 1 : s.p.dirty ? 2 : 3;
    return false;
  }
  while (a.step < t.steps.length) {
    const step = t.steps[a.step],
      station = step.station || a.target;
    const index = s.events.findIndex((e, i) => i >= a.cursor && e.actor_kind !== "npc" && e.type === "task" && e.task === step.task && e.station === station);
    if (index < 0) break;
    a.cursor = index + 1;
    a.step++;
  }
  if (a.step === t.steps.length) {
    a.done = true;
    q.completed++;
    q.history.push({
      type: a.type,
      target: a.target,
      sim_seconds: s.t
    });
    finish(q, s, a);
    return true;
  }
  return false;
}

export { update, work };
