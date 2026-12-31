// SPDX-License-Identifier: AGPL-3.0-only
import { buildOperations, drawOperations, refreshOperations, workerNotice, updateDeskClock } from './operations.js';
import { dispatchAction, soloTeam } from '../jobs/dispatch.js';
import { $, multiplayer } from './dom.js';
import { runtime as r } from './state.js';
import { stopKeys, leaveBoard } from './keyboard.js';
import { enqueue } from './crew-network.js';
import { render } from './hud.js';
import { MANAGER_PLAYTEST } from '../version.js';
import { eligible, manage, events, periods, jobsLeft, coverage, caseSize, truckLimit } from '../jobs/management.js';
import { invitation, worker, product, truck } from './office-art.js';

export const previewLink = MANAGER_PLAYTEST && new URLSearchParams(location.search).get('playtest') === 'manager';
const preview = () => multiplayer ? r.s.previewHost : previewLink;
const ownsDesk = () => r.s.office?.owner === r.me;
const names = ['Mei', 'Dev', 'Ira'];
const goods = ['Fries', 'Cola', 'Lemon'];
const dialog = $('managerDesk');
const body = $('mgrBody');
const note = $('mgrNote');
const controls = $('mgrButtons');
const alreadyOffered = new Set();
let helping = false;
let draft, page, busy = false, offerTaken = false, remainingJobs;

function button(text, action, className = '') {
  const b = document.createElement('button');
  b.textContent = text;
  b.className = className;
  b.onclick = action;
  controls.appendChild(b);
  return b;
}

function show(section, title, hint) {
  page = section;
  dialog.dataset.page = page;
  $('mgrTag').textContent = r.s.office?.practiceUntil ? 'Practice only' : preview() ? 'Manager playtest' : 'Head office';
  $('mgrStep').textContent = section === 'offer' ? 'Confidential' : 'Manager · ' +
    ({ ops: 'Desk', rota: 'Staffing', truck: 'Delivery', report: 'Report' })[section];
  const close = $('officeClose');
  close.textContent = section === 'offer' ? '×' : 'Help on floor';
  close.setAttribute('aria-label', section === 'offer' ? 'Close letter' : 'Help on floor');
  body.replaceChildren();
  const heading = document.createElement('h2');
  heading.id = 'officeTitle';
  heading.textContent = title;
  body.append(heading);
  if (hint) {
    const caption = document.createElement('p');
    caption.textContent = hint;
    body.append(caption);
  }
  note.textContent = '';
  controls.replaceChildren();
  body.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  updateDeskClock(page);
  $('crewCall').hidden = true;
}

// Only fixed artwork, menu strings and bounded numbers enter the templates.
// Player names and server feedback are always inserted with textContent.
function offer() {
  show('offer', 'The keys are yours.', '');
  body.insertAdjacentHTML('afterbegin', '<div class="mgrEnvelope">' + invitation + '</div>');
  const line = document.createElement('strong');
  line.className = 'mgrAddress';
  line.textContent = preview() ? 'A trial promotion for ' + (r.s.p.nick || r.s.p.name) :
    'Sergeant · ' + r.s.p.xp + ' XP earned';
  body.querySelector('h2').before(line);
  offerTaken = r.s.office?.owner != null;
  body.insertAdjacentHTML('beforeend', offerTaken ?
    '<p>A teammate has the keys. You can take over when they return them.</p>' :
    '<p>Want to be shift manager? Direct the crew, handle complaints and finish your paperwork while the shift runs.</p>');
  note.textContent = 'You can change roles later in the game menu.';
  button('Stay on staff', () => dialog.close());
  if (!offerTaken) button('Be manager', () => send({ op: 'manage' }), 'mgrPrimary');
}

function operations() {
  show('ops', 'Shift command');
  button('Step down', () => {
    if (confirm('Give up the manager role and return to service staff? To keep the keys, cancel and choose Help on floor.')) send({ op: 'staff' });
  });
  button('Paperwork', () => {
    if (r.s.office.report && !jobsLeft(r.s, r.quests)) send({ op: 'manage' });
    else begin();
  }, 'mgrPrimary').id = 'opsPaper';
  buildOperations(body, send);
  note.textContent = 'Pick a worker, then a station. Assigned NPCs work faster. Flex opens all stations.';
}

