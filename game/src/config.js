// ORBIT BREAKER — tuning constants. One place for every number the game
// balances on, so a wave or a score rule can be retuned without touching logic.
export const CANVAS = { width: 960, height: 540 };
export const CENTRE = { x: 480, y: 270 };

export const PLANET_RADIUS = 62;
export const ORBIT_RADIUS = 168;
export const ORBIT_SPEED = 0.55; // radians per second, ship auto-orbits
export const SHIP_RADIUS = 11;

export const SHOT_SPEED = 560; // px per second
export const SHOT_RANGE = 430; // px travelled before a shot fizzles
export const FIRE_COOLDOWN = 0.16; // seconds between shots
export const SHOT_RADIUS = 4;

export const STEP = 1 / 60; // fixed simulation step, seconds

export const START_SHIELD = 3;
export const COMBO_WINDOW = 1.2; // seconds a break chain stays alive
export const COMBO_BONUS = 5; // points per combo step

// Proximity scoring: the closer a meteor is to the planet when broken,
// the more it pays. Inner ring pays triple.
export const RING_CLOSE = 185; // distance from centre: 3x
export const RING_MID = 265; // distance from centre: 2x
export const MULT_CLOSE = 3;
export const MULT_MID = 2;
export const MULT_FAR = 1;
export const BASE_SCORE = 10;

// Wave escalation: wave N fields this many meteors, this fast.
export function waveQuota(wave) {
  return 6 + 3 * wave;
}
export function waveSpeed(wave) {
  return 52 + 9 * wave;
}
export function waveInterval(wave) {
  return Math.max(0.55, 1.5 - 0.09 * wave);
}
export function splitterChance(wave) {
  return wave >= 3 ? Math.min(0.35, 0.08 * (wave - 2)) : 0;
}
export function armouredChance(wave) {
  return wave >= 4 ? Math.min(0.3, 0.07 * (wave - 3)) : 0;
}

// Colours: neon on deep space, nearest threat brightest.
export const COLOURS = {
  space: '#04050e',
  star: '#cdd6ff',
  planetCore: '#2dd4ff',
  planetRim: '#0e7490',
  orbitRing: 'rgba(120, 180, 255, 0.28)',
  ship: '#f8fafc',
  shipGlow: '#38bdf8',
  shot: '#fde047',
  meteor: '#fb923c',
  meteorHot: '#f43f5e',
  armoured: '#a78bfa',
  text: '#e2e8f0',
  dim: '#94a3b8',
  danger: '#fb7185',
  gold: '#fbbf24',
};
