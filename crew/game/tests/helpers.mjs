// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { database } from './database.mjs';
import { api } from '../api.js';
import { Q, E } from '../engine.js';
import { tick, snapshot, act } from '../room.js';
const {
  sql,
  db
} = database();
let now = 10000000;
async function send(body, token = '', headers = {}, status = 200) {
  const req = new Request('https://unit.test/crew', {
    method: 'POST',
    headers: {
      'x-crew-session': token,
      'x-crew': '1',
      origin: 'https://unit.test',
      'content-type': 'application/json',
      ...headers
    },
    body: JSON.stringify(body)
  });
  const resp = await api(req, db, now);
  const data = await resp.json();
  assert.equal(resp.status, status, body.op + ' ' + JSON.stringify(data).slice(0, 100));
  return data;
}
function execute(room, i, cmd) {
  now += 300;
  tick(room, now);
  room.players[i].seen = now;
  const r = act(room, i, cmd, now);
  assert(r.ok, JSON.stringify(cmd) + ' ' + r.feedback);
}
function doStep(room, i) {
  const {
      s,
      q
    } = snapshot(room, i, now),
    o = Q.objective(q, s);
  if (!o) return false;
  if (o.kind === 'wait') return true;
  const path = Q.route(s, E, o.station);
  if (path.length && o.kind !== 'wait') {
    execute(room, i, {
      op: 'step',
      x: path[0][0] - s.p.x,
      y: path[0][1] - s.p.y
    });
  } else execute(room, i, {
    op: 'use',
    job: q.active.jobId,
    kind: o.kind,
    item: o.item || '',
    station: o.station || ''
  });
  return true;
}
function travel(room, i, station) {
  const {
    s
  } = snapshot(room, i, now);
  for (const [x, y] of Q.route(s, E, station)) {
    const p = room.players[i].p;
    execute(room, i, {
      op: 'step',
      x: x - p.x,
      y: y - p.y
    });
  }
}
function refillCmd(s, item) {
  const {
    round,
    col,
    depth,
    ends
  } = Q.layout(s, item);
  const moves = Q.goods[item].pipe ? [ends[col]] : depth === 2 ? [col, col, 5, 4, 3] : [col, 5, 3];
  return {
    op: 'restock',
    round,
    item,
    moves
  };
}
export { sql, db, now, send, execute, travel, refillCmd, doStep };
export function setClock(t) {
  now = t;
}
