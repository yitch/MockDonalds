// SPDX-License-Identifier: AGPL-3.0-only
import { $ } from './dom.js';
import { runtime as r } from './state.js';
import { enqueue } from './crew-network.js';
import { worker } from './office-art.js';
import { incidents, posts, postFor } from '../jobs/dispatch.js';
import { jobsLeft } from '../jobs/management.js';
import { E, Q } from '../engine.js';

let selected, send, currentCase;
const crew = () => r.s.ops.units.filter(u => u.seat !== r.me);
const remaining = issue => Math.max(0, Math.ceil(issue.until - r.s.t));
const time = () => $('shiftRemaining').textContent;

export function buildOperations(body, action) {
  send = action;
  body.insertAdjacentHTML('beforeend', `
    <div class="opsStats"><b id="liveMeals"></b><b id="liveCoverage"></b><b id="liveMood"></b></div>
    <div class="opsBoard">
      <div class="opsView">
        <canvas width="900" height="600" id="opsMap" aria-label="Live restaurant. Select crew or a station on the map."></canvas>
      </div>
      <div id="opsRoster">${crew().map((u,i) => `<button data-seat="${u.seat}">
        ${worker(i)}<span><b></b><small></small><progress max="100" aria-label="Energy"></progress></span>
      </button>`).join('')}</div>
      <div id="opsPosts">${Object.entries(posts).map(([key, title]) =>
        `<button data-post="${key}">${title} <b></b></button>`).join('')}</div>
    </div>
    <div id="opsCall" role="status"></div>`);
  for (const el of $('opsRoster').children) el.onclick = () => selectCrew(Number(el.dataset.seat));
  for (const el of $('opsPosts').children) el.onclick = () => assign(el.dataset.post);
  $('opsMap').onclick = ev => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const x = (ev.clientX - rect.left) / rect.width * E.WIDTH;
    const y = (ev.clientY - rect.top) / rect.height * E.HEIGHT;
    const person = crew().find(u => Math.hypot(x-u.x-.5, y-u.y-.5) < .7);
    if (person) return selectCrew(person.seat);
    const f = E.sites(r.s).find(f => E.distanceTo(f, Math.floor(x), Math.floor(y)) === 0);
    if (f && Object.hasOwn(posts, f.id)) assign(f.id);
    else if (y >= 5 || f?.id === 'inside') assign('floor');
  };
  currentCase = null;
  refreshOperations();
  drawOperations();
}

function selectCrew(seat) {
  selected = r.s.ops.units[seat].key;
  refreshOperations();
  drawOperations();
}

function assign(post) {
  if (selected) send({ op: 'assign', unit: selected, post });
}

// Reuse the live floor artwork, with a ring around the selected unit and
// a dashed route to the post. Canvas hit testing never submits player IDs.
export function drawOperations() {
  const canvas = $('opsMap');
  if (!canvas || !r.s.ops || !$('managerDesk').open) return;
  const ctx = canvas.getContext('2d');
  ctx.drawImage($('map'), 0, 0, canvas.width, canvas.height);
  const unit = crew().find(u => u.key === selected);
  if (!unit) return;
  const x = (unit.x + .5) * 50, y = (unit.y + .5) * 50;
  const job = r.quests.jobs.find(j => j.id === unit.job && !j.closed);
  const target = unit.supply ? 'stock' : job?.target || unit.post;
  const f = E.sites(r.s).find(f => f.id === target);
  ctx.save();
  ctx.lineWidth = 6;
  if (f) {
    const toX = (f.x + (f.w || 1)/2) * 50, toY = (f.y + .5) * 50;
    ctx.strokeStyle = '#174b43';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.stroke();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = '#ffdf56';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeRect(50*f.x, 50*f.y, (f.w || 1)*50, 50);
  }
  ctx.beginPath();
  ctx.arc(x, y, 33, 0, Math.PI*2);
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#193d36';
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffdc43';
  ctx.stroke();
  ctx.restore();
}

function updateCall() {
  const { incident, handled, missed } = r.s.ops;
  const call = $('opsCall');
  const id = incident?.sent ? incident.id : 0;
  if (!id) {
    call.dataset.active = 'false';
    call.textContent = 'Crew line clear  ·  ' + handled + ' helped  ·  ' + missed + ' missed';
  } else {
    if (id !== currentCase) {
      call.dataset.active = 'true';
      call.innerHTML = '<span><b></b><small></small></span><button>Listen<br>+5 crew</button><button>Step in<br>−6 self</button>';
      call.querySelector('small').textContent = incidents[incident.kind];
      for (const [i, el] of [...call.querySelectorAll('button')].entries()) {
        el.onclick = () => send({ op: 'resolveCase', issue: id, choice: i ? 'cover' : 'listen' });
      }
      call.lastChild.title = 'Spend 6 energy to restore 8 crew energy and 4 satisfaction.';
    }
    call.querySelector('b').textContent = r.s.ops.units[incident.seat].name + ' needs help · ' + remaining(incident) + 's';
    call.lastChild.disabled = r.s.p.energy < 6;
  }
  currentCase = id;
}

