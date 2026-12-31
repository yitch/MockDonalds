// SPDX-License-Identifier: AGPL-3.0-only
import { clickWalk } from './pointer.js';
import { $ } from './dom.js';
import { counter } from './panels.js';
import { counterTarget, drawCounter, highlightCounter, pickAt } from './counter-art.js';
import { sendKitchen, sendPick, timeLabel } from './objectives.js';
import { openOrders } from './orders.js';
import { storeDialog } from './stock-art.js';
import { openSupply } from './stockroom.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function headToStation() {
  const job = Q.activeJob(runtime.quests);
  if (!job?.prep || job.closed || runtime.s.done) return;
  const f = E.fixtures.find(t => t.id === job.target);
  if (E.adjacent(runtime.s, f.id)) enterStation();else clickWalk(f.x, f.y, f);
}

function enterStation() {
  const j = Q.activeJob(runtime.quests);
  if (!j?.prep || runtime.s.done || j.closed || !E.adjacent(runtime.s, j.target)) return;
  ++runtime.walkToken;
  runtime.gesture = null;
  runtime.inStation = j.id;
  runtime.kitchenKey = '';
  runtime.counterError = '';
  $('jobBoard').open = false;
  document.documentElement.dataset.inspect = 'closed';
  counter.showModal();
  updateStation();
  cancelAnimationFrame(runtime.sceneFrame);
  animateKitchen();
}

function exitKitchen() {
  cancelAnimationFrame(runtime.sceneFrame);
  runtime.inStation = 0;
  if (counter.open) counter.close();
}

function stationCheck() {
  if (!counter.open) return;
  const j = Q.activeJob(runtime.quests);
  if (runtime.s.done || j?.id !== runtime.inStation || !E.adjacent(runtime.s, j.target)) {
    exitKitchen();
    return;
  }
  updateStation();
}

function counterSpot(ev) {
  const j = Q.activeJob(runtime.quests);
  if (!counter.open || j?.id !== runtime.inStation || j.closed) return null;
  const steps = Q.recipe(j).steps,
    step = steps[j.prep.index],
    pct = j.prep.start == null ? 0 : (Date.now() + runtime.serverDelta - j.prep.start) / step.ms;
  const a = counterTarget(j, step, pct);
  const b = $('food').getBoundingClientRect(),
    k = Math.min(b.width / 540, b.height / 378);
  const x = (ev.clientX - b.left - b.width / 2) / k + 270,
    y = (ev.clientY - b.top - b.height / 2) / k + 189;
  if (j.type === 'pack' && j.prep.index < j.parts.length && y >= 78 && y <= 179) {
    const i = Math.floor((x - 20) / 100);
    return j.parts[i]?.state === 'ready' ? i : null;
  }
  const pick = pickAt(j, steps, x, y);
  if (pick) return pick;
  if (!a) return null;
  // Pad small dispensers for touch and include the label itself.
  const dx = Math.abs(x - a.x - a.w / 2),
    dy = Math.abs(y - a.y - a.h / 2);
  const tagX = Math.max(43, Math.min(497, a.x + a.w / 2)),
    tagY = a.below ? a.y + a.h + 19 : a.y - 19;
  if (dx <= Math.max(a.w / 2 + 3, 21 / k) && dy <= Math.max(a.h / 2 + 3, 21 / k) || Math.abs(x - tagX) <= a.tag.length * 4.5 + 11 && Math.abs(y - tagY) < 16) return step.label === 'Hand over order' ? 6 : step.choices.indexOf(step.label);
  return null;
}

function kitchenHint(j, step, running) {
  if (j.type === 'pack' && step.label !== 'Hand over order') return 'Pull ready items in any order. The shelf updates as your crew cooks.';
  if (step.label === 'Sear second side') return 'Side two is cooking. Lift in the striped zone.';
  const hazard = Q.hazards[j.type];
  if (step.ms) {
    const risk = hazard ? ' Full overrun costs ' + hazard.cost + ' energy.' : '';
    return (running ? 'Tap ' + step.stop.toLowerCase() + ' in the striped zone.' : 'Stop in the striped zone.') + risk;
  }
  switch (step.label) {
    case 'Take lid':
      return 'Tap the glowing lid stack on the right.';
    case 'Fit lid':
      return 'Tap the top of the cup to press the lid on.';
    case 'Add straw':
      return 'Take a straw from the holder on the right.';
    case 'Paper cup':
    case 'Cold cup':
      return 'Tap the glowing cup stack on the left.';
    case 'Add milk':
      return 'Tap the milk carton to top up the cup.';
    case 'Place on shelf':
      return 'Send this item to the shelf for #' + j.orderId + '.';
    case 'Fill box':
      return 'Tap the fries to fill your selected box.';
    case 'Hand over order':
      return 'Tap the tray to hand over the complete order.';
  }
  return step.choices.length > 1 ? 'Match the highlighted item to the ticket.' : 'Tap the glowing item or use the button.';
}

