// ORBIT BREAKER — mouse + keyboard input. Mouse aims, click/Space fires,
// arrows rotate the aim for keyboard-only play, P pauses, R restarts.
import { CENTRE } from './config.js';
import { shipPos } from './world.js';

/**
 * Wire the canvas and keyboard to the world. Returns the live input state
 * the main loop reads each frame, plus a hook for screen-level keys.
 */
export function bindInput(canvas, world, hooks) {
  const input = {
    firing: false,
    move: 0, // -1 / 0 / 1 from arrow keys
    pointer: { x: CENTRE.x, y: CENTRE.y - 200 },
  };

  function aimFromPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    input.pointer.x = x;
    input.pointer.y = y;
    const ship = shipPos(world);
    world.aimAngle = Math.atan2(y - ship.y, x - ship.x);
  }

  canvas.addEventListener('mousemove', (event) => {
    aimFromPointer(event.clientX, event.clientY);
  });
  canvas.addEventListener('mousedown', (event) => {
    aimFromPointer(event.clientX, event.clientY);
    input.firing = true;
    hooks.onPress();
  });
  window.addEventListener('mouseup', () => {
    input.firing = false;
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft') {
      input.move = -1;
      event.preventDefault();
    }
    if (event.code === 'ArrowRight') {
      input.move = 1;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.firing = true;
      hooks.onPress();
      event.preventDefault();
    }
    if (event.code === 'KeyP') hooks.onPause();
    if (event.code === 'KeyR') hooks.onRestart();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft' && input.move === -1) input.move = 0;
    if (event.code === 'ArrowRight' && input.move === 1) input.move = 0;
    if (event.code === 'Space') input.firing = false;
  });
  return input;
}
