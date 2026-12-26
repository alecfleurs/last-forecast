import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-300.css';
import '@fontsource/barlow-condensed/latin-500.css';
import { APP_VERSION } from './version.js';

document.getElementById('appVersion').textContent = `Version ${APP_VERSION}. Idea by Aleksandar Cvetković. Built together by him and Claude (Anthropic).`;
// Start the game last, so a phone that cannot run it gets a reason instead of an endless "Loading".
import('./game.js').catch(e => {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2'), b = document.getElementById('bStart');
  b.textContent = 'Cannot start';
  document.querySelector('#start p').textContent = gl ? `The game could not start: ${e.message}` : 'This browser has no 3D graphics (WebGL 2). Open the game in Chrome, and check that hardware acceleration is on.';
  console.error(e);
});
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
