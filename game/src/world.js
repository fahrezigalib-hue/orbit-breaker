// ORBIT BREAKER — the simulation: meteors, waves, shots, scoring, shield.
// Pure state + step function; rendering and input live in their own files.
import {
  CANVAS, CENTRE, PLANET_RADIUS, ORBIT_RADIUS, ORBIT_SPEED, SHIP_RADIUS,
  SHOT_SPEED, SHOT_RANGE, FIRE_COOLDOWN, SHOT_RADIUS, START_SHIELD,
  COMBO_WINDOW, COMBO_BONUS, RING_CLOSE, RING_MID, MULT_CLOSE, MULT_MID,
  MULT_FAR, BASE_SCORE, waveQuota, waveSpeed, waveInterval,
  splitterChance, armouredChance,
} from './config.js';
import { makeRng, floatBetween } from './random.js';

export const EVENT_BREAK = 1;
export const EVENT_IMPACT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;

const SPAWN_RADIUS = 560; // meteors start off-screen, outside the corners

/** A fresh world for `seed`. Everything the game draws comes from here. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: rng() * CANVAS.width,
      y: rng() * CANVAS.height,
      r: 0.5 + rng() * 1.4,
      tw: rng() * Math.PI * 2,
    });
  }
  return {
    rng,
    seed,
    stars,
    time: 0,
    shipAngle: -Math.PI / 2, // ship starts at the top of its orbit
    aimAngle: -Math.PI / 2,
    aimPoint: { x: CENTRE.x, y: CENTRE.y - ORBIT_RADIUS },
    meteors: [],
    shots: [],
    particles: [],
    floaters: [],
    score: 0,
    best: 0,
    shield: START_SHIELD,
    wave: 1,
    spawned: 0,
    spawnTimer: 0.8,
    waveBanner: 0, // seconds left showing the WAVE N banner
    combo: 0,
    comboTimer: 0,
    flash: 0, // impact flash, seconds left
    shake: 0,
    cooldown: 0,
    over: false,
    kills: 0,
    impacts: 0,
  };
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

/** Ship position on its orbit at the current ship angle. */
export function shipPos(world) {
  return {
    x: CENTRE.x + Math.cos(world.shipAngle) * ORBIT_RADIUS,
    y: CENTRE.y + Math.sin(world.shipAngle) * ORBIT_RADIUS,
  };
}

/** Points a meteor pays, by how close it was to the planet when broken. */
export function proximityMultiplier(distToCentre) {
  if (distToCentre < RING_CLOSE) return MULT_CLOSE;
  if (distToCentre < RING_MID) return MULT_MID;
  return MULT_FAR;
}

function spawnMeteor(world, kind) {
  const rng = world.rng;
  const angle = rng() * Math.PI * 2;
  const speed = waveSpeed(world.wave) * floatBetween(rng, 0.85, 1.2);
  const sizeRoll = rng();
  const radius = sizeRoll < 0.25 ? 26 : sizeRoll < 0.7 ? 18 : 12;
  const armoured = kind === 'armoured' || (kind !== 'small' && rng() < armouredChance(world.wave));
  const splitter = kind !== 'small' && !armoured && rng() < splitterChance(world.wave);
  const meteor = {
    x: CENTRE.x + Math.cos(angle) * SPAWN_RADIUS,
    y: CENTRE.y + Math.sin(angle) * SPAWN_RADIUS,
    vx: 0,
    vy: 0,
    radius,
    hp: armoured ? 2 : 1,
    armoured,
    splitter,
    spin: floatBetween(rng, -1.2, 1.2),
    rot: rng() * Math.PI * 2,
    // Irregular rock outline, fixed per meteor so it reads as one rock.
    verts: Array.from({ length: 9 }, () => floatBetween(rng, 0.72, 1.18)),
    kind: kind || 'rock',
    // Slight sideways drift so paths are not all dead-centre.
    drift: floatBetween(rng, -0.35, 0.35),
  };
  const dx = CENTRE.x - meteor.x;
  const dy = CENTRE.y - meteor.y;
  const len = Math.hypot(dx, dy);
  const tx = -dy / len; // tangential unit vector
  const ty = dx / len;
  meteor.vx = (dx / len) * speed + tx * speed * meteor.drift;
  meteor.vy = (dy / len) * speed + ty * speed * meteor.drift;
  world.meteors.push(meteor);
  return meteor;
}

function burst(world, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = speed * (0.3 + world.rng() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + world.rng() * 0.4,
      max: 0.9,
      size: 1.5 + world.rng() * 2.5,
      colour,
    });
  }
}

function addFloater(world, x, y, text, colour) {
  world.floaters.push({ x, y, text, colour, life: 1.1, max: 1.1 });
}

/** Break one meteor: score it, split it, burst it. Returns points paid. */
export function breakMeteor(world, meteor) {
  const dist = Math.hypot(meteor.x - CENTRE.x, meteor.y - CENTRE.y);
  const mult = proximityMultiplier(dist);
  const sizePay = meteor.radius >= 24 ? 2 : 1;
  let points = BASE_SCORE * sizePay * mult;
  if (world.comboTimer > 0) world.combo += 1;
  else world.combo = 1;
  world.comboTimer = COMBO_WINDOW;
  points += COMBO_BONUS * (world.combo - 1);
  world.score += points;
  world.kills += 1;
  const label = mult === MULT_CLOSE
    ? `+${points} x${mult} CLOSE!`
    : mult === MULT_MID ? `+${points} x${mult}` : `+${points}`;
  addFloater(world, meteor.x, meteor.y - meteor.radius - 6, label, mult > 1 ? '#fbbf24' : '#e2e8f0');
  burst(world, meteor.x, meteor.y, meteor.armoured ? '#a78bfa' : '#fb923c', meteor.radius >= 24 ? 16 : 10, 170);
  if (meteor.splitter) {
    for (let i = 0; i < 2; i += 1) {
      const shard = spawnMeteor(world, 'small');
      shard.x = meteor.x + (i === 0 ? -14 : 14);
      shard.y = meteor.y;
      shard.radius = 8;
      shard.hp = 1;
      shard.splitter = false;
      shard.armoured = false;
      const a = Math.atan2(CENTRE.y - shard.y, CENTRE.x - shard.x) + (i === 0 ? 0.5 : -0.5);
      const s = waveSpeed(world.wave) * 1.25;
      shard.vx = Math.cos(a) * s;
      shard.vy = Math.sin(a) * s;
    }
  }
  return points;
}