function begin() {
  const desk = r.s.office;
  if (desk.report) return report();
  if (!draft || draft.id !== desk.id || draft.room !== r.session || draft.profile !== r.s.p.profile) {
    draft = { id: desk.id, room: r.session, profile: r.s.p.profile, breaks: [-1, -1, -1], cases: [0, 0, 0] };
  }
  if (draft.delivery) logistics(); else rota();
}

function rota() {
  draft.delivery = false;
  const { event, rates } = r.s.office;
  const rush = events[event];
  show('rota', rush.name + ' rota', (r.s.office.practiceUntil ? 'Practice uses sample stock. ' : '') + 'Tap one break per relief worker. Keep each block at or above its meal target.');
  const slots = periods.map((p, i) => `<b>${p}<small>Goal ${rush.demand[i]}</small></b>`).join('');
  const rows = names.map((name, i) => `<div class="mgrPerson">${worker(i)}<b>${name}<small>${rates[i]} meals</small></b></div>` +
    periods.map((p, j) => `<button data-break="${i}-${j}" aria-label="${name} break ${p}"></button>`).join('')).join('');
  body.insertAdjacentHTML('beforeend', `<div class="mgrRota"><b>Relief crew</b>${slots}${rows}
    <b>Covered</b>${periods.map((_, i) => `<output id="block${i}"></output>`).join('')}</div>`);
  button('Live desk', operations);
  const next = button('Plan delivery', logistics, 'mgrPrimary');
  function update() {
    const totals = coverage(rates, draft.breaks);
    let covered = 0;
    totals.forEach((n, i) => {
      const cell = $('block' + i), met = n >= rush.demand[i];
      cell.textContent = (met ? '✓ ' : '! ') + n + '/' + rush.demand[i];
      cell.dataset.met = met;
      if (met) covered++;
    });
    for (const el of body.querySelectorAll('[data-break]')) {
      const [i, slot] = el.dataset.break.split('-').map(Number);
      const resting = draft.breaks[i] === slot;
      el.setAttribute('aria-pressed', resting);
      el.textContent = resting ? 'Break' : '+' + rates[i];
    }
    const missing = draft.breaks.filter(t => t < 0).length;
    next.disabled = missing > 0;
    note.textContent = missing ? missing + (missing === 1 ? ' break' : ' breaks') + ' left to schedule.' :
      covered === 3 ? (r.s.office.practiceUntil ? 'Practice · All blocks covered!' : 'All blocks covered! The crew can recover up to 9 energy.') :
        'Short on meals. Move a break or take the risk.';
  }
  for (const el of body.querySelectorAll('[data-break]')) {
    el.onclick = () => {
      const [i, slot] = el.dataset.break.split('-').map(Number);
      draft.breaks[i] = slot;
      update();
    };
  }
  update();
}

function logistics() {
  draft.delivery = true;
  const { items, event } = r.s.office;
  show('truck', 'Load the truck', 'Use the three sample days to estimate average sales. ' + events[event].clue);
  const cards = items.map(({ history, booked, onHand }, i) =>
    `<section><div class="mgrItem">${product(i)}<b>${goods[i]}</b></div>
      <div class="mgrBars" aria-label="Sample sales">${history.map(n => `<span style="--bar:${n * 5}px">${n}</span>`).join('')}</div>
      <small>${booked} booked · ${onHand} left</small>
      <div class="mgrQty"><button aria-label="Remove ${goods[i]}" data-load="${i}" data-delta="-1">−</button>
        <b id="cases${i}"></b><button aria-label="Add ${goods[i]}" data-load="${i}" data-delta="1">+</button></div>
      <strong id="stock${i}"></strong></section>`).join('');
  body.insertAdjacentHTML('beforeend', `<div class="mgrGoods">${cards}</div>
    <div class="mgrLoad"><div id="van"></div><b id="capacity"></b><span>${caseSize} units per case</span></div>`);
  button('Edit rota', rota);
  const go = button('Dispatch', () => send({ op: 'dispatch', plan: draft.id, breaks: draft.breaks, cases: draft.cases }), 'mgrPrimary');
  function update() {
    const used = draft.cases.reduce((a, b) => a + b, 0);
    $('van').innerHTML = truck(used);
    $('capacity').textContent = used + ' / ' + truckLimit + ' cases';
    items.forEach((item, i) => {
      $('cases' + i).textContent = draft.cases[i];
      $('stock' + i).textContent = (item.onHand + caseSize * draft.cases[i]) + ' available';
    });
    for (const el of body.querySelectorAll('[data-load]')) {
      el.disabled = el.dataset.delta === '1' ? used === truckLimit : !draft.cases[+el.dataset.load];
    }
    go.textContent = r.s.office.practiceUntil ? 'Score practice' : used ? 'Dispatch' : 'Skip delivery';
    note.textContent = 'Cover bookings or expected sales, whichever is higher. Avoid extra cases.';
  }
  for (const el of body.querySelectorAll('[data-load]')) {
    el.onclick = () => {
      draft.cases[+el.dataset.load] += Number(el.dataset.delta);
      update();
    };
  }
  update();
}

