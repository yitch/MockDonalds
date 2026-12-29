// SPDX-License-Identifier: AGPL-3.0-only
import { soloTeam, startTeam } from './dispatch.js';
import { E } from '../simulation/index.js';
import { MANAGER_PLAYTEST } from '../version.js';
import { rank, stats } from './progression.js';
import { menu } from './orders.js';
import { goods, stockState } from './supplies.js';

export const products = ['fries', 'cola', 'lemon'];
export const caseSize = 2;
export const truckLimit = 6;
export const jobsPerPlan = 3;
export const periods = ['Early', 'Rush', 'Late'];
export const events = [
  { name: 'Match day', clue: 'Fans arrive early. Expect 2 extra fries.', bump: 0, demand: [7, 6, 5] },
  { name: 'Heatwave', clue: 'The lunch queue wants 2 extra colas.', bump: 1, demand: [5, 7, 6] },
  { name: 'Night market', clue: 'The late crowd wants 2 extra lemon sodas.', bump: 2, demand: [6, 5, 7] }
];

export function eligible(player, preview = false) {
  return rank(player).level === 3 || (MANAGER_PLAYTEST && preview === true);
}

export function isPreviewHost(room, seat) {
  return MANAGER_PLAYTEST && room.preview === true && seat === 0;
}

const triple = (v, max) => Array.isArray(v) && v.length === 3 &&
  v.every(n => Number.isInteger(n) && n >= 0 && n <= max);
const sum = values => values.reduce((a, b) => a + b, 0);

export function validPlan({ breaks, cases }) {
  return triple(breaks, 2) && triple(cases, truckLimit) && sum(cases) <= truckLimit;
}

export function coverage(rates, breaks) {
  return periods.map((_, slot) => sum(rates.map((rate, i) => breaks[i] === slot ? 0 : rate)));
}

function ordered(q, item) {
  const count = q.jobs.filter(job => !job.closed && !job.prep?.drawn &&
    (item === 'fries' ? job.type === 'fries' :
      job.type === 'cold' && job.variant % 2 === (item === 'lemon' ? 1 : 0))).length;
  // Add the next three waiting customers. Their choices can outrank past sales.
  const waiting = (q.waiting || []).slice(0, 3).filter(({ variant }) => {
    const { drink } = menu(variant);
    return item === 'fries' || (drink % 3 !== 2 && drink % 2 === (item === 'lemon' ? 1 : 0));
  });
  return count + waiting.length;
}

// Freeze the brief when the manager takes the desk. Later polls and staff
// actions cannot rewrite the puzzle. The truck still respects live shelf space.
function brief(s, q, id, practiceUntil = 0) {
  const n = id - 1;
  const event = n % events.length;
  const rates = n % 2 ? [2, 4, 3] : [4, 2, 3];
  const items = products.map((item, i) => {
    const base = [4, 3, 2][i] + ((n + i) % 2);
    const history = [base - 1, base + 1, base];
    if ((n + i) % 2) history.reverse();
    const onHand = practiceUntil ? (n + i) % 3 : stockState(s, item).count;
    return { history, booked: ordered(q, item), onHand };
  });
  return {
    id, shift: s.shiftNumber, event, items, practiceUntil,
    rates: rates.slice(n % 3).concat(rates.slice(0, n % 3))
  };
}

export function jobsLeft(s, q) {
  const desk = s.office;
  if (!desk?.report || desk.shift !== s.shiftNumber) return 0;
  return Math.max(0, desk.report.nextAt - (q.finished || 0));
}

export function releaseDesk(s, seat) {
  if (s.office?.owner !== seat) return;
  if (s.office.prior) s.office = s.office.prior;
  s.office.owner = null;
  delete s.ops;
  E.setBuddy(s, true);
}