/** Fire one shot from the ship along the aim angle, if the cooldown allows. */
export function fireShot(world) {
  if (world.cooldown > 0 || world.over) return false;
  const ship = shipPos(world);
  world.shots.push({
    x: ship.x + Math.cos(world.aimAngle) * (SHIP_RADIUS + 6),
    y: ship.y + Math.sin(world.aimAngle) * (SHIP_RADIUS + 6),
    vx: Math.cos(world.aimAngle) * SHOT_SPEED,
    vy: Math.sin(world.aimAngle) * SHOT_SPEED,
    travelled: 0,
  });
  world.cooldown = FIRE_COOLDOWN;
  return true;
}

/**
 * Advance the world by `dt` seconds. `move` is -1/0/1 (keyboard aim nudge),
 * `firing` is whether the fire button is held. Returns an event bitmask.
 */
export function stepWorld(world, dt, move, firing) {
  if (world.over) return 0;
  let events = 0;
  world.time += dt;
  world.shipAngle += ORBIT_SPEED * dt;
  if (move !== 0) world.aimAngle += move * 2.4 * dt;
  if (world.cooldown > 0) world.cooldown -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.flash > 0) world.flash -= dt;
  if (world.shake > 0) world.shake -= dt;
  if (world.waveBanner > 0) world.waveBanner -= dt;
  if (firing) fireShot(world);

  // Wave spawning: a quota per wave, spaced out, then a breather.
  if (world.spawned < waveQuota(world.wave)) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnMeteor(world);
      world.spawned += 1;
      world.spawnTimer = waveInterval(world.wave) * (0.7 + world.rng() * 0.6);
    }
  } else if (world.meteors.length === 0) {
    world.wave += 1;
    world.spawned = 0;
    world.spawnTimer = 1.0;
    world.waveBanner = 2.0;
    events |= EVENT_WAVE;
  }

  // Shots fly, fizzle at range, break meteors on contact.
  for (let i = world.shots.length - 1; i >= 0; i -= 1) {
    const shot = world.shots[i];
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.travelled += SHOT_SPEED * dt;
    let dead = shot.travelled > SHOT_RANGE
      || shot.x < -20 || shot.x > CANVAS.width + 20
      || shot.y < -20 || shot.y > CANVAS.height + 20;
    if (!dead) {
      for (let j = world.meteors.length - 1; j >= 0; j -= 1) {
        const meteor = world.meteors[j];
        const dx = shot.x - meteor.x;
        const dy = shot.y - meteor.y;
        if (dx * dx + dy * dy < (meteor.radius + SHOT_RADIUS) * (meteor.radius + SHOT_RADIUS)) {
          dead = true;
          meteor.hp -= 1;
          burst(world, shot.x, shot.y, '#fde047', 4, 90);
          if (meteor.hp <= 0) {
            world.meteors.splice(j, 1);
            breakMeteor(world, meteor);
            events |= EVENT_BREAK;
          }
          break;
        }
      }
    }
    if (dead) world.shots.splice(i, 1);
  }

  // Meteors drift in, steering gently toward the planet so every one is a
  // real threat; one that reaches the planet costs a shield pip.
  for (let i = world.meteors.length - 1; i >= 0; i -= 1) {
    const meteor = world.meteors[i];
    const speed = Math.hypot(meteor.vx, meteor.vy);
    const toX = CENTRE.x - meteor.x;
    const toY = CENTRE.y - meteor.y;
    const toLen = Math.hypot(toX, toY) || 1;
    // Blend the heading toward the planet a little each step (homing).
    const blend = Math.min(1, 0.6 * dt);
    let bx = meteor.vx / speed + (toX / toLen - meteor.vx / speed) * blend;
    let by = meteor.vy / speed + (toY / toLen - meteor.vy / speed) * blend;
    const bl = Math.hypot(bx, by) || 1;
    meteor.vx = (bx / bl) * speed;
    meteor.vy = (by / bl) * speed;
    meteor.x += meteor.vx * dt;
    meteor.y += meteor.vy * dt;
    meteor.rot += meteor.spin * dt;
    const dist = Math.hypot(meteor.x - CENTRE.x, meteor.y - CENTRE.y);
    if (dist > 780) {
      // Flew past the planet somehow: clear it so the field never clogs.
      world.meteors.splice(i, 1);
      continue;
    }
    if (dist < PLANET_RADIUS + meteor.radius * 0.6) {
      world.meteors.splice(i, 1);
      world.shield -= 1;
      world.impacts += 1;
      world.combo = 0;
      world.comboTimer = 0;
      world.flash = 0.35;
      world.shake = 0.4;
      burst(world, meteor.x, meteor.y, '#fb7185', 22, 240);
      events |= EVENT_IMPACT;
      if (world.shield <= 0) {
        world.over = true;
        world.best = Math.max(world.best, world.score);
        events |= EVENT_OVER;
      }
    }
  }

  // Particles and floaters age out.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.y -= 26 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  return events;
}
