// SPDX-License-Identifier: AGPL-3.0-only
import { diningRoom } from './dining-room.js';
import { customerSession, forgetCustomer, store } from './storage.js';
import { options, bell, table } from './diner-art.js';
import { pastimes } from './pastimes.js';

const $ = id => document.getElementById(id);
const walkIn = !location.hash && (new URLSearchParams(location.search).get('solo') === '1' ||
  location.pathname.endsWith('/customer.html'));
const session = walkIn ? null : customerSession();
const activities = pastimes($('activity'));
const titles = ['Pick your burger', 'Size up your fries', 'Choose a drink', 'How will you get it?'];
const categories = ['Burger','Fries','Drink'];
const localKey = 'mock-walk-in';
let picks, craving, step, chosenTable, active, timer, busy = false, localOrder;
const variant = () => picks[0] * 18 + picks[1] * 6 + picks[2];
const describe = (i, n) => options[i][n].slice(0,2).join(' · ');
const stars = () => picks.filter((n,i) => n === craving[i]).length;
$('venue').textContent = walkIn ? 'Solo · Simulated kitchen' : 'Live kitchen';

let entered=false, disconnected=false;
const room=walkIn || session ? diningRoom(walkIn,session,closed) : null;
function closed() {
  disconnected=true;
  clearTimeout(timer);
  forgetCustomer();
  activities.clear();
  room.stop();
  view(null);
  $('note').textContent='Counter closed. Ask for a new customer link.';
}

function view(id) {
  if (id) $('floorOrder').textContent=id==='order' ? 'Order food' : id==='done' ? 'View my meal' : 'Waiting games';
  for (const name of ['order','wait','done']) $(name).hidden = name !== id;
  $('note').textContent = '';
}
function newOrder() {
  clearTimeout(timer);
  view('order');
  active = null;
  picks = [];
  craving = options.map(row => Math.floor(Math.random()*row.length));
  chosenTable = room.seat();
  step = 0;
  if (!entered) {entered=true;room.show(true)}
  else room.show(false);
  drawMenu();
}
function drawMenu() {
  const points = stars();
  $('stars').textContent = '★'.repeat(points) + '☆'.repeat(3-points);
  $('tray').innerHTML = categories.map((name,i) => {
    const item = options[i][picks[i]];
    return `<button ${i > picks.length ? 'disabled' : ''} aria-current="${step === i}">
      ${item ? item[2] : '<i>'+ (i+1) +'</i>'}<span>${item ? item[0] : name}<small>${item ? item[1] : ''}</small></span>
    </button>`;
  }).join('');
  [...$('tray').children].forEach((b,i) => b.onclick = () => { step = i; drawMenu(); });
  const panel = $('kiosk');
  panel.innerHTML = '<h1>' + titles[step] + '</h1>';
  if (step < 3) {
    panel.insertAdjacentHTML('beforeend', `<p class="crave">★ Match for a star or pick your favourite</p>
      <strong class="target">${describe(step,craving[step])}</strong>
      <div class="choices size${step}">${options[step].map(([main,sub,art]) =>
        `<button>${art}${main}<small>${sub}</small></button>`).join('')}</div>`);
    [...panel.querySelectorAll('button')].forEach((b,i) => b.onclick = () => {
      picks[step] = i;
      step = picks.length;
      if (step===3 && room.seat()) chosenTable=room.seat();
      drawMenu();
    });
    return;
  }
  panel.insertAdjacentHTML('beforeend', `<p>${points === 3 ? 'Perfect match!' : 'Your tray is ready.'} Tap any item above to change it.</p>
    <div class="choices size0"><button aria-pressed="${!chosenTable}">${bell}Pickup<small>Call my number</small></button>
    <button aria-pressed="${!!chosenTable}">${table}Table service<small>Bring it to me</small></button></div>
    <div id="tables" ${chosenTable ? '' : 'hidden'}>${[1,2,3,4].map(n => `<button aria-pressed="${chosenTable===n}">Table ${n}</button>`).join('')}</div>
    <button id="submitOrder" class="primary">Place order · ${chosenTable ? 'Table '+chosenTable : 'Pickup'}</button>`);
  const [pick,bring] = panel.querySelectorAll('.choices button');
  pick.onclick = () => { chosenTable = 0; drawMenu(); };
  bring.onclick = () => { chosenTable ||= 1; drawMenu(); };
  [...$('tables').children].forEach((b,i)=>b.onclick = () => { chosenTable=i+1; drawMenu(); });
  $('submitOrder').onclick = () => {
    if (walkIn) {
      localOrder = { at: Date.now(), orderId: 100 + Math.floor(Math.random()*899), table: chosenTable, picks };
      store(localKey, localOrder);
      simulate();
    } else request(true);
  };
}

