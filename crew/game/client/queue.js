// SPDX-License-Identifier: AGPL-3.0-only
import { $, multiplayer } from './dom.js';
import { near } from './interaction.js';
import { enqueue } from './crew-network.js';
import { render } from './hud.js';
import { leaveBoard } from './keyboard.js';
import { headToStation } from './kitchen.js';
import { kitchenBoard } from './orders.js';
import { jobName, remainingPercent, timeLabel, urgency } from './objectives.js';
import { chooseLocal } from './solo-actions.js';
import { runtime } from './state.js';
import { Q } from '../engine.js';

let stacking = false;

function shortJob(j) {
  if (j.orderId) return '#' + j.orderId + ' ' + Q.stationNames[j.type];
  return j.type === 'table' ? 'Table ' + j.target.slice(1) : Q.stationNames[j.type] || {
    spill: 'Spill',
    shelf: 'Shelf',
    bin: 'Bin',
    toilet: 'Restroom'
  }[j.type];
}

function renderStack() {
  const active = Q.activeJob(runtime.quests),
    working = active && !active.closed;
  const line = Q.line(runtime.quests, runtime.me),
    n = Q.availableTables(runtime.quests, runtime.s).length;
  const tables = $('allTables'),
    toggle = $('stackMode');
  tables.hidden = !n || !working && n < 2;
  tables.textContent = (working ? 'Add ' : 'Clean ') + n + (n === 1 ? ' table' : ' tables');
  toggle.textContent = stacking ? working ? 'Done' : 'Cancel' : 'Stack jobs';
  toggle.setAttribute('aria-pressed', String(stacking));
  const hint = $('stackHint');
  hint.hidden = !stacking;
  hint.textContent = working ? 'Pin jobs in any order. Tap × to remove.' : 'Pin a job for directions, then add more.';
  const strip = $('stackOrder');
  const html = working ? '<span class="currentWork">Now · ' + shortJob(active) + '</span>' + line.map((j, i) => '<button data-remove="' + j.id + '" aria-label="Remove ' + shortJob(j) + ' from queue">' + (i + 1) + '. ' + shortJob(j) + '<b aria-hidden="true">×</b></button>').join('') : '';
  if (strip.innerHTML !== html) strip.innerHTML = html;
  return line;
}

function showNext() {
  const label = $('objectiveTag'),
    line = Q.line(runtime.quests, runtime.me);
  label.toggleAttribute('data-next', !!line.length && !runtime.s.done);
  if (line.length && !runtime.s.done && !near() && !runtime.guideId) label.textContent = 'Also · ' + shortJob(line[0]) + (line.length > 1 ? ' +' + (line.length - 1) : '');
}

function jobStatus(j, position, selected) {
  if (Q.reserved(j, runtime.me)) return j.queuedBy != null ? 'Queued by teammate' : 'Teammate working';
  if (selected) return 'In progress';
  if (position > 0) return stacking ? 'Queued · ' + position : 'Pinned · Tap to focus';
  if (stacking) return !runtime.quests.active || runtime.quests.active.done ? 'Start here' : '+ Add to queue';
  return '';
}

async function changeStack(op, job) {
  if (runtime.s.done) return;
  runtime.guideId = null;
  let ok;
  if (multiplayer) ok = await enqueue(job == null ? {
    op
  } : {
    op,
    job
  });else {
    ok = op === 'tables' ? Q.stackTables(runtime.quests, runtime.s) : op === 'queue' ? Q.addJob(runtime.quests, runtime.s, job) : Q.unqueue(runtime.quests, job);
    render();
  }
  if (ok && op === 'tables' && !stacking) leaveBoard();
}

function boardPick(id) {
  const j = runtime.quests.jobs.find(j => j.id === id && !j.closed);
  if (!j || Q.reserved(j, runtime.me)) return;
  if (stacking && j.queuedBy === runtime.me) {
    changeStack('unqueue', id);
    return;
  }
  if (!stacking) {
    chooseJob(id);
    return;
  }
  if (runtime.quests.active?.jobId !== id) changeStack('queue', id);
}