function report() {
  const desk = r.s.office;
  const { covered, score, stock, energy, capacity } = desk.report;
  const trial = !!desk.practiceUntil;
  const short = stock.findIndex(line => line.balance < 0);
  const extra = stock.findIndex(line => line.excess);
  const gap = capacity.findIndex((v, i) => v < events[desk.event].demand[i]);
  const tip = gap >= 0 ? 'Move a faster worker’s break out of the ' + periods[gap].toLowerCase() + ' block.' :
    short >= 0 ? goods[short] + ' ran short in the forecast. Round up to whole cases after subtracting stock.' :
    extra >= 0 ? 'Send fewer ' + goods[extra].toLowerCase() + ' cases next time. Count what’s on the shelf first.' :
    'Every break covered. You met demand without buying an extra case.';
  show('report', score === 100 ? 'Rush ready!' : trial ? 'Practice complete' : 'Delivery received', tip);
  body.insertAdjacentHTML('beforeend', `<div class="mgrScore"><strong>${score}<small>/100</small></strong>
    <div><b>${covered}/3 blocks covered</b><br>${trial ? 'Practice only' : 'Up to +' + energy + ' crew energy'}</div></div>
    <div class="mgrReceipt"><b>Forecast</b><b>Need</b><b>Planned</b><b>${trial ? 'Cases' : 'Delivered'}</b>
      ${stock.map((line, i) => `<b>${goods[i]}</b><span>${line.need}</span><span data-met="${line.balance >= 0}">${line.need + line.balance}</span><span>${trial ? desk.report.cases[i] : '+' + line.received}</span>`).join('')}</div>
    <p class="mgrFine">${trial ? 'Practice leaves stock and crew energy unchanged.' : 'Delivery fills live shelves up to capacity.'} Each covered block earns 15 points. Each missing unit costs 6 and each excess case costs 4 from the 55 stock points.</p>`);
  const left = jobsLeft(r.s, r.quests);
  if (preview() && left) button('Practice', () => send({ op: 'practice' }));
  remainingJobs = left;
  if (!left) button('Next rush', () => send({ op: 'manage' }), 'mgrPrimary');
  else button('Live desk', operations, 'mgrPrimary');
  note.textContent = left ? 'Next plan after ' + left + ' more crew job' + (left === 1 ? '.' : 's.') : 'A new brief is ready.';
}

async function send(cmd) {
  if (busy) return;
  busy = true;
  dialog.setAttribute('aria-busy', 'true');
  note.textContent = 'Filing…';
  try {
    let ok, feedback;
    const onFloor = cmd.op === 'assign' || cmd.op === 'resolveCase';
    const takingKeys = cmd.op === 'manage' && !ownsDesk();
    if (multiplayer) {
      ok = await enqueue(cmd);
      feedback = r.feedback.text;
    } else if (onFloor) {
      ({ ok, feedback } = dispatchAction(r.s, r.quests, soloTeam(r.s, r.quests), r.me, cmd));
      render();
    } else {
      ok = manage({ s: r.s, q: r.quests, player: r.s.p, seat: r.me, crew: [r.s.p], preview: preview() }, cmd).ok;
      render();
    }
    if (!dialog.open) return;
    if (onFloor && r.s.ops) {
      refreshOperations();
      drawOperations();
      note.textContent = feedback || 'Check the floor and try again.';
      return;
    }
    if (!ok) {
      if (cmd.op === 'manage' && !ownsDesk()) offer();
      note.textContent = 'Couldn’t file that change. Reopen the office to check the latest shift.';
      return;
    }
    if (cmd.op === 'staff') {
      draft = null;
      dialog.close();
    } else if (takingKeys) operations();
    else begin();
  } finally {
    busy = false;
    dialog.removeAttribute('aria-busy');
  }
}

