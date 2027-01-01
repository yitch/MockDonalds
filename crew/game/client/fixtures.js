// SPDX-License-Identifier: AGPL-3.0-only
import { T, ellipse, line, rect } from './drawing.js';
import { equipmentArt } from './sprites.js';
import { runtime } from './state.js';

function drawFixture(f) {
  const x = f.x * T,
    y = f.y * T,
    w = (f.w || 1) * T,
    r = (a, b, d, e, col) => rect(x + a, y + b, d, e, col),
    outline = '#44372d',
    steel = '#adbec7',
    shine = '#f3f8fa';
  const box = (a, b, d, e, col) => {
    r(a + 1, b + 2, d, e, '#44372d40');
    r(a, b, d, e, outline);
    r(a + 1, b + 1, d - 2, e - 2, col);
    r(a + 2, b + 2, d - 4, 2, '#ffffff55');
  };
  const bottle = (a, b, col) => {
    r(a, b + 3, 6, 9, '#374348');
    r(a + 1, b + 4, 4, 7, col);
    r(a + 2, b, 2, 4, '#eff6f7');
    r(a + 1, b + 6, 4, 2, '#fff');
  };
  if (f.kind === 'spill') {
    if (f.id !== 'spill' || runtime.s.spill) {
      ellipse(x + 16, y + 17, 14, 8, '#398ca8', '#226a86');
      ellipse(x + 12, y + 14, 8, 4, '#7dd6eb');
      line(x + 9, y + 13, x + 14, y + 12, '#effcff', 2);
      ellipse(x + 28, y + 9, 2, 2, '#49a6c0');
    }
    return;
  }
  if (f.kind === 'table') {
    box(2, 5, w - 4, 24, '#a93426');
    box(4, 3, w - 8, 22, '#f0bd54');
    r(7, 5, w - 14, 2, '#fff0b1');
    r(8, 26, 7, 3, '#655345');
    r(w - 15, 26, 7, 3, '#655345');
    if (runtime.s.tables[f.id] === 2) {
      if (!runtime.s.wiped?.[f.id]) for (let i = 0; i < 4; i++) ellipse(x + 34 + i * 7 % 20, y + 14 + i * 3 % 6, 1.4, 1, '#9c6334');
      equipmentArt('trayDirty', x + 21, y + 13, .72);
      r(44, 8, 7, 9, '#fff4d9');
      r(45, 9, 5, 4, '#cf4935');
    } else if (runtime.s.tables[f.id] === 1 && !runtime.s.wiped?.[f.id]) {
      for (let i = 0; i < 6; i++) ellipse(x + 11 + i * 11 % 43, y + 9 + i * 7 % 12, 2, 1.5, '#a57b43');
    }
    return;
  }
  if (f.id === 'stock') {
    box(2, 1, w - 4, 29, '#67777b');
    r(5, 4, w - 10, 10, '#e6d3ae');
    r(5, 17, w - 10, 10, '#e6d3ae');
    let at = 7;
    for (const k of ['blue', 'green', 'red']) {
      const count = (runtime.s.stock[k] || 0) + (runtime.s.staged.stock[k] || 0);
      if (count) {
        for (let j = 0; j < Math.min(2, count); j++) r(at, 5 + j * 3, 12, 3, {
          blue: '#318edf',
          green: '#36a05a',
          red: '#e43a31'
        }[k]);
      }
      at += 17;
    }
    bottle(8, 15, '#46a8bd');
    bottle(19, 15, '#e9c64b');
    bottle(30, 15, '#79b888');
    if (runtime.s.stock.liner + runtime.s.staged.stock.liner > 0 || runtime.s.stock.liner) equipmentArt('liner', x + 48, y + 21, .7);
    r(4, 14, w - 8, 2, '#4b5353');
    r(4, 28, w - 8, 2, '#4b5353');
    return;
  }
  if (f.id === 'cart') {
    box(3, 5, w - 6, 23, '#3b4648');
    box(5, 7, 22, 17, '#ffc72c');
    r(9, 9, 14, 9, '#594d34');
    r(10, 10, 12, 7, '#dfb348');
    box(32, 7, 25, 18, '#d72e23');
    r(34, 9, 21, 3, '#f5ca6e');
    bottle(35, 11, '#69b5e5');
    bottle(45, 11, '#82b86b');
    ellipse(x + 12, y + 28, 4, 3, '#242829');
    ellipse(x + 51, y + 28, 4, 3, '#242829');
    line(x + 57, y + 4, x + 60, y + 2, '#515b5b', 3);
    if (runtime.s.staged.cart.mop) equipmentArt('mop', x + 22, y + 14, .75);
    return;
  }
  if (f.kind === 'sink') {
    box(2, 3, 28, 26, steel);
    if (f.id === 'wash') {
      ellipse(x + 15, y + 16, 10, 8, '#5c7682', '#384e58');
      ellipse(x + 15, y + 16, 7.5, 5.5, '#c9e3e9');
      ellipse(x + 15, y + 18, 1.5, 1.5, '#546e78');
      line(x + 15, y + 5, x + 15, y + 11, shine, 3);
      line(x + 15, y + 11, x + 19, y + 11, shine, 3);
      bottle(23, 1, '#3d99c5');
    } else {
      box(5, 7, 22, 17, '#698897');
      r(8, 10, 16, 11, '#b4d3db');
      r(9, 19, 14, 2, '#4e6976');
      line(x + 24, y + 4, x + 24, y + 11, shine, 3);
      line(x + 24, y + 11, x + 20, y + 11, shine, 3);
      r(3, 26, 26, 2, '#ffc72c');
    }
    return;
  }
  if (f.kind === 'bin') {
    box(2, 2, 28, 29, f.id === 'bin' ? '#d32d23' : '#526058');
    r(4, 4, 24, 8, '#ffc72c');
    r(6, 8, 20, 11, '#252729');
    r(7, 9, 18, 2, '#818582');
    r(8, 20, 16, 7, '#a9231c');
    if (f.id === 'bin' && !runtime.s.binLined) r(8, 20, 16, 7, '#fff1a6');else {
      r(11, 21, 10, 4, '#fff3cb');
      r(14, 19, 4, 2, '#fff3cb');
    }
    return;
  }
  if (f.kind === 'trayrack') {
    box(2, 3, w - 4, 28, '#9d7046');
    r(4, 5, w - 8, 5, '#ffc72c');
    for (let i = 0; i < 3; i++) {
      box(8, 10 + i * 5, w - 16, 6, '#d7ac70');
      r(11, 12 + i * 5, w - 22, 2, '#785238');
    }
    if (runtime.s.tray.parked) equipmentArt('trayDirty', x + 18, y + 9, .7);
    return;
  }
  if (f.kind === 'toilet') {
    box(3, 2, 26, 29, '#99b7c6');
    box(7, 4, 18, 8, '#fff');
    ellipse(x + 16, y + 19, 9, 10, '#fff', '#6d8590');
    ellipse(x + 16, y + 18, 5, 6, '#8ab9ce', '#6d8590');
    r(13, 6, 6, 2, '#849ba4');
    return;
  }
  box(2, 3, w - 4, 27, steel);
  r(5, 5, w - 10, 3, shine);
  if (f.kind === 'fryer') {
    box(3, 4, w - 6, 23, '#728583');
    for (let i = 0; i < 2; i++) {
      const a = 7 + 27 * i;
      box(a, 7, 22, 15, '#ca7930');
      for (let k = 0; k < 5; k++) r(a + 2 + k * 4, 8 + k % 3, 2, 10, '#ffd25c');
      box(a + 8, 17, 6, 6, '#9f3324');
    }
  } else if (f.kind === 'grill') {
    box(5, 8, w - 10, 17, '#3e4547');
    for (let i = 0; i < 8; i++) r(7 + i * 6, 10, 3, 13, '#9da5a6');
    for (let i = 0; i < 3; i++) ellipse(x + 12 + i * 19, y + 27, 2, 2, '#d22e23');
  } else if (f.kind === 'prep') {
    for (let i = 0; i < 4; i++) {
      box(6 + i * 13, 9, 11, 14, ['#b37c48', '#e3bd62', '#44985b', '#d74334'][i]);
      for (let j = 0; j < 3; j++) r(8 + i * 13, 11 + j * 3, 6, 1, '#ffffff55');
    }
  } else if (f.kind === 'drink') {
    box(5, 7, w - 10, 17, '#343b3d');
    for (let i = 0; i < 4; i++) {
      r(8 + i * 12, 9, 9, 6, ['#d32e23', '#eac657', '#44985b', '#4b91c3'][i]);
      r(11 + i * 12, 15, 3, 4, '#a5b5b9');
      r(10 + i * 12, 21, 6, 6, '#fff');
    }
  } else if (f.kind === 'shelf') {
    box(7, 10, w - 14, 12, runtime.s.inside ? '#a47245' : '#f7f4dc');
    r(10, 12, w - 20, 2, '#e8d7b5');
  } else if (f.kind === 'counter') {
    box(5, 10, w - 10, 15, '#d22e23');
    r(9, 12, 16, 10, '#f5c52e');
    r(11, 14, 12, 2, '#fff7d6');
  } else if (f.kind === 'desk') {
    box(6, 4, 29, 24, '#a83220');
    r(9, 7, 23, 4, '#ffce54');
    r(9, 13, 23, 5, '#342a25');
    r(14, 15, 14, 13, '#fff1c7');
    r(16, 18, 10, 2, '#dd7940');
    r(16, 22, 7, 2, '#96643d');
    ellipse(x + 47, y + 15, 10, 10, '#fff4ce', '#462c23');
    line(x + 47, y + 15, x + 47, y + 8, '#41221c', 2);
    line(x + 47, y + 15, x + 52, y + 17, '#a62a21', 2);
  }
}



export { drawFixture };
