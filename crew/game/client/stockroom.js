// SPDX-License-Identifier: AGPL-3.0-only
import { itemAllowed } from '../jobs/dispatch.js';
import { $, multiplayer } from './dom.js';
import { caseArt, stage, storeDialog, storePlace, storeRack, syrupRack, traceSyrup } from './stock-art.js';
import { leaveBoard, stopKeys } from './keyboard.js';
import { enqueue } from './crew-network.js';
import { render } from './hud.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function arrangeCases(r) {
  const {
    heights,
    cart,
    taken
  } = r.shelf;
  $('coverBoxes').hidden = !!r.tidy || !taken || r.shelf.done || r.busy;
  $('coverBoxes').textContent = multiplayer ? '📦 Ask crew' : 'Return later';
  const h = heights[r.plan.col];
  const next = cart.findIndex(b => b && heights[b.lane] + 1 === b.row && (taken || b.lane !== r.plan.col));
  for (const n of r.nodes) {
    const {
      lane,
      row,
      el,
      label,
      goal
    } = n;
    const slot = cart.findIndex(b => b?.lane === lane && b.row === row);
    const held = slot >= 0;
    const ready = goal && !h && !taken;
    const canReturn = held && heights[lane] + 1 === row;
    const movable = !held && !taken && row > 0 && heights[lane] === row && cart.includes(null);
    n.action = canReturn ? slot + 3 : ready ? 5 : movable ? lane : null;
    // Activate the destination immediately, animate only the carton artwork.
    const x = held ? 477 : 31 + 139 * lane,
      y = held ? 81 + slot * 102 : 213 - 86 * row;
    storePlace(el, x, y, held ? 127 : 132, 86);
    if (n.pos && (x !== n.pos.x || y !== n.pos.y) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const scale = stage.clientWidth / 640;
      const from = 'translate(' + (n.pos.x - x) * scale + 'px,' + (n.pos.y - y) * scale + 'px)';
      el.firstChild.animate([{
        transform: from
      }, {
        transform: 'none'
      }], {
        duration: 235,
        easing: 'ease-out'
      });
    }
    n.pos = {
      x,
      y
    };
    el.style.zIndex = held ? 3 : 1;
    el.setAttribute('aria-label', (held ? 'Return ' : goal ? 'Take ' : row ? 'Move ' : 'Case ') + label);
    el.classList.toggle('lit', ready || !!r.help && (next >= 0 ? slot === next : lane === r.plan.col && row === h));
    if (goal && taken) el.innerHTML = caseArt(label, true, true);
  }
  $('supplyCue').textContent = taken ? 'Tap the cartons on the cart to put them back.' : !h ? 'Found it! Tap the green label to take a pack.' : next >= 0 ? 'Wrong stack. Tap the extra carton on the cart to put it back.' : 'Move ' + (h === 2 ? 'both cartons' : 'the carton') + ' above the green label to the cart. Tap the top one first.';
}

function moveCarton(r, node) {
  if (r.busy || r.done || r.retry) return;
  const m = node.action;
  if (m == null) {
    r.help = true;
    arrangeCases(r);
    node.el.classList.add('nudge');
    setTimeout(() => node.el.classList.remove('nudge'), 300);
    return;
  }
  Q.shelfMove(r.plan, r.shelf, m);
  // Only the necessary stack can be in the two cart slots when claiming a
  // two-deep pack. For a shallow stack, validate the final moves as well.
  if (m < 3) r.moves.push(m);else if (m === 5) r.moves.push(5);else if (!r.shelf.taken) {
    // Returning a box before collecting is an undo. Rebuild in cart-slot order.
    if (!r.shelf.cart[0]) r.shelf.cart.reverse();
    r.moves = r.shelf.cart.filter(Boolean).map(b => b.lane);
  } else r.moves.push(m);
  arrangeCases(r);
  if (r.shelf.done) finishSupply(r, r.moves);
}

