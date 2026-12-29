// SPDX-License-Identifier: AGPL-3.0-only
import { boardPick, showJobs } from './queue.js';
import { interact, pickTool } from './interaction.js';
import { move } from './movement.js';
import { selectItem } from './inventory.js';
import { perform } from './solo-actions.js';
import { $ } from './dom.js';
import { updateCamera } from './viewport.js';
import { render } from './hud.js';
import { leaveBoard } from './keyboard.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

let pressedJob = null;

export function bindSoloControls() {
  document.addEventListener('click', ev => {
    let b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.job) {
      if (ev.detail === 0 || pressedJob === b.dataset.job) boardPick(Number(b.dataset.job));
      return;
    }
    if (b.dataset.station) interact(b.dataset.station);
    if (b.dataset.dir) move(...b.dataset.dir.split(',').map(Number));
    if (b.dataset.equip) {
      selectItem(b.dataset.equip, b.dataset.hand === undefined ? undefined : Number(b.dataset.hand));
    }
    if (b.dataset.collect) {
      pickTool(b.dataset.collect, b.dataset.rack);
    }
    if (b.dataset.place) {
      perform(() => E.place(runtime.s, b.dataset.place, b.dataset.rack));
    }
    if (b.dataset.refill) {
      perform(() => E.refill(runtime.s, b.dataset.refill));
    }
    if (b.dataset.clean) {
      perform(() => E.washTool(runtime.s, b.dataset.clean));
    }
  });
  $('mobileJobs').onclick = () => {
    if (runtime.s.done) return;
    $('jobBoard').open = !$('jobBoard').open;
    document.documentElement.dataset.menu = 'closed';
    $('mobileMenu').setAttribute('aria-expanded', 'false');
  };
  $('mobileMenu').onclick = () => {
    const open = document.documentElement.dataset.menu !== 'open';
    document.documentElement.dataset.menu = open ? 'open' : 'closed';
    $('mobileMenu').setAttribute('aria-expanded', String(open));
    $('jobBoard').open = false;
  };
  $('viewToggle').onclick = () => {
    runtime.mapFocus = !runtime.mapFocus;
    $('viewToggle').textContent = runtime.mapFocus ? '−' : '＋';
    $('viewToggle').setAttribute('aria-label', runtime.mapFocus ? 'Show full restaurant' : 'Zoom in on player');
    $('viewToggle').setAttribute('aria-pressed', String(runtime.mapFocus));
    updateCamera();
  };
  $('inspectToggle').onclick = () => {
    const open = document.documentElement.dataset.inspect !== 'open';
    document.documentElement.dataset.inspect = open ? 'open' : 'closed';
    $('inspectToggle').setAttribute('aria-expanded', String(open));
  };
  $('mobileRest').onclick = () => {
    if (!runtime.quests.started) {
      showJobs();
      return;
    }
    perform(() => E.rest(runtime.s));
  };
  $('interact').onclick = () => interact();
  $('trail').onclick = () => {
    runtime.trails = !runtime.trails;
    $('trail').textContent = 'Walking trails: ' + (runtime.trails ? 'on' : 'off');
    render();
  };
  $('rest').onclick = () => {
    if (!runtime.quests.started) {
      showJobs();
      return;
    }
    perform(() => E.rest(runtime.s));
  };
  $('restart').onclick = () => {
    runtime.guideId = null;
    runtime.s = E.create(42, runtime.s.p.profile);
    runtime.quests = Q.newState();
    Q.sync(runtime.quests, runtime.s);
    runtime.feedback = {
      kind: 'info',
      text: 'Work in any order.'
    };
    leaveBoard();
    render();
  };
  $('profile').innerHTML = E.profiles.map((p, i) => '<option value=' + i + '>' + p.name + ' · ' + p.height + ' cm</option>').join('');
  $('profile').onchange = () => {
    runtime.guideId = null;
    runtime.s = E.create(42, Number($('profile').value));
    runtime.quests = Q.newState();
    Q.sync(runtime.quests, runtime.s);
    runtime.feedback = {
      kind: 'info',
      text: 'Work in any order.'
    };
    leaveBoard();
    render();
  };
  $('export').onclick = () => {
    let a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({
      schema: '0.2',
      version: runtime.s.version,
      scenario: 'first-shift',
      day_seconds: runtime.s.day,
      shift_seconds: E.SHIFT_LENGTH,
      shift_number: runtime.s.shiftNumber,
      elapsed_seconds: runtime.s.t,
      height_cm: runtime.s.p.height,
      quests: runtime.quests.history,
      jobs: runtime.quests.jobs,
      gear: runtime.s.gear,
      supplies: runtime.s.supplies,
      events: runtime.s.events
    }, null, 2)], {
      type: 'application/json'
    }));
    a.download = 'mockdonalds-shift.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  render();
  document.addEventListener('pointerdown', ev => {
    runtime.pointerBusy = true;
    runtime.skipMapClick = false;
    pressedJob = ev.target.closest('[data-job]')?.dataset.job || null;
  }, true);
  document.addEventListener('click', ev => {
    if (runtime.skipMapClick && ev.detail !== 0) {
      runtime.skipMapClick = false;
      ev.preventDefault();
      ev.stopImmediatePropagation();
    }
  }, true);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => {
    runtime.pointerBusy = false;
  });
  setInterval(() => {
    if (runtime.paper || !runtime.quests.started || runtime.s.done || document.hidden) return;
    if (!runtime.s.ops && (runtime.pointerBusy || runtime.gesture || document.documentElement.dataset.menu === 'open')) return;
    E.advance(runtime.s, 1, 0);
    render();
  }, 1000);
}
