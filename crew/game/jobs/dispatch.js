// SPDX-License-Identifier: AGPL-3.0-only
import { dry, seated, obstruct } from '../simulation/dining.js';
import { handoff } from './service.js';
import { E } from '../simulation/index.js';
import { counters } from './stations.js';
import { stats } from './progression.js';
import { sync } from './jobs.js';
import { route } from './objectives.js';
import { meals } from './orders.js';
import { stockState, goods } from './supplies.js';

export const posts = {
  grill: 'Grill', assembly: 'Pack', fryer: 'Fries', drinks: 'Drinks', floor: 'Floor', flex: 'Flex'
};
export const incidents = [
  'A guest shouted at me about the wait.',
  'A guest mocked me over a missing sauce.',
  'A guest threw a tray down in front of me.'
];
const names = ['Kai', 'Mei', 'Dev', 'Ira'];
const publicAreas = ['office', 'utility', 'stock', 'cart', 'wash', 'waste', 'trayReturn'];
export const postFor = job => counters[job.type] || 'floor';
export const allows = (post, job) => !post || post === 'flex' || post === postFor(job);
export function stationAllowed(post, id) {
  return !post || post === 'flex' || publicAreas.includes(id) ||
    (Object.values(counters).includes(id) ? id === post : post === 'floor');
}

export function onDuty(member) {
  return !!(member?.seen && !member.vacant && !member.memo);
}

// No NPC credentials or seats are created. Real employees immediately displace
// their temporary cover. A new occupant always starts unrestricted.
export function syncTeam(s, players) {
  const ops = s.ops;
  if (!ops) return;
  for (let seat = 0; seat < 4; seat++) {
    const member = players[seat];
    const human = onDuty(member);
    let unit = ops.units[seat];
    if (!unit || unit.human !== human) {
      if (ops.incident?.seat === seat) ops.incident = null;
      unit = ops.units[seat] = {
        seat, key: ++s.unitSerial, post: 'flex', human, name: names[seat],
        x: [3, 7, 10, 13][seat], y: 5, energy: 100, job: null, work: 0, count: 0
      };
    }
    if (human) {
      const { p } = member;
      Object.assign(unit, { name: member.nick || p.nick || p.name, x: p.x, y: p.y, energy: p.energy,
        job: member.active ?? null });
    }
  }
}

export function startTeam(s, q, seat, players) {
  if (!s.ops) {
    s.unitSerial ??= 0;
    s.ops = { owner: seat, units: [], at: Math.floor(s.t), next: s.t + 15, turn: 0, handled: 0, missed: 0 };
    E.setBuddy(s, false);
  }
  q.started = true;
  syncTeam(s, players);
}

export function itemAllowed(post, item) {
  return !post || post === 'flex' || post === ({ sauce: 'grill', fries: 'fryer', liner: 'floor' }[item] || 'drinks');
}

export function mayWork(s, q, seat, cmd) {
  const post = s.ops?.units[seat]?.post;
  if (!post || post === 'flex') return true;
  if (['claim', 'queue', 'cook', 'pick', 'use'].includes(cmd.op)) {
    const job = q.jobs.find(j => j.id === cmd.job);
    return job && allows(post, job);
  }
  if (cmd.op === 'tables') return post === 'floor';
  if (cmd.op === 'work') return stationAllowed(post, cmd.station);
  if (['handoff', 'restock'].includes(cmd.op)) {
    return itemAllowed(post, cmd.item);
  }
  return true;
}

function changePost(s, q, players, unit, post) {
  const member = players[unit.seat];
  if (unit.human) {
    if (post !== 'flex' && post !== 'floor' &&
        (member.tray?.source || member.p.inv.bag || member.p.inv.trayDirty || member.p.inv.trayEmpty)) {
      return { ok: false, feedback: 'Wait for the tray or rubbish run to finish.' };
    }
    for (const job of q.jobs) {
      if (allows(post, job)) continue;
      if (job.queuedBy === unit.seat) {
        delete job.queuedBy;
        delete job.queuePos;
      }
      if (job.owner === unit.seat) {
        delete job.owner;
        // The portion stays on its original ticket for the next cook.
        if (job.prep?.start != null) {
          if (job.type === 'burger') job.prep.index = 0;
          job.prep.start = null;
          job.prep.failed = false;
          job.prep.note = '';
        }
      }
      if (member.active === job.id) member.active = null;
    }
  }
  if (unit.post !== post) {
    unit.post = post;
    unit.job = member?.active ?? null;
    unit.work = 0;
    unit.supply = null;
  }
  return { ok: true, feedback: unit.name + ' · ' + posts[post] };
}

