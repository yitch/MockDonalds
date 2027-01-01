// SPDX-License-Identifier: AGPL-3.0-only
import { $, multiplayer } from './dom.js';
import { describeObjective, questChecklist, remainingPercent, timeLabel, urgency } from './objectives.js';
import { interact, near, toolHint } from './interaction.js';
import { actionLabel } from './movement.js';
import { shortJob, showJobs } from './queue.js';
import { openSupply } from './stockroom.js';
import { selectItem } from './inventory.js';
import { clickWalk } from './pointer.js';
import { headToStation } from './kitchen.js';
import { useLocal } from './solo-actions.js';
import { openCard } from './time-card.js';
import { enqueue } from './crew-network.js';
import { render } from './hud.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function renderQuest() {
  const a = runtime.quests.active,
    o = Q.objective(runtime.quests, runtime.s),
    b = $('questAction');
  $('dismissHint').hidden = true;
  const target = a && E.sites(runtime.s).find(f => f.id === a.target);
  $('questCounter').textContent = 'ASSIGNMENT · ' + runtime.quests.completed + ' completed';
  $('questTitle').textContent = a ? a.type === 'table' ? 'Clean ' + target.label : Q.templates[a.type].title : 'All clear for now';
  $('questHistory').textContent = runtime.quests.history.length ? 'Last completed: ' + Q.templates[runtime.quests.history.at(-1).type].title : 'Shift ' + runtime.s.shiftNumber + ' of ' + Math.ceil(runtime.s.day / E.SHIFT_LENGTH);
  const list = questChecklist(a, o);
  let current = false;
  $('questChecklist').replaceChildren(...list.map((item, i) => {
    const li = document.createElement('li'),
      mark = document.createElement('span'),
      name = document.createElement('span');
    const state = item.done ? 'done' : !current ? 'current' : 'pending';
    if (state === 'current') current = true;
    li.dataset.state = state;
    mark.textContent = item.done ? '✓' : state === 'current' ? '→' : String(i + 1) + '.';
    name.textContent = item.text;
    li.append(mark, name);
    return li;
  }));
  $('inlineQuest').hidden = !list.length || runtime.s.done;
  $('inlineChecklist').replaceChildren(...[...$('questChecklist').children].map(li => li.cloneNode(true)));
  const count = list.filter(x => x.done).length;
  $('objectiveProgress').textContent = list.length ? count + ' / ' + list.length + ' steps' : '';
  const job = Q.activeJob(runtime.quests),
    running = !!job && !a.done,
    remaining = running ? remainingPercent(job, runtime.s.t) : 0;
  const track = $('deadlineTrack');
  track.hidden = !running;
  track.dataset.urgency = running ? urgency(job) : 'normal';
  track.setAttribute('aria-valuenow', String(Math.round(remaining)));
  $('deadlineFill').style.width = remaining + '%';
  $('objectiveDeadline').textContent = running ? timeLabel(job) : '';
  $('objectiveDeadline').dataset.urgency = job ? urgency(job) : 'normal';
  if (runtime.s.done) {
    track.hidden = true;
    $('objectiveTag').textContent = runtime.s.t >= runtime.s.day ? 'DAY COMPLETE' : 'SHIFT COMPLETE';
    $('objectiveDeadline').textContent = '';
    $('objectiveProgress').textContent = '';
    $('objectiveHeadline').textContent = runtime.s.t >= runtime.s.day ? 'Restaurant day complete' : 'Employee shift complete';
    $('objectiveHint').textContent = runtime.s.t >= runtime.s.day ? multiplayer ? 'Your team scored ' + runtime.s.score + ' points. Start a new room to play again.' : 'Replay for a new day, or export the event log from the menu.' : 'Clock in for the next shift. Restaurant, tools and jobs are preserved.';
    b.hidden = false;
    b.disabled = false;
    b.textContent = runtime.s.t >= runtime.s.day ? multiplayer ? 'Return to crew' : 'Start new day' : 'Clock in · next shift';
    return;
  }
  const hintTool = toolHint();
  const local = near(),
    touch = document.documentElement.dataset.input === 'touch';
  const hand = runtime.s.p.equipped === 'none' ? 'Empty hands' : E.itemNames[runtime.s.p.equipped];
  if (hintTool && hintTool.kind !== 'wait') {
    const h = hintTool,
      station = E.sites(runtime.s).find(f => f.id === h.station);
    const here = station && E.adjacent(runtime.s, h.station);
    $('objectiveTag').textContent = 'TOOL HINT';
    $('dismissHint').hidden = false;
    $('objectiveHeadline').textContent = h.label;
    $('objectiveHint').textContent = h.kind === 'equip' ? 'Select the glowing hand.' : station ? (here ? 'At ' : 'Follow the dots to ') + station.label : '';
    $('questLocation').textContent = h.label;
    b.disabled = false;
    b.hidden = false;
    b.textContent = h.kind === 'equip' ? 'Equip ' + E.itemNames[h.item] : here ? station.kind === 'rack' ? 'Open tools' : actionLabel(station) : station ? 'Walk to ' + station.label : 'Rest';
    return;
  }
  if (local || !running) {
    const rack = local?.kind === 'rack';
    $('objectiveTag').textContent = running ? 'Pinned · ' + shortJob(job) : 'FREE PLAY';
    $('objectiveHeadline').textContent = local ? local.label : runtime.s.p.dirty ? 'Hands need washing' : hand;
    $('objectiveHint').textContent = rack ? 'Choose a tool to equip it. Jobs are optional.' : local ? (runtime.s.p.dirty ? 'Hands need washing · ' : '') + hand + (touch ? ' · Tap to use' : ' · E to interact') : !runtime.quests.started ? touch ? 'Tap the floor to walk. Tap a station to work.' : 'WASD or arrows to walk · E to interact' : runtime.s.p.inv.trayDirty ? 'Carrying a dirty tray' : runtime.s.p.inv.trayEmpty ? 'Carrying an empty tray' : 'Work in any order. Pin a job for directions.';
    $('questLocation').textContent = local?.label || hand;
    b.hidden = false;
    b.disabled = local?.kind === 'table' && (!runtime.s.tables[local.id] || runtime.s.tray.source === local.id);
    b.textContent = local ? actionLabel(local) : 'View jobs';
    return;
  }
  $('objectiveTag').textContent = 'Pinned · ' + shortJob(job);
  const f = E.sites(runtime.s).find(f => f.id === o.station),
    nearby = !f || E.adjacent(runtime.s, f.id),
    route = Q.route(runtime.s, E, o.station);
  const d = describeObjective(o, f, route, nearby, document.documentElement.dataset.input === 'touch');
  $('objectiveHeadline').textContent = d.headline;
  let hint = d.hint;
  if (d.next) {
    const dx = d.next[0] - runtime.s.p.x,
      dy = d.next[1] - runtime.s.p.y;
    hint += ' Next: ' + (dx > 0 ? '→ right' : dx < 0 ? '← left' : dy > 0 ? '↓ down' : '↑ up') + '.';
  }
  $('objectiveHint').textContent = hint;
  $('questLocation').textContent = 'Current action: ' + o.label + (f ? ' at ' + f.label : '');
  b.hidden = !d.ready;
  b.disabled = !d.ready;
  b.textContent = d.button || '';
}

