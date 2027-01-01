// SPDX-License-Identifier: AGPL-3.0-only
import { admit } from './server/admission.js';
import { diner } from './server/diners.js';
import { staff } from './server/staff.js';
import { parse, valid } from './server/validation.js';
import { busy, denied, error } from './server/http.js';
import { burst } from './server/limits.js';

export async function api(req, db, now = Date.now()) {
  if (req.method !== 'POST') return error(405, 'POST required.');
  const headers = req.headers;
  if (headers.get('origin') !== new URL(req.url).origin ||
      !['same-origin', null].includes(headers.get('sec-fetch-site')) ||
      headers.get('x-crew') !== '1') return denied();

  const type = headers.get('content-type') || '';
  if (!/^application\/json(?:\s*;\s*charset=(?:utf-8|"utf-8"))?$/i.test(type) ||
      headers.has('content-encoding')) return error(415, 'JSON required.');

  const ip = headers.get('cf-connecting-ip') || 'shared';
  if (!burst('requests:' + ip, now, 460)) return busy();
  const command = await parse(req);
  if (!valid(command)) return error(400, 'Invalid command.');

  const customer = ['order', 'status', 'visit'].includes(command.op);
  if (!burst((customer ? 'customers:' : 'staff:') + ip, now, customer ? 360 : 100)) return busy();
  const query = (sql, ...params) => db.prepare(sql).bind(...params);
  const context = { db, query, ip, now };
  if (customer) return diner(context, command);
  if (['create', 'join'].includes(command.op)) return admit(context, command);
  return staff(context, command, headers.get('x-crew-session'));
}
