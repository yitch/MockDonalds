// SPDX-License-Identifier: AGPL-3.0-only
// Proficiency follows the employee. Snapshot the pace when a recipe is started.
function rank(p) {
  const xp = p.xp || 0,
    level = +(xp >= 3) + (xp >= 9) + (xp >= 18);
  return {
    xp,
    level,
    name: ['Recruit', 'Lance corporal', 'Corporal', 'Sergeant'][level],
    badge: '❯'.repeat(level),
    next: [3, 9, 18, null][level]
  };
}

function stats(s) {
  if (s.p.stats?.shift !== s.shiftNumber) s.p.stats = {
    shift: s.shiftNumber,
    at: s.shiftStart,
    jobs: 0,
    points: 0,
    misses: 0,
    late: 0,
    orders: 0,
    restocks: 0,
    assists: 0,
    left: 0,
    tidied: 0
  };
  return s.p.stats;
}

function memo(q, s) {
  return {
    ...stats(s),
    out: s.t,
    lobby: Object.fromEntries(Object.entries(s.lobbyStats || {}).map(([k, v]) => [k, v - (s.lobbyBase?.[k] || 0)])),
    rank: rank(s.p),
    score: s.score - (s.baseScore || 0),
    teamOrders: (q.served || 0) - (s.baseOrders || 0),
    mood: Math.round(s.satisfaction),
    cartons: s.mess?.shelf.cart.filter(Boolean).length || 0,
    dayEnd: s.t >= s.day
  };
}

export { memo, rank, stats };