function enter() {
  helping = false;
  stopKeys();
  ++r.walkToken;
  r.gesture = null;
  leaveBoard();
  document.documentElement.dataset.menu = document.documentElement.dataset.inspect = 'closed';
  $('mobileMenu').setAttribute('aria-expanded', 'false');
  $('inspectToggle').setAttribute('aria-expanded', 'false');
  if (ownsDesk() && r.s.ops) operations();
  else if (ownsDesk()) begin();
  else offer();
}

export function syncOffice() {
  workerNotice(enter);
  const manager = ownsDesk();
  if (!manager) helping = false;
  const role = manager ? 'Manager' : 'Service staff';
  const label = helping ? role + ' · Floor' : role;
  if ($('floorRole').textContent !== label) {
    $('floorRole').textContent = label;
  }
  const title = (multiplayer && !r.session || $('practiceRoles')?.open ? 'Choose your role' : label) + ' · MockDonald’s';
  if (document.title !== title) document.title = title;
  if (!multiplayer) $('menuHelp').textContent = r.s.ops ?
    'The shift keeps running while you manage or help on the floor.' :
    'Day 24 min · Shift 8 min. The clock pauses in this menu.';
  $('floorPlayer').textContent = r.s.p.nick || r.s.p.name;
  $('roleStrip').dataset.manager = String(manager);
  $('menuRole').textContent = helping ? 'Manager · Service staff controls' : role;
  $('boardName').textContent = role + ' · Order board';
  $('backDesk').hidden = !helping || !!r.paper || r.s.done;
  const available = !r.s.done && !r.paper && (!multiplayer || !!r.session) && eligible(r.s.p, preview());
  const entry = $('officeButton');
  entry.hidden = !available || helping || (!manager && r.s.office?.owner != null);
  if (!available) {
    if (dialog.open) dialog.close();
    draft = null;
    return;
  }
  const desk = r.s.office;
  entry.textContent = ownsDesk() ? '★ Manager’s desk' : 'Open promotion letter';
  if (dialog.open) {
    updateDeskClock(page);
    if (busy) return;
    if (page === 'ops' && ownsDesk() && r.s.ops) {
      refreshOperations();
      return;
    }
    if (page !== 'offer' && !ownsDesk()) dialog.close();
    else if (ownsDesk() && (page === 'offer' || (page === 'report') !== !!desk.report || draft?.id !== desk.id && !desk.report)) begin();
    else if (page === 'offer' && offerTaken !== (desk?.owner != null)) offer();
    else if (page === 'report' && jobsLeft(r.s, r.quests) !== remainingJobs) report();
    return;
  }
  if (manager && !helping && !busy && !r.inStation && !document.querySelector('dialog[open]')) return enter();
  if (ownsDesk() || desk?.owner != null || document.querySelector('dialog[open]') || r.gesture ||
      r.inStation || document.documentElement.dataset.menu === 'open' || $('jobBoard').open) return;
  // Reveal after a safe return to the floor, never over a timed station.
  const tag = multiplayer ? r.session.room + '-' + r.me : String(r.s.p.profile);
  const key = 'mock-offer-' + tag;
  if (alreadyOffered.has(tag)) return;
  if (!preview()) {
    try {
      const storage = multiplayer ? sessionStorage : localStorage;
      if (storage.getItem(key)) return;
      storage.setItem(key, 'seen');
    } catch { /* In-memory fallback for blocked storage. */ }
  }
  alreadyOffered.add(tag);
  enter();
}

export function bindManager() {
  for (const panel of document.querySelectorAll('dialog:not(#managerDesk)')) {
    panel.addEventListener('close', () => { if (!dialog.open) syncOffice(); });
  }
  $('mgrLive').onclick = () => {
    if (page !== 'ops') operations();
    else $('opsCall').scrollIntoView({ block: 'nearest' });
  };
  $('backDesk').onclick = $('officeButton').onclick = enter;
  $('officeClose').onclick = () => {
    if (busy) return;
    helping = ownsDesk();
    dialog.close();
    syncOffice();
  };
  dialog.oncancel = event => { if (busy || ownsDesk()) event.preventDefault(); };
}
