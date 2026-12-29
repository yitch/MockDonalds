// SPDX-License-Identifier: AGPL-3.0-only
import { T, ellipse, rect } from './drawing.js';
import { $, c, multiplayer } from './dom.js';
import { displayNick, labelWidth } from './social.js';
import { remainingPercent, timeLabel } from './objectives.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function lightFloor() {
  const x = runtime.s.p.x * T + 16,
    y = runtime.s.p.y * T + 21;
  const warm = c.createRadialGradient(x, y, 5, x, y, 38);
  warm.addColorStop(0, '#fff8bdfc');
  warm.addColorStop(.55, '#ffca519c');
  warm.addColorStop(1, '#ffdc8500');
  rect(x - 38, y - 38, 76, 76, warm);
}

function playerRing() {
  const x = runtime.s.p.x * T + 16,
    y = Math.min(runtime.s.p.y * T + 26, E.HEIGHT * T - 9);
  const radius = Math.min(17, x - 2, E.WIDTH * T - x - 2);
  c.save();
  ellipse(x, y + 1, radius + 1, 7, '#68351e33');
  ellipse(x, y, radius, 6, '#72392047');
  c.strokeStyle = '#933f29';
  c.lineWidth = 3.2;
  c.stroke();
  c.strokeStyle = '#ffe7a5';
  c.lineWidth = 1.7;
  c.stroke();
  c.restore();
}

function carriedItem(p) {
  const held = [...new Set(p.hands.filter(Boolean))];
  const equipped = held.includes(p.equipped);
  const names = {
    blue: 'Blue cloth',
    red: 'Red cloth',
    green: 'Green cloth',
    liner: 'Liner',
    mop: 'Mop',
    bag: 'Bag',
    trayEmpty: 'Tray',
    trayDirty: 'Dirty tray'
  };
  if (equipped) return '✓ ' + names[p.equipped];
  return held.length > 1 ? '2 items' : names[held[0]] || '';
}

function placePlayerTag(x, y, scale, w, h) {
  const tag = $('youTag'),
    size = Math.max(12, Math.min(16, Math.round(10 * scale)));
  const item = carriedItem(runtime.s.p),
    caption = $('carriedItem');
  if (caption.textContent !== item) caption.textContent = item;
  const nick = displayNick();
  const tw = Math.min(w - 8, Math.ceil((nick ? labelWidth(nick, size) : 2.4 * size) + 13 + (runtime.s.p.xp >= 3 || runtime.s.office && runtime.s.office.owner === runtime.me ? 16 : 0) + (item ? labelWidth(item, size * .94) + 20 : 0))),
    th = size + 14;
  const offset = (runtime.s.p.hands.some(Boolean) ? 25 : 18) * scale + 8;
  const above = [Math.max(3, Math.min(w - tw - 3, x - tw / 2)), y - 17 * scale - th - 8, 'above'];
  const top = Math.max(3, Math.min(h - th - 4, y - th / 2));
  const left = [x - offset - tw, top, 'left'],
    right = [x + offset, top, 'right'];
  const below = [above[0], y + 23 * scale + 8, 'below'];
  const options = [above, ...(x < w / 2 ? [right, left] : [left, right]), below];
  const fits = ([a, b]) => a >= 3 && b >= 3 && a + tw <= w - 3 && b + th <= h - 4;
  const clear = ([a, b]) => !runtime.goalBox || a + tw < x + runtime.goalBox.l * scale || a > x + runtime.goalBox.r * scale || b + th < y + runtime.goalBox.t * scale || b > y + runtime.goalBox.b * scale;
  const avoidMate = ([l, t]) => {
    if (!multiplayer || !runtime.partner?.online) return true;
    const px = x + (runtime.partner.p.x - runtime.s.p.x) * 32 * scale,
      py = y + (runtime.partner.p.y - runtime.s.p.y) * 32 * scale;
    return l + tw < px - 16 * scale || l > px + 16 * scale || t + th < py - 16 * scale || t > py + 16 * scale;
  };
  const [a, b, side] = options.find(o => fits(o) && clear(o) && avoidMate(o)) || options.find(o => fits(o) && clear(o)) || options.find(fits) || above;
  tag.dataset.side = side;
  tag.style.setProperty('--tip-x', Math.max(7, Math.min(tw - 11, x - a - 2)) + 'px');
  tag.style.setProperty('--tip-y', Math.max(7, Math.min(th - 11, y - b - 2)) + 'px');
  Object.assign(tag.style, {
    left: Math.round(Math.max(2, Math.min(w - tw - 2, a))) + 'px',
    top: Math.round(Math.max(2, Math.min(h - th - 4, b))) + 'px',
    width: tw + 'px',
    height: th + 'px',
    fontSize: size + 'px'
  });
  tag.style.setProperty('--energy', Math.max(0, Math.min(100, runtime.s.p.energy)) + '%');
  $('viewToggle').classList.toggle('away', x > w - Math.min(w * .43, 158) - 16 * scale && y > h - 60 - 35 * scale);
}

function drawMapMarker(f, o) {
  runtime.goalBox = null;
  if (!f) return;
  const x = f.x * T + (f.w || 1) * T / 2,
    y = f.y * T + 16,
    ready = E.adjacent(runtime.s, f.id);
  const task = o.kind === 'wait' ? 'Wait' : o.kind === 'collect' ? 'Pick up ' + E.itemNames[o.item].toLowerCase() : f.id === 'bin' && runtime.s.p.inv.trayDirty ? 'Empty tray' : f.id === 'spill' ? 'Mop spill' : ready ? 'Tap here' : f.label;
  const job = Q.open(runtime.quests, runtime.s).find(j => j.target === f.id && j.id === runtime.quests.active?.jobId);
  const action = o.goal && o.kind !== 'collect' ? o.label : job ? task + '  ·  ' + (job.due <= runtime.s.t ? 'Late' : timeLabel(job)) : task;
  c.save();
  c.font = 'bold 10px sans-serif';
  c.textAlign = 'center';
  const w = Math.ceil(c.measureText(action).width) + 14,
    cx = Math.max(w / 2 + 2, Math.min(E.WIDTH * T - w / 2 - 2, x));
  const px = runtime.s.p.x * T + 16,
    py = runtime.s.p.y * T + 16;
  const below = y < 40 || y - py === T && Math.abs(x - px) <= w / 2 + 18 && y + 40 < E.HEIGHT * T;
  const height = job ? 19 : 15,
    by = below ? y + 21 : y - 22 - height;
  runtime.goalBox = {
    l: cx - w / 2 - px - 3,
    r: cx + w / 2 - px + 3,
    t: by - py - 3,
    b: by - py + height + 4
  };
  c.fillStyle = '#ffda81';
  c.strokeStyle = '#915126';
  c.lineWidth = 1;
  c.beginPath();
  if (c.roundRect) c.roundRect(cx - w / 2, by, w, height, 5);else c.rect(cx - w / 2, by, w, height);
  c.fill();
  c.stroke();
  const tip = below ? by : by + height;
  c.beginPath();
  c.moveTo(x - 4, tip);
  c.lineTo(x, tip + (below ? -4 : 4));
  c.lineTo(x + 4, tip);
  c.stroke();
  c.fill();
  c.fillStyle = '#522819';
  c.fillText(action, cx, by + 11);
  if (job) {
    const bar = w - 12;
    rect(cx - bar / 2, by + 14, bar, 2, '#fff2cf');
    rect(cx - bar / 2, by + 14, bar * remainingPercent(job, runtime.s.t) / 100, 2, '#993f24');
  }
  c.restore();
}

export { drawMapMarker, lightFloor, placePlayerTag, playerRing };
