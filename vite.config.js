import { defineConfig } from 'vite';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { APP_VERSION } from './src/version.js';

// Fills the service worker with the version and every built file, so the game works offline after one visit.
const offline = { name: 'offline-list', apply: 'build', writeBundle(o, bundle) {
  const f = `${o.dir}/sw.js`, files = Object.keys(bundle).filter(n => n !== 'index.html' && !n.endsWith('.map') && !n.endsWith('.woff')).concat(readdirSync(`${o.dir}/audio`).map(n => 'audio/' + n));
  writeFileSync(f, readFileSync(f, 'utf8').replace('__VERSION__', APP_VERSION).replace('/*FILES*/', files.map(n => `'./${n}'`).join(', ')));
} };
export default defineConfig({ base: '/last-forecast/', build: { target: 'es2022', chunkSizeWarningLimit: 900 }, plugins: [offline] });