async function pickInput(field, choice) {
  // Enqueue independent picks even while another tap is in flight.
  const job = runtime.inStation;
  if (!job) return;
  runtime.counterError = '';
  const ok = await sendPick(job, field, choice);
  if (job === runtime.inStation) runtime.counterError = ok ? '' : 'Selection unavailable. Check the current step.';
  stationCheck();
}

function updatePicks(j, steps, step) {
  const panel = $('picks'),
    values = Q.selections(j, steps),
    enabled = Q.editable(j, steps);
  panel.hidden = !enabled;
  if (!enabled) return '';
  // Preserve button nodes across ticks and multiplayer acknowledgements.
  if (panel.dataset.job !== String(j.id) || panel.dataset.type !== j.type) {
    panel.dataset.job = j.id;
    panel.dataset.type = j.type;
    panel.replaceChildren();
    for (const t of steps.filter(t => t.field).reverse()) {
      const group = document.createElement('div');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', {
        size: 'Box size',
        ice: 'Ice',
        drink: 'Drink'
      }[t.field]);
      t.choices.forEach((label, i) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.setAttribute('aria-label', label);
        b.dataset.field = t.field;
        b.onclick = () => pickInput(t.field, i);
        group.append(b);
      });
      panel.append(group);
    }
  }
  for (const b of panel.querySelectorAll('button')) {
    const t = steps.find(t => t.field === b.dataset.field);
    const selected = values[t.field] === b.textContent;
    b.setAttribute('aria-pressed', String(selected));
    b.classList.toggle('mismatch', selected && t.label !== b.textContent);
    b.classList.toggle('suggest', t === step && t.label === b.textContent);
  }
  const wrong = steps.find(t => t.field && values[t.field] && t.label !== values[t.field]);
  const optionName = value => value === 'Add ice' ? 'With ice' : value;
  return wrong ? optionName(values[wrong.field]) + ' selected. Change to ' + optionName(wrong.label).toLowerCase() + ' for #' + j.orderId + '.' : '';
}

function updateStation() {
  const j = Q.activeJob(runtime.quests);
  if (!counter.open || j?.id !== runtime.inStation) return;
  const p = j.prep,
    order = Q.recipe(j),
    step = order.steps[p.index],
    running = p.start != null;
  const stockItem = Q.supplyFor(j),
    stock = stockItem && Q.stockState(runtime.s, stockItem);
  const blocked = stock?.count === 0 && Q.needsStock(j, step) && !running;
  const key = [j.id, p.index, p.start, p.note, stock?.count, p.picks?.size, p.picks?.drink, p.picks?.ice, j.closed, runtime.counterError, j.parts?.map(t => t.state).join()].join('/');
  $('orderTime').textContent = j.closed ? '+' + j.points + ' pts' : timeLabel(j);
  const energy = Math.round(runtime.s.p.energy);
  $('energyChip').style.setProperty('--value', energy + '%');
  $('stationEnergy').textContent = '⚡ ' + energy + '%';
  $('energyChip').setAttribute('aria-label', 'Energy ' + energy + ' percent');
  $('energyChip').classList.toggle('hurt', !!p.failed && !!Q.hazards[j.type]);
  if (runtime.kitchenKey === key) return;
  runtime.kitchenKey = key;
  $('stationName').textContent = (runtime.s.office?.owner === runtime.me ? 'Manager' : 'Service staff') + ' · ' + Q.stationNames[j.type];
  const refill = $('restockBtn');
  refill.hidden = !stock?.low || running || !!blocked;
  if (!refill.hidden) {
    refill.classList.toggle('empty', !stock.count);
    refill.textContent = Q.goods[stockItem].name + (Q.goods[stockItem].pipe ? ' syrup' : '') + ' · ' + (stock.count ? '1 left' : 'Empty') + ' · Refill';
  }
  const mismatch = updatePicks(j, order.steps, step);
  const packing = j.type === 'pack',
    pulling = packing && p.index < j.parts.length;
  $('ticketID').textContent = 'Order #' + j.orderId + '   /   ' + (j.closed ? packing ? (j.table ? 'Sent to table' : 'Served') : 'On shelf' : 'Step ' + (p.index + 1) + ' of ' + order.steps.length);
  $('orderName').textContent = order.name;
  $('ingredients').textContent = packing ? j.parts.map(t => t.name).join(' • ') : j.type === 'burger' ? order.steps.slice(2, -1).map(t => t.label).join(' · ') : j.type === 'fries' ? 'Drain · Salt · ' + order.size + ' box · Shelf' : j.type === 'hot' ? 'Cup · Brew · ' + (order.name.includes('milk') ? 'Milk · ' : '') + 'Lid · Shelf' : 'Cup · ' + order.steps[1].label + ' · Pour · Lid · Straw';
  $('stamps').innerHTML = order.steps.map((_, i) => '<i class="' + (i < p.index ? 'filled' : i === p.index ? 'here' : '') + '"></i>').join('');
  $('instruction').textContent = j.closed ? packing ? (j.table ? 'On the way to Table ' + j.table : 'Order called!') : 'On shelf · #' + j.orderId : p.failed ? 'Reset the station' : running ? p.index === 1 && j.type === 'burger' ? 'Searing side two' : 'Watch the marker' : pulling ? step.label === 'Waiting for food' ? 'Waiting for food' : 'Pull from shelf' : step.field ? {
    size: 'Choose a box',
    ice: 'Choose ice or no ice',
    drink: 'Choose a drink'
  }[step.field] : j.type === 'burger' && step.choices.length > 1 ? 'Add ' + step.label.toLowerCase() : step.label;
  $('counterHint').classList.toggle('warn', !!p.note || !!runtime.counterError || !!mismatch && !running);
  $('counterHint').textContent = runtime.counterError || p.note || !running && mismatch || (step?.field ? 'Match the ticket. You can change your selection.' : j.closed ? (packing ? 'Meal handed over.' : 'Ready for Assembly.') + ' +' + j.points + ' pts' : kitchenHint(j, step, running));
  $('band').hidden = !!blocked || !step?.ms;
  $('choices').classList.toggle('packing', pulling);
  if (blocked) {
    $('instruction').textContent = Q.goods[stockItem].name + (Q.goods[stockItem].pipe ? ' syrup' : '') + ' empty';
    $('counterHint').textContent = 'Refill here or ask your crew to help at Supplies.';
  }
  $('choices').hidden = !!step?.field;
  if (step?.field) {
    $('choices').replaceChildren();
    return;
  }
  const opts = blocked ? [Q.goods[stockItem].pipe ? 'Connect syrup' : 'Open stockroom'] : j.closed ? ['Order board'] : running ? [p.failed ? 'Reset timer' : step.stop] : step.choices;
  $('choices').replaceChildren(...opts.map((label, i) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = running ? 'stop' : '';
    if (pulling) {
      const part = j.parts[i];
      b.disabled = part.state !== 'ready';
      b.textContent = (part.state === 'packed' ? '✓ ' : part.state === 'waiting' ? 'Waiting · ' : part.extra ? 'Add ' : 'Pull ') + part.name;
      b.classList.toggle('packed', part.state === 'packed');
    }
    b.classList.toggle('nextGlow', !b.disabled && (pulling || opts.length === 1 || step.label === label));
    b.onclick = () => {
      if (j.closed) {
        openOrders();
        return;
      }
      counterInput(step.label === 'Hand over order' ? 6 : i);
    };
    return b;
  }));
}

