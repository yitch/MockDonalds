// SPDX-License-Identifier: AGPL-3.0-only
const WIDTH = 18,
  HEIGHT = 12,
  DT = .6,
  DAY_LENGTH = 24 * 60,
  SHIFT_LENGTH = 8 * 60;

const fixtures = [{
  id: 'stock',
  x: 1,
  y: 1,
  w: 2,
  label: 'Supply shelves',
  kind: 'rack'
}, {
  id: 'cart',
  x: 1,
  y: 6,
  w: 2,
  label: 'Cleaning cart',
  kind: 'rack'
}, {
  id: 'trayReturn',
  x: 14,
  y: 8,
  w: 2,
  label: 'Tray return',
  kind: 'trayrack'
}, {
  id: 'wash',
  x: 4,
  y: 1,
  label: 'Handwash basin',
  kind: 'sink'
}, {
  id: 'utility',
  x: 1,
  y: 3,
  label: 'Mop sink',
  kind: 'sink'
}, {
  id: 'waste',
  x: 16,
  y: 1,
  label: 'Waste bay',
  kind: 'bin'
}, {
  id: 'office',
  x: 10,
  y: 1,
  w: 2,
  label: 'Clock out',
  kind: 'desk'
}, {
  id: 'grill',
  x: 4,
  y: 3,
  w: 2,
  label: 'Burgers',
  kind: 'grill'
}, {
  id: 'assembly',
  x: 7,
  y: 3,
  w: 2,
  label: 'Assembly',
  kind: 'prep'
}, {
  id: 'fryer',
  x: 9,
  y: 3,
  w: 2,
  label: 'Fries',
  kind: 'fryer'
}, {
  id: 'drinks',
  x: 12,
  y: 3,
  w: 2,
  label: 'Drinks',
  kind: 'drink'
}, {
  id: 'pickup',
  x: 9,
  y: 5,
  w: 2,
  label: 'Pickup',
  kind: 'counter'
}, {
  id: 'inside',
  x: 7,
  y: 1,
  w: 2,
  label: 'Service shelf',
  kind: 'shelf'
}, {
  id: 'spill',
  x: 9,
  y: 8,
  label: 'Spill',
  kind: 'spill'
}, {
  id: 'toilet',
  x: 1,
  y: 9,
  label: 'Toilet',
  kind: 'toilet'
}, {
  id: 't1',
  x: 5,
  y: 7,
  w: 2,
  label: 'Table 1',
  kind: 'table'
}, {
  id: 't2',
  x: 11,
  y: 7,
  w: 2,
  label: 'Table 2',
  kind: 'table'
}, {
  id: 't3',
  x: 5,
  y: 10,
  w: 2,
  label: 'Table 3',
  kind: 'table'
}, {
  id: 't4',
  x: 11,
  y: 10,
  w: 2,
  label: 'Table 4',
  kind: 'table'
}, {
  id: 'bin',
  x: 16,
  y: 8,
  label: 'Lobby bin',
  kind: 'bin'
}];

const distanceTo = (f, x, y) => Math.max(f.x - x, 0, x - (f.x + (f.w || 1) - 1)) + Math.max(f.y - y, 0, y - (f.y + (f.h || 1) - 1));

const tools = ['blue', 'green', 'red', 'liner', 'bag', 'mop', 'trayDirty', 'trayEmpty', 'none'];

const itemNames = {
  blue: 'Blue cloth',
  green: 'Green cloth',
  red: 'Red cloth',
  liner: 'Bin liner',
  bag: 'Full rubbish bag',
  mop: 'Mop',
  trayDirty: 'Dirty tray',
  trayEmpty: 'Empty tray',
  none: 'Empty hands'
};

const taskLabels = {
  clear: 'Picked up dirty tray',
  emptyTray: 'Emptied tray into bin',
  returnTray: 'Returned empty tray',
  parkTray: 'Parked dirty tray',
  retrieveTray: 'Retrieved dirty tray',
  wipe: 'Wipe surface',
  wipeAround: 'Surface clean · tray still on table',
  toilet: 'Clean restroom',
  remove: 'Remove full liner',
  replace: 'Fit fresh liner',
  dispose: 'Dispose of waste',
  wash: 'Wash hands',
  collect: 'Collect equipment',
  rest: 'Take a breather',
  mop: 'Mop floor',
  inside: 'Clean service shelf'
};

const profiles = [{
  name: 'Nurul',
  height: 155,
  skin: '#a56e48',
  shirt: '#e9ba36',
  hair: '#332923',
  style: 'tucked'
}, {
  name: 'Arun',
  height: 183,
  skin: '#835337',
  shirt: '#343b40',
  hair: '#302723',
  style: 'loose'
}, {
  name: 'Wei Jie',
  height: 171,
  skin: '#e0ae84',
  shirt: '#bf4a40',
  hair: '#3b3029',
  style: 'tucked'
}, {
  name: 'Siti',
  height: 164,
  skin: '#bf855b',
  shirt: '#343b40',
  hair: '#35302b',
  style: 'loose'
}, {
  name: 'Priya',
  height: 176,
  skin: '#975b40',
  shirt: '#e9ba36',
  hair: '#322725',
  style: 'tucked'
}, {
  name: 'Hafiz',
  height: 190,
  skin: '#b47c52',
  shirt: '#bf4a40',
  hair: '#332c27',
  style: 'loose'
}];

export { DAY_LENGTH, DT, HEIGHT, SHIFT_LENGTH, WIDTH, distanceTo, fixtures, itemNames, profiles, taskLabels, tools };
