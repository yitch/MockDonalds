// SPDX-License-Identifier: AGPL-3.0-only
import { api } from '../game/api.js';
import { VERSION } from '../game/version.js';
import { error, responseHeaders } from '../game/server/http.js';
import lobby from '../game/generated/crew.html?raw';
import practice from '../game/generated/solo.html?raw';
import menu from '../game/generated/order.html?raw';
import play from '../game/generated/play.js?raw';
import order from '../game/generated/order.js?raw';
import source from '../game/generated/source.txt?raw';

const root = '/game-v' + VERSION;
const assets = new Map<string, [string, string]>([
  ['/', [lobby, 'text/html']],
  ['/solo', [practice, 'text/html']],
  ['/order', [menu, 'text/html']],
  [root + '/play.js', [play, 'text/javascript']],
  [root + '/order.js', [order, 'text/javascript']],
  ['/source', [source, 'text/plain']]
]);

export default {
  async fetch(req: Request, env: Cloudflare.Env) {
    const { pathname, search } = new URL(req.url);
    if (pathname === '/crew') {
      if (search) return error(400, 'Use a JSON request body.');
      try {
        return await api(req, env.DB);
      } catch {
        return error(503, 'Service unavailable. Please retry.');
      }
    }
    const asset = assets.get(pathname);
    if (!asset || !['GET', 'HEAD'].includes(req.method)) {
      return new Response('Not found', { status: 404, headers: responseHeaders() });
    }
    const [body, type] = asset;
    const online = pathname === '/' || pathname === '/order';
    return new Response(req.method === 'HEAD' ? null : body, {
      headers: {
        ...responseHeaders(type === 'text/html', online),
        'Content-Type': type + '; charset=utf-8'
      }
    });
  }
};
