// SPDX-License-Identifier: AGPL-3.0-only
import { $, multiplayer } from './dom.js';
import { anonymous, displayNick, labelWidth } from './social.js';
import { counter } from './panels.js';
import { updateCamera } from './viewport.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

function socialOverlay(x, y, scale, w, h) {
  const now = Date.now() + (multiplayer ? runtime.serverDelta : 0),
    mate = multiplayer && runtime.partner?.online ? runtime.partner : null;
  const nick = displayNick(),
    name = nick || anonymous;
  $('yourName').textContent = name;
  $('nameLabel').textContent = nick ? 'Edit name · ' + nick : 'Set your name';
  const tag = $('youTag').style;
  const occupied = [],
    pad = 3;
  const block = (x, y, w, h) => occupied.push([x, y, w, h]);
  // Prefer open floor. Nameplates, player sprites and the objective always have priority.
  const signs = E.fixtures.map(f => {
    const width = Math.max(26, (f.w || 1) * 32 - 6) * scale;
    return [x + (f.x + (f.w || 1) / 2 - runtime.s.p.x - .5) * 32 * scale - width / 2, y + ((f.y - runtime.s.p.y) * 32 + 4) * scale, width, 13 * scale];
  });
  function best(options, width, height) {
    const score = ([l, t]) => signs.reduce((sum, [i, j, u, v]) => sum + Math.max(0, Math.min(i + u, l + width) - Math.max(i, l)) * Math.max(0, Math.min(j + v, t + height) - Math.max(j, t)), 0);
    return options.filter(o => free(o, width, height)).sort((a, b) => score(a) - score(b))[0];
  }
  const free = ([l, t], a, b) => l >= pad && t >= pad && l + a <= w - pad && t + b <= h - pad && occupied.every(([i, j, u, v]) => l + a + 2 < i || l > i + u + 2 || t + b + 2 < j || t > j + v + 2);
  const own = [parseFloat(tag.left), parseFloat(tag.top), parseFloat(tag.width), parseFloat(tag.height)];
  block(...own);
  if (runtime.goalBox) block(x + runtime.goalBox.l * scale, y + runtime.goalBox.t * scale, (runtime.goalBox.r - runtime.goalBox.l) * scale, (runtime.goalBox.b - runtime.goalBox.t) * scale);
  const radius = scale * 17;
  block(x - radius, y - radius, radius * 2, radius * 2);
  const controlWidth = w < 600 ? 102 : 164;
  block($('viewToggle').classList.contains('away') ? 0 : w - controlWidth, h - 51, controlWidth, 51);
  const mateEl = $('mateTag'),
    notice = $('mateSignal');
  let mateRect = null;
  mateEl.hidden = true;
  $('mateBubble').hidden = true;
  notice.hidden = true;
  if (mate) {
    const p = mate.p,
      stacked = p.x === runtime.s.p.x && p.y === runtime.s.p.y;
    const mx = x + ((p.x - runtime.s.p.x) * 32 + (stacked ? p.x < 15 ? 17 : -17 : 0)) * scale,
      my = y + (p.y - runtime.s.p.y) * 32 * scale;
    if (mx >= 0 && mx <= w && my >= 0 && my <= h) {
      const text = [Q.rank(p).badge, p.nick || p.name].filter(Boolean).join(' '),
        tw = Math.min(w - 8, 155, labelWidth(text, 13) + 16),
        th = 24;
      const left = Math.min(w - tw - 4, Math.max(4, mx - tw / 2));
      const choices = [[left, my - radius - th - 7], [left, my + radius + 8], [mx + radius + 8, my - 12], [mx - radius - tw - 8, my - 12], [left, own[1] - th - 7], [left, own[1] + own[3] + 7]];
      const pos = best(choices, tw, th);
      if (pos) {
        mateEl.hidden = false;
        mateEl.textContent = text;
        Object.assign(mateEl.style, {
          left: pos[0] + 'px',
          top: pos[1] + 'px',
          width: tw + 'px',
          height: th + 'px'
        });
        mateRect = [...pos, tw, th];
        block(...mateRect);
      }
      block(mx - radius, my - radius, 2 * radius, 2 * radius);
    }
  }
  clearTimeout(runtime.speechWake);
  let next = Infinity;
  function bubble(id, anchor, speech, thought) {
    const el = $(id),
      say = speech?.until > now;
    el.hidden = true;
    if (say) next = Math.min(next, speech.until - now);
    if (!anchor) return false;
    const [l, t, a, b] = anchor,
      mid = l + a / 2;
    const small = scale < .95,
      bw = small ? 32 : 42,
      bh = small ? 28 : 36;
    const above = Math.max(4, Math.min(w - bw - 4, mid - bw / 2)),
      side = Math.max(4, Math.min(h - bh - 4, t + b / 2 - bh / 2));
    const options = [[above, t - bh - 13, 'up'], [l + a + 13, side, 'right'], [l - bw - 13, side, 'left'], [above, t + b + 13, 'down']];
    const place = best(options, bw, bh);
    Object.assign(el.style, {
      width: bw + 'px',
      height: bh + 'px',
      fontSize: (small ? 18 : 23) + 'px'
    });
    if (!place) return false;
    const [emoji, meaning] = say ? Q.signals[speech.code] : thought;
    el.dataset.kind = say ? 'say' : 'think';
    el.dataset.dir = place[2];
    el.hidden = false;
    if (el.firstElementChild.textContent !== emoji) el.firstElementChild.textContent = emoji;
    el.setAttribute('aria-label', (say ? 'Says ' : 'Thinking about ') + meaning);
    el.style.left = place[0] + 'px';
    el.style.top = place[1] + 'px';
    block(place[0], place[1], bw, bh);
    return true;
  }
  const ownSpeech = multiplayer ? runtime.s.p.speech : runtime.localSpeech;
  const mine = () => bubble('myBubble', own, ownSpeech, Q.thought(runtime.s.p, runtime.quests.active, Q.objective(runtime.quests, runtime.s)));
  const mateFirst = !(ownSpeech?.until > now) && mate?.p.speech?.until > now;
  if (!mateFirst) mine();
  if (mate) {
    const msg = mate.p.speech,
      shown = bubble('mateBubble', mateRect, msg, mate.thought || ['🤔', 'Jobs']);
    if (msg?.until > now) {
      const who = mate.p.nick || mate.p.name,
        [emoji, meaning] = Q.signals[msg.code];
      if (msg.until !== runtime.lastHeard) {
        runtime.lastHeard = msg.until;
        $('announce').textContent = who + ' · ' + meaning;
      }
      if (counter.open || !shown || $('jobBoard').open) {
        notice.textContent = who + '  ' + emoji;
        notice.hidden = false;
        const host = counter.open ? $('scene') : $('viewport');
        if (notice.parentNode !== host) host.append(notice);
      }
    }
  }
  if (mateFirst) mine();
  if (Number.isFinite(next)) runtime.speechWake = setTimeout(updateCamera, next + 30);
}

export { socialOverlay };
