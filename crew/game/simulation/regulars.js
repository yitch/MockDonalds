// SPDX-License-Identifier: AGPL-3.0-only
import { seated } from './dining.js';
import { emit } from './world.js';

// Inspired by Park et al., Generative Agents (2023), arXiv:2304.03442.
// A single simulation clock owns observations, retrieval, reflection and plans.
// Only fictional characters and game events go into memory.
const regulars = [{
  name: 'Mei',
  trait: 'Likes a quiet corner',
  seat: 't3',
  wait: 14,
  stay: 32,
  skin: '#db9d70',
  shirt: '#278782',
  hair: '#372b33'
}, {
  name: 'Ravi',
  trait: 'On a short lunch break',
  seat: 't2',
  wait: 7,
  stay: 20,
  skin: '#995132',
  shirt: '#5b68b4',
  hair: '#251e26'
}, {
  name: 'Aisyah',
  trait: 'Always makes time for friends',
  seat: 't4',
  wait: 22,
  stay: 40,
  skin: '#b6754a',
  shirt: '#be4d70',
  hair: '#623046'
}, {
  name: 'Ben',
  trait: 'Keeps an eye on cleanliness',
  seat: 't1',
  wait: 12,
  stay: 28,
  skin: '#e7af81',
  shirt: '#3977a2',
  hair: '#70442f'
}];

function population(s) {
  if (s.people) return s.people;
  s.people = regulars.map((r, i) => ({
    visits: 0,
    memory: [],
    plan: 'Try Table ' + r.seat[1],
    belief: ['I like to sit away from the counter.', 'I need to get back to work soon.', 'I’ll tell Ben if I find a good spot.', 'I’d rather wait than sit by a spill.'][i],
    emoji: '💭',
    next: i * 18
  }));
  // Older rooms can have seated diners from before named regulars.
  for (const [i, g] of s.customers.entries()) {
    g.who = i;
    g.name = regulars[i].name;
    g.satAt = s.t;
    Object.assign(s.people[i], {
      visits: 1,
      plan: 'Eating at Table ' + g.table[1],
      next: null
    });
  }
  s.lobbyStats = {
    waves: 0,
    shared: 0,
    away: 0,
    returned: 0
  };
  return s.people;
}

function recall(a, now, topics = []) {
  return a.memory.map((e, i) => ({
    e,
    i,
    score: 3 / (1 + Math.max(0, now - e.at) / 40) + e.weight + (topics.includes(e.kind) ? 4 : 0)
  })).sort((x, y) => y.score - x.score || y.i - x.i).map(t => t.e);
}

function remember(a, at, kind, text, weight = 2, table = null) {
  a.memory.push({
    at,
    kind,
    text,
    weight,
    table
  });
  if (a.memory.length > 12) a.memory.shift();
}

function reflect(a, at) {
  const recent = recall(a, at, ['spill', 'clean', 'wait', 'wave', 'tip', 'welcome', 'full', 'easy']).slice(0, 5);
  let trust = 0,
    avoid = null,
    like = null;
  for (const e of recent) {
    if (e.kind === 'spill' || e.kind === 'tip') {
      avoid ??= e.table;
      trust--;
    }
    if (e.kind === 'wait' || e.kind === 'full') trust--;
    if (e.kind === 'clean' || e.kind === 'easy' || e.kind === 'welcome') {
      like ??= e.table;
      trust++;
    }
    if (e.kind === 'wave') trust++;
  }
  a.trust = Math.max(-3, Math.min(3, trust));
  // A later firsthand cleanup or a fresh report can overturn an old warning.
  const last = a.memory.slice().reverse().find(e => e.table === avoid && ['spill', 'tip', 'clean', 'welcome'].includes(e.kind));
  if (last && ['clean', 'welcome'].includes(last.kind)) avoid = null;
  a.avoid = avoid;
  a.like = like === avoid ? null : like;
  const source = recent.find(e => e.table === like && ['clean', 'easy', 'welcome'].includes(e.kind));
  if (avoid) a.belief = 'I’ll keep away from Table ' + avoid[1] + ' if I can.';else if (like && trust > 0) a.belief = source?.kind === 'welcome' ? 'I heard good things about Table ' + like[1] + '. I’ll look there first.' : 'Table ' + like[1] + ' worked out well. I’ll look there first.';else if (trust < 0) a.belief = 'Seats fill up here. I’ll give it less time.';else if (trust > 0) a.belief = 'They noticed me. I can wait a little longer.';
}

