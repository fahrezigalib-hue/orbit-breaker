// ORBIT BREAKER — entry point: game loop, screen state, the ?shot=
// screenshot protocol, restart and pause. The world does the simulating,
// render.js does the drawing, input.js does the listening.
import { CANVAS, STEP } from './config.js';
import { createWorld, stepWorld, EVENT_BREAK, EVENT_IMPACT, EVENT_OVER, EVENT_WAVE } from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_PAUSE } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';
import { sfxFire, sfxBreak, sfxImpact, sfxWave } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);
const world = createWorld(seed);

let screen = SCREEN_TITLE;
let best = 0;
let lastEvents = 0;

function startGame() {
  world.best = best;
  screen = SCREEN_PLAY;
}

function restart() {
  const keepBest = Math.max(best, world.score);
  best = keepBest;
  const seedNow = world.seed;
  const fresh = createWorld(seedNow);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.best = best;
  screen = SCREEN_PLAY;
}

function onPress() {
  if (screen === SCREEN_TITLE) {
    startGame();
    return;
  }
  if (screen === SCREEN_OVER) {
    restart();
  }
}

function onPause() {
  if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
  else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
}

const input = bindInput(canvas, world, { onPress, onPause, onRestart: restart });

function playSounds(events) {
  if (events & EVENT_BREAK) sfxBreak(1);
  if (events & EVENT_IMPACT) sfxImpact();
  if (events & EVENT_WAVE) sfxWave();
}

if (shotName) {
  // Screenshot mode: stage the scene, paint it twice, signal readiness.
  // No loop, no input, no sound — the frame is the deliverable.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = world.score;
  render(ctx, world, screen);
  render(ctx, world, screen);
  window.__shotReady = true;
} else {
  // Live game: fixed-step simulation, render every animation frame.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        const before = world.shots.length;
        lastEvents = stepWorld(world, STEP, input.move, input.firing);
        if (world.shots.length > before) sfxFire();
        playSounds(lastEvents);
        if (world.over) {
          screen = SCREEN_OVER;
          best = Math.max(best, world.score);
        }
        acc -= STEP;
      }
    }
    render(ctx, world, screen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
