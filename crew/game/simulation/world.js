// SPDX-License-Identifier: AGPL-3.0-only
import { sites } from './dining.js';
import { VERSION } from '../version.js';
import { DAY_LENGTH, SHIFT_LENGTH, distanceTo, fixtures, profiles } from './map.js';
import { lobbyTick, population } from './regulars.js';

function create(seed = 42, profile = 0) {
  const person = profiles[profile] || profiles[0];
  const s = {
    version: VERSION,
    seed,
    t: 0,
    p: {
      x: 3,
      y: 6,
      dir: 'down',
      energy: 100,
      dirty: false,
      ...person,
      profile,
      equipped: 'none',
      hands: [null, null],
      gearHands: [null, null],
      selectedGear: null,
      inv: {
        blue: 0,
        green: 0,
        red: 0,
        liner: 0,
        bag: 0,
        mop: 0,
        trayDirty: 0,
        trayEmpty: 0
      }
    },
    tables: {
      t1: 2,
      t2: 1,
      t3: 0,
      t4: 0
    },
    toilet: 1,
    inside: 1,
    spill: 1,
    bin: 80,
    binLined: true,
    tray: {
      source: null,
      parked: false
    },
    returnedTrays: 0,
    stock: {
      blue: 1,
      green: 2,
      red: 2,
      liner: 1,
      mop: 0
    },
    staged: {
      stock: {},
      cart: {
        mop: 1,
        blue: 1
      }
    },
    gear: [{
      id: 'B1',
      type: 'blue',
      loc: 'stock',
      dirt: 0
    }, {
      id: 'B2',
      type: 'blue',
      loc: 'cart',
      dirt: 0
    }, {
      id: 'G1',
      type: 'green',
      loc: 'stock',
      dirt: 0
    }, {
      id: 'G2',
      type: 'green',
      loc: 'stock',
      dirt: 0
    }, {
      id: 'R1',
      type: 'red',
      loc: 'stock',
      dirt: 0
    }, {
      id: 'R2',
      type: 'red',
      loc: 'stock',
      dirt: 0
    }, {
      id: 'M1',
      type: 'mop',
      loc: 'cart',
      dirt: 0
    }],
    supplies: {
      sanitiser: {
        amount: 500,
        capacity: 500,
        unit: 'ml'
      },
      floorSolution: {
        amount: 1000,
        capacity: 1000,
        unit: 'ml'
      },
      soap: {
        amount: 250,
        capacity: 250,
        unit: 'ml'
      },
      detergent: {
        amount: 500,
        capacity: 500,
        unit: 'ml'
      },
      reserve: {
        sanitiser: 1000,
        floorSolution: 2000,
        soap: 500,
        detergent: 1000,
        liner: 10
      }
    },
    npc: {
      x: 12,
      y: 2,
      energy: 100,
      phase: 'idle',
      target: null,
      gear: null,
      next: 8
    },
    npcClock: 0,
    claimedTarget: null,
    customers: [],
    nextArrival: 0,
    arrival: 0,
    completed: 0,
    score: 0,
    satisfaction: 80,
    steps: 0,
    trail: [[3, 6]],
    events: [],
    message: 'Welcome! Pick up the dirty tray, empty it and return it before wiping the table.',
    day: DAY_LENGTH,
    shift: SHIFT_LENGTH,
    shiftStart: 0,
    shiftNumber: 1,
    done: false
  };
  population(s);
  lobbyTick(s, 0);
  return s;
}

const site = (id,s) => sites(s).find(f => f.id === id);

const adjacent = (s, id) => {
  let f = site(id,s);
  return f && distanceTo(f, s.p.x, s.p.y) <= 1;
};

function emit(s, type, detail) {
  s.events.push({
    seq: s.events.length + 1,
    sim_seconds: +s.t.toFixed(3),
    actor_kind: 'human',
    type,
    ...detail
  });
}
// Inspired by Park et al., Generative Agents (2023), arXiv:2304.03442.
// A single simulation clock owns observations, retrieval, reflection and plans.
// Only fictional characters and game events go into memory.

export { adjacent, create, emit, site };
