// SPDX-License-Identifier: AGPL-3.0-only
import { $ } from './dom.js';
import { placePlayerTag } from './marker.js';
import { socialOverlay } from './bubbles.js';
import { runtime } from './state.js';
import { E } from '../engine.js';

let layoutMode = null;

const crewAnchor = document.createComment('crew panel');

function applyLayout() {
  if (layoutMode) return;
  layoutMode = 'mobile';
  document.documentElement.dataset.layout = 'mobile';
  $('shiftOptions').querySelector('summary').after($('crewPanel'));
  $('shiftOptions').append($('controlHint'), $('desktopVerbs'), $('stats'), document.querySelector('footer'));
  $('jobBoard').open = false;
  document.documentElement.dataset.menu = 'closed';
  document.documentElement.dataset.inspect = 'closed';
}

function controlMode(touch) {
  document.documentElement.dataset.input = touch ? 'touch' : 'desktop';
  $('modeBadge').textContent = touch ? 'Touch' : 'Keyboard / mouse';
  $('controlHint').textContent = touch ? 'Swipe the map to walk · Tap a nearby station to work.' : 'Click to walk · click a nearby station to work · WASD / arrows / E.';
}

const coarse = matchMedia('(any-pointer: coarse)');

const map = $('map');

const inputSurface = $('viewport');

function fittedMapRect(width, height, left = 0, top = 0) {
  const scale = Math.min(width / (E.WIDTH * 32), height / (E.HEIGHT * 32)),
    w = E.WIDTH * 32 * scale,
    h = E.HEIGHT * 32 * scale;
  return {
    width: w,
    height: h,
    left: left + (width - w) / 2,
    top: top + (height - h) / 2,
    scale
  };
}

function updateCamera() {
  const img = $('mapImage'),
    vp = $('viewport');
  $('edgeMarker').hidden = true;
  const w = vp.clientWidth,
    h = vp.clientHeight;
  if (w > 0 && h > 0) {
    const r = fittedMapRect(w, h),
      scale = r.scale * (runtime.mapFocus ? 1.75 : 1),
      mw = E.WIDTH * 32 * scale,
      mh = E.HEIGHT * 32 * scale,
      px = (runtime.s.p.x + .5) * 32 * scale,
      py = (runtime.s.p.y + .5) * 32 * scale;
    const left = mw <= w ? (w - mw) / 2 : Math.max(w - mw, Math.min(0, w / 2 - px)),
      top = mh <= h ? (h - mh) / 2 : Math.max(h - mh, Math.min(0, h / 2 - py));
    placePlayerTag(left + px, top + py, scale, w, h);
    $('peopleBtn').classList.toggle('away', $('viewToggle').classList.contains('away'));
    socialOverlay(left + px, top + py, scale, w, h);
    Object.assign(img.style, {
      width: mw + 'px',
      height: mh + 'px',
      left: left + 'px',
      top: top + 'px'
    });
    for (const [k, v] of Object.entries({
      width: mw,
      height: mh,
      left,
      top
    })) vp.style.setProperty('--map-' + k, v + 'px');
  }
  try {
    const frame = map.toDataURL('image/png');
    if (frame.length < 100) throw Error('Empty frame');
    if (img.getAttribute('src') !== frame) img.src = frame;
  } catch (e) {
    document.documentElement.dataset.mapFallback = 'canvas';
  }
}
// A canvas fitted with object-fit:contain has letterboxed margins. Convert touches using the actual drawing, not the outer element.

// A canvas fitted with object-fit:contain has letterboxed margins. Convert touches using the actual drawing, not the outer element.
function mapContentRect() {
  const surface = layoutMode === 'mobile' && document.documentElement.dataset.mapFallback !== 'canvas' ? $('mapImage') : map,
    b = surface.getBoundingClientRect();
  return {
    width: b.width,
    height: b.height,
    left: b.left,
    top: b.top
  };
}

export function bindViewport() {
  $('crewPanel').before(crewAnchor);
  applyLayout();
  controlMode(coarse.matches || navigator.maxTouchPoints > 0);
  coarse.addEventListener?.('change', e => controlMode(e.matches));
  $('mapImage').addEventListener('error', () => {
    document.documentElement.dataset.mapFallback = 'canvas';
  });
  $('mapImage').addEventListener('load', () => {
    document.documentElement.dataset.mapFallback = 'image';
  });
}

export { applyLayout, controlMode, inputSurface, mapContentRect, updateCamera };
