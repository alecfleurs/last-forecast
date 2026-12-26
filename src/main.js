import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-300.css';
import '@fontsource/barlow-condensed/latin-500.css';
import './game.js';
import { APP_VERSION } from './version.js';

document.getElementById('appVersion').textContent = `Version ${APP_VERSION}. Idea by Aleksandar Cvetković. Built together by him and Claude (Anthropic).`;
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
