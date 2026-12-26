// SPDX-License-Identifier: AGPL-3.0-only
const headers = {
  'Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(),microphone=(),geolocation=(),payment=(),usb=(),display-capture=()'
};

const locked = "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";
export function responseHeaders(page = false, online = false) {
  const scripts = page ? "; script-src 'self'; style-src 'unsafe-inline'; img-src data:" : '';
  const network = online ? "; connect-src 'self'" : '';
  return { ...headers, 'Content-Security-Policy': locked + scripts + network };
}

export const reply = (data, status = 200) =>
  Response.json(data, { status, headers: responseHeaders() });
export const error = (status, message) => reply({ error: message }, status);
export const denied = () => error(403, 'Room unavailable. Check your invite or start a new room.');
export const busy = () => error(429, 'Please slow down and try again shortly.');
