// SPDX-License-Identifier: AGPL-3.0-only
export async function quota(db, slot, limit, now, span) {
  const until = (Math.floor(now / span) + 1) * span;
  const row = await db.prepare('INSERT INTO quotas(slot,count,until) VALUES(?,1,?) ON CONFLICT(slot) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END, until=excluded.until WHERE count<? OR until<=? RETURNING count').bind(slot, until, now, limit, now).first();
  return !!row;
}

// Worker-local bursts protect parsing costs. Admission and orders also have durable limits.
export function createLimiter(capacity = 2048) {
  const limits = new Map();
  return (key, now, max = 100) => {
    const entry = limits.get(key);
    if (entry && now - entry.start < 5000) return ++entry.count <= max;
    if (!entry && limits.size >= capacity) limits.delete(limits.keys().next().value);
    limits.delete(key);
    limits.set(key, {
      start: now,
      count: 1
    });
    return true;
  };
}
export const burst = createLimiter();
