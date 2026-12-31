// SPDX-License-Identifier: AGPL-3.0-only
import { isId } from './storage.js';
import { card } from './time-card.js';
import { $ } from './dom.js';
import { closePanels, lobby, roster, saveSession, showLobby, toast } from './crew-lobby.js';
import { shortJob } from './queue.js';
import { render } from './hud.js';
import { cleanNick, invalidName } from './social.js';
import { leaveBoard } from './keyboard.js';
import { runtime } from './state.js';
import { Q } from '../engine.js';

async function request(body, auth) {
  const headers = {
    'content-type': 'application/json',
    'x-crew': '1'
  };
  if (auth) headers['x-crew-session'] = auth;
  const res = await fetch('/crew', {
    method: 'POST',
    body: JSON.stringify(body),
    headers,
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(9000)
  });
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error('Service temporarily unavailable.');
  const data = await res.json();
  if (!res.ok) throw Object.assign(Error(data.error || 'Please retry.'), {
    status: res.status
  });
  return data;
}

function applyState(data, op) {
  if (data.serverNow) runtime.serverDelta = data.serverNow - Date.now();
  const wasDone = runtime.quests.active?.done,
    prior = runtime.partner?.online;
  const previous = runtime.quests.active?.jobId;
  if (runtime.s.lane !== data.s.lane) {
    ++runtime.walkToken;
    runtime.guideId = null;
    runtime.feedback = { kind: 'info', text: 'Check the board for open jobs.' };
    closePanels();
  }
  runtime.s = data.s;
  runtime.quests = data.q;
  runtime.mates = data.others || [];
  runtime.partner = runtime.mates.find(m => m.online && m.p.speech) || runtime.mates.find(m => m.online) || runtime.mates[0] || null;
  runtime.me = data.me;
  runtime.paper = data.memo || null;
  if (card.open && !runtime.paper && data.ok && ['resume', 'next'].includes(op)) card.close();
  // Only the response that opens the counter carries the secret. A generation
  // change invalidates the local copy, including when another host tab rotates it.
  const session = runtime.session;
  if (session.doorId !== data.doorId || data.door) {
    session.doorId = data.doorId;
    session.door = isId(data.door) ? data.door : null;
    saveSession();
  }
  $('dining').hidden = !!runtime.me;
  $('dinerLink').hidden = !session.door;
  $('doors').textContent = data.doorId ? 'Close customer link' : 'Open for orders';
  $('linkHelp').hidden = !data.doorId || !!session.door;
  $('dinerUrl').value = session.door ? location.origin + '/order#' + session.room + '.' + session.door : '';
  if (runtime.s.thanks?.to === runtime.me && runtime.s.thanks.at !== runtime.session.thanked) {
    runtime.session.thanked = runtime.s.thanks.at;
    toast('📦 ' + runtime.s.thanks.by + ' cleared your cart!');
  }
  runtime.personal = data.points;
  runtime.seq = data.seq;
  if (!data.invited && runtime.session.invite) {
    delete runtime.session.invite;
    saveSession();
  }
  if (data.invite) {
    runtime.session.invite = data.invite;
    saveSession();
  }
  if (runtime.partner?.online && !prior && op === 'poll') toast((runtime.partner.p.nick || runtime.partner.p.name) + ' joined your shift');
  if (data.feedback) runtime.feedback = {
    kind: data.ok ? 'success' : 'blocked',
    text: data.feedback
  };
  if (op === 'claim' && data.ok) closePanels();
  if (data.ok && ['pickup', 'work', 'drop', 'refill', 'clean', 'use'].includes(op)) closePanels();
  if (previous && previous !== runtime.quests.active?.jobId && op !== 'claim' && data.ok && runtime.quests.active && !runtime.quests.active.done && op !== 'queue' && op !== 'tables') {
    ++runtime.walkToken;
    closePanels();
    toast('Up next · ' + shortJob(Q.activeJob(runtime.quests)));
  } else if (!wasDone && runtime.quests.active?.done && data.ok) toast(data.feedback || 'Job complete');
  if (data.ok === false) toast(data.feedback);
  if (data.ok && op === 'step' && runtime.feedback.kind === 'blocked') runtime.feedback = {
    kind: 'info',
    text: ''
  };
  if (runtime.s.done) closePanels();
  roster();
  render();
}

async function start(body) {
  if (runtime.session) return;
  $('notice').textContent = 'Connecting…';
  $('host').disabled = $('joinBtn').disabled = true;
  try {
    const nick = cleanNick($('lobbyName').value);
    if (!Q.nameOK(nick)) {
      $('notice').textContent = invalidName;
      $('lobbyName').focus();
      return;
    }
    const d = await request({
      ...body,
      nick
    });
    $('lobbyName').value = '';
    runtime.session = {
      room: d.room,
      token: d.token,
      until: Date.now() + 3600000,
      invite: d.invite
    };
    saveSession();
    $('notice').textContent = '';
    $('linkField').value = '';
    applyState(d, body.op);
    if (body.op === 'join') {
      lobby.close();
      leaveBoard();
    } else showLobby();
  } catch (e) {
    if (body.op === 'join' && $('linkField').hidden) {
      $('linkField').hidden = $('backRoles').hidden = $('host').hidden = false;
      $('pasteInvite').querySelector('summary').hidden = false;
      $('soloRole').hidden = false;
    }
    $('notice').textContent = e.status ? e.message : 'Could not connect. Please try again.';
  } finally {
    $('host').disabled = $('joinBtn').disabled = false;
  }
}

export { request, applyState, start };
