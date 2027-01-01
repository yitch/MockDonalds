// SPDX-License-Identifier: AGPL-3.0-only
import { person } from './dining-art.js';
import { T, ellipse, line, rect } from './drawing.js';
import { drawMapMarker, lightFloor, playerRing } from './marker.js';
import { toolHint } from './interaction.js';
import { equipmentArt, mapLabel, sprite } from './sprites.js';
import { c, multiplayer } from './dom.js';
import { drawFixture } from './fixtures.js';
import { drawPeopleMeters, drawRegulars } from './people.js';
import { drawPartner } from './crew-lobby.js';
import { remainingPercent, timeLabel, urgency } from './objectives.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function draw() {
  for (let y = 0; y < E.HEIGHT; y++) for (let x = 0; x < E.WIDTH; x++) {
    const f = E.fixtures.some(f => E.distanceTo(f, x, y) === 0);
    rect(x * T, y * T, T, T, (x + y) % 2 ? y > 4 ? '#f5d89b' : '#cbd5da' : y > 4 ? '#fff1d0' : '#e9eff1');
    if (!E.valid(runtime.s, x, y) && !f) {
      rect(x * T, y * T, T, T, '#c6291f');
      rect(x * T, y * T, T, 5, '#ffc72c');
      rect(x * T, y * T + 28, T, 4, '#8f211b');
    }
  }
  lightFloor();
  const objective = toolHint() || Q.objective(runtime.quests, runtime.s);
  const target = objective?.station ? E.sites(runtime.s).find(f => f.id === objective.station) : null;
  mapLabel('KITCHEN', E.WIDTH * T / 2, 12, '#33434c', '#fff', 12);
  mapLabel('DINING', E.WIDTH * T / 2, 4 * T + 21, '#a12319', '#fff', 12);
  for (const f of E.sites(runtime.s)) {
    if (f === target) {
      c.save();
      c.shadowColor = '#f5a91b';
      c.shadowBlur = objective.goal ? 26 : 18;
      rect(f.x * T - 2, f.y * T - 2, (f.w || 1) * T + 4, T + 4, '#fff1a1');
      c.restore();
    }
    drawFixture(f);
    const x = f.x * T + (f.w || 1) * T / 2,
      y = f.y * T;
    if (f.kind === 'spill') continue;
    mapLabel({
      stock: 'Supplies',
      wash: 'Handwash',
      trayReturn: 'Trays',
      bin: 'Bin',
      cart: 'Cart'
    }[f.id] || f.label, x, y + T - 1, '#fff8e5', '#322a22', 10);
  }
  for (const f of E.sites(runtime.s).filter(f => E.adjacent(runtime.s, f.id))) {
    if (f === target) continue;
    c.strokeStyle = '#b9703288';
    c.lineWidth = 1.5;
    c.strokeRect(f.x * T + 1, f.y * T + 1, (f.w || 1) * T - 2, T - 2);
  }
  if (target) {
    c.save();
    for (const [x, y] of Q.route(runtime.s, E, target.id)) {
      ellipse(x * T + 16, y * T + 16, 3, 3, '#a85824', '#fff3d2');
    }
    // Open corners leave the station artwork, name and supply bar uncovered.
    const left = target.x * T,
      top = target.y * T,
      right = left + (target.w || 1) * T;
    for (const [x, dx] of [[left, 1], [right, -1]]) for (const [y, dy] of [[top, 1], [top + T, -1]]) {
      c.beginPath();
      c.moveTo(x + dx * 8, y);
      c.lineTo(x, y);
      c.lineTo(x, y + dy * 8);
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#8b4921';
      c.lineWidth = 4;
      c.stroke();
      c.strokeStyle = '#ffda81';
      c.lineWidth = 2.4;
      c.stroke();
    }
    c.restore();
  }
  if (runtime.trails && runtime.s.trail.length > 1) {
    c.strokeStyle = '#c44e3bb0';
    c.lineWidth = 2;
    c.beginPath();
    runtime.s.trail.forEach(([x, y], i) => i ? c.lineTo(x * T + 16, y * T + 16) : c.moveTo(x * T + 16, y * T + 16));
    c.stroke();
  }
  drawRegulars();
  for (const v of runtime.s.visitors || []) {
    const x=v.x*T, y=v.y*T;
    person(c,{...v,wave:false},x,y,T);
    mapLabel(v.wave ? '👋' : v.seat ? 'Guest · T'+v.seat : 'Guest', x+16,y-2,'#533286','#fff',10);
  }
  sprite(10 * T, 2 * T, '#ba835f', '#30383d', '#24282e', 'down', 28);
  for (const u of runtime.s.relief || runtime.s.ops?.units || []) {
    if (u.human) continue;
    const x = u.x * T, y = u.y * T;
    sprite(x, y, ['#a56442','#f3bb87','#985232','#e49b66'][u.seat], '#286459', '#36211f', 'down', 25);
    mapLabel(u.name, x + 16, y - 3, '#18574c', '#fff5cf', 9);
  }
  if (multiplayer) drawPartner();
  drawNearbyMeters();
  drawJobAlerts(target);
  // A runner carries orders from pickup along the aisle to the table marker.
  for (const run of runtime.quests.runs || []) {
    const elapsed = Date.now() + runtime.serverDelta - run.departure;
    if (elapsed < 0 || elapsed >= run.arrival - run.departure) continue;
    const f = E.fixtures.find(t => t.id === 't' + run.table);
    const phase = elapsed / (run.arrival - run.departure);
    const x = (9.5 + (f.x + 1 - 9.5) * Math.min(1, phase * 2)) * T;
    const y = (6.5 + (f.y - 7) * Math.max(0, phase * 2 - 1)) * T;
    mapLabel('🛎 #' + run.orderId + ' → T' + run.table, x, y, '#154d49', '#ffea8c', 11);
  }
  drawPeopleMeters();
  drawMapMarker(target, objective);
  c.save();
  c.shadowColor = '#ffc335';
  c.shadowBlur = 13;
  playerRing();
  sprite(runtime.s.p.x * T, runtime.s.p.y * T, runtime.s.p.skin, runtime.s.p.shirt, runtime.s.p.hair, runtime.s.p.dir, Math.round(23 + (runtime.s.p.height - 150) / 5), runtime.s.p.style);
  c.restore();
  drawHeldItems();
}