function mood(s, gain) {
  s.satisfaction = Math.min(100, Math.max(0, s.satisfaction + gain));
}
function energy(unit, players, change) {
  unit.energy = Math.max(0, Math.min(100, unit.energy + change));
  if (unit.human) players[unit.seat].p.energy = unit.energy;
}

export function dispatchAction(s, q, players, seat, cmd) {
  const ops = s.ops;
  const fail = { ok: false, feedback: 'The floor has changed. Check the current crew.' };
  if (!ops || s.done || !onDuty(players[seat])) return fail;
  syncTeam(s, players);
  const issue = ops.incident;
  if (cmd.op === 'complain' || cmd.op === 'dismiss') {
    if (!issue || issue.seat !== seat || issue.id !== cmd.issue || issue.sent || issue.until <= s.t) return fail;
    if (cmd.op === 'dismiss') ops.incident = null;
    else Object.assign(issue, { sent: true, until: s.t + 30 });
    return { ok: true, feedback: cmd.op === 'dismiss' ? 'Back to work.' : 'Sent to the shift lead.' };
  }
  if (ops.owner !== seat || s.office?.owner !== seat) return fail;
  if (cmd.op === 'assign') {
    const unit = ops.units.find(u => u.key === cmd.unit);
    if (!unit || unit.seat === seat || !Object.hasOwn(posts, cmd.post)) return fail;
    return changePost(s, q, players, unit, cmd.post);
  }
  if (cmd.op !== 'resolveCase' || !issue?.sent || issue.id !== cmd.issue ||
      issue.until <= s.t || !['cover', 'listen'].includes(cmd.choice)) return fail;
  const lead = ops.units[seat], worker = ops.units[issue.seat];
  const cover = cmd.choice === 'cover';
  if (cover && lead.energy < 6) return { ok: false, feedback: 'You need 6 energy to take over.' };
  if (cover) energy(lead, players, -6);
  energy(worker, players, cover ? 8 : 5);
  if (cover) {
    mood(s, 4);
    const guest = s.people?.[issue.guest];
    if (guest) Object.assign(guest, { emoji: '😌', until: s.t + 5 });
  }
  ops.handled++;
  const tally = stats({ ...s, p: players[seat].p });
  tally.supported = (tally.supported || 0) + 1;
  if (worker.human) worker.reply = { until: s.t + 8, cover };
  ops.incident = null;
  return { ok: true, feedback: cover ? 'You stepped in. Guest calmed.' : 'You backed up ' + worker.name + '.' };
}

function service(s, players, at) {
  const ops = s.ops;
  const issue = ops.incident;
  if (issue && at >= issue.until) {
    if (issue.sent) {
      energy(ops.units[issue.seat], players, -7);
      mood(s, -5);
      ops.missed++;
      const tally = stats({ ...s, p: players[ops.owner].p });
      tally.unanswered = (tally.unanswered || 0) + 1;
    }
    ops.incident = null;
  }
  if (ops.incident || at < ops.next) return;
  const crew = ops.units.filter(u => u.seat !== ops.owner).sort((a, b) => +b.human - +a.human);
  const worker = crew[ops.turn % crew.length];
  energy(worker, players, -5);
  s.issueSerial = (s.issueSerial || 0) + 1;
  // Fictional floor incidents never attribute abusive behaviour to a real diner.
  const guest = (s.waiter || s.customers[ops.turn % Math.max(1, s.customers.length)])?.who;
  if (s.people?.[guest]) Object.assign(s.people[guest], { emoji: '😠', until: at + 8 });
  ops.incident = { id: s.issueSerial, guest, seat: worker.seat, kind: (ops.turn + Math.floor(at / 60)) % incidents.length,
    sent: !worker.human, until: at + (worker.human ? 20 : 30) };
  ops.turn++;
  ops.next = at + 59 + (ops.turn * 7 % 17);
}

function available(s, q, j, unit, players) {
  if (!j || j.closed || j.owner != null || j.queuedBy != null || j.id === q.active?.jobId ||
      !allows(unit.post, j) || players.some(p => p?.tray?.source === j.target)) return false;
  if (j.type === 'pack') return j.parts.every(p => p.state !== 'waiting');
  if (j.type === 'bin') return s.binLined && s.bin >= 80 && (s.stock.liner > 0 || s.supplies.reserve.liner > 0);
  if (j.type === 'table') return s.tables[j.target] && !seated(s,j.target) && !s.customers.some(c => c.table === j.target) &&
    (s.tables[j.target] !== 2 || s.binLined && s.bin <= 92);
  return true;
}

function ingredient(j) {
  if (j.type === 'bin') return 'liner';
  if (j.prep?.drawn) return null;
  if (j.type === 'cold') return j.variant % 2 ? 'lemon' : 'cola';
  if (j.type === 'burger' && j.sauce) return 'sauce';
  if (j.type === 'fries') return 'fries';
  return null;
}

