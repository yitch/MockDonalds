// SPDX-License-Identifier: AGPL-3.0-only
import { $, c, multiplayer } from './dom.js';
import { T, ellipse, rect } from './drawing.js';
import { equipmentArt, sprite } from './sprites.js';
import { worldBar } from './floor.js';
import { leaveBoard, stopKeys } from './keyboard.js';
import { clockLabel } from './time-card.js';
import { thinkLocally } from './solo-planner.js';
import { enqueue } from './crew-network.js';
import { render } from './hud.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

const peopleBook = $('peopleBook');

const buddy = {
  name: 'Kai',
  trait: 'Relief crew · keeps the floor clean',
  skin: '#845038',
  shirt: '#e7ad27',
  hair: '#262332'
};

const cast = [...E.regulars, buddy];

let reading = 0;

let readCount = 0;

function portrait(i) {
  const {
    skin,
    hair,
    shirt
  } = cast[i];
  const cut = ['M10 26V15Q11 3 23 5Q37 3 38 17V27L34 22L32 13L16 16L13 24Z', 'M10 20V12L15 6L22 7L25 4L34 6L38 11L37 19L32 13L15 15L12 21Z', 'M9 34L7 18Q10 2 24 3Q38 3 41 19L39 35L33 28L35 19L24 12L13 18L15 28Z', 'M10 20L7 13L11 14L10 6L20 8L27 3L31 7L36 6L38 19L33 14L17 13Z', 'M9 20L8 10L15 4H32L37 9V17L32 12H13Z'][i];
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="' + shirt + '" stroke="#43271e" stroke-width="2" d="M5 46Q6 29 24 30Q42 29 43 46Z"/><path fill="' + skin + '" stroke="#42281d" stroke-width="2" d="M11 17Q11 6 25 6Q38 7 37 20L36 26Q34 34 24 34Q13 34 12 25Z"/><path d="' + cut + '" fill="' + hair + '" stroke="#39251f" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 20V23M30 20V23M21 27Q24 30 27 27" stroke="#321d17" stroke-width="2.4" stroke-linecap="round" fill="none"/>' + (i === 3 ? '<path d="M13 18H35M14 18V24H22V18M26 18V24H34V18" fill="none" stroke="#312b2a" stroke-width="1.5"/>' : '') + (i === 4 ? '<path fill="#ffcd46" d="M10 10H38L42 14H12Z"/><path fill="white" d="M27 38H35V41H27Z"/>' : '') + '</svg>';
}

function guestCoords(g) {
  if (g === runtime.s.waiter) return [14, 6];
  const f = E.fixtures.find(f => f.id === g.table);
  return [f.x, f.y - 1];
}

function onFloor() {
  return [...runtime.s.customers, ...(runtime.s.waiter ? [runtime.s.waiter] : []), ...(runtime.s.noBuddy ? [] : [runtime.s.npc])];
}

function drawRegulars() {
  for (const g of onFloor()) {
    const helper = g === runtime.s.npc,
      i = helper ? 4 : g.who,
      r = cast[i];
    if (!r) continue;
    const [tx, ty] = helper ? [g.x, g.y] : guestCoords(g),
      x = tx * T,
      y = ty * T;
    const a = helper ? g : runtime.s.people[i];
    sprite(x, y, r.skin, r.shirt, r.hair, 'down', helper ? 25 : 24, i === 1 ? 'loose' : 'tucked');
    if (i === 0) ellipse(x + 23, y + 4, 4, 4, r.hair, '#30211a');
    if (i === 3) {
      rect(x + 9, y + 7, 14, 1, '#2e2626');
      rect(x + 10, y + 10, 5, 1, '#2e2626');
      rect(x + 17, y + 10, 5, 1, '#2e2626');
    }
    if (helper) {
      rect(x + 8, y + 4, 18, 2, '#ffcc49');
      const gear = runtime.s.gear.find(t => t.id === g.gear);
      if (gear) equipmentArt(gear.type, x + 29, y + 18, .9, false, gear.dirt);
    }
    const icon = a.until > runtime.s.t ? a.emoji : helper ? a.phase === 'work' ? '🧽' : a.phase === 'fetch' ? '💭' : '' : g === runtime.s.waiter ? '⏳' : g.sawSpill ? '💦' : g.waved ? '😊' : '';
    const left = x + 32;
    c.save();
    const width = Math.max(24, r.name.length * 5 + 6);
    c.fillStyle = helper ? '#553218' : '#173c45';
    c.beginPath();
    c.roundRect(left, y + 11, width, 13, 4);
    c.fill();
    c.fillStyle = '#fff9df';
    c.font = 'bold 9px system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(r.name, left + width / 2, y + 17.5, width - 3);
    if (icon) {
      ellipse(left + 8, y - 1, 13, 11, '#fffcf0', '#643727');
      ellipse(left - 3, y + 6, 3, 2.5, '#fffcf0');
      c.font = '14px system-ui';
      c.fillText(icon, left + 8, y);
    }
    c.restore();
  }
}

