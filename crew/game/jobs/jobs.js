// SPDX-License-Identifier: AGPL-3.0-only
import { counters } from './stations.js';
import { replenish } from './orders.js';

const limits = {
  pack: 150,
  hot: 85,
  cold: 85,
  fries: 95,
  burger: 120,
  table: 150,
  spill: 90,
  bin: 120,
  toilet: 120,
  shelf: 100
};

function newState() {
  return {
    active: null,
    completed: 0,
    history: [],
    jobs: [],
    serial: 0,
    started: false
  };
}

function needs(s) {
  const jobs = Object.entries(s.tables).filter(([id, v]) => v && !s.customers.some(c => c.table === id)).map(([id]) => ["table", id]);
  for (const f of s.puddles || []) jobs.push(['spill',f.id]);
  if (s.spill) jobs.push(["spill", "spill"]);
  if (s.bin >= 80 || !s.binLined || s.p.inv.bag) jobs.push(["bin", "bin"]);
  if (s.toilet) jobs.push(["toilet", "toilet"]);
  if (s.inside) jobs.push(["shelf", "inside"]);
  return jobs;
}

function record(s, type, detail) {
  s.events.push({
    seq: s.events.length + 1,
    sim_seconds: +s.t.toFixed(3),
    actor_kind: 'system',
    type,
    ...detail
  });
}

function sync(q, s) {
  const wanted = needs(s),
    keys = new Set(wanted.map(x => x.join(':')));
  for (const j of q.jobs) {
    if (j.closed) continue;
    if (s.t >= j.due && !j.overdue) {
      j.overdue = true;
      record(s, 'job_overdue', {
        job_id: j.id,
        station: j.target,
        deadline: j.due
      });
    }
    if (!counters[j.type] && !keys.has(j.key) && j.owner == null) {
      const unfinished = j.quest && !j.quest.done && (j.quest.step > 0 || s.tray.source === j.target || j.type === 'bin' && s.p.inv.bag);
      const occupied = j.type === 'table' && s.customers.some(c => c.table === j.target) && s.tables[j.target] > 0;
      if (!unfinished && !occupied) {
        j.closed = true;
        j.outcome = 'resolved';
        j.closedAt = s.t;
        if (j.quest && !j.quest.done) {
          j.quest.done = true;
          j.quest.external = true;
          if (q.active?.jobId === j.id) s.claimedTarget = null;
        }
        record(s, 'job_resolved', {
          job_id: j.id,
          station: j.target,
          outcome: j.outcome
        });
      }
    }
  }
  for (const [type, target] of wanted) {
    const key = type + ':' + target;
    if (q.jobs.some(j => j.key === key && !j.closed)) continue;
    const j = {
      id: ++q.serial,
      key,
      type,
      target,
      created: s.t,
      due: s.t + limits[type],
      overdue: false,
      closed: false,
      quest: null
    };
    q.jobs.push(j);
    record(s, 'job_open', {
      job_id: j.id,
      job_type: type,
      station: target,
      deadline: j.due
    });
  }
  replenish(q, s);
}

function open(q, s) {
  return q.jobs.filter(j => !j.closed).sort((a, b) => a.due - b.due || a.id - b.id);
}

function activeJob(q) {
  return q.jobs.find(j => j.id === q.active?.jobId) || null;
}
// Pending jobs live on their original tickets. Keep deadlines, prep and scores attached.

export { activeJob, limits, newState, open, record, sync };
