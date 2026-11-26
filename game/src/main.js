// Langit Nusantara — Misi Cincin: boot, the frame loop and the screen
// state machine (title, playing, paused, over). The world owns the flight,
// the renderer owns the pixels; this file only connects them to the input,
// the sounds and the clock.
//
// Screenshot mode: open the page with ?shot=start|play|ring|end&seed=1 and
// the game stages that scene once and stops, so a screenshot is a real
// frame of a real game.

import { VIEW } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeWorld, EVENT_RING, EVENT_CRASH, EVENT_WIN, EVENT_LOSE, EVENT_WARN } from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const input = makeInput(canvas);
const audio = makeAudio();
const world = makeWorld(seed);

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('langit-nusantara-best') || '0') || 0;
} catch {
  best = 0;
}
let lastTime = performance.now();
let time = 0;

function saveBest() {
  if (world.state.score <= best) return;
  best = world.state.score;
  try {
    window.localStorage.setItem('langit-nusantara-best', String(best));
  } catch {
    // A private window may refuse storage; the score still shows.
  }
}

function startGame() {
  audio.unlock();
  audio.click();
  world.reset();
  screen = SCREEN_PLAY;
  statusLine.textContent = 'Terbang! Lewati delapan cincin emas.';
}

function togglePause() {
  if (screen === SCREEN_PLAY) {
    screen = SCREEN_PAUSE;
    statusLine.textContent = 'Jeda.';
  } else if (screen === SCREEN_PAUSE) {
    screen = SCREEN_PLAY;
    statusLine.textContent = 'Lanjut terbang.';
  }
}

// The start and restart buttons the renderer draws, in canvas pixels.
const START_BUTTON = { x: 490, y: 486, w: 300, h: 64 };
const AGAIN_BUTTON = { x: 470, y: 528, w: 340, h: 60 };

function inside(button, point) {
  return (
    point.x >= button.x &&
    point.x <= button.x + button.w &&
    point.y >= button.y &&
    point.y <= button.y + button.h
  );
}

function handleEvents(events) {
  if (events & EVENT_RING) audio.ring();
  if (events & EVENT_CRASH) audio.crash();
  if (events & EVENT_WARN) audio.warn();
  if (events & EVENT_WIN) {
    audio.win();
    saveBest();
    screen = SCREEN_OVER;
    statusLine.textContent = `Misi selesai! Skor ${world.state.score}.`;
  }
  if (events & EVENT_LOSE) {
    audio.lose();
    saveBest();
    screen = SCREEN_OVER;
    statusLine.textContent = `Misi gagal. Skor ${world.state.score}.`;
  }
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  time += dt;

  const state = input.poll();

  if (state.mutePressed) {
    state.mutePressed = false;
    const muted = audio.toggleMute();
    statusLine.textContent = muted ? 'Suara mati.' : 'Suara hidup.';
  }
  if (state.pausePressed) {
    state.pausePressed = false;
    togglePause();
  }
  if (state.clicked) {
    const point = state.clicked;
    state.clicked = null;
    audio.unlock();
    if (screen === SCREEN_TITLE && inside(START_BUTTON, point)) startGame();
    else if (screen === SCREEN_OVER && inside(AGAIN_BUTTON, point)) startGame();
  }
  if (state.started) {
    state.started = false;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
  }

  if (screen === SCREEN_PLAY) {
    const events = world.step(dt, state);
    handleEvents(events);
  }

  render(ctx, world.state, screen, best, time);
  requestAnimationFrame(frame);
}

// A test and screenshot handle: the headless tests read the live state.
window.__langit = { world, get screen() { return screen; }, input, audio };

// Screenshot mode stages one scene and paints it once, without looping.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (staged.best > best) best = staged.best;
  render(ctx, world.state, screen, best, 6);
  window.__langit.shotDone = true;
  statusLine.textContent = `Scene ${shotName} siap.`;
} else {
  requestAnimationFrame(frame);
}
