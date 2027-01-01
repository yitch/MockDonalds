// SPDX-License-Identifier: AGPL-3.0-only
import { wet, seated } from '../simulation/dining.js';
import { E } from '../simulation/index.js';
import { counters, stationNames, templates } from './stations.js';
import { finish } from './assignment.js';

function objective(q, s) {
  const a = q.active;
  if (!a || a.done) return null;
  const step = templates[a.type].steps[a.step],
    station = step.station || a.target;
  const action = (station, label, kind = "act", item) => ({
    station,
    label,
    kind,
    item
  });
  if (counters[a.type]) return action(station, 'Enter ' + stationNames[a.type].toLowerCase(), 'kitchen');
  if (!s.tray.source && a.type === "table" && (seated(s,a.target) || s.customers.some(c => c.table === a.target))) return action(a.target, "Customer seated — wait or do another task", "wait");
  // If another action has already resolved the selected job, acknowledge current state without inventing an event.
  if (!s.tray.source && a.type === "table" && s.tables[a.target] === 0) return action(a.target, "Table already clean — close this assignment", "resolve");
  if (step.task === "mop" && !wet(s,station) || step.task === "toilet" && !s.toilet || step.task === "inside" && !s.inside) return action(station, "Already clean — acknowledge", "resolve");
  if (step.task === "remove" && s.binBusy) return action(null, "Teammate is changing the liner", "wait");
  if (step.task === "remove" && !s.binLined) return action(station, "Bin already empty — continue", "resolve");
  if (step.task === "remove" && s.bin < 80) return action(station, "Bin not full — wait for more rubbish", "wait");
  if (step.task === "dispose" && !s.p.inv.bag) return action("waste", "No bag remaining — acknowledge", "resolve");
  if (step.task === "replace" && s.binLined) return action("bin", "Liner already fitted — acknowledge", "resolve");
  if (step.task === "wash" && !s.p.dirty) return action("wash", "Hands already clean — acknowledge", "resolve");
  if (s.p.inv.bag && step.task !== 'dispose') return action('waste', 'Dispose of full rubbish bag');
  if (s.p.energy < 3 && step.task !== "wash") return action(null, "Take a breather", "rest");
  const nearest = ids => ids.slice().sort((a, b) => route(s, E, a).length - route(s, E, b).length)[0];
  function putDown() {
    if (s.p.inv.trayDirty || s.p.inv.trayEmpty) return action("trayReturn", s.p.inv.trayDirty ? "Park dirty tray" : "Return empty tray");
    if (s.p.inv.bag) return s.p.equipped !== "bag" ? action(null, "Select rubbish bag", "equip", "bag") : action("waste", "Dispose of rubbish");
    const item = s.p.hands.find(Boolean);
    return action(nearest(["stock", "cart"]), "Put down " + E.itemNames[item], "place", item);
  }
  function needRefill(key) {
    if (!s.supplies.reserve[key]) return action(null, E.supplyNames[key] + " depleted — no reserve left. Choose another task.", "wait");
    return E.freeHands(s) < 2 ? putDown() : action("stock", "Refill " + E.supplyNames[key], "refill", key);
  }
  function washFirst() {
    return s.p.hands.some(k => k && !['blue', 'green', 'red'].includes(k)) ? putDown() : s.supplies.soap.amount < 3 ? needRefill("soap") : action("wash", "Wash hands first");
  }
  if (step.task === "wash" && s.p.dirty) return washFirst();
  // A carried tray suggests a destination without blocking unrelated work.
  if (s.tray.source && (!s.tray.parked || s.tray.source === a.target)) {
    if (s.tray.parked && s.binBusy && (!s.binLined || s.bin + 8 > 100)) return action(null, "Teammate is changing the liner", "wait");
    if (s.p.inv.trayDirty) return s.binLined && s.bin + 8 <= 100 ? action("bin", "Empty dirty tray into lobby bin") : action("trayReturn", "Park dirty tray — bin is full or unlined");
    if (s.p.inv.trayEmpty) return action("trayReturn", "Return empty tray");
    if (s.tray.parked) {
      if (s.p.inv.bag) return s.p.equipped !== "bag" ? action(null, "Select rubbish bag", "equip", "bag") : action("waste", "Dispose of full rubbish bag");
      if (s.binLined && s.bin + 8 > 100) return E.freeHands(s) < 2 ? putDown() : action("bin", "Remove full rubbish bag");
      if (!s.binLined) {
        if (s.p.dirty) return washFirst();
        if (!s.p.inv.liner) {
          if (E.freeHands(s) < 1) return putDown();
          const places = ["stock", "cart"].filter(id => (s.staged[id].liner || 0) + (id === "stock" ? s.stock.liner : 0) > 0);
          return places.length ? action(nearest(places), "Pick up fresh bin liner", "collect", "liner") : s.supplies.reserve.liner > 0 ? needRefill("liner") : action(null, "No bin liners remaining", "wait");
        }
        if (s.p.equipped !== "liner") return action(null, "Select fresh bin liner", "equip", "liner");
        return action("bin", "Fit fresh bin liner");
      }
      return E.freeHands(s) < 2 ? putDown() : action("trayReturn", "Retrieve parked dirty tray");
    }
  }
  if (step.task === "wipe" && s.tables[a.target] === 2) {
    if (s.p.equipped === 'blue' && !s.wiped?.[a.target] && !s.p.dirty) return action(station, 'Wipe around tray');
    return !E.freeHands(s) ? putDown() : action(station, "Pick up dirty tray");
  }
  if (step.empty && E.freeHands(s) < 2) return putDown();
  if (step.tool) {
    const rule = E.cleaningRules[step.tool];
    if (rule && s.supplies[rule.supply].amount < rule.dose) return needRefill(rule.supply);
    const availableGear = rule ? s.gear.filter(g => g.type === step.tool && (g.loc === "player" || g.loc === "stock" || g.loc === "cart")) : [];
    if (availableGear.length && availableGear.every(g => g.dirt >= E.dirtyLimit) && s.supplies.detergent.amount < 15) return needRefill("detergent");
    if ((!s.p.inv[step.tool] || ["blue", "green", "liner"].includes(step.tool)) && s.p.dirty) return washFirst();
    if (!s.p.inv[step.tool]) {
      if (E.freeHands(s) < E.gripSize(step.tool)) return putDown();
      const places = ["stock", "cart"].filter(id => (s.staged[id][step.tool] || 0) + (id === "stock" ? s.stock[step.tool] || 0 : 0) > 0);
      if (!places.length) {
        if (step.tool === "liner" && s.supplies.reserve.liner > 0) return needRefill("liner");
        return action(null, "Tool in use by crew or unavailable — wait", "wait");
      }
      return action(nearest(places), "Pick up " + E.itemNames[step.tool], "collect", step.tool);
    }
    if (s.p.equipped !== step.tool) return action(null, "Select " + E.itemNames[step.tool], "equip", step.tool);
    const g = E.heldGear(s, step.tool),
      r = E.cleaningRules[step.tool];
    if (g && g.dirt >= E.dirtyLimit) {
      if (s.supplies.detergent.amount < 15) return needRefill("detergent");
      return action("utility", "Wash dirty " + E.itemNames[step.tool], "washTool", step.tool);
    }
    if (r && s.supplies[r.supply].amount < r.dose) return needRefill(r.supply);
  }
  return action(station, {
    wipe: "Wipe the table",
    mop: "Mop the spill",
    wash: "Wash hands",
    remove: "Remove full rubbish bag",
    dispose: "Dispose of rubbish",
    replace: "Fit the fresh liner",
    toilet: "Clean the toilet",
    inside: "Wipe the shelf"
  }[step.task]);
}

function resolve(q, s) {
  const o = objective(q, s);
  if (o?.kind !== "resolve") return false;
  const a = q.active;
  a.step++;
  a.cursor = s.events.length;
  if (a.step === templates[a.type].steps.length) {
    a.done = true;
    q.completed++;
    q.history.push({
      type: a.type,
      target: a.target,
      sim_seconds: s.t,
      resolvedByState: true
    });
    finish(q, s, a);
  }
  return true;
}

function route(s, E, target) {
  if (!target) return [];
  const f = E.sites(s).find(f => f.id === target);
  if (!f) return [];
  const queue = [[s.p.x, s.p.y, []]],
    seen = new Set([s.p.x + "," + s.p.y]);
  for (let i = 0; i < queue.length; i++) {
    const [x, y, path] = queue[i];
    if (E.distanceTo(f, x, y) <= 1) return path;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx,
        ny = y + dy,
        key = nx + "," + ny;
      if (!seen.has(key) && E.valid(s, nx, ny)) {
        seen.add(key);
        queue.push([nx, ny, [...path, [nx, ny]]]);
      }
    }
  }
  return [];
}

export { objective, resolve, route };
