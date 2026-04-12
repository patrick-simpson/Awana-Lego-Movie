import './style.css';
import { App } from './app.js';

// Parse URL parameters for debug/speed options
const params = new URLSearchParams(window.location.search);
const debug = params.has('debug');
const speed = parseInt(params.get('speed'), 10) || 1;

// Create application
const app = new App({ debug, speed });

// Wire up start button (user gesture required for fullscreen + audio)
const startBtn = document.getElementById('start-btn');
let clicked = false;
startBtn.addEventListener('click', () => {
  if (clicked) return; // Prevent double-click
  clicked = true;
  app.start();
});

// Wire up skip button
const skipBtn = document.getElementById('skip-btn');
skipBtn.addEventListener('click', () => {
  if (app.started) {
    app.phaseManager.skip();
  }
});

// Wire up fit button
const fitBtn = document.getElementById('fit-btn');
fitBtn.addEventListener('click', () => {
  app.toggleFit();
});
