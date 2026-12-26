// SPDX-License-Identifier: AGPL-3.0-only
import { Q } from '../engine.js';
import { $ } from './dom.js';
import { runtime } from './state.js';
import { stepAllowed } from './movement.js';
import { lobby, toast, disconnected } from './crew-lobby.js';
import { request, applyState } from './crew-session.js';

export { start } from './crew-session.js';

// Serialize staff actions. Each command is checked against the last accepted
// server snapshot after earlier input has settled.
function enqueue(cmd, expectedStep) {
  const current = runtime.session;
  if (!current || runtime.pending >= 8 || cmd.op === 'poll' && runtime.pending) return Promise.resolve(false);
  runtime.pending++;
  const task = runtime.queue.then(async () => {
    if (current !== runtime.session) return false;
    // An earlier pick can change the active step while a tap waits in the queue.
    if (cmd.op === 'cook' && Q.activeJob(runtime.quests)?.prep?.index !== expectedStep) return false;
    if (cmd.op === 'step' && !stepAllowed(cmd.x, cmd.y)) return false;
    if (cmd.op !== 'poll') {
      const gap = (cmd.op === 'step' ? 115 : 275) - (Date.now() - runtime.lastSent);
      if (gap > 0) await new Promise(resolve => setTimeout(resolve, gap));
      cmd.seq = runtime.seq + 1;
      runtime.lastSent = Date.now();
    }
    try {
      const body = {
        ...cmd,
        room: current.room
      };
      let data;
      try {
        data = await request(body, current.token);
      } catch (err) {
        // Network jitter may squeeze two otherwise spaced inputs into one rate
        // window. Retry a rejected selection once with the same sequence number.
        if (err.status !== 429 || !['pick', 'restock'].includes(cmd.op)) throw err;
        await new Promise(resolve => setTimeout(resolve, 300));
        if (current !== runtime.session || (cmd.op === 'pick' ? cmd.job !== runtime.inStation : runtime.restocking?.item !== cmd.item)) return false;
        runtime.lastSent = Date.now();
        data = await request(body, current.token);
      }
      if (current !== runtime.session) return false;
      if (data.left) {
        disconnected('You left the room.');
        return true;
      }
      if (runtime.failed) {
        runtime.failed = 0;
        $('notice').textContent = '';
        toast('Reconnected');
      }
      applyState(data, cmd.op);
      return data.ok !== false;
    } catch (e) {
      if (e.status === 403) {
        disconnected(e.message);
        return false;
      }
      const t = e.status ? e.message : 'Connection interrupted. Reconnecting…';
      if (!runtime.failed || e.status) toast(t);
      runtime.failed++;
      $('team').textContent = '…';
      if (lobby.open) $('notice').textContent = t;
      return false;
    }
  }).finally(() => runtime.pending--);
  runtime.queue = task.catch(() => false);
  return task;
}

export { enqueue };
