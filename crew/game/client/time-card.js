// SPDX-License-Identifier: AGPL-3.0-only
import { releaseDesk } from '../jobs/management.js';
import { $, multiplayer } from './dom.js';
import { displayNick, social } from './social.js';
import { leaveBoard, stopKeys } from './keyboard.js';
import { interact, rackOpen } from './interaction.js';
import { clickWalk } from './pointer.js';
import { lobby, openTeam } from './crew-lobby.js';
import { enqueue } from './crew-network.js';
import { render } from './hud.js';
import { peopleUpdate } from './people.js';
import { board } from './panels.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function clockLabel(seconds) {
  const n = Math.max(0, Math.ceil(seconds));
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
// A stamped card belongs to this employee. Co-workers keep the floor open.

const card = $('punchCard');

let punchBusy = false;

function paperView() {
  const m = runtime.paper || Q.memo(runtime.quests, runtime.s),
    r = m.rank;
  $('paperTitle').textContent = runtime.paper ? 'Shift memo' : 'Time card';
  $('paperName').textContent = displayNick() || runtime.s.p.name;
  $('shiftNo').textContent = 'SHIFT ' + String(m.shift).padStart(2, '0');
  $('paperRank').textContent = [r.badge, r.name, '·', r.next ? r.xp + ' / ' + r.next + ' XP' : r.xp + ' XP'].filter(Boolean).join(' ');
  $('timeIn').textContent = clockLabel(m.at);
  $('timeOut').textContent = clockLabel(m.out);
  $('stamp').hidden = $('memoRows').hidden = !runtime.paper;
  $('stamp').textContent = 'OUT ✓';
  $('cancelPunch').hidden = runtime.paper ? !multiplayer || runtime.s.done && runtime.s.t >= runtime.s.day : runtime.s.done;
  $('cancelPunch').textContent = runtime.paper ? 'Crew room' : 'Keep working';
  $('stampCard').textContent = !runtime.paper ? 'Stamp & clock out' : runtime.s.done ? runtime.s.t < runtime.s.day ? 'Start next shift' : multiplayer ? 'Crew room' : 'Start new day' : 'Clock back in';
  $('stampCard').disabled = punchBusy;
  if (runtime.paper) {
    const rows = [['Jobs finished', m.jobs], ['Your points', '+' + m.points], ['Orders handed over', m.orders], ['Restocks', m.restocks], ['Cart assists', m.assists], ['Cartons still out', m.cartons], ['Team orders', m.teamOrders], ['Guest satisfaction', m.mood + '%']];
    if (m.lobby) rows.push(['Guests greeted', m.lobby.waves], ['Tips between guests', m.lobby.shared], ['Trays guests cleared', m.lobby.returned], ['Left without a seat', m.lobby.away]);
    if (m.supported || m.unanswered) rows.push(['Crew supported', m.supported || 0], ['Calls missed', m.unanswered || 0]);
    if (m.plans) rows.push(['Plans filed', m.plans], ['Last plan', m.lastPlan + '/100'], ['Blocks covered', m.covered + '/3'], ['Short units', m.short], ['Excess cases', m.extra]);
    $('memoRows').replaceChildren(...rows.map(([name, value]) => {
      const div = document.createElement('div'),
        b = document.createElement('b');
      b.textContent = value;
      div.append(name, b);
      return div;
    }));
    $('paperTip').textContent = m.cartons ? 'The cart still holds ' + m.cartons + (m.cartons === 1 ? ' carton.' : ' cartons.') + ' Clear it before the next refill, or ask the crew to help.' : m.lobby?.away ? 'Some guests left without a seat. Wave to buy six seconds, then clear a table.' : m.misses ? m.misses + (m.misses === 1 ? ' retry' : ' retries') + ' on completed tickets. Check the recipe and stop the meter inside the green band.' : m.late ? m.late + (m.late === 1 ? ' job' : ' jobs') + ' ran late. Pin nearby tasks together to cut down on walking.' : m.assists ? 'You cleared the cart for a teammate. Each assist earns 1 XP and frees the rack for everyone.' : m.mood < 70 ? 'Guests noticed the mess. Wipe tables and clear spills between orders to lift satisfaction.' : m.jobs && !r.next ? 'Sergeant pace. Watch the green band and give teammates a hand between orders.' : m.jobs ? 'Each job or assist earns 1 XP. Your next chevron speeds up timed recipes.' : 'Try the order board next shift. Pick a dish, put it on the shelf, then pull it at Assembly.';
  } else $('paperTip').textContent = runtime.s.done ? 'Shift over. Stamp your time card for a personal debrief.' : 'Clock out now to see your shift memo. ' + (multiplayer ? 'Your jobs will be released to the crew.' : 'You can clock back in to continue.');
}

