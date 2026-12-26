// SPDX-License-Identifier: AGPL-3.0-only
import { c } from './dom.js';

const T = 32;

const rect = (x, y, w, h, col) => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
};

function ellipse(x, y, rx, ry, fill, stroke = null) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 1;
    c.stroke();
  }
}

function line(x, y, x2, y2, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
  c.lineCap = 'butt';
}

function shape(points, color, outline = '#302a26') {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (outline) {
    c.strokeStyle = outline;
    c.lineWidth = 1;
    c.stroke();
  }
}

export function bindDrawing() {
  c.setTransform(2, 0, 0, 2, 0, 0);
}

export { T, ellipse, line, rect, shape };