function sayBack(a, at, emoji) {
  a.emoji = emoji;
  a.until = at + 6;
}

function greet(s) {
  if (s.done) return;
  const people = population(s);
  for (const g of [...s.customers, ...(s.waiter ? [s.waiter] : [])]) {
    if (g.waved) continue;
    const a = people[g.who];
    g.waved = true;
    s.lobbyStats.waves++;
    if (g === s.waiter) {
      g.until += 6;
      a.plan = 'Waiting for a seat · ' + Math.ceil(g.until - s.t) + 's';
    } else g.satisfaction = Math.min(100, g.satisfaction + 10);
    remember(a, s.t, 'wave', g === s.waiter ? 'The crew waved. I can wait six more seconds.' : 'The crew waved while I was eating.', 4, g.table);
    reflect(a, s.t);
    sayBack(a, s.t, '👋');
  }
}

function freeSeats(s) {
  return Object.keys(s.tables).filter(id => s.tables[id] === 0 && !reservedArea(s, id) && !s.customers.some(g => g.table === id));
}

function reservedArea(s, id) {
  return seated(s,id) || (s.claims ? s.claims.includes(id) : s.claimedTarget === id) || s.savedTargets?.includes(id) || s.tray?.source === id || s.otherTrays?.includes(id);
}

function chooseSeat(s, i) {
  const a = s.people[i],
    r = regulars[i],
    options = freeSeats(s);
  function utility(id) {
    let score = (r.seat === id ? 3 : 0) + (a.like === id ? 5 : 0) - (a.avoid === id ? 9 : 0);
    if (a.strategy === id) score += 7;
    if (s.spill && ['t1', 't2'].includes(id)) score -= i === 3 ? 8 : 2;
    if ((s.bin >= 94 || !s.binLined) && id === 't2') score -= 4;
    return score;
  }
  return options.sort((x, y) => utility(y) - utility(x))[0];
}

function tellFriend(s, i, at, table, bad) {
  const j = (i + 1) % regulars.length,
    friend = s.people[j],
    name = regulars[i].name;
  const note = bad ? 'watch out for the spill by Table ' + table[1] : 'try Table ' + table[1];
  remember(friend, at, bad ? 'tip' : 'welcome', name + ' told me to ' + note + '.', 4, table);
  remember(s.people[i], at, 'shared', 'I told ' + regulars[j].name + ' to ' + note + '.', 2, table);
  reflect(friend, at);
  s.lobbyStats.shared++;
  if (friend.next != null) {
    friend.next = Math.min(friend.next, at + 12);
    friend.plan = friend.visits ? returnPlan(friend.next) : bad ? 'Look for another table' : 'Try Table ' + table[1];
    friend.strategy = null;
    friend.insight = null;
    friend.decided = false;
  }
  sayBack(friend, at, '💬');
}

function returnPlan(at) {
  return 'Back around ' + Math.floor(at / 60) + ':' + String(at % 60).padStart(2, '0');
}

function finishVisit(s, g, at) {
  const a = s.people[g.who];
  reflect(a, at);
  a.next = at + Math.max(22, 54 - 7 * (a.trust || 0));
  a.plan = returnPlan(a.next);
  a.insight = null;
  a.strategy = null;
  a.decided = false;
}

function sit(s, g, table, at) {
  const i = g.who,
    a = s.people[i],
    r = regulars[i];
  g.table = table;
  g.satAt = at;
  g.satisfaction = Math.min(100, s.satisfaction + (g.waved ? 10 : 0));
  g.leave = at + r.stay + (a.strategy === 'linger' ? 8 : 0);
  s.customers.push(g);
  s.waiter = null;
  a.plan = 'Eating at Table ' + table[1];
  remember(a, at, 'seat', (g.waved ? 'A seat opened up at ' : 'I chose ') + 'Table ' + table[1] + '.', 1, table);
  sayBack(a, at, g.waved ? '🙌' : a.visits > 1 ? '👋' : '🍔');
  emit(s, 'npc_arrival', {
    actor_kind: 'npc',
    customer: g.id,
    table
  });
}