function openTidy(station = 0, after = null) {
  const m = runtime.s.mess;
  if (!m || runtime.restocking || runtime.s.done) return;
  stopKeys();
  ++runtime.walkToken;
  leaveBoard();
  const r = runtime.restocking = {
    item: m.item,
    plan: m.plan,
    tidy: m,
    station,
    after
  };
  storeDialog.removeAttribute('data-done');
  $('supplyZone').textContent = 'STOCKROOM  /  ' + (m.owner === runtime.me ? 'YOUR CART' : 'CREW ASSIST');
  $('supplyName').textContent = m.owner === runtime.me ? 'Return your cartons' : 'Help ' + m.name;
  $('supplyHelp').textContent = 'Hint';
  $('supplyHelp').disabled = false;
  storeRack(r);
  storeDialog.showModal();
}

function endSupply() {
  runtime.restocking = null;
  if (storeDialog.open) storeDialog.close();
}

function successSupply(r, crew = false) {
  r.done = true;
  $('coverBoxes').hidden = true;
  storeDialog.setAttribute('data-done', '');
  $('supplyZone').textContent = crew ? 'CREW REFILLED' : 'READY TO GO';
  $('supplyCue').textContent = (crew ? 'Your teammate topped up ' : 'Refilled ') + Q.goods[r.item].name.toLowerCase() + ' · ' + Q.stockState(runtime.s, r.item).count + ' ready';
  $('supplyHelp').disabled = false;
  $('supplyHelp').textContent = 'Back';
  if (r.tidy || r.pass) {
    $('supplyZone').textContent = r.tidy ? 'CART CLEAR' : 'RESTOCKED';
    $('supplyCue').textContent = r.pass ? multiplayer ? 'Crew request sent. Cartons left on the cart.' : 'Return these cartons before your next refill.' : crew ? 'Your teammate cleared the cart.' : r.tidy.owner === runtime.me ? 'Everything is back on the shelf.' : 'Crew assist · +1 XP';
  }
  setTimeout(() => {
    if (runtime.restocking === r) backFromSupply();
  }, r.tidy ? 800 : 1350);
}

function backFromSupply() {
  const r = runtime.restocking;
  endSupply();
  if (r?.done && r.after) openSupply(r.after, r.station);
}

async function finishSupply(r, moves) {
  if (r.busy || r.done) return;
  r.busy = true;
  $('supplyHelp').disabled = true;
  $('supplyCue').textContent = 'Restocking…';
  $('coverBoxes').hidden = true;
  const cmd = {
    op: r.tidy ? 'tidy' : r.pass ? 'handoff' : 'restock',
    item: r.item,
    round: r.plan.round,
    moves: [...moves]
  };
  let ok;
  if (multiplayer) ok = await enqueue(cmd);else {
    ok = r.tidy ? Q.tidy(runtime.quests, runtime.s, cmd.item, cmd.round, cmd.moves) : Q.restock(runtime.quests, runtime.s, cmd.item, cmd.round, cmd.moves, r.pass);
    render();
  }
  if (runtime.restocking !== r) return;
  r.busy = false;
  const changed = r.tidy ? !sameCart(r) : Q.stockState(runtime.s, r.item).round !== r.plan.round;
  if (ok || changed) successSupply(r, !ok);else if (runtime.s.mess && !r.tidy && !Q.goods[r.item].pipe) {
    endSupply();
    openTidy(r.station, r.item);
  } else {
    r.retry = moves;
    $('supplyHelp').disabled = false;
    $('supplyHelp').textContent = 'Retry';
    $('supplyCue').textContent = 'Refill pending. Retry to keep your moves.';
  }
}

function sameCart(r) {
  return runtime.s.mess?.item === r.item && runtime.s.mess.plan.round === r.plan.round;
}

