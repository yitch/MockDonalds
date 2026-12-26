// SPDX-License-Identifier: AGPL-3.0-only
import { restoreCrew } from './storage.js';
import { $ } from './dom.js';
import { render } from './hud.js';
import { key, openTeam, showLobby } from './crew-lobby.js';
import { enqueue } from './crew-network.js';
import { runtime } from './state.js';
import { E } from '../engine.js';

const incoming = location.hash.slice(1);

export function bindCrewStart() {
  $('profile').innerHTML = E.profiles.map((p, i) => '<option value="' + i + '">' + p.name + '</option>').join('');
  render();
  window.addEventListener('hashchange', () => {
    const code = location.hash.slice(1);
    if (!code) return;
    history.replaceState(null, '', location.pathname);
    if (!/^join=[a-f0-9]{32}$/.test(code)) return;
    if (runtime.session) {
      openTeam();
      $('notice').textContent = 'Open the new invite in a separate tab to keep this session.';
      return;
    }
    $('host').hidden = true;
    $('notice').textContent = '';
    $('linkField').value = code.slice(5);
    showLobby();
  });
  if (incoming) history.replaceState(null, '', location.pathname);
  if (/^join=[a-f0-9]{32}$/.test(incoming)) {
    $('linkField').value = incoming.slice(5);
    $('host').hidden = true;
    $('joinBtn').textContent = 'Join';
    showLobby();
  } else {
    runtime.session = restoreCrew(key);
    if (runtime.session) enqueue({
      op: 'poll'
    }).then(ok => {
      if (ok && (!runtime.partner || !runtime.quests.started)) openTeam();else if (!ok && runtime.session) openTeam();
    });else showLobby();
  }
  setInterval(() => {
    if (runtime.session && !document.hidden && !runtime.pending && (!runtime.failed || Date.now() - runtime.lastSent > Math.min(15000, 1000 * runtime.failed))) {
      runtime.lastSent = runtime.failed ? Date.now() : runtime.lastSent;
      enqueue({
        op: 'poll'
      });
    }
  }, 850);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && runtime.session) enqueue({
      op: 'poll'
    });
  });
}
