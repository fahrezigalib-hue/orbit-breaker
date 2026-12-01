// ORBIT BREAKER — the ?shot= screenshot scenes. Each one plays the real
// rules forward from a fresh world for a fixed time, steered by an autopilot,
// so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, resetWorld, stepWorld, shipPos } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 60;
const END_LIMIT_SECONDS = 600;

/** The meteor closest to the planet: the one that must die first. */
function nearestThreat(world) {
  let best = null;
  let bestDist = Infinity;
  for (const meteor of world.meteors) {
    const d = Math.hypot(meteor.x - 480, meteor.y - 270);
    if (d < bestDist) {
      bestDist = d;
      best = meteor;
    }
  }
  return best;
}

/**
 * Aim the ship at the nearest threat, leading it by the shot's flight time,
 * and fire whenever a shot is ready. Returns whether to fire this step.
 */
function goodPilot(world) {
  const threat = nearestThreat(world);
  if (!threat) return false;
  const ship = shipPos(world);
  const dx = threat.x - ship.x;
  const dy = threat.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const flight = dist / 560; // shot speed, seconds to reach the meteor
  const aimX = threat.x + threat.vx * flight;
  const aimY = threat.y + threat.vy * flight;
  world.aimAngle = Math.atan2(aimY - ship.y, aimX - ship.x);
  return true;
}

/** A hurried player: aim fixed off-target, fire rarely, get caught out. */
function weakPilot(world, stepCount) {
  world.aimAngle = world.shipAngle + 2.2;
  return stepCount % 120 === 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, 0, goodPilot(world));
    }
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, 0, goodPilot(world));
      // Stop on a frame that shows the scoring at its best: a combo alive,
      // a floater on screen, points already banked — and only once the
      // field is busy, so the frame reads as a fight, not an empty sky.
      const elapsed = i * STEP;
      if (elapsed >= 15 && world.score >= 60 && world.combo >= 2
        && world.floaters.length > 0 && world.meteors.length >= 3) break;
    }
    return { screen: SCREEN_PLAY };
  }
  // end: fight well for a while, bank a real score, then get overwhelmed
  // and lose the shield — a game over with a final score worth showing.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const t = i * STEP;
    const firing = t < 18 ? goodPilot(world) : weakPilot(world, i);
    if (stepWorld(world, STEP, 0, firing) & EVENT_OVER) break;
  }
  return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
}
