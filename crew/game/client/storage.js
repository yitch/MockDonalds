// SPDX-License-Identifier: AGPL-3.0-only
// Storage can be blocked and is never an authority for permissions or room expiry.
export const isId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
const dinerKey = 'mock-diner-tab';
const lifetime = 3600000;

export function store(key, data) {
  try {
    if (data) sessionStorage.setItem(key, JSON.stringify(data));
    else sessionStorage.removeItem(key);
  } catch { /* A private tab can still play until it reloads. */ }
}

function restore(key) {
  try {
    const data = JSON.parse(sessionStorage.getItem(key));
    // Earlier staff tabs had no local deadline. The server expiry always applies.
    if (key !== dinerKey && isId(data?.room) && data.until === undefined) {
      data.until = Date.now() + lifetime;
      store(key, data);
    }
    if (isId(data?.room) && Number.isFinite(data.until) && data.until > Date.now()) return data;
  } catch { /* Discard incomplete sessions. */ }
  store(key, null);
  return null;
}

export function restoreCrew(key) {
  const data = restore(key);
  if (!data || typeof data.token !== 'string' || !/^[a-f0-9]{64}$/.test(data.token)) {
    store(key, null);
    return null;
  }
  if (!isId(data.invite)) delete data.invite;
  if (!isId(data.door)) delete data.door;
  return data;
}

export function forgetCustomer() {
  store(dinerKey, null);
}

export function customerSession() {
  const fragment = location.hash;
  if (fragment) history.replaceState(null, '', location.pathname);
  const saved = restore(dinerKey);
  if (!fragment) return isId(saved?.door) && isId(saved?.customer) ? saved : null;
  const match = /^#([a-f0-9]{32})\.([a-f0-9]{32})$/.exec(fragment);
  if (!match) {
    forgetCustomer();
    return null;
  }
  const [, room, door] = match;
  // Keep an outstanding order visible when returning from an older release.
  const key = 'diner-' + room;
  let customer = saved?.room === room ? saved.customer : null;
  try {
    customer ||= localStorage.getItem(key);
    localStorage.removeItem(key);
  } catch {}
  if (!isId(customer)) customer = crypto.randomUUID().replaceAll('-', '');
  const session = { room, door, customer, until: Date.now() + lifetime };
  store(dinerKey, session);
  return session;
}
