// SPDX-License-Identifier: AGPL-3.0-only
import { $, multiplayer } from './dom.js';
import { enqueue } from './crew-network.js';
import { updateCamera } from './viewport.js';
import { render } from './hud.js';
import { runtime } from './state.js';
import { E, Q } from '../engine.js';

const social = $('social');

const nickInput = $('nickname');

const anonymous = 'YOU';

const textMeter = document.createElement('canvas').getContext('2d');

let savedNick = '';

function displayNick() {
  return multiplayer ? runtime.s.p.nick || '' : savedNick;
}

function labelWidth(n, size) {
  textMeter.font = '800 ' + size + 'px Arial,sans-serif';
  return Math.ceil(textMeter.measureText(n).width + size * .03 * Array.from(n).length + 3);
}

function openSocial(event) {
  nickInput.value = displayNick();
  $('nameError').textContent = '';
  social.showModal();
  if (event.currentTarget.id !== 'talk') nickInput.focus();
}

const cleanNick = v => v.normalize('NFC').trim().replace(/ +/g, ' ');

const invalidName = 'Use up to 12 characters, starting with a letter or number.';

export function bindSocial() {
  if (!multiplayer) try {
    const n = localStorage.getItem('mock-solo-name');
    if (Q.nameOK(n)) savedNick = n;
  } catch {}
  $('dismiss').onclick = () => social.close();
  social.onclick = e => {
    if (e.target === social) {
      const r = social.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) social.close();
    }
  };
  for (const id of ['talk', 'editName', 'menuName']) $(id).onclick = openSocial;
  $('nameForm').onsubmit = async e => {
    e.preventDefault();
    const nick = cleanNick(nickInput.value);
    if (!Q.nameOK(nick)) {
      $('nameError').textContent = invalidName;
      return;
    }
    if (multiplayer) {
      $('keepName').disabled = true;
      const ok = await enqueue({
        op: 'rename',
        nick
      });
      $('keepName').disabled = false;
      if (!ok) {
        $('nameError').textContent = 'Could not save your name. Please retry.';
        return;
      }
    } else {
      savedNick = nick;
      try {
        if (nick) localStorage.setItem('mock-solo-name', nick);else localStorage.removeItem('mock-solo-name');
      } catch {}
    }
    social.close();
    updateCamera();
  };
  Q.signals.forEach(([emoji, label], code) => {
    const button = document.createElement('button'),
      face = document.createElement('span');
    button.type = 'button';
    face.className = 'emojiFace';
    face.textContent = emoji;
    face.setAttribute('aria-hidden', 'true');
    button.append(face, label);
    button.onclick = () => {
      social.close();
      $('jobBoard').open = false;
      document.documentElement.dataset.menu = 'closed';
      $('mobileMenu').setAttribute('aria-expanded', 'false');
      if (multiplayer) enqueue({
        op: 'say',
        code
      });else {
        runtime.localSpeech = {
          code,
          until: Date.now() + Q.sayMs
        };
        if (code === 0) {
          E.greet(runtime.s);
          render();
        } else updateCamera();
      }
    };
    $('signalGrid').append(button);
  });
}

export { anonymous, cleanNick, displayNick, invalidName, labelWidth, social };