function drawPeopleMeters() {
  worldBar(10 * T + 16, 2 * T - 5, runtime.s.satisfaction, '#51c779', 29);
  for (const g of runtime.s.customers) {
    const [x, y] = guestCoords(g);
    worldBar(x * T + 15, y * T - 5, g.satisfaction, g.satisfaction < 45 ? '#e13b31' : '#51c779', 24);
  }
}

function openPeople(i) {
  if (runtime.s.done || runtime.paper) return;
  document.documentElement.dataset.menu = 'closed';
  $('mobileMenu').setAttribute('aria-expanded', 'false');
  reading = i ?? runtime.s.waiter?.who ?? runtime.s.customers[0]?.who ?? 0;
  stopKeys();
  ++runtime.walkToken;
  leaveBoard();
  readCount = peopleCount();
  $('peopleBtn').removeAttribute('data-news');
  if (!peopleBook.open) peopleBook.showModal();
  showPeople();
}

function peopleCount() {
  const b = runtime.s.lobbyStats;
  return b ? b.shared + b.returned + b.away : 0;
}

function showPeople() {
  const a = reading === 4 ? runtime.s.npc : runtime.s.people[reading],
    r = cast[reading];
  const here = runtime.s.customers.some(g => g.who === reading) || runtime.s.waiter?.who === reading;
  for (const [i, b] of [...$('faces').children].entries()) {
    b.setAttribute('aria-pressed', String(reading === i));
    b.hidden = i === 4 && runtime.s.noBuddy;
  }
  $('whereNow').textContent = r.name + ' · ' + (reading === 4 ? 'Crew' : here ? 'Visit ' + a.visits : a.visits ? 'Away' : 'On the way');
  $('whosePlan').textContent = a.plan || 'Looking for work';
  $('habit').textContent = r.trait;
  $('idea').textContent = a.insight || a.belief || 'I’ll leave the crew’s jobs alone.';
  const list = $('recollections');
  list.replaceChildren();
  for (const e of (a.memory || []).slice(-4).reverse()) {
    const row = document.createElement('div'),
      t = document.createElement('time');
    t.textContent = clockLabel(e.at);
    row.append(t, e.text);
    list.append(row);
  }
  if (!list.childElementCount) list.textContent = 'No memories yet this day.';
  const canGreet = onFloor().some(g => g !== runtime.s.npc && !g.waved);
  $('waveGuests').disabled = !canGreet;
  $('waveGuests').textContent = canGreet ? '👋 Wave to guests' : runtime.s.customers.length || runtime.s.waiter ? '👋 Guests greeted' : 'No guests nearby';
}

function peopleUpdate() {
  if (!runtime.s.people) return;
  $('peopleBtn').toggleAttribute('data-news', peopleCount() > readCount);
  if (peopleBook.open) {
    if (runtime.s.done || runtime.paper) {
      peopleBook.close();
      return;
    }
    if (runtime.s.noBuddy && reading === 4) reading = 0;
    readCount = peopleCount();
    showPeople();
  }
  if (!multiplayer) thinkLocally();
}

export function bindPeople() {
  cast.forEach(({
    name
  }, i) => {
    const el = document.createElement('button');
    el.innerHTML = portrait(i);
    el.append(name);
    el.onclick = () => {
      reading = i;
      showPeople();
    };
    $('faces').append(el);
  });
  $('peopleBtn').onclick = () => openPeople();
  $('exitBook').onclick = () => peopleBook.close();
  $('waveGuests').onclick = async () => {
    $('waveGuests').disabled = true;
    if (multiplayer) await enqueue({
      op: 'say',
      code: 0
    });else {
      E.greet(runtime.s);
      runtime.localSpeech = {
        code: 0,
        until: Date.now() + Q.sayMs
      };
      render();
    }
    showPeople();
  };
  
  // Only run a browser-resident model that's already installed. No downloads,
  // player text, network prompts or model-written commands enter a crew room.
}

export { drawPeopleMeters, drawRegulars, guestCoords, onFloor, openPeople, peopleBook, peopleUpdate, showPeople };
