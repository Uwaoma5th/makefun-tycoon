// Sunny Corner Market — the entry point: the loop, the wiring, the shots.
// One file, one job: own the canvas, run the world forward, draw each frame,
// and hand clicks and keys to input.js. With ?shot=title|plot|customers|profit
// it stages one deterministic scene instead, for screenshots.

import { VIEW } from './config.js';
import { World } from './world.js';
import { draw } from './render.js';
import { handleClick, handleCustomerClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;
const world = new World(seed);

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  world.step(dt);
  draw(ctx, world);
  status.textContent =
    world.screen === 'title'
      ? 'Sunny Corner Market. Click to start.'
      : `Day ${world.day}. $${Math.round(world.money)}. ${world.customers.length} customers about.`;
  requestAnimationFrame(frame);
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  return { x, y };
}

if (shotName) {
  // Screenshot mode: one staged frame, then keep redrawing it so the
  // browser has something to capture whenever the shot is taken.
  fitCanvas();
  stageShot(shotName, world);
  world.paused = true;
  draw(ctx, world);
  window.__shotReady = true;
  requestAnimationFrame(function still(now) {
    last = now;
    draw(ctx, world);
    requestAnimationFrame(still);
  });
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  canvas.addEventListener('click', (event) => {
    const { x, y } = toGameCoords(event);
    if (!handleCustomerClick(world, x, y)) handleClick(world, x, y);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.preventDefault();
    handleKey(world, event.key);
  });
  requestAnimationFrame(frame);
}
