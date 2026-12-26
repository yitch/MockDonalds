// SPDX-License-Identifier: AGPL-3.0-only
import { $ } from './dom.js';
import { arrangeCases, finishSupply, moveCarton } from './stockroom.js';
import { Q } from '../engine.js';

const storeDialog = $('storeroom');

const stage = $('supplyStage');

const storeSVG = (w, h, body) => '<svg aria-hidden="true" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';

const storeText = (x, y, text, size = 18, color = '#44291f') => '<text x="' + x + '" y="' + y + '" fill="' + color + '" text-anchor="middle" font-size="' + size + '">' + text + '</text>';

const storeBox = (x, y, w, h, fill, r = 4, stroke = 'none') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>';

const storeDot = (x, y, r, fill, line = '#392b25') => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" stroke="' + line + '" stroke-width="2.5"/>';

function storePlace(el, x, y, w, h) {
  Object.assign(el.style, {
    left: x / 6.4 + '%',
    top: y / 3.54 + '%',
    width: w / 6.4 + '%',
    height: h / 3.54 + '%'
  });
}

function storeButton(name, art, onClick) {
  const el = document.createElement('button');
  el.setAttribute('aria-label', name);
  el.innerHTML = art;
  el.onclick = onClick;
  stage.append(el);
  return el;
}

function storeBackdrop() {
  let art = '<defs><pattern id="mesh" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#324549"/><path d="M0 32V0H32" fill="none" stroke="#405457" stroke-width="3"/></pattern></defs>';
  art += storeBox(0, 0, 640, 354, 'url(#mesh)', 0);
  for (const x of [8, 616]) {
    art += storeBox(x, 0, 16, 354, '#8ea3a0', 0, '#273535');
    for (let y = 13; y < 354; y += 26) art += storeBox(x + 4, y, 8, 14, '#384445', 3);
  }
  return art;
}

function syrupRack(r) {
  const {
      col,
      ends
    } = r.plan,
    port = i => 120 + i * 200;
  const kinds = ['Cola', 'Lemon', 'Orange'],
    target = r.item === 'cola' ? 0 : 1;
  let art = storeBackdrop();
  for (let i = 0; i < 3; i++) {
    const x = port(i),
      k = (i - col + target + 3) % 3;
    const ink = ['#8c3026', '#365c42', '#a54817'][k];
    art += storeBox(x - 87, 17, 174, 116, '#b7834a', 6, '#412e22') + storeBox(x - 87, 12, 174, 112, '#d9a866', 6, '#533622') + storeBox(x - 85, 13, 170, 10, '#f1c98b') + storeBox(x - 13, 13, 26, 110, '#bd8a49', 1) + storeBox(x - 78, 28, 156, 49, i === col ? '#ffcf53' : '#fff1cd', 5, ink) + storeDot(x - 53, 52, 15, ink, ink) + storeText(x - 53, 59, ['◆', '●', '▲'][k], 19, '#fff4c9') + storeText(x + 17, 60, kinds[k], 24, ink) + storeText(x - 55, 103, 'BIB', 14, '#815827');
    for (let n = 0; n < 12; n++) art += storeBox(x + 37 + 3 * n, 89, n % 2 ? 1 : 2, 17, '#65462c', 0);
  }
  art += storeBox(4, 124, 632, 17, '#8a9f9e', 2, '#243436') + storeBox(6, 124, 628, 5, '#dbdfcd', 1);
  const pipes = [];
  for (let i = 0; i < 3; i++) {
    const x = port(i),
      end = port(ends[i]);
    const d = 'M' + x + ' 116 C' + x + ' ' + (172 + i * 49) + ' ' + end + ' ' + (169 + i * 46) + ' ' + end + ' 291';
    pipes.push(d);
    for (const [width, color] of [[26, '#24312e'], [19, '#758f8e'], [12, '#a6bfbb'], [4, '#d5e4da']]) art += '<path d="' + d + '" stroke="' + color + '" stroke-width="' + width + '" fill="none"/>';
    art += storeDot(x, 105, 21, '#5c4434') + storeDot(x, 105, 15, i === col ? '#ffd043' : '#f3e2be') + storeDot(x, 105, 8, '#495852') + storeBox(x - 10, 105, 20, 38, '#afc4bb', 5, '#33403d') + storeBox(x - 16, 117, 32, 14, i === col ? '#ffbe2a' : '#e2e8dc', 3, '#3b3e34');
  }
  art += storeBox(39, 281, 562, 58, '#516262', 12, '#1f2826') + storeBox(43, 283, 554, 8, '#a3b5aa', 4);
  art += '<path id="syrupTrace" class="trace" d="' + pipes[col] + '" stroke="#ffcf42" stroke-linecap="round" stroke-width="9" fill="none" opacity="0"/>';
  stage.innerHTML = storeSVG(640, 354, art);
  r.plugs = [0, 1, 2].map(i => {
    const letter = 'ABC'[i];
    const el = storeButton('Connect hose ' + letter, storeSVG(100, 88, storeBox(35, 2, 30, 28, '#bac7be', 4, '#253133') + storeDot(50, 49, 35, '#809595') + storeDot(50, 49, 29, '#fff0c1') + storeText(50, 59, letter, 31)), () => {
      if (r.busy || r.done) return;
      if (i !== ends[col]) {
        el.classList.add('nudge');
        setTimeout(() => el.classList.remove('nudge'), 300);
        $('supplyCue').textContent = 'A little fizz! Follow the moving bubbles.';
        traceSyrup(r);
        return;
      }
      traceSyrup(r);
      finishSupply(r, [i]);
    });
    storePlace(el, port(i) - 50, 256, 100, 88);
    return el;
  });
  $('supplyCue').textContent = 'Follow the yellow outlet to its hose. Tap A, B or C.';
}