function receipt(r) {
  clearTimeout(timer);
  if (!entered) { entered=true; room.show(false); }
  const done = r.status === 'Served' || r.status === 'Delivered';
  if (done) {
    room.show(false);
    activities.clear();
    view('done');
    document.title = r.table ? 'Delivered · Table ' + r.table : 'Order #' + r.orderId + ' called!';
    $('arrival').innerHTML = (r.table ? table : bell) + '<h1></h1><b></b>';
    $('arrival').querySelector('h1').textContent = r.table ? 'Delivered to Table ' + r.table + '!' : '#' + r.orderId + ', you’re up!';
    $('arrival').querySelector('b').textContent = r.table ? 'Order #' + r.orderId + ' is on your table.' : 'Your tray is at the pickup counter.';
    $('meal').textContent = r.meal;
    $('collect').textContent = r.table ? 'Enjoy my meal' : 'Collect my meal';
    $('collect').onclick = () => {
      if (walkIn) store(localKey, null);
      $('arrival').querySelector('svg').remove();
      $('collect').textContent = 'Order again';
      $('arrival').querySelector('h1').textContent = 'Enjoy your meal!';
      $('arrival').querySelector('b').textContent = 'Order #' + r.orderId + ' complete';
      $('collect').onclick = () => { document.title = 'Customer · MockDonald’s'; newOrder(); };
    };
    return;
  }
  const first = active !== r.orderId;
  active = r.orderId;
  view('wait');
  $('number').textContent = '#' + r.orderId;
  $('progress').textContent = ({ Queued:'In line', Cooking:'In the kitchen', Packing:'Packing your tray', Delivering:'On the way!' })[r.status];
  const service = r.table ? 'Table ' + r.table : 'Counter pickup';
  $('detail').textContent = service + ' · ' + (r.position ? 'Queue position ' + r.position :
    r.status === 'Delivering' ? 'Arriving in ' + r.remaining + 's' : r.ready + ' of 3 prepared');
  $('meter').value = r.status === 'Delivering' ? 4.7 : r.position ? .25 : 1 + r.ready;
  $('floorOrder').textContent='#'+r.orderId+' · '+$('progress').textContent+' · Games';
  if (first) activities.home();
}

// Live diners can read their own receipt only. Polling never rebuilds a game in progress.
async function request(order = false) {
  if (busy || !session || disconnected) return;
  busy = true;
  clearTimeout(timer);
  $('order').inert = true;
  if (order) $('note').textContent = 'Sending your order…';
  try {
    const res = await fetch('/crew', {
      method:'POST', credentials:'omit', redirect:'error', cache:'no-store',
      headers:{'content-type':'application/json','x-crew':'1'},
      body: JSON.stringify({ room:session.room, door:session.door, customer:session.customer,
        ...(order ? { op:'order', variant:variant(), ...(chosenTable ? {table:chosenTable} : {}) } : {op:'status'}) }),
      signal:AbortSignal.timeout(8000)
    });
    const r = await res.json();
    if (disconnected) return;
    if (res.status === 403) {
      closed();
      return;
    }
    if (!res.ok) {
      $('note').textContent = r.error || 'Counter busy. Try again shortly.';
      if (!order) timer = setTimeout(request,6500);
      return;
    }
    if (r.status === 'Welcome') {
      if ($('order').hidden) newOrder();
      else $('note').textContent = 'Order not received. Please try again.';
      return;
    }
    receipt(r);
    if (!$('wait').hidden) {
      const delay = r.status === 'Delivering' ? Math.min(2800,r.remaining*1000) : 3800 + Math.random()*1100;
      timer = setTimeout(request,delay);
    }
  } catch {
    if (disconnected) return;
    $('note').textContent = 'Reconnecting to the kitchen…';
    timer = setTimeout(request,5000);
  } finally {
    busy = false;
    $('order').inert = false;
  }
}
function simulate() {
  const sec = Math.floor((Date.now()-localOrder.at)/1000);
  const destination = localOrder.table;
  const arrival = 35 + (destination > 2 ? 11 : 8);
  const status = sec < 27 ? 'Cooking' : sec < 35 ? 'Packing' : !destination ? 'Served' :
    sec < arrival ? 'Delivering' : 'Delivered';
  receipt({ ...localOrder, status, ready:Math.min(3,Math.floor(sec/9)), remaining:arrival-sec,
    meal:localOrder.picks.map((n,i)=>describe(i,n)).join(' / ') });
  if (!$('wait').hidden) timer = setTimeout(simulate,1000);
}
if (walkIn) {
  try { localOrder = JSON.parse(sessionStorage.getItem(localKey)); } catch {}
  if (Number.isSafeInteger(localOrder?.at) && Date.now() >= localOrder.at && Date.now()-localOrder.at < 3600000 &&
      Number.isInteger(localOrder.orderId) && Number.isInteger(localOrder.table) && localOrder.table >= 0 && localOrder.table <= 4 &&
      Array.isArray(localOrder.picks) && localOrder.picks.length === 3 &&
      localOrder.picks.every((n,i)=>Number.isInteger(n) && !!options[i][n])) simulate();
  else newOrder();
} else if (session) request();
else $('note').textContent = 'Use a customer invite from your host to join a live restaurant.';
