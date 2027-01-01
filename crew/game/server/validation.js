// SPDX-License-Identifier: AGPL-3.0-only
import { posts } from '../jobs/dispatch.js';
import { MANAGER_PLAYTEST } from '../version.js';
import { validPlan } from '../jobs/management.js';
import { E, Q } from '../engine.js';

const exact = (o, ...keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o, k));
const id = x => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x);
const num = n => Number.isSafeInteger(n) && n > 0 && n < 1e7;
const station = id => typeof id === 'string' && (
  /^wet-(?:[3-9]|1[0-5])-(?:[6-9]|1[01])$/.test(id) || E.fixtures.some(f => f.id === id)
);
const actions = ['act', 'collect', 'place', 'refill', 'washTool', 'wait', 'equip', 'resolve', 'rest', 'kitchen'];
const gear = ['blue', 'green', 'red', 'mop', 'liner'];
export function valid(b) {
  if (MANAGER_PLAYTEST && exact(b, 'op', 'nick', 'preview')) {
    return b.op === 'create' && b.preview === true && Q.nameOK(b.nick);
  }
  if (exact(b, 'op', 'nick')) return b.op === 'create' && Q.nameOK(b.nick);
  if (exact(b, 'op', 'invite', 'nick')) return b.op === 'join' && id(b.invite) && Q.nameOK(b.nick);
  if (exact(b, 'op')) return b.op === 'create';
  if (exact(b, 'op', 'invite')) return b.op === 'join' && id(b.invite);
  if (!id(b?.room)) return false;
  if (b.op === 'order' || b.op === 'status' || b.op === 'visit') {
    if (!id(b.door) || !id(b.customer)) return false;
    const base = ['op', 'room', 'door', 'customer'];
    if (b.op === 'visit') return exact(b, ...base, 'action') &&
      ['look','left','right','up','down','sit','wave','spill','crumbs'].includes(b.action);
    if (b.op === 'status') return exact(b, ...base);
    if (!Number.isInteger(b.variant) || b.variant < 0 || b.variant >= 36) return false;
    // Existing clients omit the table for counter pickup.
    return exact(b, ...base, 'variant') || (exact(b, ...base, 'variant', 'table') &&
      Number.isInteger(b.table) && b.table >= 1 && b.table <= 4);
  }
  if (b.op === 'poll') return exact(b, 'op', 'room');
  if (!num(b.seq)) return false;
  const fields = (...keys) => exact(b, 'op', 'room', 'seq', ...keys);
  switch (b.op) {
    case 'assign':
      return fields('unit', 'post') && num(b.unit) && typeof b.post === 'string' && Object.hasOwn(posts, b.post);
    case 'complain':
    case 'dismiss':
      return fields('issue') && num(b.issue);
    case 'resolveCase':
      return fields('issue', 'choice') && num(b.issue) && ['cover', 'listen'].includes(b.choice);
    case 'practice':
      return MANAGER_PLAYTEST && fields();
    case 'manage':
    case 'staff':
      return fields();
    case 'dispatch':
      return fields('plan', 'breaks', 'cases') && num(b.plan) && validPlan(b);
    case 'rename':
      return fields('nick') && Q.nameOK(b.nick);
    case 'say':
      return fields('code') && Number.isInteger(b.code) && b.code >= 0 && b.code < Q.signals.length;
    case 'step':
      return fields('x', 'y') && Number.isInteger(b.x) && Number.isInteger(b.y) && Math.abs(b.x) + Math.abs(b.y) === 1;
    case 'handoff':
    case 'tidy':
    case 'restock':
      return fields('item', 'round', 'moves') && typeof b.item === 'string' && Object.hasOwn(Q.goods, b.item) && Number.isSafeInteger(b.round) && b.round >= 0 && Array.isArray(b.moves) && b.moves.length >= 1 && b.moves.length <= 5 && b.moves.every(v => Number.isInteger(v) && v >= 0 && v <= 5);
    case 'pick':
      return fields('job', 'field', 'choice') && num(b.job) && ['size', 'drink', 'ice'].includes(b.field) && Number.isInteger(b.choice) && b.choice >= 0 && b.choice < (b.field === 'size' ? 3 : 2);
    case 'cook':
      return fields('job', 'choice') && num(b.job) && Number.isInteger(b.choice) && b.choice >= 0 && b.choice < 7;
    case 'tables':
      return fields();
    case 'queue':
    case 'unqueue':
    case 'claim':
      return fields('job') && num(b.job);
    case 'work':
      return fields('station') && station(b.station);
    case 'pickup':
      return fields('rack', 'item') && ['stock', 'cart'].includes(b.rack) && gear.includes(b.item);
    case 'use':
      return fields('job', 'kind', 'station', 'item') && num(b.job) && (b.station === '' || station(b.station)) &&
        actions.includes(b.kind) && typeof b.item === 'string' && /^[a-zA-Z]{0,30}$/.test(b.item);
    case 'equip':
      return fields('hand') && (b.hand === 0 || b.hand === 1);
    case 'drop':
      return fields('rack', 'item') && ['stock', 'cart'].includes(b.rack) && gear.includes(b.item);
    case 'clean':
      return fields('item') && gear.includes(b.item);
    case 'refill':
      return fields('item') && ['sanitiser', 'floorSolution', 'soap', 'detergent', 'liner'].includes(b.item);
    case 'doors':
    case 'punch':
    case 'resume':
    case 'invite':
    case 'next':
    case 'leave':
    case 'rest':
      return fields();
    default:
      return false;
  }
}
export async function parse(request) {
  const length = request.headers.get('content-length');
  if (!request.body || length !== null && (!/^\d+$/.test(length) || Number(length) > 512)) return null;
  const r = request.body.getReader(),
    data = new Uint8Array(512);
  let n = 0;
  try {
    while (true) {
      const {
        done,
        value
      } = await r.read();
      if (done) break;
      if (n + value.length > 512) {
        await r.cancel();
        return null;
      }
      data.set(value, n);
      n += value.length;
    }
    return JSON.parse(new TextDecoder('utf-8', {
      fatal: true
    }).decode(data.subarray(0, n)));
  } catch {
    return null;
  } finally {
    r.releaseLock();
  }
}
