// SPDX-License-Identifier: AGPL-3.0-only
import { $ } from './dom.js';

const counter = $('counter');

function orderIcon(type) {
  const art = {
    pack: '<path fill="#f2bd6b" d="M5 9H35V37H5Z"/><path d="M5 17H35M15 8Q20 -2 25 8" fill="none"/><path stroke="#236452" stroke-width="4" fill="none" d="M12 25L18 31L28 21"/>',
    hot: '<path fill="none" d="M13 10Q8 6 13 3M20 10Q15 6 20 3M27 10Q22 6 27 3"/><path fill="#bd3928" d="M8 16H32L29 37H11Z"/><rect x="6" y="12" width="28" height="6" rx="2" fill="#693d28"/><circle fill="#ffce60" cx="20" cy="26" r="5"/>',
    cold: '<path fill="#a5d0d5" d="M8 13H33L29 37H12Z"/><path fill="#ac5634" d="M10 22H31L29 37H12Z"/><path fill="none" d="M21 14L25 5H33"/><rect x="6" y="11" width="29" height="5" rx="2" fill="#fff"/>',
    fries: '<path fill="#ffbe37" d="M10 26L4 6L10 5L14 16V2H20V14L24 4L29 5L27 16L32 6L37 9L31 27Z"/><path fill="#cb3924" d="M4 16Q20 25 36 16L32 37H8Z"/><circle cx="20" cy="28" r="4" fill="#ffda73"/>',
    burger: '<rect x="4" y="23" width="32" height="11" rx="5" fill="#eda440"/><rect x="3" y="18" width="34" height="9" rx="4" fill="#8c4824"/><path fill="#84ae3d" d="M2 15H38V21L31 19L24 22L19 19L10 21L2 20Z"/><path fill="#ffba45" d="M3 16Q4 4 20 4Q36 4 37 16Z"/>'
  };
  return '<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#67311c" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + art[type] + '</svg>';
}

const board = $('orders');

export { board, counter, orderIcon };