async function counterInput(i) {
  if (runtime.kitchenBusy || !runtime.inStation) return;
  const j = Q.activeJob(runtime.quests);
  if (!j || j.id !== runtime.inStation || storeDialog.open) return;
  const supply = Q.needsStock(j, Q.recipe(j).steps[j.prep.index]);
  if (supply && j.prep.start == null && !Q.stockState(runtime.s, supply).count) {
    openSupply(supply, j.id);
    return;
  }
  const job = runtime.inStation;
  runtime.kitchenBusy = true;
  runtime.counterError = '';
  try {
    const ok = await sendKitchen(job, i);
    if (!ok && job === runtime.inStation) runtime.counterError = 'Could not apply that step. Try again.';
  } finally {
    runtime.kitchenBusy = false;
    stationCheck();
  }
}

function animateKitchen() {
  if (!counter.open) return;
  const j = Q.activeJob(runtime.quests);
  if (!j || j.id !== runtime.inStation) {
    exitKitchen();
    return;
  }
  const step = Q.recipe(j).steps[j.prep.index],
    now = Date.now() + runtime.serverDelta;
  const pct = j.prep.start != null ? Math.min(1, Math.max(0, (now - j.prep.start) / step.ms)) : 0;
  if (step?.ms) {
    $('band').querySelector('b').style.left = pct * 100 + '%';
    if (pct === 1) {
      $('instruction').textContent = j.prep.failed ? Q.hazards[j.type] ? 'Kitchen injury' : 'Overflow' : 'Past the mark';
      $('choices').firstChild.textContent = 'Reset timer';
    } else if (pct >= .6 && pct <= .88) $('instruction').textContent = step.stop + ' now!';else if (pct > .88) $('instruction').textContent = 'Too late! Stop now';
  }
  drawCounter(j, pct, now);
  highlightCounter($('food').getContext('2d'), j, pct, now);
  runtime.sceneFrame = requestAnimationFrame(animateKitchen);
}

export function bindKitchen() {
  $('exitCounter').onclick = exitKitchen;
  counter.addEventListener('cancel', e => {
    e.preventDefault();
    exitKitchen();
  });
  $('food').addEventListener('pointermove', e => $('food').classList.toggle('aim', counterSpot(e) != null));
  $('food').addEventListener('click', e => {
    const i = counterSpot(e);
    if (i?.field) pickInput(i.field, i.choice);else if (i != null) counterInput(i);
  });
}

export { enterStation, exitKitchen, headToStation, stationCheck };