function openCard() {
  stopKeys();
  ++runtime.walkToken;
  leaveBoard();
  rackOpen(false);
  document.documentElement.dataset.menu = 'closed';
  if (!card.open) {
    $('paperError').hidden = true;
    card.showModal();
  }
  paperView();
}

function walkTo(id) {
  const f = E.fixtures.find(f => f.id === id);
  if (E.adjacent(runtime.s, id)) interact(id);else clickWalk(f.x, f.y, f);
}

function shiftUI() {
  peopleUpdate();
  if (!multiplayer) {
    if (runtime.s.p.xp == null) {
      try {
        runtime.s.p.xp = Math.min(1e7, Math.max(0, Math.floor(Number(localStorage.getItem('mock-xp-' + runtime.s.p.profile))) || 0));
      } catch {
        runtime.s.p.xp = 0;
      }
    }
    if (runtime.s.p.xp !== runtime.s.p.savedXP) {
      runtime.s.p.savedXP = runtime.s.p.xp;
      try {
        localStorage.setItem('mock-xp-' + runtime.s.p.profile, runtime.s.p.xp);
      } catch {}
    }
  }
  const r = Q.rank(runtime.s.p);
  const manager = runtime.s.office?.owner === runtime.me;
  $('chevrons').dataset.rank = manager ? 3 : r.level;
  $('chevrons').classList.toggle('managerKey', manager);
  $('xpNote').textContent = (multiplayer ? 'Room' : 'Profile') + ' XP · +1 per job or cart assist';
  $('chevrons').title = r.name;
  $('clockButton').textContent = 'Time card · ' + r.badge + ' ' + r.name + ' · ' + r.xp + ' XP';
  $('shiftTimer').querySelector('.timerTitle').textContent = manager ? 'MGR' : r.badge || 'Shift';
  $('shiftTimer').title += ' · ' + r.name + ' · Tap to clock out';
  const m = runtime.s.mess;
  $('tidyLink').hidden = !m || runtime.s.done;
  if (m) $('tidyLink').textContent = m.owner === runtime.me ? '📦 Return cartons' : '📦 Help ' + m.name + ' · Clear cart';
  if (card.open) paperView();else if ((runtime.s.done || runtime.paper) && (!multiplayer || runtime.session && !lobby.open)) {
    if (social.open) social.close();
    if (board.open) board.close();
    openCard();
  }
}

export function bindTimeCard() {
  $('shiftTimer').onclick = () => {
    if (runtime.s.done || runtime.paper) openCard();else walkTo('office');
  };
  $('shiftTimer').onkeydown = e => {
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      $('shiftTimer').click();
    }
  };
  $('clockButton').onclick = () => {
    document.documentElement.dataset.menu = 'closed';
    $('shiftTimer').click();
  };
  $('tidyLink').onclick = () => {
    walkTo('stock');
  };
  card.oncancel = e => {
    if (runtime.s.done || runtime.paper || punchBusy) e.preventDefault();
  };
  $('cancelPunch').onclick = () => {
    if (punchBusy) return;
    card.close();
    if (runtime.paper && multiplayer) openTeam();
  };
  $('stampCard').onclick = async () => {
    if (punchBusy) return;
    if (runtime.paper && multiplayer && runtime.s.done && runtime.s.t >= runtime.s.day) {
      card.close();
      openTeam();
      return;
    }
    punchBusy = true;
    paperView();
    $('paperError').hidden = true;
    try {
      if (multiplayer) {
        const op = !runtime.paper ? 'punch' : runtime.s.done ? 'next' : 'resume';
        if (!(await enqueue({
          op
        }))) {
          $('paperError').textContent = 'Could not stamp this card. Check your connection and retry.';
          $('paperError').hidden = false;
        }
      } else if (!runtime.paper) {
        releaseDesk(runtime.s, runtime.me);
        runtime.paper = Q.memo(runtime.quests, runtime.s);
      } else {
        runtime.paper = null;
        card.close();
        if (runtime.s.done && runtime.s.t >= runtime.s.day) {
          $('restart').click();
          return;
        }
        if (runtime.s.done) {
          runtime.s.baseScore = runtime.s.score;
          runtime.s.baseOrders = runtime.quests.served || 0;
          E.nextShift(runtime.s);
        }
        delete runtime.s.p.stats;
        Q.stats(runtime.s).at = runtime.s.t;
        render();
      }
    } finally {
      punchBusy = false;
      if (card.open) paperView();
    }
  };
}

export { card, clockLabel, openCard, shiftUI };