function traceSyrup(r) {
  $('syrupTrace').setAttribute('opacity', '1');
  r.plugs[r.plan.ends[r.plan.col]].classList.add('lit');
}

function caseArt(label, goal = false, taken = false) {
  const ink = goal ? '#175647' : '#6b4428',
    paper = goal ? '#fff0b4' : '#f7ddb0';
  let art = storeBox(4, 6, 126, 77, '#9a6035', 6, '#402e24') + storeBox(3, 3, 126, 73, goal ? '#f1b648' : '#d9a56d', 5, '#4b3324') + storeBox(6, 5, 120, 9, '#f2c98f', 2) + storeBox(55, 4, 22, 71, '#c98a46', 1) + storeBox(11, 17, 110, 38, goal ? '#185746' : paper, 4) + storeText(66, 42, taken ? '✓' : label, label.length > 7 ? 17 : 20, goal ? '#fff4cb' : ink) + storeText(29, 70, '↑↑', 16, ink);
  for (let i = 0; i < 11; i++) art += storeBox(84 + i * 3, 59, i % 3 ? 1 : 3, 11, ink, 0);
  return storeSVG(132, 86, art);
}

function storeRack(r) {
  let art = storeBackdrop();
  for (const y of [23, 299]) {
    art += storeBox(6, y, 456, 17, '#849b9b', 2, '#223636') + storeBox(7, y, 454, 5, '#cdd8cc', 2);
  }
  art += storeBox(450, 0, 13, 354, '#8ca19d', 2, '#253632');
  for (let i = 0; i < 3; i++) art += storeBox(53 + i * 139, 312, 88, 28, '#ffca58') + storeText(97 + i * 139, 333, '0' + (i + 1), 19);
  art += storeBox(476, 64, 129, 230, '#26373c', 9, '#172627') + storeText(540, 47, 'CART', 22, '#ffe0a5');
  for (const y of [83, 185]) art += storeBox(483, y, 116, 78, '#3e5357', 6, '#708989');
  for (const x of [493, 586]) art += storeDot(x, 314, 14, '#233032') + storeDot(x, 314, 6, '#cbd1bf');
  art += storeBox(469, 280, 142, 22, '#d55330', 6, '#4b2d1d') + storeBox(472, 281, 136, 7, '#ffb755');
  stage.innerHTML = storeSVG(640, 354, art);
  r.shelf = Q.shelfState(r.plan);
  r.nodes = [];
  r.moves = [];
  const items = ['Cups', 'Straws', 'Salt', 'Lids', 'Bags', 'Towels', 'Tea', 'Sugar', 'Trays'];
  for (let lane = 0; lane < 3; lane++) for (let row = 0; row <= r.shelf.heights[lane]; row++) {
    const goal = lane === r.plan.col && !row;
    const label = goal ? {
      fries: 'Fries',
      sauce: 'Sauce',
      liner: 'Liners'
    }[r.item] : items[(lane * 3 + row + r.plan.round) % items.length];
    const node = {
      lane,
      row,
      label,
      goal
    };
    node.el = storeButton(label, caseArt(label, goal), () => moveCarton(r, node));
    r.nodes.push(node);
  }
  if (r.tidy) r.shelf = structuredClone(r.tidy.shelf);
  arrangeCases(r);
}

export { caseArt, stage, storeDialog, storePlace, storeRack, syrupRack, traceSyrup };
