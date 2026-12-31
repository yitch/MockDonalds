// SPDX-License-Identifier: AGPL-3.0-only
// A kitchen handoff frees the pack station. Table orders stay in transit until
// arrival even if the last crew member clocks out or the shift ends.
export function handoff(q, ticket, now) {
  q.served = (q.served || 0) + 1;
  if (!ticket.table) return;
  (q.runs ??= []).push({
    orderId: ticket.orderId, table: ticket.table, departure: now,
    arrival: now + (ticket.table <= 2 ? 8000 : 11000)
  });
}
