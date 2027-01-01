// SPDX-License-Identifier: AGPL-3.0-only
const bytes = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256', bytes.encode(value)));
export { random, digest };
// Upgrade pre-0.0.32 rooms in memory on read and persist on the next successful write.
export async function loadRoom(row) {
  const room = JSON.parse(row.state);
  if (room.door) {
    room.doorHash = await digest(room.door);
    room.doorId = 'legacy';
  }
  delete room.door;
  return room;
}
export async function toggleDoor(room) {
  const secret = room.doorHash ? null : random(16);
  delete room.visits;
  delete room.s.visitors;
  room.doorHash = secret ? await digest(secret) : null;
  room.doorId = secret ? random(8) : null;
  return {
    ok: true,
    door: secret
  };
}
