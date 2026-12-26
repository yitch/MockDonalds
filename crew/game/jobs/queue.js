// SPDX-License-Identifier: AGPL-3.0-only
import { activeJob, open } from './jobs.js';
import { select } from './assignment.js';

// Pending jobs live on their original tickets. Keep deadlines, prep and scores attached.
function line(q, seat = 0) {
  return q.jobs.filter(j => !j.closed && j.queuedBy === seat).sort((a, b) => a.queuePos - b.queuePos);
}

function reserved(j, seat) {
  return j.owner != null && j.owner !== seat || j.queuedBy != null && j.queuedBy !== seat;
}

function availableTables(q, s) {
  return open(q, s).filter(j => j.type === 'table' && j.owner == null && j.queuedBy == null && !s.otherTrays?.includes(j.target) && j.id !== q.active?.jobId && s.tables[j.target] && !s.customers.some(c => c.table === j.target));
}

function unqueue(q, id, seat = 0) {
  const j = line(q, seat).find(t => t.id === id);
  if (!j) return false;
  delete j.queuedBy;
  delete j.queuePos;
  return true;
}

function startQueued(q, s, id, seat) {
  if (!select(q, s, id)) return false;
  if (seat != null) activeJob(q).owner = seat;
  return true;
}

function addJob(q, s, id, seat) {
  const j = q.jobs.find(t => t.id === id);
  if (s.done || !j || s.otherTrays?.includes(j.target) || j.type === 'bin' && s.binBusy || j.closed || j.owner != null || j.queuedBy != null || q.active?.jobId === id) return false;
  if (!q.active || q.active.done) return startQueued(q, s, id, seat);
  const last = line(q, seat).at(-1);
  j.queuedBy = seat ?? 0;
  j.queuePos = (last?.queuePos || 0) + 1;
  return true;
}

function stackTables(q, s, seat) {
  let added = 0;
  for (const j of availableTables(q, s)) if (addJob(q, s, j.id, seat)) added++;
  return added;
}

function takeNext(q, s, seat) {
  if (s.done || !q.active?.done) return false;
  for (const j of line(q, seat)) {
    if (startQueued(q, s, j.id, seat)) return true;
  }
  return false;
}

export { addJob, availableTables, line, reserved, stackTables, takeNext, unqueue };
