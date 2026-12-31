// SPDX-License-Identifier: AGPL-3.0-only
import { previewLink } from './manager.js';
import { store } from './storage.js';
import { $, c } from './dom.js';
import { T } from './drawing.js';
import { equipmentArt, sprite } from './sprites.js';
import { peopleBook } from './people.js';
import { card } from './time-card.js';
import { endSupply } from './stockroom.js';
import { board } from './panels.js';
import { social } from './social.js';
import { exitKitchen } from './kitchen.js';
import { render } from './hud.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

let toastTimer;

const lobby = $('lobby');

const key = 'crew-shift-18';

function toast(t) {
  $('toast').textContent = t;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').hidden = true, 3200);
}

function drawPartner() {
  for (const mate of runtime.mates) {
    if (!mate.online) continue;
    const p = mate.p,
      x = p.x * T,
      y = p.y * T;
    c.save();
    if (p.x === runtime.s.p.x && p.y === runtime.s.p.y) c.translate(x < 480 ? 17 : -17, 0);
    sprite(x, y, p.skin, p.shirt, p.hair, p.dir, Math.round(23 + (p.height - 150) / 5), p.style);
    if (p.equipped !== 'none') equipmentArt(p.equipped, x + 27, y + 18, .95, true, 0);
    if (mate !== runtime.partner || runtime.s.ops) {
      c.fillStyle = '#153f38';
      c.fillRect(x - 6, y - 10, 44, 10);
      c.font = 'bold 8px system-ui';
      c.textAlign = 'center';
      c.fillStyle = 'white';
      c.fillText((p.speech ? Q.signals[p.speech.code][0] + ' ' : '') + (p.nick || p.name), x + 16, y - 2, 42);
    }
    c.restore();
  }
}

function saveSession() {
  store(key, runtime.session);
}

function showLobby() {
  $('welcome').hidden = !!runtime.session;
  $('roomView').hidden = !runtime.session;
  if (!runtime.session) {
    const invited = $('host').hidden;
    const testing = previewLink && !invited;
    $('rolePick').hidden = invited || testing;
    $('staffSetup').hidden = !$('rolePick').hidden;
    $('setupTitle').textContent = invited ? 'Join as service staff' : testing ? 'Manager playtest' : 'Service staff';
    $('multiTitle').hidden = $('soloRole').hidden = invited;
    $('soloRole').href = testing ? '/solo?playtest=manager' : '/solo';
    $('soloRole').textContent = testing ? 'Solo manager playtest' : 'Play solo';
    $('pasteInvite').hidden = testing;
    $('pasteInvite').open = invited;
    $('linkField').hidden = invited;
    $('joinBtn').textContent = invited ? 'Join as service staff' : 'Join';
    $('pasteInvite').querySelector('summary').hidden = invited;
    $('backRoles').hidden = invited || testing;
  }
  if (!lobby.open) lobby.showModal();
}

function openTeam() {
  closePanels();
  $('notice').textContent = '';
  showLobby();
}

function closePanels() {
  document.documentElement.dataset.menu = 'closed';
  document.documentElement.dataset.inspect = 'closed';
  $('mobileMenu').setAttribute('aria-expanded', 'false');
  $('inspectToggle').setAttribute('aria-expanded', 'false');
  $('jobBoard').open = false;
}

function disconnected(message) {
  peopleBook.close();
  card.close();
  runtime.paper = null;
  runtime.mates = [];
  endSupply();
  runtime.guideId = null;
  board.close();
  social.close();
  runtime.lastHeard = 0;
  exitKitchen();
  $('host').hidden = false;
  $('inviteField').value = '';
  $('dinerUrl').value = '';
  $('linkField').value = '';
  runtime.walkToken++;
  runtime.session = null;
  saveSession();
  runtime.partner = null;
  runtime.me = 0;
  runtime.seq = 0;
  runtime.s = E.create();
  runtime.quests = Q.newState();
  Q.sync(runtime.quests, runtime.s);
  runtime.feedback = {
    kind: 'info',
    text: ''
  };
  closePanels();
  render();
  showLobby();
  $('notice').textContent = message;
}

function roster() {
  const role = runtime.s.office?.owner === runtime.me ? 'Manager' : 'Service staff';
  $('roomTitle').textContent = role + ' · Private room';
  $('invitations').hidden = !!runtime.me;
  $('roster').replaceChildren();
  for (const m of [{
    p: runtime.s.p,
    seat: runtime.me,
    online: true,
    off: !!runtime.paper,
    points: runtime.personal
  }, ...runtime.mates]) {
    const el = document.createElement('div'),
      rank = Q.rank(m.p);
    const job = E.fixtures.find(f => f.id === m.job)?.label;
    const managing = m.manager || runtime.s.office?.owner === m.seat;
    const duty = m.off ? 'Off duty' : !m.online ? 'Away' : managing ? 'Manager' : job || rank.name;
    el.textContent = [rank.badge, (m.p.nick || m.p.name) + (m.seat === runtime.me ? ' (you)' : ''), '·', duty, '·', m.points + ' pts'].filter(Boolean).join(' ');
    $('roster').append(el);
  }
  $('team').textContent = (runtime.paper ? 0 : 1) + runtime.mates.filter(m => m.online).length + '/4';
  $('team').title = 'Crew and invitations';
  $('reinvite').hidden = !!runtime.me || runtime.mates.length === 3 && !runtime.mates.some(m => m.replaceable);
  $('inviteBlock').hidden = !runtime.session?.invite;
  $('reinvite').textContent = runtime.session?.invite ? 'Replace unused link' : 'Invite another teammate';
  if (!$('inviteBlock').hidden) $('inviteField').value = location.origin + '/#join=' + runtime.session.invite;else $('inviteField').value = '';
  $('crewHint').textContent = runtime.quests.started ? 'Team score · ' + runtime.s.score + ' pts. The clock keeps running.' : 'Pick up a tool, work at a station or pin a job to start the shared clock.';
  $('goPlay').textContent = runtime.quests.started ? 'Back to floor' : 'Enter restaurant';
  $('leave').textContent = runtime.me ? 'Leave room' : 'Close room for the whole crew';
}

export { closePanels, disconnected, drawPartner, key, lobby, openTeam, roster, saveSession, showLobby, toast };