function checkSupply() {
  const r = runtime.restocking;
  if (!r) return;
  if (!r.tidy && !itemAllowed(runtime.s.lane, r.item) || runtime.s.done || r.station && r.station !== runtime.inStation || !r.station && !E.adjacent(runtime.s, 'stock')) {
    endSupply();
    return;
  }
  if (!r.busy && !r.done) {
    if (r.tidy ? !sameCart(r) : Q.stockState(runtime.s, r.item).round !== r.plan.round) successSupply(r, true);else if (!r.tidy && !Q.goods[r.item].pipe && runtime.s.mess) {
      endSupply();
      openTidy(r.station, r.item);
    }
  }
}

function openSupply(item, station = 0) {
  if (!itemAllowed(runtime.s.lane, item) || runtime.s.done || runtime.restocking || !Object.hasOwn(Q.goods, item) || !Q.stockState(runtime.s, item).low) return;
  if (!station && !E.adjacent(runtime.s, 'stock')) return;
  if (item === 'liner' && E.freeHands(runtime.s) < 2) return;
  stopKeys();
  ++runtime.walkToken;
  if (runtime.s.mess && !Q.goods[item].pipe) {
    openTidy(station, item);
    return;
  }
  $('coverBoxes').hidden = true;
  const r = runtime.restocking = {
    item,
    station,
    plan: Q.layout(runtime.s, item)
  };
  const g = Q.goods[item];
  storeDialog.removeAttribute('data-done');
  $('supplyZone').textContent = (g.pipe ? 'SYRUP RACK' : 'STOCKROOM') + '  /  ' + (Q.stockState(runtime.s, item).count ? 'LOW STOCK' : 'EMPTY');
  $('supplyName').textContent = g.pipe ? g.name + ' syrup' : 'Find ' + g.name.toLowerCase();
  $('supplyHelp').textContent = g.pipe ? 'Trace' : 'Hint';
  $('supplyHelp').disabled = false;
  if (g.pipe) syrupRack(r);else storeRack(r);
  storeDialog.showModal();
}

function rackStock() {
  if (!E.adjacent(runtime.s, 'stock')) return '';
  return Object.keys(Q.goods).filter(item => itemAllowed(runtime.s.lane, item) && Q.stockState(runtime.s, item).low).map(item => {
    const n = Q.stockState(runtime.s, item).count;
    if (item === 'liner' && E.freeHands(runtime.s) < 2) return '<button class="rackRefill" disabled>Free both hands to restock liners</button>';
    return '<button class="rackRefill ' + (n ? '' : 'empty') + '" data-resupply="' + item + '">' + Q.goods[item].name + ' · ' + (n ? '1 left' : 'Empty') + ' · Refill</button>';
  }).join('');
}

export function bindStockroom() {
  $('coverBoxes').onclick = () => {
    const r = runtime.restocking;
    if (!r?.shelf?.taken || r.busy || r.tidy) return;
    r.pass = true;
    finishSupply(r, r.moves);
  };
  $('supplyHelp').onclick = () => {
    const r = runtime.restocking;
    if (!r) return;
    if (r.done) {
      backFromSupply();
      return;
    }
    if (r.retry) {
      finishSupply(r, r.retry);
      return;
    }
    if (r.shelf) {
      r.help = true;
      arrangeCases(r);
    } else {
      traceSyrup(r);
      $('supplyCue').textContent = 'Connect hose ' + 'ABC'[r.plan.ends[r.plan.col]] + ' to the yellow outlet.';
    }
  };
  $('supplyBack').onclick = backFromSupply;
  storeDialog.addEventListener('cancel', ev => {
    ev.preventDefault();
    endSupply();
  });
  $('restockBtn').onclick = () => {
    const j = Q.activeJob(runtime.quests),
      item = Q.supplyFor(j);
    if (item && !runtime.kitchenBusy && j.prep.start == null) openSupply(item, j.id);
  };
  document.addEventListener('click', ev => {
    const item = ev.target.closest('[data-resupply]')?.dataset.resupply;
    if (item) openSupply(item);
  });
}

export { arrangeCases, checkSupply, endSupply, finishSupply, moveCarton, openSupply, openTidy, rackStock };
