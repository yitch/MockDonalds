// SPDX-License-Identifier: AGPL-3.0-only
import { runtime } from './state.js';
import { Q } from '../engine.js';

export function bindSession() {
  Q.sync(runtime.quests, runtime.s);
}
