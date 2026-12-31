// SPDX-License-Identifier: AGPL-3.0-only
import { $ } from './dom.js';
import { runtime } from './state.js';
import { Q } from '../engine.js';

// Draw the working appliance and the actual order, including its intermediate states.
// Coordinates are in the illustrated counter's 540 by 378 drawing space.
// The painted controls and the pointer hit test share the same rectangles.
function pickRect(field, i) {
  if (field === 'size') return [345 + 55 * i, 153, 54, 83];
  if (field === 'drink') return [116 + 156 * i, 36, 152, 48];
  return [113 + 159 * i, 310, 155, 52];
}

function pickAt(j, steps, x, y) {
  if (!Q.editable(j, steps)) return null;
  for (const step of steps) if (step.field) {
    if (step.field === 'ice' && x >= 16 && x <= 91 && y >= 80 && y <= 159) return {
      field: 'ice',
      choice: 0
    };
    for (let choice = 0; choice < step.choices.length; choice++) {
      const [l, t, w, h] = pickRect(step.field, choice);
      if (x >= l && x <= l + w && y >= t && y <= t + h) return {
        field: step.field,
        choice
      };
    }
  }
  return null;
}

function counterTarget(j, step, level) {
  if (!step || j.closed) return null;
  const hot = j.type === 'hot',
    label = step.label;
  const box = (x, y, w, h, tag, below = false) => ({
    x,
    y,
    w,
    h,
    tag,
    below
  });
  if (step.ms && level >= 1 || step.field) return null;
  if (hot || j.type === 'cold') {
    if (label === 'Paper cup' || label === 'Cold cup') return box(23, 181, 63, 103, 'Cup');
    if (label === 'Add milk') return box(23, 71, 62, 88, 'Milk');
    if (label === 'Take lid') return box(454, 211, 74, 68, 'Take lid');
    if (label === 'Fit lid') return box(204, 147, 132, 56, 'Fit lid', true);
    if (label === 'Add straw') return box(458, 64, 66, 97, 'Straw');
    if (label === 'Place on shelf') return box(204, 147, 132, 127, 'Shelf', true);
    if (step.ms) return box(208, 164, 124, 110, j.prep.start == null ? hot ? 'Brew' : 'Pour' : level < .6 ? 'Wait' : level <= .88 ? 'Stop!' : 'Late', true);
  }
  if (j.type === 'pack') {
    if (label === 'Hand over order') return box(39, 200, 462, 113, j.table ? 'To table ' + j.table : 'Hand over', true);
    return null;
  }
  if (j.type === 'fries') {
    if (label === 'Load basket' || step.ms) return box(73, 100, 195, 130, step.ms && j.prep.start != null ? level < .6 ? 'Wait' : 'Lift' : 'Basket');
    if (label === 'Drain fries' || label === 'Salt') return box(347, 53, 160, 91, label === 'Salt' ? 'Salt' : 'Drain');
    if (label === 'Fill box') return box(347, 53, 160, 91, 'Fill');
    if (label === 'Place on shelf') return box(31 + 162 * Q.meals(runtime.quests).findIndex(t => t.orderId === j.orderId), 263, 151, 71, 'Shelf', true);
  }
  if (j.type === 'burger') {
    if (step.ms) return box(155, 106, 226, 128, j.prep.start == null ? 'Grill' : level < .6 ? 'Wait' : j.prep.index ? 'Lift' : 'Flip');
    if (label === 'House sauce') return box(395, 110, 86, 123, 'Sauce');
    if (label === 'Place on shelf') return box(149, 78, 243, 176, 'Shelf');
  }
  return null;
}