function drawNearbyMeters() {
  const bars = {
    bin: runtime.s.bin,
    stock: 100 * runtime.s.supplies.sanitiser.amount / runtime.s.supplies.sanitiser.capacity,
    cart: 100 * runtime.s.supplies.floorSolution.amount / runtime.s.supplies.floorSolution.capacity,
    wash: 100 * runtime.s.supplies.soap.amount / runtime.s.supplies.soap.capacity,
    utility: 100 * runtime.s.supplies.detergent.amount / runtime.s.supplies.detergent.capacity
  };
  for (const [id, value] of Object.entries(bars)) {
    const f = E.sites(runtime.s).find(f => f.id === id);
    if (E.distanceTo(f, runtime.s.p.x, runtime.s.p.y) > 2) continue;
    const x = f.x * T + (f.w || 1) * T / 2,
      y = f.y * T + 1;
    worldBar(x, y, value, id === 'bin' ? value >= 80 ? '#e13b31' : '#efa941' : value < 20 ? '#e13b31' : '#51c779', Math.max(28, (f.w || 1) * T - 6));
  }
}

function drawHeldItems() {
  const x = runtime.s.p.x * T,
    y = runtime.s.p.y * T,
    slots = runtime.s.p.hands,
    dir = runtime.s.p.dir;
  if (slots[0] && E.gripSize(slots[0]) === 2) {
    const k = slots[0],
      g = runtime.s.gear.find(g => g.id === runtime.s.p.gearHands[0]);
    const mop = k === 'mop';
    c.save();
    if (mop) {
      const side = runtime.s.p.x === 0 ? 1 : runtime.s.p.x === E.WIDTH - 1 ? -1 : dir === 'left' ? -1 : 1;
      c.translate(x + 16 + side * 12, y + 17);
      c.scale(side, 1);
      c.rotate(-.38);
    } else c.translate(x + 16, y + 21);
    equipmentArt(k, 0, 0, mop ? .84 : 1, runtime.s.p.equipped === k, g?.dirt || 0);
    c.restore();
  } else slots.forEach((k, i) => {
    if (!k) return;
    const left = dir === 'up' ? i === 0 : i === 1,
      g = runtime.s.gear.find(g => g.id === runtime.s.p.gearHands[i]);
    equipmentArt(k, x + (left ? 2 : 30), y + 20, 1.05, runtime.s.p.equipped === k && (!g || runtime.s.p.selectedGear === g.id), g?.dirt || 0);
  });
}

function worldBar(x, y, p, color, width = 36, style = 'segments') {
  x = Math.max(2, Math.min(E.WIDTH * T - width - 2, x - width / 2));
  y = Math.max(1, y);
  p = Math.max(0, Math.min(100, p));
  const fill = width * p / 100;
  rect(x - 2, y - 2, width + 4, 12, '#202a30');
  rect(x - 1, y - 1, width + 2, 10, '#9ba4a5');
  rect(x, y, width, 8, '#303a40');
  rect(x, y, fill, 8, color);
  rect(x, y, fill, 2, '#ffffff65');
  c.save();
  c.beginPath();
  c.rect(x, y, fill, 8);
  c.clip();
  if (style === 'timer') {
    for (let i = -8; i < width; i += 5) line(x + i, y + 8, x + i + 7, y, '#ffffff28', 1.8);
  }
  c.restore();
  if (style === 'segments') {
    for (let i = 1; i < 8; i++) rect(x + width * i / 8 - .5, y, 1, 8, '#202a30');
  }
}

function drawJobAlerts(target) {
  for (const j of Q.open(runtime.quests, runtime.s)) {
    if (Q.counters[j.type] && !j.prep) continue;
    const f = E.sites(runtime.s).find(f => f.id === j.target);
    if (!f || f.id === target?.id || j.target === 'spill' && !runtime.s.spill) continue;
    const x = f.x * T + (f.w || 1) * T / 2,
      y = f.y * T - 9,
      u = urgency(j),
      p = remainingPercent(j, runtime.s.t),
      width = Math.max(32, (f.w || 1) * T - 6);
    worldBar(x, y, p, u === 'late' || u === 'urgent' ? '#e13b31' : u === 'soon' ? '#f5a52d' : '#43bfeb', width, 'timer');
    if (j.id === runtime.quests.active?.jobId || u === 'late') mapLabel(u === 'late' ? 'LATE' : timeLabel(j), x, y - 3, '#27333a', '#fff', 9);
  }
}

export { draw, worldBar };
