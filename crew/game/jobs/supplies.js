// SPDX-License-Identifier: AGPL-3.0-only
import { E } from '../simulation/index.js';
import { activeJob, record } from './jobs.js';
import { stats } from './progression.js';

// Front stock is shared. One short puzzle supplies several orders.
const goods = {
  cola: {
    name: 'Cola',
    cap: 6,
    start: 2,
    pipe: true
  },
  lemon: {
    name: 'Lemon soda',
    cap: 6,
    start: 0,
    pipe: true
  },
  fries: {
    name: 'Fries',
    cap: 7,
    start: 1
  },
  sauce: {
    name: 'House sauce',
    cap: 8,
    start: 2
  },
  liner: {
    name: 'Bin liners',
    cap: 5
  }
};

function stockState(s, item) {
  const g = goods[item];
  const count = item === 'liner' ? s.stock.liner : s.pantry?.[item] ?? g.start;
  const round = s.deliveries?.[item] || 0;
  return {
    count,
    round,
    low: count <= 1 && (item !== 'liner' || s.supplies.reserve.liner > 0)
  };
}

function supplyFor(j) {
  if (!j?.prep || j.closed || j.prep.drawn) return null;
  if (j.type === 'cold') return j.variant % 2 ? 'lemon' : 'cola';
  if (j.type === 'burger' && j.sauce) return 'sauce';
  return j.type === 'fries' ? 'fries' : null;
}

function needsStock(j, step) {
  const item = supplyFor(j);
  return item && step?.label === {
    fries: 'Load basket',
    sauce: 'House sauce',
    lemon: 'Start pouring',
    cola: 'Start pouring'
  }[item] ? item : null;
}
// Stable per delivery, including after reconnect. Every path crosses another line.

// Stable per delivery, including after reconnect. Every path crosses another line.
function layout(s, item) {
  const round = stockState(s, item).round;
  const n = (s.seed || 0) + Object.keys(goods).indexOf(item) * 7 + round * 5;
  const col = n % 3,
    ends = [[1, 2, 0], [2, 0, 1], [2, 1, 0]][Math.floor(n / 3) % 3];
  return {
    col,
    ends,
    depth: 1 + n % 2,
    round
  };
}
// Moves 0..2 lift the exposed carton, 3..4 return a cart slot, 5 takes stock.
// Local animation and authoritative replay use the same transition rules.

// Moves 0..2 lift the exposed carton, 3..4 return a cart slot, 5 takes stock.
// Local animation and authoritative replay use the same transition rules.
function shelfMove(plan, state, move) {
  const {
      col,
      depth
    } = plan,
    {
      cart,
      heights
    } = state;
  if (!Number.isInteger(move) || move < 0 || move > 5 || state.done) return false;
  if (move < 3) {
    if (state.taken || !heights[move] || !cart.includes(null)) return false;
    cart[cart.indexOf(null)] = {
      lane: move,
      row: heights[move]--
    };
  } else if (move < 5) {
    const box = cart[move - 3];
    if (!box || heights[box.lane] + 1 !== box.row) return false;
    heights[box.lane]++;
    cart[move - 3] = null;
  } else {
    if (state.taken || heights[col] !== 0 || depth < 1) return false;
    state.taken = true;
  }
  state.done = state.taken && cart.every(box => box === null);
  return true;
}

function shelfState(plan) {
  const heights = [2, 2, 2];
  heights[plan.col] = plan.depth;
  return {
    heights,
    cart: [null, null],
    taken: false,
    done: false
  };
}

function tidy(q, s, item, round, moves, seat = 0) {
  const m = s.mess;
  if (!m || s.done || item !== m.item || round !== m.plan.round || !Array.isArray(moves) || moves.length > 2) return false;
  const j = activeJob(q);
  if (!E.adjacent(s, 'stock') && (!j || !supplyFor(j) || !E.adjacent(s, j.target))) return false;
  const shelf = structuredClone(m.shelf);
  if (!moves.every(move => shelfMove(m.plan, shelf, move)) || !shelf.done) return false;
  stats(s).tidied++;
  if (m.owner !== seat) {
    stats(s).assists++;
    s.p.xp = (s.p.xp || 0) + 1;
    s.thanks = {
      by: s.p.nick || s.p.name,
      to: m.owner,
      at: s.t,
      item
    };
  }
  delete s.mess;
  return true;
}

function restock(q, s, item, round, moves, leave = false, seat = 0) {
  if (s.done || !Object.hasOwn(goods, item) || !Array.isArray(moves) || moves.length > 5) return false;
  const g = goods[item],
    st = stockState(s, item),
    j = activeJob(q);
  if (!st.low || round !== st.round) return false;
  const rack = E.adjacent(s, 'stock');
  if (!rack && (!j || supplyFor(j) !== item || !E.adjacent(s, j.target))) return false;
  const plan = layout(s, item);
  let leftover;
  if (g.pipe) {
    if (leave || moves.length !== 1 || moves[0] !== plan.ends[plan.col]) return false;
  } else {
    if (s.mess) return false;
    const state = shelfState(plan);
    for (const m of moves) if (!shelfMove(plan, state, m)) return false;
    if (leave) {
      if (!state.taken || state.done) return false;
      leftover = state;
    } else if (!state.done) return false;
  }
  if (item === 'liner') {
    if (!E.refill(s, item, true)) return false;
  } else (s.pantry ??= {})[item] = g.cap;
  (s.deliveries ??= {})[item] = round + 1;
  q.started = true;
  stats(s).restocks++;
  if (leftover) {
    stats(s).left++;
    s.mess = {
      item,
      plan,
      shelf: leftover,
      owner: seat,
      name: s.p.nick || s.p.name
    };
  }
  record(s, 'restock', {
    item,
    round,
    quantity: stockState(s, item).count - st.count
  });
  return true;
}

export { goods, layout, needsStock, restock, shelfMove, shelfState, stockState, supplyFor, tidy };