function highlightCounter(ctx, j, pct, now) {
  const step = Q.recipe(j).steps[j.prep.index],
    spot = counterTarget(j, step, pct);
  if (!spot) return;
  const {
    x,
    y,
    w,
    h,
    tag,
    below
  } = spot;
  const pulse = matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : (1 + Math.sin(now / 305)) * .5;
  const waiting = step.ms && j.prep.start != null && pct < .6;
  const edge = waiting ? '#ffdea0' : '#ffbd2e';
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 13);
  ctx.strokeStyle = edge;
  ctx.shadowColor = '#ffb516';
  ctx.shadowBlur = 14 + pulse * 14;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff8cd';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.font = '800 15px system-ui';
  ctx.textAlign = 'center';
  const width = ctx.measureText(tag).width + 22,
    tx = Math.max(width / 2 + 4, Math.min(536 - width / 2, x + w / 2));
  const ty = below ? y + h + 19 : y - 19;
  ctx.fillStyle = waiting ? '#654126' : '#8b3026';
  ctx.beginPath();
  ctx.roundRect(tx - width / 2, ty - 13, width, 26, 9);
  ctx.strokeStyle = '#fff0bd';
  ctx.stroke();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tx - 5, ty + (below ? -12 : 12));
  ctx.lineTo(tx, ty + (below ? -18 : 18));
  ctx.lineTo(tx + 5, ty + (below ? -12 : 12));
  ctx.fill();
  ctx.fillStyle = '#fff7df';
  ctx.fillText(tag, tx, ty + 5);
  ctx.restore();
}

