// SPDX-License-Identifier: AGPL-3.0-only
import { toolHint } from './interaction.js';
import { $, multiplayer } from './dom.js';
import { rackStock } from './stockroom.js';
import { equipLocal } from './solo-actions.js';
import { enqueue } from './crew-network.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

const itemOrder = ['none', 'blue', 'green', 'red', 'mop', 'liner', 'bag'];

const shortNames = {
  none: 'Hands',
  blue: 'Blue cloth',
  green: 'Green cloth',
  red: 'Red cloth',
  mop: 'Mop',
  liner: 'Liner',
  bag: 'Rubbish',
  trayDirty: 'Dirty tray',
  trayEmpty: 'Empty tray'
};

function itemArt(k) {
  const cloth = {
    blue: '#4b91cf',
    green: '#53a56b',
    red: '#d35b4c'
  }[k];
  let p = k === 'trayDirty' || k === 'trayEmpty' ? '<rect x="2" y="7" width="26" height="17" rx="2" fill="#a77b51" stroke="#533822" stroke-width="2"/>' + (k === 'trayDirty' ? '<rect x="6" y="10" width="11" height="9" fill="#eaddbb"/><rect x="20" y="9" width="5" height="11" fill="#c74e40"/>' : '') : cloth ? '<path d="M4 7h21v14H4z" fill="' + cloth + '" stroke="#343a39" stroke-width="2"/><path d="M7 10h15M7 13h10M4 20l6-5h15" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>' : {
    none: '<path d="M8 12V6h3v9h2V4h3v11h2V7h3v9h2v-4h3v9l-5 6H12l-7-9v-6z" fill="#d6a078" stroke="#4c392d" stroke-width="1.5"/>',
    mop: '<path d="M23 3L13 22" stroke="#9e723e" stroke-width="4"/><path d="M6 20h12l4 7H3z" fill="#e3ded0" stroke="#67635a" stroke-width="1.5"/><path d="M9 22l-2 5m6-5v5m4-5 2 5" stroke="#969187"/>',
    liner: '<rect x="4" y="8" width="22" height="14" rx="5" fill="#b4b8b3" stroke="#343a39" stroke-width="2"/><ellipse cx="8" cy="15" rx="4" ry="7" fill="#eee" stroke="#666"/><ellipse cx="8" cy="15" rx="2" ry="3" fill="#555"/>',
    bag: '<path d="M11 6h8l-3 5c6 2 10 9 9 13-4 4-16 4-20 0-1-5 3-11 9-13z" fill="#48504e" stroke="#242b2a" stroke-width="2"/><path d="M10 13h10M10 16l-2 6" stroke="#777f7c" stroke-width="2"/>'
  }[k] || '';
  return '<svg viewBox="0 0 30 30" aria-hidden="true">' + p + '</svg>';
}

function inventorySlot(k, count, collect, highlight) {
  const active = !collect && runtime.s.p.equipped === k,
    disabled = k !== 'none' && !count || runtime.s.done;
  return '<button class="itemSlot' + (active ? ' active' : '') + (highlight ? ' questTool' : '') + '" ' + (collect ? 'data-collect' : 'data-equip') + '="' + k + '" ' + (disabled ? 'disabled' : '') + ' aria-label="' + (collect ? 'Collect ' : 'Equip ') + E.itemNames[k] + (k === 'none' ? '' : ' · ' + count) + '" ' + (!collect ? 'aria-pressed="' + active + '"' : '') + '>' + (!collect ? '<span class="hotkey">' + (itemOrder.indexOf(k) + 1) + '</span>' : '') + (k === 'none' ? '' : '<span class="qty">' + count + '</span>') + itemArt(k) + '<span class="itemName">' + shortNames[k] + '</span></button>';
}

function meter(label, value, max, dirty = false) {
  const pct = Math.max(0, Math.min(100, 100 * value / max));
  return '<div class="condition" data-direction="' + (dirty ? 'up' : 'down') + '"><span>' + label + ' · ' + Math.round(pct) + '%' + (dirty ? ' dirty' : ' left') + '</span><div class="meter" role="progressbar" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i style="width:' + pct + '%;background:' + (dirty ? pct >= 75 ? '#DA291C' : pct >= 40 ? '#e58d22' : '#d2a01b' : pct < 20 ? '#DA291C' : '#469b60') + '"></i></div></div>';
}