export function refreshOperations() {
  const team = crew();
  if (!team.some(u => u.key === selected)) selected = team[0].key;
  const jobs = Q.open(r.quests, r.s);
  const meals = Q.meals(r.quests);
  const ready = meals.filter(j => j.parts.every(p => p.state !== 'waiting')).length;
  $('liveMeals').textContent = (r.quests.served || 0) + ' served';
  $('liveCoverage').textContent = meals.length + (r.quests.waiting?.length || 0) + ' orders';
  $('liveMood').textContent = '☺ ' + Math.round(r.s.satisfaction) + '%';
  for (const el of $('opsRoster').children) {
    const u = r.s.ops.units[+el.dataset.seat];
    const job = jobs.find(j => j.id === u.job);
    const duty = u.rest ? 'Resting' : u.supply ? 'Restocking' :
      job ? (job.orderId ? '#' + job.orderId + ' ' : '') + posts[postFor(job)] :
      u.human ? 'On shift' : 'Ready';
    el.setAttribute('aria-pressed', u.key === selected);
    el.querySelector('b').textContent = u.name + ' · ' + (u.human ? 'Player' : 'NPC');
    el.querySelector('small').textContent = posts[u.post] + ' / ' + duty;
    el.querySelector('progress').value = u.energy;
  }
  const person = team.find(u => u.key === selected);
  for (const el of $('opsPosts').children) {
    const post = el.dataset.post;
    el.setAttribute('aria-pressed', post === person.post);
    const count = post === 'assembly' ? ready : jobs.filter(j => postFor(j) === post).length;
    el.querySelector('b').textContent = post === 'flex' ? '∞' : count;
    el.dataset.wait = count > 0 && !team.some(u => u.post === post || u.post === 'flex');
  }
  const left = jobsLeft(r.s, r.quests);
  $('opsPaper').textContent = !r.s.office.report ? 'Paperwork' : left ? 'Report · ' + left + ' to go' : 'New paperwork';
  updateCall();
}

export function updateDeskClock(page) {
  const live = r.s.ops && page !== 'offer';
  const link = $('mgrLive');
  link.hidden = !live;
  $('mgrTag').hidden = !!live;
  if (!live) return;
  const issue = r.s.ops.incident;
  link.dataset.alarm = !!issue?.sent;
  link.textContent = (issue?.sent ? '☎ ' + remaining(issue) + 's · ' : '') +
    (page === 'ops' ? 'Live' : 'Floor') + ' ' + time();
}

export function workerNotice(enter) {
  const box = $('crewCall');
  const issue = r.s.incident;
  const manager = r.s.ops?.incident?.sent && r.s.office?.owner === r.me;
  const reply = r.s.support;
  const open = document.querySelector('dialog[open]');
  if (r.s.done || r.paper || (!issue && !manager && !reply) || open?.id === 'managerDesk' ||
      open?.id === 'lobby' || open?.id === 'punchCard') {
    box.hidden = true;
    return;
  }
  // A modal sits above the normal HUD. Keep the call usable during prep.
  const parent = open || document.body;
  if (box.parentNode !== parent) parent.append(box);
  box.hidden = false;
  const [label, yes, no] = box.children;
  no.hidden = !issue || issue.sent;
  yes.hidden = !manager && (!issue || issue.sent);
  if (manager) {
    label.textContent = 'Crew needs help · ' + remaining(r.s.ops.incident) + 's';
    yes.textContent = 'Answer';
    yes.onclick = enter;
  } else if (issue) {
    label.textContent = issue.sent ? 'Shift lead called · ' + remaining(issue) + 's' :
      incidents[issue.kind] + ' · ' + remaining(issue) + 's';
    yes.textContent = 'Complain';
    yes.onclick = () => enqueue({ op: 'complain', issue: issue.id });
    no.onclick = () => enqueue({ op: 'dismiss', issue: issue.id });
  } else label.textContent = reply.cover ? 'Your shift lead stepped in. +8 energy' : 'Your shift lead listened. +5 energy';
}
