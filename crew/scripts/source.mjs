// SPDX-License-Identifier: AGPL-3.0-only
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { VERSION } from '../game/version.js';

const read = path => readFileSync(path, 'utf8');
const output = 'game/generated/';
mkdirSync(output, { recursive: true });
const emit = (name, body) => writeFileSync(output + name, body);
const root = '/game-v' + VERSION;

async function bundle(entry) {
  const result = await build({
    entryPoints: [entry], write: false, bundle: true, platform: 'browser',
    // An enclosing host tsconfig must never change the standalone script hash.
    tsconfigRaw: { compilerOptions: { alwaysStrict: true } },
    format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none',
    banner: { js: '// MockDonald’s ' + VERSION + ' · AGPL-3.0-only' }
  });
  return result.outputFiles[0].text;
}

function screen(mode) {
  const styles = ['base', 'layout', mode, 'marker', 'stations', 'stockroom', 'clock', 'people', 'manager', 'roles'];
  const css = styles.map(name => read('game/styles/' + name + '.css')).join('\n');
  return read('game/screen.html')
    .replace(/<!-- (crew|solo) -->([\s\S]*?)<!-- end -->/g, (_, scope, text) => scope === mode ? text : '')
    .replaceAll('{{version}}', VERSION)
    .replace('{{title}}', mode === 'solo' ? 'First Shift' : 'Crew Shift')
    .replace('{{styles}}', () => css);
}

function hosted(template, script) {
  return template.replace('{{script}}', '<script src="' + root + '/' + script + '.js"></script>');
}

const play = await bundle('game/view.js');
const practice = screen('solo');
emit('play.js', play);
const diner = await bundle('game/client/diner.js');
const kiosk = read('game/order.html').replace('{{customerStyles}}', () => read('game/styles/customer.css'));
emit('order.js', diner);
emit('crew.html', hosted(screen('crew'), 'play'));
emit('solo.html', hosted(practice, 'play'));
emit('order.html', hosted(kiosk, 'order'));

// The single-file build also works offline. Authorize only this exact script.
function offline(template, script) {
  if (/<\/script/i.test(script)) throw Error('Unsafe inline script terminator');
  const hash = createHash('sha256').update(script).digest('base64');
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-" + hash + "'";
  return template
    .replace('<title>', '<meta http-equiv="Content-Security-Policy" content="' + policy + '">\n<title>')
    .replace('{{script}}', () => '<script>' + script + '</script>');
}
const standalone = offline(practice, play);
const offlineKiosk = offline(kiosk, diner);
emit('standalone.html', standalone);
emit('customer.html', offlineKiosk);
if (process.argv.includes('--pages')) {
  writeFileSync('../index.html', standalone);
  writeFileSync('../customer.html', offlineKiosk);
}

// Only game source and migration files belong in the public licence download.
const sources = ['client', 'jobs', 'simulation', 'server', 'styles'].flatMap(dir =>
  readdirSync('game/' + dir).filter(name => /^[a-z-]+\.(js|css)$/.test(name)).sort()
    .map(name => 'game/' + dir + '/' + name));
const files = [
  'game/version.js', 'game/engine.js', 'game/view.js', 'game/screen.html',
  'game/order.html', 'game/api.js', 'game/room.js', ...sources,
  'worker/index.ts', 'db/schema.ts', 'drizzle/0000_sparkling_gladiator.sql', 'scripts/source.mjs'
];
emit('source.txt', [
  'MockDonald’s Crew Shift ' + VERSION + ' • AGPL-3.0-only',
  'https://github.com/yitch/MockDonalds',
  'Use Node 24, esbuild 0.28.0 and the Sites Vinext starter. Bind DB, apply the SQL migration, run node scripts/source.mjs and npm run build.',
  ...files.map(file => '\n==== ' + file + ' ====\n' + read(file))
].join('\n'));
