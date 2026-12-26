// SPDX-License-Identifier: AGPL-3.0-only
import { customerSession, forgetCustomer } from './storage.js';
const $ = id => document.getElementById(id);
const session = customerSession();
if (!session) $('note').textContent = 'Use the customer link from your host.';else {
  const {
    room,
    door,
    customer
  } = session;
  let timer,
    busy = false;
  async function send(variant) {
    if (busy) return;
    busy = true;
    clearTimeout(timer);
    $('submitOrder').disabled = true;
    try {
      const res = await fetch('/crew', {
        method: 'POST',
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        headers: {
          'content-type': 'application/json',
          'x-crew': '1'
        },
        body: JSON.stringify({
          room,
          door,
          customer,
          op: variant == null ? 'status' : 'order',
          variant
        }),
        signal: AbortSignal.timeout(8000)
      });
      const r = await res.json();
      if (!res.ok) {
        if (res.status === 403) {
          forgetCustomer();
          $('menu').hidden = $('receipt').hidden = true;
          $('note').textContent = 'Counter closed. Ask your host for a current customer link.';
          return;
        }
        throw Error(r.error || 'Try again in a moment.');
      }
      const served = r.status === 'Served';
      $('menu').hidden = !!r.orderId;
      $('receipt').hidden = !r.orderId;
      $('note').textContent = r.orderId ? '' : 'The crew makes each meal live. One order at a time.';
      if (r.orderId) {
        $('number').textContent = '#' + r.orderId;
        $('meal').textContent = r.meal;
        $('progress').textContent = r.status;
        $('detail').textContent = served ? 'Enjoy your meal!' : r.position ? 'Waiting for a kitchen slot · ' + r.position + ' in line' : r.ready + ' of 3 items prepared';
        $('again').hidden = !served;
        if (!served) timer = setTimeout(() => send(), 4500 + Math.random() * 2200);
      }
    } catch (e) {
      $('note').textContent = e.message + ' Retrying…';
      timer = setTimeout(() => send(), 6500);
    } finally {
      busy = false;
      $('submitOrder').disabled = false;
    }
  }
  $('menu').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    send(18 * f.get('burger') + 6 * f.get('fries') + Number(f.get('drink')));
  };
  $('again').onclick = () => {
    $('receipt').hidden = true;
    $('menu').hidden = false;
  };
  send();
}