function activateObjective() {
  const h = toolHint();
  const n = h || Q.objective(runtime.quests, runtime.s);
  if (n?.kind === 'refill' && n.item === 'liner' && E.adjacent(runtime.s, 'stock')) {
    openSupply('liner');
    return;
  }
  if (h?.kind === 'equip') {
    selectItem(h.item, runtime.s.p.hands.indexOf(h.item));
    return;
  }
  if (h?.station && E.adjacent(runtime.s, h.station)) {
    interact(h.station);
    return;
  }
  if (h?.station && h.kind !== 'wait') {
    const target = E.sites(runtime.s).find(f => f.id === h.station);
    clickWalk(target.x, target.y, target);
    return;
  }
  if (h?.kind === 'rest') {
    $('mobileRest').click();
    return;
  }
  if (!runtime.s.done && near()) {
    interact();
    return;
  }
  if (!runtime.s.done && Q.objective(runtime.quests, runtime.s)?.kind === 'kitchen') {
    headToStation();
    return;
  }
  if (!multiplayer) return useLocal();
  if (runtime.s.done) {
    openCard();
    return;
  }
  const o = Q.objective(runtime.quests, runtime.s);
  if (!o) {
    showJobs();
    return;
  }
  enqueue({
    op: 'use',
    job: runtime.quests.active.jobId,
    kind: o.kind,
    station: o.station || '',
    item: o.item || ''
  });
}

export function bindJobs() {
  $('questAction').onclick = activateObjective;
  $('dismissHint').onclick = () => {
    runtime.guideId = null;
    ++runtime.walkToken;
    runtime.feedback = {
      kind: 'info',
      text: ''
    };
    render();
  };
}

export { activateObjective, renderQuest };
