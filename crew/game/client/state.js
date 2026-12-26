// SPDX-License-Identifier: AGPL-3.0-only
import { E, Q } from '../engine.js';

export const runtime = {
  s: E.create(),
  trails: false,
  quests: Q.newState(),
  feedback: {
    kind: 'info',
    text: 'Welcome to your first shift.'
  },
  localSpeech: null,
  lastHeard: 0,
  speechWake: undefined,
  goalBox: null,
  guideId: null,
  gesture: null,
  walkToken: 0,
  skipMapClick: false,
  mapFocus: false,
  inStation: 0,
  serverDelta: 0,
  kitchenBusy: false,
  sceneFrame: 0,
  kitchenKey: '',
  counterError: '',
  orderFocus: '',
  restocking: null,
  paper: null,
  mates: [],
  session: null,
  me: 0,
  partner: null,
  seq: 0,
  personal: 0,
  pointerBusy: false,
  queue: Promise.resolve(),
  pending: 0,
  lastSent: 0,
  failed: 0
};