function inspectSupplies() {
  const groups = {
    stock: ['sanitiser', 'floorSolution', 'soap', 'detergent', 'liner'],
    cart: ['floorSolution', 'sanitiser'],
    wash: ['soap'],
    utility: ['detergent'],
    bin: ['liner']
  };
  return Object.entries(groups).filter(([id]) => {
    const f = E.fixtures.find(f => f.id === id);
    return E.distanceTo(f, runtime.s.p.x, runtime.s.p.y) <= 2;
  }).map(([id, keys]) => '<div class="inspectGroup"><b>' + E.fixtures.find(f => f.id === id).label + '</b>' + keys.map(k => {
    if (k === 'liner') return meter('Liners in supplies', runtime.s.stock.liner, 5);
    const v = runtime.s.supplies[k];
    return meter(E.supplyNames[k] + ' ' + v.amount + '/' + v.capacity + ' ml', v.amount, v.capacity) + (id === 'stock' && E.adjacent(runtime.s, id) ? '<button data-refill="' + k + '">Refill (' + runtime.s.supplies.reserve[k] + ' ml reserve)</button>' : '');
  }).join('') + '</div>').join('');
}

function renderInventory() {
  const o = toolHint() || Q.objective(runtime.quests, runtime.s),
    held = E.itemNames[runtime.s.p.equipped];
  $('heldLabel').innerHTML = 'HANDS: <b>' + (2 - E.freeHands(runtime.s)) + ' / 2 occupied</b> · ' + (runtime.s.p.equipped === 'none' ? 'No tool selected' : held + ' selected') + ' · ' + (runtime.s.p.dirty ? 'Wash required' : 'Hands clean');
  const two = runtime.s.p.hands[0] && E.gripSize(runtime.s.p.hands[0]) === 2;
  const handHTML = (two ? [runtime.s.p.hands[0]] : runtime.s.p.hands).map((k, i) => '<button class="itemSlot ' + (k && runtime.s.p.equipped === k && (!runtime.s.p.gearHands[i] || runtime.s.p.selectedGear === runtime.s.p.gearHands[i]) ? 'active' : '') + (o?.kind === 'equip' && o.item === k ? ' questTool' : '') + '" ' + (k ? 'data-equip="' + k + '" data-hand="' + i + '"' : 'disabled') + ' style="' + (two ? 'grid-column:span 2' : '') + '" aria-label="' + (two ? 'Both hands' : i === 0 ? 'Left hand' : 'Right hand') + ': ' + (k ? E.itemNames[k] : 'empty') + '">' + itemArt(k || 'none') + '<span class="itemName">' + (two ? 'BOTH HANDS' : i === 0 ? 'LEFT HAND' : 'RIGHT HAND') + ' · ' + (k ? shortNames[k] : 'Empty') + (k && runtime.s.p.equipped === k && (!runtime.s.p.gearHands[i] || runtime.s.p.selectedGear === runtime.s.p.gearHands[i]) ? ' · EQUIPPED' : '') + '</span>' + (runtime.s.p.gearHands[i] ? meter('Dirt accumulated', runtime.s.gear.find(g => g.id === runtime.s.p.gearHands[i]).dirt, 100, true) : '') + '</button>').join('');
  if ($('inventory').dataset.rendered !== handHTML) {
    $('inventory').innerHTML = handHTML;
    $('inventory').dataset.rendered = handHTML;
  }
  const nearRack = ['stock', 'cart'].filter(id => E.adjacent(runtime.s, id));
  if (!runtime.pointerBusy) $('stock').innerHTML = nearRack.map(id => {
    const available = {
      ...runtime.s.staged[id]
    };
    if (id === 'stock') for (const [k, n] of Object.entries(runtime.s.stock)) available[k] = (available[k] || 0) + n;
    const pickup = Object.entries(available).filter(([k, n]) => n > 0).map(([k, n]) => inventorySlot(k, n, true, o?.kind === 'collect' && o.item === k && o.station === id).replace('data-collect=', 'data-rack="' + id + '" data-collect='));
    const drop = [...new Set(runtime.s.p.hands.filter(k => k && !['bag', 'trayDirty', 'trayEmpty'].includes(k)))].map(k => '<button data-place="' + k + '" data-rack="' + id + '">Put down ' + E.itemNames[k] + '</button>');
    return '<h2>' + E.fixtures.find(f => f.id === id).label + ' · tap to equip</h2><div class="itemGrid">' + pickup.join('') + '</div><div class="row">' + drop.join('') + '</div>' + (id === 'stock' ? rackStock() : '') + runtime.s.gear.filter(g => g.loc === id).map(g => meter(g.id + ' ' + E.itemNames[g.type] + ' dirt', g.dirt, 100, true)).join('');
  }).join('') + inspectSupplies() + (E.adjacent(runtime.s, 'utility') ? runtime.s.gear.filter(g => g.loc === 'player').map(g => '<button data-clean="' + g.type + '">Wash ' + E.itemNames[g.type] + '</button>').join('') : '');
}

function selectItem(k, hand) {
  if (!multiplayer) return equipLocal(k, hand);
  if (k) enqueue({
    op: 'equip',
    hand
  });
}

export { renderInventory, selectItem };
