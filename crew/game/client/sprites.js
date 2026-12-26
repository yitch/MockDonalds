// SPDX-License-Identifier: AGPL-3.0-only
import { T, ellipse, line, rect, shape } from './drawing.js';
import { c } from './dom.js';
import { E } from '../engine.js';

function sprite(x, y, skin, shirt, hat, dir = 'down', height = 26, style = 'tucked') {
  const r = (a, b, w, h, k) => rect(x + a, y + b, w, h, k),
    dy = height - 26;
  ellipse(x + 16, y + 29, 12, 3, '#3c2a2538');
  r(7, 21 + dy, 8, 8, '#252a31');
  r(17, 21 + dy, 8, 8, '#252a31');
  r(8, 25 + dy, 6, 3, '#555d66');
  r(18, 25 + dy, 6, 3, '#555d66');
  shape([[x + 7, y + 11], [x + 25, y + 11], [x + 26, y + 22 + dy], [x + 6, y + 22 + dy]], shirt);
  r(8, 13, 3, 8, '#ffffff26');
  r(23, 12, 2, 9, '#0003');
  r(8, 21 + dy, 16, 2, '#302f30');
  ellipse(x + 5, y + 17, 3, 6, skin, '#674b38');
  ellipse(x + 27, y + 17, 3, 6, skin, '#674b38');
  ellipse(x + 16, y + 8, 8, 8, skin, '#634632');
  r(12, 7, 7, 5, '#ffffff13');
  if (dir === 'up') {
    r(9, 4, 14, 10, hat);
    r(10, 14, 12, 2, '#302c29');
  } else {
    const ex = dir === 'left' ? 10 : dir === 'right' ? 20 : 12;
    r(ex, 8, 2, 2, '#282625');
    if (dir === 'down') r(19, 8, 2, 2, '#282625');
    r(14, 12, 4, 1, '#895b44');
  }
  shape([[x + 7, y + 5], [x + 9, y], [x + 23, y], [x + 25, y + 5], [x + 24, y + 7], [x + 8, y + 7]], hat, '#262323');
  r(10, 1, 12, 2, '#ffffff25');
  if (dir !== 'up') {
    r(9, 5, 15, 3, '#25282a');
    r(14, 3, 4, 2, '#ffc72c');
    r(19, 14, 4, 3, '#fff0b5');
    r(14, 13, 1, 7, '#0003');
  }
}

function equipmentArt(k, x, y, scale = 1, selected = false, dirt = 0) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const r = rect;
  if (selected) {
    c.shadowColor = '#ffc22b';
    c.shadowBlur = 9;
  }
  if (k === 'mop') {
    line(-12, 12, 16, -20, '#29251e', 5);
    line(-12, 12, 16, -20, '#b58a51', 3);
    line(-10, 10, 15, -20, '#e4c28b', 1);
    shape([[-20, 10], [-9, 7], [-3, 17], [-20, 20]], dirt > 65 ? '#98836d' : '#f1eee0');
    for (let i = 0; i < 5; i++) line(-17 + i * 2, 12, -19 + i * 3, 18, '#8e8878', 1);
    r(-14, 8, 6, 3, '#398fbb');
  } else if (k === 'bag') {
    shape([[-6, -9], [7, -9], [4, -4], [11, 2], [12, 10], [7, 13], [-9, 13], [-13, 7], [-9, -1], [-4, -4]], '#363d40', '#171c1d');
    line(-7, 1, -9, 8, '#737a78', 2);
    line(-4, -7, 5, -7, '#949b94', 2);
  } else if (k === 'trayDirty' || k === 'trayEmpty') {
    r(-17, -8, 34, 18, '#34271e');
    r(-15, -6, 30, 14, '#b38352');
    r(-13, -4, 26, 10, '#dfb987');
    if (k === 'trayDirty') {
      r(-11, -3, 11, 8, '#fff3d3');
      r(-9, 0, 7, 3, '#99542f');
      r(4, -4, 7, 10, '#d92e23');
      r(3, -5, 9, 2, '#fff');
      line(8, -5, 10, -10, '#fff', 1);
    }
  } else if (k === 'liner') {
    r(-7, -5, 14, 11, '#383c3e');
    r(-6, -4, 12, 9, '#a2aba9');
    ellipse(-5, 0, 3, 5, '#e5e9e3', '#4d5756');
    ellipse(-5, 0, 1.5, 2.5, '#45504e');
    line(0, -3, 5, -3, '#e5e9e3', 1);
  } else {
    const col = {
      blue: '#318edf',
      red: '#e43a31',
      green: '#36a05a'
    }[k] || '#aeb0a4';
    shape([[-7, -7], [7, -6], [8, 7], [-6, 8]], col);
    line(-5, -3, 5, -2, '#ffffff9a', 2);
    line(-5, 2, 5, 3, '#ffffff60', 1);
    if (dirt > 0) for (let i = 0; i < Math.ceil(dirt / 25); i++) ellipse(-4 + i * 3, 1 + i % 2 * 4, 1.5, 1.2, '#72553c9c');
  }
  c.restore();
}

function mapLabel(text, x, y, bg = '#fff7dc', fg = '#392b21', size = 10) {
  c.font = 'bold ' + size + 'px sans-serif';
  c.textAlign = 'center';
  const w = c.measureText(text).width + 6,
    xx = Math.max(w / 2 + 1, Math.min(E.WIDTH * T - w / 2 - 1, x)),
    yy = Math.max(11, Math.min(E.HEIGHT * T - 2, y));
  rect(xx - w / 2, yy - 10, w, 13, bg);
  c.fillStyle = fg;
  c.fillText(text, xx, yy);
}

export { equipmentArt, mapLabel, sprite };