function lobbyTick(s, at) {
  const people = population(s);
  for (const g of s.customers) {
    const a = people[g.who],
      table = g.table;
    const nearSpill = !!s.spill && ['t1', 't2'].includes(table);
    const target = s.satisfaction + (g.waved ? 12 : 0) - (nearSpill ? g.who === 3 ? 38 : 22 : 0);
    g.satisfaction = Math.min(100, Math.max(0, g.satisfaction + (target - g.satisfaction) / 12));
    if (nearSpill && !g.sawSpill) {
      g.sawSpill = true;
      remember(a, at, 'spill', 'There was a spill by Table ' + table[1] + '.', 4, table);
      a.insight = null;
      reflect(a, at);
      a.plan = 'Watching the spill · Table ' + table[1];
      sayBack(a, at, '💦');
      if (!g.warned) {
        g.warned = true;
        tellFriend(s, g.who, at, table, true);
      }
      g.leave = Math.min(g.leave, at + (g.who === 3 ? 6 : 12));
    } else if (!nearSpill && g.sawSpill) {
      g.sawSpill = false;
      g.cleaned = true;
      remember(a, at, 'clean', 'They mopped by Table ' + table[1] + ' while I was here.', 5, table);
      reflect(a, at);
      a.plan = 'Staying longer · Table ' + table[1];
      g.leave += 8;
      g.satisfaction = Math.min(100, g.satisfaction + 15);
      sayBack(a, at, '✨');
    }
    if (at < g.leave) continue;
    const tidy = (g.waved || g.cleaned || g.who === 3 || a.strategy === 'tidy') && s.binLined && s.bin <= 92 && !s.binBusy;
    s.tables[table] = tidy ? 1 : 2;
    if (tidy) {
      s.bin += 8;
      s.returnedTrays++;
      s.lobbyStats.returned++;
      remember(a, at, 'tray', 'I cleared my own tray.', 2, table);
    }
    if (!g.sawSpill) {
      remember(a, at, 'easy', 'I finished lunch at Table ' + table[1] + '.', 2, table);
      if (g.waved || g.cleaned || g.who === 2 || g.satisfaction >= 78) tellFriend(s, g.who, at, table, false);
    }
    if (g.id % 3 === 0) s.spill = 1;
    if (g.id % 4 === 0) s.toilet = 1;
    finishVisit(s, g, at);
    emit(s, 'npc_departure', {
      actor_kind: 'npc',
      customer: g.id,
      table,
      tidy
    });
  }
  s.customers = s.customers.filter(g => g.leave > at);
  if (!s.waiter && at >= s.nextArrival) {
    const i = people.map((a, i) => ({
      a,
      i
    })).filter(({
      a
    }) => a.next != null && a.next <= at).sort((x, y) => x.a.next - y.a.next)[0]?.i;
    if (i !== undefined) {
      const a = people[i],
        r = regulars[i];
      a.visits++;
      a.next = null;
      reflect(a, at);
      const patience = r.wait + 3 * (a.trust || 0) + (a.strategy === 'linger' ? 8 : a.strategy === 'quick' ? -6 : 0);
      s.waiter = {
        who: i,
        id: ++s.arrival,
        name: r.name,
        until: at + Math.max(4, patience)
      };
      s.nextArrival = at + 13;
      if (!freeSeats(s).length) {
        remember(a, at, 'wait', 'No clean table was free.', 2);
        sayBack(a, at, '⏳');
      }
    }
  }
  if (s.waiter) {
    const g = s.waiter,
      a = people[g.who],
      table = chooseSeat(s, g.who);
    if (table) sit(s, g, table, at);else if (at >= g.until) {
      remember(a, at, 'full', 'I gave up waiting for a table.', 4);
      s.lobbyStats.away++;
      s.waiter = null;
      finishVisit(s, g, at);
      sayBack(a, at, '🥡');
    } else a.plan = 'Waiting for a seat · ' + Math.ceil(g.until - at) + 's';
  }
}
// A relief worker fills one vacant place. Real staff always take priority.

export { greet, lobbyTick, population, recall, regulars, remember, reservedArea };
