// SPDX-License-Identifier: AGPL-3.0-only
import { activeJob, limits, record, sync } from './jobs.js';
import { counters } from './stations.js';
import { rank, stats } from './progression.js';
import { reserved } from './queue.js';
import { objective } from './objectives.js';

function select(q, s, id) {
  sync(q, s);
  const j = q.jobs.find(j => j.id === id && !j.closed);
  if (!j) return false;
  if (q.active?.jobId === id && !q.active.done) return true;
  const prior = activeJob(q);
  // Focusing another pin keeps the original job in the same set.
  if (j.queuedBy != null && prior && !prior.closed) {
    prior.queuedBy = j.queuedBy;
    prior.queuePos = j.queuePos;
  }
  delete j.queuedBy;
  delete j.queuePos;
  if (prior && prior !== j && prior.prep && prior.prep.start != null) {
    if (prior.type === 'burger') prior.prep.index = 0;
    prior.prep.start = null;
    prior.prep.failed = false;
    prior.prep.note = '';
  }
  if (counters[j.type] && !j.prep) {
    j.level = rank(s.p).level;
    j.prep = {
      index: 0,
      start: null,
      note: '',
      misses: 0
    };
    j.created = s.t;
    j.due = s.t + limits[j.type];
  }
  if (!j.quest) j.quest = {
    jobId: j.id,
    type: j.type,
    target: j.target,
    cursor: s.events.length,
    step: 0,
    done: false
  };
  q.active = j.quest;
  q.active.cursor = s.events.length;
  q.started = true;
  s.claimedTarget = j.target;
  record(s, 'job_selected', {
    job_id: j.id,
    station: j.target,
    deadline: j.due
  });
  return true;
}

function next(q, s) {
  sync(q, s);
  return false;
}

function finish(q, s, a) {
  if (q.active === a) s.claimedTarget = null;
  const j = q.jobs.find(t => t.id === a.jobId);
  if (j && !j.closed) {
    j.closed = true;
    j.closedAt = s.t;
    j.outcome = 'completed';
    q.finished = (q.finished || 0) + 1;
    const base = {
      table: 100,
      spill: 120,
      bin: 100,
      toilet: 110,
      shelf: 80,
      hot: 100,
      cold: 100,
      fries: 120,
      burger: 150,
      pack: 180
    }[j.type];
    j.points = Math.max(40, base - (j.prep?.misses || 0) * 5) + Math.round(50 * Math.max(0, Math.min(1, (j.due - s.t) / (j.due - j.created))));
    s.score += j.points;
    const tally = stats(s);
    tally.jobs++;
    tally.points += j.points;
    tally.late += +(s.t > j.due);
    tally.misses += j.prep?.misses || 0;
    if (j.type === 'pack') tally.orders++;
    s.p.xp = (s.p.xp || 0) + 1;
    record(s, 'job_completed', {
      job_id: j.id,
      station: j.target,
      points: j.points,
      score: s.score,
      late: s.t > j.due,
      deadline: j.due
    });
  }
}
// Locate the next usable tool or hygiene station without claiming the job.

// Locate the next usable tool or hygiene station without claiming the job.
function assist(q, s, id, seat = 0) {
  const j = q.jobs.find(t => !t.closed && t.target === id && !counters[t.type]);
  if (!j || reserved(j, seat) || s.done || s.otherTrays?.includes(id)) return null;
  let step = 0;
  if (id === 'bin' && !s.binLined) step = s.p.inv.bag ? 1 : s.p.dirty ? 2 : 3;
  const o = objective({
    active: {
      type: j.type,
      target: id,
      step
    }
  }, s);
  if (!o || o.kind === 'resolve') return null;
  return {
    ...o,
    goal: id
  };
}
// Credit the actual work site. A pinned job only supplies navigation hints.

export { assist, finish, next, select };