function evaluate(desk, plan) {
  const event = events[desk.event];
  const capacity = coverage(desk.rates, plan.breaks);
  const covered = capacity.filter((value, i) => value >= event.demand[i]).length;
  const stock = desk.items.map(({ history, booked, onHand }, i) => {
    const expected = Math.round(sum(history) / history.length) + (event.bump === i ? 2 : 0);
    const need = Math.max(expected, booked);
    const units = plan.cases[i] * caseSize;
    const balance = onHand + units - need;
    // Existing surplus and unavoidable half-cases are free. Buying extra costs points.
    const excess = Math.max(0, plan.cases[i] - Math.max(0, Math.ceil((need - onHand) / caseSize)));
    return { need, balance, units, excess };
  });
  const penalty = sum(stock.map(line => Math.max(0, -line.balance) * 6 + line.excess * 4));
  const score = covered * 15 + Math.max(0, 55 - penalty);
  return { capacity, covered, stock, score, breaks: [...plan.breaks], cases: [...plan.cases] };
}

// Called on the authoritative room state in co-op and on local state in solo.
// Dispatch is atomic. Replaying, changing seats or rejoining cannot double pay.
export function manage({ s, q, player, crew, seat, preview, players }, cmd) {
  const fail = feedback => ({ ok: false, feedback });
  if (s.done || !eligible(player, preview)) return fail('The office is unavailable.');
  let desk = s.office;
  if (cmd.op === 'manage') {
    if (desk?.owner != null && desk.owner !== seat) return fail('A teammate has the keys.');
    if (!desk || desk.shift !== s.shiftNumber || (desk.report && !jobsLeft(s, q))) {
      s.officeSerial = (s.officeSerial || 0) + 1;
      desk = s.office = brief(s, q, s.officeSerial);
    }
    desk.owner = seat;
    startTeam(s, q, seat, players || soloTeam(s, q));
    return { ok: true, feedback: 'You have the office keys.' };
  }
  if (desk?.owner !== seat || desk.shift !== s.shiftNumber) return fail('Take the keys first.');
  if (cmd.op === 'staff') {
    releaseDesk(s, seat);
    return { ok: true, feedback: 'Keys returned. You’re back on crew.' };
  }
  if (cmd.op === 'practice') {
    if (!MANAGER_PLAYTEST || !preview || !desk.report || !jobsLeft(s, q)) return fail('Practice is unavailable.');
    s.office = { ...brief(s, q, ++s.officeSerial, desk.report.nextAt), owner: seat, prior: desk.prior || desk };
    return { ok: true, feedback: 'Practice only. No live stock or energy changes.' };
  }
  if (cmd.op !== 'dispatch' || cmd.plan !== desk.id || desk.report || !validPlan(cmd)) {
    return fail('Check the rota and truck load.');
  }
  const report = evaluate(desk, cmd);
  if (desk.practiceUntil) {
    if (!MANAGER_PLAYTEST || !preview) return fail('Practice has ended.');
    report.nextAt = desk.practiceUntil;
    desk.report = report;
    return { ok: true, feedback: 'Practice complete.' };
  }
  report.nextAt = (q.finished || 0) + jobsPerPlan;
  report.energy = report.covered * 3;
  for (const bot of s.ops?.units || []) {
    if (!bot.human) bot.energy = Math.min(100, bot.energy + report.energy);
  }
  for (const member of crew) member.energy = Math.min(100, member.energy + report.energy);
  for (const [i, item] of products.entries()) {
    const count = stockState(s, item).count;
    const line = report.stock[i];
    line.received = Math.min(line.units, Math.max(0, goods[item].cap - count));
    if (line.received) {
      (s.pantry ??= {})[item] = count + line.received;
      // Invalidate a stale stockroom puzzle if a delivery changed this shelf.
      (s.deliveries ??= {})[item] = (s.deliveries[item] || 0) + 1;
    }
  }
  desk.report = report;
  const record = stats({ ...s, p: player });
  record.plans = (record.plans || 0) + 1;
  record.lastPlan = report.score;
  record.covered = report.covered;
  record.short = sum(report.stock.map(line => Math.max(0, -line.balance)));
  record.extra = sum(report.stock.map(line => line.excess));
  return { ok: true, feedback: 'Truck received · ' + report.score + '/100 for the plan.' };
}