// NPCs work against the same tickets, shelf quantities and customer order IDs.
// They yield immediately to people and never earn personal XP for the manager.
function complete(s, q, j, unit, now) {
  if (j.type === 'pack') {
    j.parts.forEach(part => part.state = 'packed');
    handoff(q, j, now);
    mood(s, 2);
  } else if (counters[j.type]) {
    const slot = meals(q).find(m => m.orderId === j.orderId)?.parts.find(part => part.job === j.id);
    if (slot?.state !== 'waiting') return;
    const item = ingredient(j);
    if (item) {
      const count = stockState(s, item).count;
      if (!count) return;
      (s.pantry ??= {})[item] = count - 1;
    }
    slot.state = 'ready';
  } else if (j.type === 'table') {
    if (s.tables[j.target] === 2) {
      s.bin += 8;
      s.returnedTrays++;
    }
    s.tables[j.target] = 0;
    if (s.wiped) delete s.wiped[j.target];
  } else if (j.type === 'bin') {
    s.bin = 0;
    s.stock.liner--;
  } else if (j.type === 'spill') dry(s,j.target);
  else if (j.type === 'shelf') s.inside = 0;
  else if (j.type === 'toilet') s.toilet = 0;
  else return;
  j.closed = true;
  j.closedAt = s.t;
  j.outcome = 'relief';
  if (j.quest) j.quest.done = true;
  unit.count++;
  unit.energy -= 4;
  q.finished = (q.finished || 0) + 1;
  s.score += j.type === 'pack' ? 80 : 35;
  sync(q, s);
}

function relief(s, q, u, players, now) {
  if (u.energy < 20 || u.rest) {
    u.rest = true;
    u.energy = Math.min(100, u.energy + 5);
    if (u.energy >= 70) u.rest = false;
    u.job = null;
    u.work = 0;
    return;
  }
  const canTake = job => available(s, q, job, u, players) &&
    !s.ops.units.some(other => other !== u && other.job === job.id);
  let job = q.jobs.find(j => j.id === u.job);
  if (!canTake(job)) {
    const candidates = q.jobs.filter(canTake);
    // Prefer the oldest complete ticket, then urgent cleaning and the oldest meal.
    const weight = j => j.type === 'pack' ? -1000 : j.overdue ? -500 : j.type === 'spill' ? -200 :
      counters[j.type] ? j.orderId - (q.nextOrder || 0) : j.type === 'bin' ? -10 : 10;
    job = candidates.sort((a, b) => weight(a) - weight(b) || a.id - b.id)[0];
    u.job = job?.id ?? null;
    u.work = 0;
    u.supply = null;
    if (!job) return;
  }
  const item = ingredient(job);
  const supply = item && !stockState(s, item).count ? item : null;
  if (supply !== u.supply) {
    u.work = 0;
    u.supply = supply;
  }
  const target = supply ? 'stock' : job.target;
  const step = route({ ...s, p: u }, E, target)[0];
  if (step) {
    if (obstruct(s,u,step[0],step[1],now)) return;
    [u.x, u.y] = step;
    return;
  }
  if (!E.adjacent({ ...s, p: u }, target)) return;
  u.duration = supply ? 10 : ({ burger: 17, fries: 14, cold: 10, hot: 10, pack: 8 }[job.type] || 12);
  // Staying on one post saves changeover time.
  if (u.post !== 'flex' && !supply) u.duration = Math.ceil(u.duration * .75);
  if (++u.work < u.duration) return;
  if (supply) {
    if (supply === 'liner') {
      const qty = Math.min(goods.liner.cap, s.supplies.reserve.liner);
      s.supplies.reserve.liner -= qty;
      s.stock.liner += qty;
    } else (s.pantry ??= {})[supply] = goods[supply].cap;
    (s.deliveries ??= {})[supply] = (s.deliveries[supply] || 0) + 1;
  } else {
    complete(s, q, job, u, now);
    u.job = null;
  }
  u.work = 0;
  u.supply = null;
}

export function runTeam(s, q, players, now = Date.now()) {
  if (!s.ops || s.done) return;
  syncTeam(s, players);
  // Advance once per simulated second, independent of client polling frequency.
  while (s.ops.at < Math.floor(s.t)) {
    const at = ++s.ops.at;
    service(s, players, at);
    for (const unit of s.ops.units) if (!unit.human) relief(s, q, unit, players, now - (Math.floor(s.t) - at) * 1000);
  }
}

export function soloTeam(s, q) {
  return [{ seen: 1, p: s.p, tray: s.tray, active: q.active?.jobId }];
}