function drawCounter(j, level, now) {
  const ctx = $('food').getContext('2d'),
    p = j.prep,
    {
      steps
    } = Q.recipe(j);
  const picks = Q.selections(j, steps),
    editable = Q.editable(j, steps);
  function paintOptions(field) {
    const t = steps.find(t => t.field === field);
    t.choices.forEach((label, i) => {
      const [x, y, w, h] = pickRect(field, i),
        active = picks[field] === label;
      const match = label === t.label,
        focused = steps[p.index] === t && match;
      const fill = active ? match ? '#216250' : '#a43320' : cream;
      box(x + 2, y + 2, w - 4, h - 4, 8, fill, focused ? gold : dark, focused ? 4 : 2);
      if (field === 'size') {
        ctx.save();
        ctx.translate(x + w / 2, y + 57);
        ctx.scale(.72, .82);
        carton(0, 0, i, false);
        ctx.restore();
        if (active) word(match ? '✓' : '!', x + w / 2, y + 19, 17, cream);
      } else word((active ? match ? '✓ ' : '! ' : '') + label, x + w / 2, y + h / 2 + 6, 18, active ? cream : dark);
    });
  }
  const done = name => steps.slice(0, p.index).some(step => step.label === name);
  const dark = '#48291e',
    red = '#bd3928',
    gold = '#ffbd36',
    cream = '#fff4d5',
    steel = '#b9caca',
    light = '#eef5e9';
  const run = p.start != null && level < 1;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 540, 378);
  function box(x, y, w, h, r, fill, line = dark, lw = 3) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  }
  function oval(x, y, w, h, fill, line = null, lw = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.strokeStyle = line;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  function path(pts, col, width) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
  }
  function word(str, x, y, size, col) {
    ctx.textAlign = 'center';
    ctx.font = '900 ' + size + 'px system-ui';
    ctx.fillStyle = col;
    ctx.fillText(str, x, y);
  }
  function steam(x, y) {
    for (let i = -1; i < 2; i++) {
      const t = now / 360 + i * 3;
      path(Array.from({
        length: 10
      }, (_, k) => [x + i * 24 + Math.sin(t + k * .6) * 4, y - k * 4 - Math.sin(t) * 3]), '#fffbe6ae', 4);
    }
  }
  function fry(x, y, h, angle, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    box(-4, -h, 9, h, 2, col, '#ad5518', 1.6);
    box(-2, 3 - h, 2, h - 7, 1, '#ffe69b', null);
    ctx.restore();
  }
  function batch(x, y) {
    for (let i = 0; i < 16; i++) fry(x + i % 8 * 12 - 42, y + (i > 7 ? 12 : 0), 60 + Math.sin(i * 4) * 14, (i % 8 - 3.5) * .1, i % 3 ? '#ffc23c' : '#f39a23');
  }
  function patty(x, y, w, grilled) {
    box(x - w / 2, y, w, 26, 13, grilled ? '#864124' : '#dd7760', dark);
    for (let i = 0; i < 7; i++) path([[x - w * .38 + i * w * .125, y + 7], [x - w * .38 + i * w * .125 - 7, y + 18]], grilled ? '#542b1f' : '#be5442', 4);
  }
  // Back wall, two rows of glazed tiles and a counter with a rounded front lip.
  box(13, 26, 514, 292, 24, '#e8b971', null);
  for (let i = 0; i < 10; i++) for (let k = 0; k < 5; k++) box(16 + i * 51, 30 + k * 50, 49, 48, 5, (i + k) % 3 ? '#ffedbe' : '#ffe4a5', null);
  box(10, 247, 520, 91, 16, '#ad5e32');
  box(6, 234, 528, 86, 14, '#e59b53');
  box(8, 236, 524, 10, 4, '#ffd28a', null);
  for (let i = 0; i < 7; i++) box(20 + i * 74, 326, 49, 3, 1, '#7f412a', null);
  oval(270, 309, 207, 16, '#642f1e36');
  function carton(x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    const k = [.36, .44, .52][size];
    ctx.scale(k, k);
    box(-56, -74, 112, 88, 11, '#932c21');
    if (filled) batch(0, -54);
    box(-59, -60, 118, 85, [7, 7, 19, 19], red);
    path([[-55, -51], [0, -39], [55, -51]], cream, 5);
    word('SML'[size], 0, 7, 41, gold);
    ctx.restore();
  }
  function dish(part, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (part.type === 'fries') carton(0, 15, Q.sizes.findIndex(size => part.name.startsWith(size)), true);
    if (part.type === 'burger') {
      box(-33, 10, 66, 13, 6, '#e79631');
      box(-35, -3, 70, 15, 7, '#75371f');
      if (part.name.includes('Garden')) {
        path([[-33, -3], [31, -3]], red, 5);
        path([[-33, 1], [-15, 4], [8, 0], [32, 3]], '#99bd4d', 5);
      } else path([[-34, 0], [-16, 4], [6, -1], [32, 2]], gold, 5);
      box(-34, -23, 68, 21, [19, 19, 3, 3], '#faa743');
      if (part.name.includes('sesame')) for (let i = 0; i < 7; i++) oval(-21 + i * 7, -13 - i % 2 * 4, 2, 1, cream);
    }
    if (part.type === 'cold' || part.type === 'hot') {
      const iced = part.type === 'cold';
      if (iced) path([[0, -20], [5, -34], [14, -34]], red, 4);
      box(-17, -21, 34, 48, 6, iced ? '#a9dad8' : red);
      box(-21, -24, 42, 8, 4, cream);
      box(-14, -4, 28, 13, 1, iced ? part.name.includes('Lemon') ? '#efbc24' : '#8a512c' : gold, null);
    }
    if (part.type === 'napkin') {
      for (let i = 0; i < 3; i++) box(-25 + i * 4, -20 - i * 3, 44, 45, 3, '#fffbee', '#947346', 1.5);
      path([[-14, 12], [22, -21]], '#dcbf8b', 1.7);
    }
    if (part.type === 'fork') {
      box(-20, -28, 41, 55, 4, '#f8deac', '#986e3c', 2);
      path([[-7, 18], [-7, -14]], dark, 4);
      path([[-13, -21], [-13, -11], [-1, -11], [-1, -21]], dark, 3);
      path([[10, 18], [10, -11]], dark, 4);
      oval(10, -14, 6, 10, dark);
    }
    ctx.restore();
  }
  if (j.type === 'pack') {
    const cells = j.parts;
    box(23, 42, 494, 143, 13, '#566760');
    box(26, 46, 488, 29, 7, '#283d39', null);
    word('PASS   /   #' + j.orderId, 270, 67, 17, cream);
    cells.forEach((part, i) => {
      const x = 70 + 100 * i,
        ready = part.state === 'ready';
      box(x - 40, 84, 81, 89, 8, ready ? '#fff1ca' : '#34453f', ready ? '#f8bb44' : '#20332b', 2);
      if (ready) dish(part, x, 120, .91);else word(part.state === 'packed' ? '✓' : '···', x, 129, 23, part.state === 'packed' ? '#9ce1ac' : '#efdbb9');
      word(part.state === 'packed' ? 'Packed' : ready ? {
        hot: 'Hot',
        cold: 'Drink',
        burger: 'Burger',
        fries: 'Fries',
        napkin: 'Napkin',
        fork: 'Utensils'
      }[part.type] : 'Cooking', x, 162, 14, ready ? dark : cream);
    });
    box(39, 200, 462, 113, 15, '#ae3925');
    box(50, 209, 440, 95, 10, '#f2c788');
    box(58, 216, 424, 79, 8, '#fff4d3', '#d39059', 2);
    cells.forEach((part, i) => {
      const x = 103 + 84 * i;
      if (part.state === 'packed') dish(part, x, 254, 1);else oval(x, 258, 27, 11, '#f1debc');
    });
    word(j.closed ? 'SERVED  ✓' : 'TRAY   #' + j.orderId, 270, 358, 21, dark);
    return;
  }
  const hot = j.type === 'hot';
  if (hot || j.type === 'cold') {
    const drink = picks.drink;
    const liquid = hot ? done('Add milk') ? '#c78b55' : drink === 'Coffee' ? '#633523' : '#8d4929' : drink === 'Cola' ? '#763322' : '#f4bd29';
    const pouring = hot ? 'Start brewing' : 'Start pouring';
    const cup = p.index > 0,
      lid = done('Fit lid');
    box(101, 22, 338, 286, 22, '#853127');
    box(98, 15, 344, 280, 20, red);
    box(106, 22, 328, 12, 6, '#ef7750', null);
    box(116, 83, 308, 198, 13, '#652b22');
    box(128, 94, 284, 180, 9, '#473634');
    if (editable) paintOptions('drink');else {
      box(119, 35, 302, 50, 12, cream);
      word(drink.toUpperCase(), 270, 68, 21, '#973323');
    }
    for (let i = 0; i < 3; i++) box(142, 112 + 20 * i, 40, 8, 4, '#241d1a', null);
    box(352, 106, 43, 65, 9, '#1d2222');
    oval(374, 123, 8, 8, run ? '#a2dfa0' : '#ffbe55');
    box(366, 143, 16, 15, 3, steel);
    box(208, 85, 124, 30, 6, steel);
    box(214, 89, 112, 8, 3, light, null);
    box(247, 114, 46, 16, 5, '#819391');
    box(258, 128, 24, 11, 3, dark);
    box(93, 274, 354, 34, 9, steel);
    box(97, 277, 346, 6, 3, light, null);
    for (let k = 0; k < 19; k++) box(110 + 17 * k, 289, 8, 9, 4, '#495553', null);
    if (!hot && editable) paintOptions('ice');
    if (!cup) {
      box(213, 235, 114, 30, 12, '#fff5dd30', '#ffdc91', 1.5);
      word('Place cup', 270, 255, 14, cream);
    } else {
      oval(270, 271, 64, 7, '#241619');
      const fill = done(pouring) ? done('Add milk') ? .94 : .79 : p.start != null ? level : 0;
      if (run) {
        box(263, 134, 14, 114, 4, liquid, null);
        box(266, 140, 3, 95, 1, '#ffe5a864', null);
      }
      if (hot && fill && !lid) steam(270, 189);
      ctx.beginPath();
      ctx.moveTo(215, 172);
      ctx.lineTo(325, 172);
      ctx.lineTo(312, 269);
      ctx.lineTo(228, 269);
      ctx.closePath();
      ctx.fillStyle = hot ? '#fff5da' : '#deeff0dc';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.save();
      ctx.clip();
      if (fill) box(213, 269 - 94 * fill, 116, 98, 1, liquid, null);
      if (picks.ice === 'Add ice') for (let i = 0; i < 5; i++) {
        const x = 239 + i * 37 % 63,
          y = 244 - i % 3 * 13 - fill * 55;
        box(x - 8, y, 18, 16, 4, '#dcf6f8bf', '#f9ffff', 1.5);
      }
      if (hot) box(216, 199, 108, 45, 0, red, null);
      box(227, 179, 7, 80, 4, '#ffffff5e', null);
      ctx.restore();
      if (hot) {
        oval(270, 221, 17, 17, gold, cream);
        word('M', 270, 228, 19, '#943021');
      } else if (fill) for (let i = 0; i < 10; i++) oval(241 + i * 17 % 63, 259 - (i * 13 + now * .024) % (fill * 76), 2, 2, '#fff5be99');
      if (!lid) oval(270, 172, 55, 6, hot && fill > .67 ? liquid : '#f5dcad', dark);else {
        if (done('Add straw')) path([[284, 173], [294, 136], [310, 131]], '#df4937', 7);
        box(219, 159, 102, 14, 6, hot ? '#753924' : cream);
        box(211, 169, 118, 10, 4, hot ? dark : light);
      }
    }
    for (let i = 0; i < 4; i++) {
      box(30, 221 - i * 9, 49, 58, 6, cream);
      box(26, 215 - i * 9, 57, 9, 3, hot ? '#a12b1c' : '#76a6b2');
    }
    // Lid dispenser, milk or ice, and the straw pot are interactive stock.
    box(456, 263, 69, 17, 6, steel);
    for (let i = 0; i < (done('Take lid') ? 4 : 5); i++) {
      box(464, 253 - i * 8, 54, 11, 4, hot ? '#7d4630' : cream, dark, 1.8);
      box(460, 258 - i * 8, 62, 7, 3, hot ? '#613725' : light, dark, 1.7);
    }
    if (done('Take lid') && !lid) {
      box(222, 147, 96, 12, 5, hot ? '#753924' : cream);
      box(214, 156, 112, 8, 4, hot ? dark : light);
    }
    if (hot) {
      box(31, 97, 45, 57, 4, '#fff9e6');
      path([[32, 97], [44, 79], [66, 79], [75, 97], [32, 97]], '#815534', 3);
      box(39, 76, 31, 9, 3, cream);
      box(33, 111, 41, 25, 1, '#9fc3c1', null);
      word('MILK', 53, 128, 13, dark);
    } else {
      for (let i = 0; i < 6; i++) box(26 + i % 3 * 17, 90 + Math.floor(i / 3) * 15, 18, 19, 5, '#d9fbff', '#528e9d', 1.7);
      box(24, 111, 58, 42, 7, '#9cc4cb');
      box(19, 106, 68, 10, 4, light);
      word('ICE', 53, 140, 15, dark);
      for (let i = 0; i < 4; i++) {
        path([[478 + i * 8, 125], [470 + i * 12, 73 + i % 2 * 10]], cream, 8);
        path([[478 + i * 8, 125], [470 + i * 12, 73 + i % 2 * 10]], red, 4);
      }
      box(466, 110, 50, 47, 7, red);
      box(464, 107, 54, 9, 3, cream);
    }
    if (!hot && !editable) {
      box(194, 316, 152, 37, 9, cream);
      word(picks.ice === 'No ice' ? 'NO ICE' : 'WITH ICE', 270, 341, 17, dark);
    }
    if (steps[p.index]?.ms) {
      box(363, 177, 22, 90, 6, '#fff3ce', dark, 2);
      box(366, 179, 16, 10, 2, '#d35f38', null);
      box(366, 189, 16, 24, 1, '#39765a', null);
      for (let k = 0; k < 4; k++) path([[368, 194 + k * 5], [380, 190 + k * 5]], '#98c5a3', 1.3);
      const mark = 264 - 84 * level;
      path([[358, mark], [390, mark]], '#fffbed', 7);
      path([[358, mark], [390, mark]], dark, 3);
    }
  } else if (j.type === 'fries') {
    const size = j.variant % 3,
      filled = done('Fill box');
    box(26, 43, 296, 201, 18, steel);
    box(34, 52, 280, 40, 9, red);
    word('FRY', 69, 79, 17, cream);
    oval(287, 71, 9, 9, run ? '#93bf5e' : gold, dark);
    box(40, 104, 268, 109, 12, dark);
    box(48, 111, 252, 95, 9, '#d37a1f', null);
    if (!done('Drain fries')) {
      const drop = run ? 18 : 0;
      if (p.index) batch(172, 157 + drop);
      box(81, 109 + drop, 183, 68, 7, '#dedfbe52');
      for (let x = 90; x < 260; x += 12) path([[x, 113 + drop], [x, 172 + drop]], cream, 1.6);
      for (let y = 122; y < 177; y += 14) path([[84, y + drop], [261, y + drop]], cream, 1.5);
      box(154, 163 + drop, 36, 62, 7, dark);
    }
    for (let i = 0; i < (run ? 40 : 8); i++) oval(56 + i * 61 % 238, 204 - (now * .022 + i * 19) % 85, 2 + i % 4, 2 + i % 4, '#ffd06066', '#ffefa3', 1);
    if (run) steam(171, 116);
    box(337, 43, 180, 202, 13, steel);
    box(346, 53, 162, 91, 9, '#785035');
    if (done('Drain fries') && !filled) {
      ctx.save();
      ctx.translate(428, 121);
      ctx.scale(.8, .8);
      batch(0, 0);
      ctx.restore();
      if (done('Salt')) for (let i = 0; i < 20; i++) oval(384 + i * 33 % 88, 80 + i * 19 % 43, 2, 2, 'white');
    } else word(filled ? 'BOXED' : 'DRAIN', 427, 104, 16, cream);
    if (editable) paintOptions('size');else carton(428, 218, size, filled);
    box(23, 256, 494, 88, 12, '#3d5149');
    Q.meals(runtime.quests).forEach((m, i) => {
      const x = 32 + i * 162,
        part = m.parts.find(t => t.type === 'fries');
      const on = m.orderId === j.orderId;
      box(x, 264, 151, 71, 8, on ? '#fff0c8' : '#253b37', on ? gold : '#63776a', 2);
      word('#' + m.orderId, x + 42, 291, 18, on ? dark : cream);
      word(part.state === 'packed' ? 'Packed' : part.state === 'ready' ? 'Ready' : 'Slot', x + 42, 313, 14, on ? dark : cream);
      if (part.state === 'ready') carton(x + 110, 315, m.variant % 3, true);else word('SML'[m.variant % 3], x + 112, 311, 26, on ? '#ac4727' : '#96b2a3');
    });
  } else {
    box(29, 78, 480, 203, 20, '#6d7672');
    box(23, 66, 494, 200, 18, steel);
    box(33, 77, 474, 171, 12, '#443a35');
    for (let i = 0; i < 20; i++) box(42 + i * 23, 86, 10, 152, 5, '#2c2927', null);
    box(43, 258, 454, 38, 8, red);
    for (let i = 0; i < 4; i++) oval(86 + 37 * i, 277, 11, 11, cream, dark);
    word('GRILL', 433, 284, 19, cream);
    if (p.index < 2) {
      if (run || p.index > 0) {
        const cooked = !!p.index || level > .53;
        oval(268, 176, 100, 48, cooked ? '#67331f' : '#ac5036', dark);
        oval(268, 165, 100, 45, cooked ? '#9d5532' : '#dd8062', dark);
        for (let i = -2; i <= 2; i++) path([[247 + i * 29, 141], [286 + i * 29, 187]], cooked ? '#612c1c' : '#af4831', 6);
        steam(270, 126);
      }
      ctx.save();
      ctx.translate(432, 193);
      ctx.rotate(-.32);
      box(-37, -41, 74, 94, 7, steel);
      for (let i = -1; i <= 1; i++) box(i * 18 - 3, -27, 7, 60, 2, '#58635e', null);
      box(-9, 54, 18, 78, 6, dark);
      ctx.restore();
    } else {
      box(83, 52, 374, 229, 18, '#d18a4b');
      box(96, 64, 348, 203, 12, '#f7bc76', '#ae6b32', 2);
      box(125, 82, 290, 168, 18, cream, '#d28e4e', 2);
      if (!(done('Plain bun') || done('Sesame bun'))) word('Build here', 270, 173, 21, '#a36139');
      if (done('Plain bun') || done('Sesame bun')) box(171, 207, 198, 35, [5, 5, 24, 24], '#e59932');
      if (done('Patty')) patty(270, 182, 209, true);
      if (done('Cheese')) {
        box(165, 170, 210, 13, 6, gold);
        path([[183, 180], [217, 191], [249, 178]], gold, 6);
      }
      if (done('Pickles')) for (let i = 0; i < 4; i++) oval(195 + i * 50, 162, 27, 9, '#84a23d', '#46501f');
      if (done('Lettuce')) for (let i = 0; i < 9; i++) oval(177 + 23 * i, 174, 21, 11, '#82ac38', '#436222');
      if (done('Tomato')) for (let i = 0; i < 3; i++) oval(203 + 67 * i, 157, 39, 11, '#df4d2c', '#94301e');
      if (steps[p.index]?.label === 'House sauce') {
        box(432, 118, 11, 26, 4, cream);
        box(417, 137, 42, 15, 5, gold);
        box(410, 150, 56, 74, 12, red);
        box(411, 170, 54, 30, 4, cream);
        word('Sauce', 438, 190, 14, dark);
      }
      if (done('House sauce')) path([[194, 159], [214, 143], [235, 159], [255, 143], [276, 159], [298, 143], [320, 159], [340, 143]], '#ffbb46', 9);
      if (done('Top bun')) {
        box(168, 90, 204, 61, [55, 55, 9, 9], '#e9982c');
        if (done('Sesame bun')) for (let i = 0; i < 16; i++) oval(194 + i * 57 % 152, 106 + i * 17 % 34, 4, 2, cream);
      }
    }
  }
}

export { counterTarget, drawCounter, highlightCounter, pickAt };