function renderJobs() {
  const all = Q.open(runtime.quests, runtime.s),
    line = renderStack();
  kitchenBoard(all, line);
  const jobs = all.filter(j => !Q.counters[j.type]),
    late = jobs.filter(j => j.due <= runtime.s.t).length;
  $('mobileJobs').textContent = '! ' + jobs.length + ' jobs' + (late ? ' · ' + late + ' late' : '');
  $('mobileJobs').style.color = late ? '#a23328' : '';
  $('jobSummary').textContent = '! ' + jobs.length + ' FLOOR JOBS' + (late ? ' · ' + late + ' OVERDUE' : '') + (jobs.length ? ' · ' + timeLabel(jobs[0]) + ' earliest' : '');
  const kitchenOnly = runtime.s.lane && runtime.s.lane !== 'floor';
  if (kitchenOnly) {
    $('mobileJobs').textContent = all.length + ' jobs';
    $('jobSummary').textContent = all.length + ' KITCHEN JOBS';
  }
  $('jobList').hidden = !!kitchenOnly;
  $('jobSummary').dataset.urgency = late ? 'late' : jobs.some(j => urgency(j) === 'urgent') ? 'urgent' : 'normal';
  const html = jobs.map(j => {
    const selected = runtime.quests.active?.jobId === j.id && !runtime.quests.active.done,
      position = line.indexOf(j) + 1;
    const status = jobStatus(j, position, selected) || (j.quest ? 'Resume job' : j.type === 'spill' ? 'Safety hazard · tap for route' : 'Tap for route');
    return '<button class="jobRow" ' + (Q.reserved(j, runtime.me) ? 'disabled ' : '') + (position ? 'data-waiting ' : '') + 'data-job="' + j.id + '" data-urgency="' + urgency(j) + '" aria-pressed="' + !!(selected || position) + '"><span class="jobName">' + (selected ? '▶ ' : j.type === 'spill' ? '! ' : '') + jobName(j) + '</span><span class="jobTime">' + timeLabel(j) + '</span><span class="jobMeta">' + status + '</span><span class="jobTrack"><i style="width:' + remainingPercent(j, runtime.s.t) + '%"></i></span></button>';
  }).join('') || '<p class="caption">No outstanding jobs.</p>';
  const el = $('jobList');
  if (!runtime.pointerBusy && el.innerHTML !== html) {
    const top = el.scrollTop;
    el.innerHTML = html;
    el.scrollTop = top;
  }
}

function showJobs() {
  if (runtime.s.done) return;
  document.documentElement.dataset.menu = 'closed';
  $('mobileMenu').setAttribute('aria-expanded', 'false');
  $('jobBoard').open = true;
}

function chooseJob(id) {
  if (!multiplayer) return chooseLocal(id);
  runtime.guideId = null;
  runtime.walkToken++;
  enqueue({
    op: 'claim',
    job: id
  }).then(ok => {
    if (ok && runtime.quests.active?.jobId === id) headToStation();
  });
}

export function bindQueue() {
  $('stackMode').onclick = () => {
    if (stacking) {
      stacking = false;
      if (runtime.quests.active && !runtime.quests.active.done) {
        leaveBoard();
        headToStation();
      }
    } else stacking = true;
    renderJobs();
  };
  $('allTables').onclick = () => changeStack('tables');
  $('stackOrder').onclick = e => {
    const button = e.target.closest('[data-remove]');
    if (button) changeStack('unqueue', Number(button.dataset.remove));
  };
  $('jobBoard').addEventListener('toggle', () => {
    if (!$('jobBoard').open && stacking) {
      stacking = false;
      renderJobs();
    }
  });
}

export { boardPick, chooseJob, jobStatus, renderJobs, shortJob, showJobs, showNext };
