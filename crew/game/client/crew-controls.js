// SPDX-License-Identifier: AGPL-3.0-only
import { previewLink } from './manager.js';
import { $ } from './dom.js';
import { enqueue, start } from './crew-network.js';
import { closePanels, lobby, openTeam } from './crew-lobby.js';
import { leaveBoard } from './keyboard.js';
import { openCard } from './time-card.js';
import { boardPick, showJobs } from './queue.js';
import { updateCamera } from './viewport.js';
import { selectItem } from './inventory.js';
import { interact, pickTool } from './interaction.js';
import { runtime } from './state.js';

export function bindCrewControls() {
  $('doors').onclick = () => enqueue({
    op: 'doors'
  });
  $('dinerUrl').onclick = () => $('dinerUrl').select();
  $('copyDiner').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('dinerUrl').value);
      $('notice').textContent = 'Customer link copied.';
    } catch {
      $('dinerUrl').select();
      $('notice').textContent = 'Copy the selected customer link.';
    }
  };
  $('reinvite').onclick = () => enqueue({
    op: 'invite'
  }).then(ok => {
    if (ok) $('notice').textContent = 'Previous link revoked. Share the new link.';
  });
  $('chooseStaff').onclick = () => {
    $('rolePick').hidden = true;
    $('staffSetup').hidden = false;
    $('soloRole').focus();
  };
  $('backRoles').onclick = () => {
    $('staffSetup').hidden = true;
    $('rolePick').hidden = false;
    $('notice').textContent = '';
    $('host').hidden = false;
    $('chooseStaff').focus();
  };
  if (previewLink) $('host').textContent = 'Host manager playtest';
  $('host').onclick = () => start({
    op: 'create', ...(previewLink ? { preview: true } : {})
  });
  $('joinForm').onsubmit = ev => {
    ev.preventDefault();
    const invite = $('linkField').value.trim().split('#join=').pop();
    if (!/^[a-f0-9]{32}$/.test(invite)) {
      $('notice').textContent = 'Check the invite link and try again.';
      return;
    }
    start({
      op: 'join',
      invite
    });
  };
  $('goPlay').onclick = () => {
    lobby.close();
    leaveBoard();
    if (runtime.paper || runtime.s.done) openCard();
  };
  $('leave').onclick = () => {
    if (confirm(runtime.me ? 'Leave this room? You will need another invite to return.' : 'Close this restaurant for the whole crew?')) enqueue({
      op: 'leave'
    });
  };
  $('team').onclick = $('teamMenu').onclick = openTeam;
  $('copyInvite').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('inviteField').value);
      $('notice').textContent = 'Invite link copied.';
    } catch {
      $('inviteField').select();
      $('notice').textContent = 'Copy the selected link.';
    }
  };
  $('inviteField').onclick = () => $('inviteField').select();
  lobby.oncancel = e => {
    if (!runtime.session) e.preventDefault();
  };
  $('mobileMenu').onclick = () => {
    const open = document.documentElement.dataset.menu !== 'open';
    closePanels();
    if (open) {
      document.documentElement.dataset.menu = 'open';
      $('mobileMenu').setAttribute('aria-expanded', 'true');
    }
  };
  $('mobileJobs').onclick = () => {
    const open = !$('jobBoard').open;
    closePanels();
    if (open) showJobs();
  };
  $('inspectToggle').onclick = () => {
    const open = document.documentElement.dataset.inspect !== 'open';
    closePanels();
    if (open) {
      document.documentElement.dataset.inspect = 'open';
      $('inspectToggle').setAttribute('aria-expanded', 'true');
    }
  };
  $('mobileRest').onclick = () => enqueue({
    op: 'rest'
  });
  $('viewToggle').onclick = () => {
    runtime.mapFocus = !runtime.mapFocus;
    $('viewToggle').textContent = runtime.mapFocus ? '−' : '＋';
    $('viewToggle').setAttribute('aria-pressed', String(runtime.mapFocus));
    $('viewToggle').setAttribute('aria-label', runtime.mapFocus ? 'Show full restaurant' : 'Zoom in on player');
    updateCamera();
  };
  document.addEventListener('pointerdown', () => runtime.pointerBusy = true, true);
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => runtime.pointerBusy = false, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || lobby.open || !runtime.session) return;
    const d = b.dataset;
    if (d.job) boardPick(Number(d.job));
    if (d.equip) selectItem(d.equip, Number(d.hand));
    if (d.collect) pickTool(d.collect, d.rack);
    if (d.station) interact(d.station);
    if (d.place) enqueue({
      op: 'drop',
      item: d.place,
      rack: d.rack
    });
    if (d.clean) enqueue({
      op: 'clean',
      item: d.clean
    });
    if (d.refill) enqueue({
      op: 'refill',
      item: d.refill
    });
  });
  // One immediate tile per tap. Drive held movement independently of OS key repeat.
}
